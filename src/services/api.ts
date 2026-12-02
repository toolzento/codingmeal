import { supabase } from '../lib/supabase';
import {
  STARTER_COURSES,
  STARTER_LESSONS,
  STARTER_PATHS,
  STARTER_PROJECTS,
} from '../data/starterCatalog';
import type {
  Announcement,
  AuditLog,
  Badge,
  CodingEvent,
  Course,
  DashboardStats,
  Discussion,
  DiscussionComment,
  Enrollment,
  EventSubmission,
  FeedbackItem,
  LeaderboardEntry,
  LearningPath,
  LearningPathCourse,
  Lesson,
  NotificationItemData,
  PointsLog,
  Profile,
  Progress,
  Project,
  ProjectSubmission,
  DailyQuest,
  QuestCompletion,
  SiteSettings,
  UserBadge,
  UserSettings,
} from '../types/database';

interface LocalStarterState {
  enrolledCourseIds: string[];
  progressByLessonId: Record<string, { score: number; completed: boolean; attempts: number; completed_at: string }>;
  bookmarkedLessonIds: string[];
}

function getLocalStarterState(userId: string): LocalStarterState {
  if (typeof window === 'undefined') {
    return { enrolledCourseIds: [], progressByLessonId: {}, bookmarkedLessonIds: [] };
  }
  try {
    const raw = window.localStorage.getItem(`codingmeal_starter_${userId}`);
    if (!raw) return { enrolledCourseIds: [], progressByLessonId: {}, bookmarkedLessonIds: [] };
    const parsed = JSON.parse(raw) as Partial<LocalStarterState>;
    return {
      enrolledCourseIds: Array.isArray(parsed.enrolledCourseIds) ? parsed.enrolledCourseIds : [],
      progressByLessonId:
        parsed.progressByLessonId && typeof parsed.progressByLessonId === 'object'
          ? parsed.progressByLessonId
          : {},
      bookmarkedLessonIds: Array.isArray(parsed.bookmarkedLessonIds) ? parsed.bookmarkedLessonIds : [],
    };
  } catch {
    return { enrolledCourseIds: [], progressByLessonId: {}, bookmarkedLessonIds: [] };
  }
}

function saveLocalStarterState(userId: string, state: LocalStarterState) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(`codingmeal_starter_${userId}`, JSON.stringify(state));
  } catch {
    // ignore storage quota failures
  }
}

export function normalizeCourse(raw: Record<string, unknown>): Course {
  const levelStr = String(raw.level || 'Beginner');
  const level: Course['level'] =
    levelStr === 'Intermediate' || levelStr === 'Advanced' ? levelStr : 'Beginner';

  return {
    id: String(raw.id || ''),
    title: String(raw.title || 'Untitled Course'),
    slug: String(raw.slug || raw.id || 'course'),
    description: String(raw.description || ''),
    subject: String(raw.subject || 'General'),
    level,
    thumbnail_url: String(raw.thumbnail_url || ''),
    duration: String(raw.duration || '2 hours'),
    learning_outcomes: Array.isArray(raw.learning_outcomes)
      ? (raw.learning_outcomes as string[])
      : [],
    published: raw.published !== false,
    featured: Boolean(raw.featured ?? false),
    created_by: (raw.created_by as string | null) ?? null,
    created_at: String(raw.created_at || new Date().toISOString()),
    updated_at: String(raw.updated_at || raw.created_at || new Date().toISOString()),
  };
}

export function normalizeLesson(raw: Record<string, unknown>): Lesson {
  const gt = String(raw.game_type || 'quiz');
  const game_type: Lesson['game_type'] =
    gt === 'code' || gt === 'reading' ? gt : 'quiz';

  return {
    id: String(raw.id || ''),
    course_id: String(raw.course_id || ''),
    title: String(raw.title || 'Untitled Lesson'),
    slug: String(raw.slug || raw.id || 'lesson'),
    text_content: String(raw.text_content || ''),
    video_url: String(raw.video_url || ''),
    game_type,
    game_config:
      raw.game_config && typeof raw.game_config === 'object'
        ? (raw.game_config as Lesson['game_config'])
        : {},
    order_index: Number(raw.order_index ?? 1),
    points: Number(raw.points ?? 25),
    published: raw.published !== false,
    created_at: String(raw.created_at || new Date().toISOString()),
  };
}

// Public Platform Stats
export async function fetchPublicPlatformStats(): Promise<{
  student_count: number;
  course_count: number;
  completed_lessons_count: number;
}> {
  try {
    const { data, error } = await supabase.rpc('get_public_platform_stats');
    if (error || !data) {
      return {
        student_count: 0,
        course_count: STARTER_COURSES.length,
        completed_lessons_count: 0,
      };
    }
    return {
      student_count: Number(data.student_count ?? 0),
      course_count: Math.max(Number(data.course_count ?? 0), STARTER_COURSES.length),
      completed_lessons_count: Number(data.completed_lessons_count ?? 0),
    };
  } catch {
    return {
      student_count: 0,
      course_count: STARTER_COURSES.length,
      completed_lessons_count: 0,
    };
  }
}

// Courses & Lessons
export async function fetchPublishedCourses(): Promise<Course[]> {
  try {
    const { data, error } = await supabase.from('courses').select('*');
    if (error || !data) {
      return [...STARTER_COURSES];
    }

    const remoteCourses = (data as Record<string, unknown>[])
      .map(normalizeCourse)
      .filter((c) => c.published !== false);

    const existingSlugs = new Set(remoteCourses.map((c) => c.slug));
    const merged = [
      ...remoteCourses,
      ...STARTER_COURSES.filter((sc) => !existingSlugs.has(sc.slug)),
    ];

    return merged.sort((a, b) => {
      const featDiff = Number(b.featured) - Number(a.featured);
      if (featDiff !== 0) return featDiff;
      return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
    });
  } catch {
    return [...STARTER_COURSES];
  }
}

export async function fetchCourseBySlug(slug: string): Promise<{
  course: Course;
  lessons: Lesson[];
}> {
  const starterCourse = STARTER_COURSES.find((c) => c.slug === slug) || null;

  try {
    const { data: courseRow, error } = await supabase
      .from('courses')
      .select('*')
      .eq('slug', slug)
      .maybeSingle();

    if (!error && courseRow) {
      const course = normalizeCourse(courseRow as Record<string, unknown>);
      const { data: lessonsRows, error: lessonsError } = await supabase
        .from('lessons')
        .select('*')
        .eq('course_id', course.id);

      const remoteLessons =
        !lessonsError && lessonsRows
          ? (lessonsRows as Record<string, unknown>[])
              .map(normalizeLesson)
              .filter((l) => l.published !== false)
              .sort((a, b) => a.order_index - b.order_index)
          : [];

      if (remoteLessons.length > 0) {
        return { course, lessons: remoteLessons };
      }

      const fallbackLessons = STARTER_LESSONS.filter(
        (l) => l.course_id === course.id || (starterCourse && l.course_id === starterCourse.id)
      ).sort((a, b) => a.order_index - b.order_index);

      return { course, lessons: fallbackLessons };
    }
  } catch {
    // fall through to starter catalog lookup
  }

  if (starterCourse) {
    const lessons = STARTER_LESSONS.filter((l) => l.course_id === starterCourse.id).sort(
      (a, b) => a.order_index - b.order_index
    );
    return { course: starterCourse, lessons };
  }

  throw new Error('Course not found.');
}

export async function fetchUserEnrollments(userId: string): Promise<Enrollment[]> {
  let remote: Enrollment[] = [];
  try {
    const { data, error } = await supabase
      .from('enrollments')
      .select('*, course:courses(*)')
      .eq('user_id', userId)
      .order('enrolled_at', { ascending: false });
    if (!error && data) {
      remote = (data as Enrollment[]).map((e) => ({
        ...e,
        course: e.course ? normalizeCourse(e.course as unknown as Record<string, unknown>) : undefined,
      }));
    }
  } catch {
    remote = [];
  }

  const localState = getLocalStarterState(userId);
  const remoteCourseIds = new Set(remote.map((e) => e.course_id));
  const localEnrollments: Enrollment[] = localState.enrolledCourseIds
    .filter((courseId) => !remoteCourseIds.has(courseId))
    .map((courseId) => {
      const starterCourse = STARTER_COURSES.find((c) => c.id === courseId);
      const courseLessons = STARTER_LESSONS.filter((l) => l.course_id === courseId);
      const doneCount = courseLessons.filter(
        (l) => localState.progressByLessonId[l.id]?.completed
      ).length;
      const pct =
        courseLessons.length > 0 ? Math.round((doneCount / courseLessons.length) * 100) : 0;

      return {
        id: `local-${courseId}`,
        user_id: userId,
        course_id: courseId,
        enrolled_at: new Date().toISOString(),
        completion_percentage: pct,
        completed_at: pct >= 100 ? new Date().toISOString() : null,
        course: starterCourse,
      };
    });

  return [...remote, ...localEnrollments];
}

export async function enrollInCourse(userId: string, courseId: string): Promise<void> {
  const { error } = await supabase
    .from('enrollments')
    .upsert({ user_id: userId, course_id: courseId }, { onConflict: 'user_id,course_id' });

  if (!error) {
    await supabase.from('notifications').insert({
      user_id: userId,
      title: 'Course Enrolled',
      message: 'You are enrolled and ready to start your first lesson.',
      type: 'course',
      link: '/dashboard',
    });
    return;
  }

  // Fallback for starter courses not yet seeded into remote Supabase
  const isStarterCourse = STARTER_COURSES.some((c) => c.id === courseId);
  if (isStarterCourse) {
    const state = getLocalStarterState(userId);
    if (!state.enrolledCourseIds.includes(courseId)) {
      state.enrolledCourseIds.push(courseId);
      saveLocalStarterState(userId, state);
    }
    return;
  }

  throw error;
}

export async function fetchUserProgress(userId: string): Promise<Progress[]> {
  let remote: Progress[] = [];
  try {
    const { data, error } = await supabase
      .from('progress')
      .select('*')
      .eq('user_id', userId);
    if (!error && data) {
      remote = data as Progress[];
    }
  } catch {
    remote = [];
  }

  const localState = getLocalStarterState(userId);
  const remoteLessonIds = new Set(remote.map((p) => p.lesson_id));
  const localProgress: Progress[] = Object.entries(localState.progressByLessonId)
    .filter(([lessonId]) => !remoteLessonIds.has(lessonId))
    .map(([lessonId, entry]) => ({
      id: `local-prog-${lessonId}`,
      user_id: userId,
      lesson_id: lessonId,
      completed: entry.completed,
      score: entry.score,
      attempts: entry.attempts,
      completed_at: entry.completed_at,
      updated_at: entry.completed_at,
    }));

  return [...remote, ...localProgress];
}

export async function submitLessonCompletion(lessonId: string, answers: number[]) {
  const { data, error } = await supabase.rpc('submit_lesson_completion', {
    p_lesson_id: lessonId,
    p_answers: answers,
  });

  if (!error && data) {
    return data as {
      passed: boolean;
      score: number;
      correct_count: number;
      total_questions: number;
      xp_earned: number;
      new_badges: string[];
    };
  }

  const starterLesson = STARTER_LESSONS.find((l) => l.id === lessonId);
  if (starterLesson) {
    const questions = starterLesson.game_config?.questions || [];
    const total = questions.length;
    const correctCount =
      total === 0
        ? 0
        : questions.reduce(
            (acc, q, idx) => acc + (answers[idx] === q.correctIndex ? 1 : 0),
            0
          );
    const score = total === 0 ? 100 : Math.round((correctCount / total) * 100);
    const passed = score >= 60;

    const { data: userRes } = await supabase.auth.getUser();
    const uid = userRes.user?.id;
    if (uid) {
      const state = getLocalStarterState(uid);
      if (!state.enrolledCourseIds.includes(starterLesson.course_id)) {
        state.enrolledCourseIds.push(starterLesson.course_id);
      }
      const prev = state.progressByLessonId[lessonId];
      state.progressByLessonId[lessonId] = {
        completed: passed || Boolean(prev?.completed),
        score: Math.max(score, prev?.score || 0),
        attempts: (prev?.attempts || 0) + 1,
        completed_at: new Date().toISOString(),
      };
      saveLocalStarterState(uid, state);
    }

    return {
      passed,
      score,
      correct_count: correctCount,
      total_questions: total,
      xp_earned: 0,
      new_badges: [],
    };
  }

  throw error;
}

export async function fetchBookmarks(userId: string): Promise<string[]> {
  let remote: string[] = [];
  try {
    const { data, error } = await supabase
      .from('bookmarks')
      .select('lesson_id')
      .eq('user_id', userId);
    if (!error && data) {
      remote = data.map((b) => b.lesson_id);
    }
  } catch {
    remote = [];
  }
  const local = getLocalStarterState(userId).bookmarkedLessonIds;
  return Array.from(new Set([...remote, ...local]));
}

export async function toggleBookmark(userId: string, lessonId: string, currentlyBookmarked: boolean) {
  if (currentlyBookmarked) {
    const { error } = await supabase
      .from('bookmarks')
      .delete()
      .eq('user_id', userId)
      .eq('lesson_id', lessonId);

    const state = getLocalStarterState(userId);
    state.bookmarkedLessonIds = state.bookmarkedLessonIds.filter((id) => id !== lessonId);
    saveLocalStarterState(userId, state);

    if (error && !STARTER_LESSONS.some((l) => l.id === lessonId)) {
      throw error;
    }
    return false;
  }

  const { error } = await supabase
    .from('bookmarks')
    .insert({ user_id: userId, lesson_id: lessonId });

  if (error) {
    if (STARTER_LESSONS.some((l) => l.id === lessonId)) {
      const state = getLocalStarterState(userId);
      if (!state.bookmarkedLessonIds.includes(lessonId)) {
        state.bookmarkedLessonIds.push(lessonId);
        saveLocalStarterState(userId, state);
      }
      return true;
    }
    throw error;
  }
  return true;
}

// Learning Paths
export async function fetchLearningPaths(): Promise<
  (LearningPath & { courses: LearningPathCourse[] })[]
> {
  try {
    const { data: paths, error } = await supabase.from('learning_paths').select('*');
    if (error || !paths) {
      return STARTER_PATHS;
    }

    const { data: pathCourses } = await supabase
      .from('learning_path_courses')
      .select('*, courses(*)');

    const remotePaths = (paths as LearningPath[])
      .filter((p) => (p as { published?: boolean }).published !== false)
      .sort((a, b) => Number(a.order_index ?? 1) - Number(b.order_index ?? 1))
      .map((p) => ({
        ...p,
        skills_gained: Array.isArray(p.skills_gained) ? p.skills_gained : [],
        courses: ((pathCourses || []) as LearningPathCourse[])
          .filter((pc) => pc.learning_path_id === p.id)
          .sort((a, b) => Number(a.order_index ?? 1) - Number(b.order_index ?? 1))
          .map((pc) => ({
            ...pc,
            courses: pc.courses
              ? normalizeCourse(pc.courses as unknown as Record<string, unknown>)
              : undefined,
          })),
      }));

    if (remotePaths.length === 0) return STARTER_PATHS;
    const remoteSlugs = new Set(remotePaths.map((p) => p.slug));
    return [
      ...remotePaths,
      ...STARTER_PATHS.filter((sp) => !remoteSlugs.has(sp.slug)),
    ];
  } catch {
    return STARTER_PATHS;
  }
}

// Projects
export async function fetchProjects(): Promise<Project[]> {
  try {
    const { data, error } = await supabase.from('projects').select('*');
    if (error || !data) {
      return STARTER_PROJECTS;
    }
    const remote = (data as Project[])
      .filter((p) => (p as { published?: boolean }).published !== false)
      .map((p) => ({
        ...p,
        required_skills: Array.isArray(p.required_skills) ? p.required_skills : [],
      }));
    const slugs = new Set(remote.map((p) => p.slug));
    return [
      ...remote,
      ...STARTER_PROJECTS.filter((sp) => !slugs.has(sp.slug)),
    ].sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  } catch {
    return STARTER_PROJECTS;
  }
}

export async function fetchProjectSubmissions(userId?: string): Promise<ProjectSubmission[]> {
  let query = supabase
    .from('project_submissions')
    .select('*, projects(title, slug, xp_reward), profiles(username, name, avatar_url)')
    .order('submitted_at', { ascending: false });
  if (userId) {
    query = query.eq('user_id', userId);
  }
  const { data, error } = await query;
  if (error) throw error;
  return (data || []) as ProjectSubmission[];
}

export async function submitProjectWork(payload: {
  project_id: string;
  user_id: string;
  submission_url: string;
  github_url?: string;
  demo_url?: string;
  notes?: string;
}) {
  const { error } = await supabase.from('project_submissions').insert(payload);
  if (error) throw error;
}

// Events
export async function fetchEvents(): Promise<CodingEvent[]> {
  try {
    const { data, error } = await supabase.from('events').select('*');
    if (error || !data) return [];
    return (data as CodingEvent[])
      .filter((e) => (e as { published?: boolean }).published !== false)
      .sort((a, b) => new Date(a.start_date).getTime() - new Date(b.start_date).getTime());
  } catch {
    return [];
  }
}

export async function fetchUserEventRegistrations(userId: string): Promise<string[]> {
  const { data, error } = await supabase
    .from('event_registrations')
    .select('event_id')
    .eq('user_id', userId);
  if (error) throw error;
  return (data || []).map((r) => r.event_id);
}

export async function registerForEvent(eventId: string, userId: string) {
  const { error } = await supabase
    .from('event_registrations')
    .upsert({ event_id: eventId, user_id: userId }, { onConflict: 'event_id,user_id' });
  if (error) throw error;
}

export async function submitEventWork(payload: {
  event_id: string;
  user_id: string;
  submission_url: string;
  notes?: string;
}) {
  const { error } = await supabase
    .from('event_submissions')
    .upsert(payload, { onConflict: 'event_id,user_id' });
  if (error) throw error;
}

export async function fetchEventSubmissions(eventId?: string): Promise<EventSubmission[]> {
  let query = supabase
    .from('event_submissions')
    .select('*, profiles(username, name, avatar_url), events(title, slug)')
    .order('score', { ascending: false });
  if (eventId) {
    query = query.eq('event_id', eventId);
  }
  const { data, error } = await query;
  if (error) throw error;
  return (data || []) as EventSubmission[];
}

// Leaderboard
export async function fetchLeaderboard(
  period: 'weekly' | 'monthly' | 'all_time',
  limit = 50
): Promise<LeaderboardEntry[]> {
  const { data, error } = await supabase.rpc('get_leaderboard', {
    p_period: period,
    p_limit: limit,
  });
  if (error) throw error;
  return (data || []) as LeaderboardEntry[];
}

// Dashboard & Gamification
export async function fetchDashboardStats(): Promise<DashboardStats> {
  const { data, error } = await supabase.rpc('get_dashboard_stats');
  if (error) throw error;
  return data as DashboardStats;
}

export async function fetchQuestsAndCompletions(userId: string): Promise<{
  quests: DailyQuest[];
  completions: QuestCompletion[];
}> {
  const { data: quests, error: qErr } = await supabase
    .from('daily_quests')
    .select('*')
    .eq('active', true);
  if (qErr) throw qErr;

  const { data: completions, error: cErr } = await supabase
    .from('quest_completions')
    .select('*')
    .eq('user_id', userId);
  if (cErr) throw cErr;

  return {
    quests: (quests || []) as DailyQuest[],
    completions: (completions || []) as QuestCompletion[],
  };
}

export async function fetchUserBadges(userId: string): Promise<UserBadge[]> {
  const { data, error } = await supabase
    .from('user_badges')
    .select('*, badges(*)')
    .eq('user_id', userId)
    .order('awarded_at', { ascending: false });
  if (error) throw error;
  return (data || []) as UserBadge[];
}

export async function fetchAllBadges(): Promise<Badge[]> {
  const { data, error } = await supabase.from('badges').select('*').order('xp_bonus');
  if (error) throw error;
  return (data || []) as Badge[];
}

// Notifications
export async function fetchNotifications(userId: string): Promise<NotificationItemData[]> {
  const { data, error } = await supabase
    .from('notifications')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(40);
  if (error) throw error;
  return (data || []) as NotificationItemData[];
}

export async function markNotificationRead(notificationId: string) {
  const { error } = await supabase
    .from('notifications')
    .update({ read: true })
    .eq('id', notificationId);
  if (error) throw error;
}

export async function markAllNotificationsRead(userId: string) {
  const { error } = await supabase
    .from('notifications')
    .update({ read: true })
    .eq('user_id', userId)
    .eq('read', false);
  if (error) throw error;
}

// Community Discussions
export async function fetchDiscussions(): Promise<Discussion[]> {
  const { data, error } = await supabase
    .from('discussions')
    .select('*, profiles(username, name, avatar_url, role, level), courses(title, slug)')
    .order('created_at', { ascending: false });
  if (error) throw error;
  return (data || []) as Discussion[];
}

export async function fetchDiscussionComments(discussionId: string): Promise<DiscussionComment[]> {
  const { data, error } = await supabase
    .from('discussion_comments')
    .select('*, profiles(username, name, avatar_url, role, level)')
    .eq('discussion_id', discussionId)
    .order('created_at', { ascending: true });
  if (error) throw error;
  return (data || []) as DiscussionComment[];
}

export async function createDiscussion(payload: {
  author_id: string;
  title: string;
  category: 'Question' | 'Showcase' | 'Study Group' | 'Career';
  content: string;
  course_id?: string | null;
}) {
  const { error } = await supabase.from('discussions').insert(payload);
  if (error) throw error;
}

export async function createDiscussionComment(payload: {
  discussion_id: string;
  author_id: string;
  content: string;
}) {
  const { error } = await supabase.from('discussion_comments').insert(payload);
  if (error) throw error;
}

export async function toggleDiscussionUpvote(discussionId: string): Promise<boolean> {
  const { data, error } = await supabase.rpc('toggle_discussion_upvote', {
    p_discussion_id: discussionId,
  });
  if (error) throw error;
  return Boolean(data);
}

// Announcements
export async function fetchAnnouncements(): Promise<Announcement[]> {
  const { data, error } = await supabase
    .from('announcements')
    .select('*')
    .order('pinned', { ascending: false })
    .order('created_at', { ascending: false });
  if (error) throw error;
  return (data || []) as Announcement[];
}

// Public Profile
export async function fetchPublicProfileByUsername(username: string): Promise<{
  profile: Profile;
  badges: UserBadge[];
  enrollments: Enrollment[];
  approvedProjects: ProjectSubmission[];
  pointsLog: PointsLog[];
}> {
  const { data: profile, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('username', username)
    .single();
  if (error) throw error;

  const [badgesRes, enrollRes, projectsRes, logRes] = await Promise.all([
    supabase.from('user_badges').select('*, badges(*)').eq('user_id', profile.id),
    supabase
      .from('enrollments')
      .select('*, course:courses(*)')
      .eq('user_id', profile.id)
      .gte('completion_percentage', 100),
    supabase
      .from('project_submissions')
      .select('*, projects(title, slug, xp_reward)')
      .eq('user_id', profile.id)
      .eq('status', 'approved'),
    supabase
      .from('points_log')
      .select('*')
      .eq('user_id', profile.id)
      .gte('created_at', new Date(Date.now() - 84 * 86400000).toISOString()),
  ]);

  return {
    profile: profile as Profile,
    badges: (badgesRes.data || []) as UserBadge[],
    enrollments: (enrollRes.data || []) as Enrollment[],
    approvedProjects: (projectsRes.data || []) as ProjectSubmission[],
    pointsLog: (logRes.data || []) as PointsLog[],
  };
}

// Settings & Feedback
export async function fetchUserSettings(userId: string): Promise<UserSettings | null> {
  const { data, error } = await supabase
    .from('user_settings')
    .select('*')
    .eq('user_id', userId)
    .maybeSingle();
  if (error) throw error;
  return data as UserSettings | null;
}

export async function updateUserSettings(userId: string, updates: Partial<UserSettings>) {
  const { error } = await supabase
    .from('user_settings')
    .upsert({ user_id: userId, ...updates, updated_at: new Date().toISOString() });
  if (error) throw error;
}

export async function submitFeedback(payload: {
  user_id: string;
  category: string;
  subject: string;
  message: string;
}) {
  const { error } = await supabase.from('feedback').insert(payload);
  if (error) throw error;
}

// Playground
export async function submitPlaygroundChallenge(
  challengeId: string,
  language: string,
  code: string,
  passed: boolean
) {
  const { data, error } = await supabase.rpc('submit_playground_challenge', {
    p_challenge_id: challengeId,
    p_language: language,
    p_code: code,
    p_passed: passed,
  });
  if (error) throw error;
  return data as { saved: boolean; xp_earned: number };
}

// Teacher & Admin Management Queries
export async function fetchAllCoursesForStaff(): Promise<Course[]> {
  try {
    const { data, error } = await supabase.from('courses').select('*');
    if (error || !data) return [...STARTER_COURSES];
    return (data as Record<string, unknown>[])
      .map(normalizeCourse)
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  } catch {
    return [...STARTER_COURSES];
  }
}

export async function fetchLessonsForCourse(courseId: string): Promise<Lesson[]> {
  try {
    const { data, error } = await supabase
      .from('lessons')
      .select('*')
      .eq('course_id', courseId);
    if (!error && data && data.length > 0) {
      return (data as Record<string, unknown>[])
        .map(normalizeLesson)
        .sort((a, b) => a.order_index - b.order_index);
    }
  } catch {
    // fall through
  }
  return STARTER_LESSONS.filter((l) => l.course_id === courseId).sort(
    (a, b) => a.order_index - b.order_index
  );
}

export async function fetchAdminAnalytics() {
  const { data, error } = await supabase.rpc('get_admin_analytics');
  if (error) throw error;
  return data as {
    overview: {
      total_users: number;
      active_students: number;
      total_courses: number;
      published_lessons: number;
      total_enrollments: number;
      avg_completion: number;
      total_xp_awarded: number;
      active_events: number;
    };
    monthly_trends: { month: string; registrations: number; enrollments: number }[];
    popular_courses: {
      title: string;
      subject: string;
      enrollments: number;
      avg_completion: number;
    }[];
  };
}

export async function fetchAllProfilesAdmin(): Promise<Profile[]> {
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .order('created_at', { ascending: false });
  if (error) throw error;
  return (data || []) as Profile[];
}

export async function fetchAllFeedbackAdmin(): Promise<FeedbackItem[]> {
  const { data, error } = await supabase
    .from('feedback')
    .select('*, profiles(username, email, name)')
    .order('created_at', { ascending: false });
  if (error) throw error;
  return (data || []) as FeedbackItem[];
}

export async function fetchAuditLogsAdmin(): Promise<AuditLog[]> {
  const { data, error } = await supabase
    .from('audit_logs')
    .select('*, profiles(username, email)')
    .order('created_at', { ascending: false })
    .limit(100);
  if (error) throw error;
  return (data || []) as AuditLog[];
}

export async function fetchSiteSettings(): Promise<SiteSettings> {
  const { data, error } = await supabase.from('site_settings').select('*').eq('id', 1).single();
  if (error) throw error;
  return data as SiteSettings;
}
