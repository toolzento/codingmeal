export type UserRole = 'student' | 'teacher' | 'admin';

export interface Profile {
  id: string;
  name: string;
  email: string;
  username: string;
  role: UserRole;
  level: number;
  points: number;
  total_xp: number;
  streak: number;
  last_login: string | null;
  last_activity_date: string | null;
  avatar_url: string;
  bio: string;
  skills: string[];
  banned: boolean;
  leaderboard_opt_in: boolean;
  profile_public: boolean;
  created_at: string;
  updated_at: string;
}

export interface Course {
  id: string;
  title: string;
  slug: string;
  description: string;
  subject: string;
  level: 'Beginner' | 'Intermediate' | 'Advanced';
  thumbnail_url: string;
  duration: string;
  learning_outcomes: string[];
  published: boolean;
  featured: boolean;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface QuizQuestion {
  question: string;
  options: string[];
  correctIndex: number;
  explanation?: string;
}

export interface Lesson {
  id: string;
  course_id: string;
  title: string;
  slug: string;
  text_content: string;
  video_url: string;
  game_type: 'quiz' | 'code' | 'reading';
  game_config: {
    questions?: QuizQuestion[];
    starterCode?: string;
    language?: string;
  };
  order_index: number;
  points: number;
  published: boolean;
  created_at: string;
}

export interface Progress {
  id: string;
  user_id: string;
  lesson_id: string;
  completed: boolean;
  score: number;
  attempts: number;
  completed_at: string | null;
}

export interface Enrollment {
  id: string;
  user_id: string;
  course_id: string;
  enrolled_at: string;
  completion_percentage: number;
  completed_at: string | null;
  course?: Course;
}

export interface PointsLog {
  id: string;
  user_id: string;
  activity: string;
  points: number;
  reference_id: string | null;
  created_at: string;
}

export interface CodingEvent {
  id: string;
  title: string;
  slug: string;
  description: string;
  type: 'hackathon' | 'challenge' | 'workshop' | 'contest';
  mode: 'online' | 'offline' | 'hybrid';
  banner_url: string;
  start_date: string;
  end_date: string;
  reward_points: number;
  published: boolean;
  created_by: string | null;
  created_at: string;
}

export interface EventSubmission {
  id: string;
  event_id: string;
  user_id: string;
  submission_url: string;
  notes: string;
  status: 'pending' | 'approved' | 'rejected' | 'winner';
  score: number;
  is_winner: boolean;
  submitted_at: string;
  profiles?: Pick<Profile, 'username' | 'name' | 'avatar_url'>;
  events?: Pick<CodingEvent, 'title' | 'slug'>;
}

export interface Badge {
  id: string;
  name: string;
  slug: string;
  description: string;
  icon: string;
  criteria_type: string;
  criteria_value: string;
  xp_bonus: number;
  created_at: string;
}

export interface UserBadge {
  id: string;
  user_id: string;
  badge_id: string;
  awarded_at: string;
  badges?: Badge;
}

export interface LearningPath {
  id: string;
  title: string;
  slug: string;
  description: string;
  introduction: string;
  estimated_duration: string;
  skills_gained: string[];
  project_milestone: string;
  certificate_title: string;
  published: boolean;
  order_index: number;
  created_at: string;
}

export interface LearningPathCourse {
  id: string;
  learning_path_id: string;
  course_id: string;
  order_index: number;
  milestone_title: string;
  courses?: Course;
}

export interface Project {
  id: string;
  title: string;
  slug: string;
  description: string;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  required_skills: string[];
  instructions: string;
  starter_url: string;
  xp_reward: number;
  published: boolean;
  created_by: string | null;
  created_at: string;
}

export interface ProjectSubmission {
  id: string;
  project_id: string;
  user_id: string;
  submission_url: string;
  github_url: string;
  demo_url: string;
  notes: string;
  status: 'pending' | 'approved' | 'rejected';
  score: number;
  teacher_feedback: string;
  reviewed_by: string | null;
  submitted_at: string;
  reviewed_at: string | null;
  projects?: Pick<Project, 'title' | 'slug' | 'xp_reward'>;
  profiles?: Pick<Profile, 'username' | 'name' | 'avatar_url'>;
}

export interface DailyQuest {
  id: string;
  title: string;
  description: string;
  quest_type: string;
  target_count: number;
  xp_reward: number;
  period_type: 'daily' | 'weekly';
  active: boolean;
}

export interface QuestCompletion {
  id: string;
  user_id: string;
  quest_id: string;
  period_key: string;
  progress_count: number;
  completed: boolean;
  completed_at: string | null;
}

export interface NotificationItemData {
  id: string;
  user_id: string;
  title: string;
  message: string;
  type: string;
  link: string;
  read: boolean;
  created_at: string;
}

export interface Announcement {
  id: string;
  title: string;
  content: string;
  target_role: 'all' | 'student' | 'teacher';
  author_id: string | null;
  pinned: boolean;
  created_at: string;
}

export interface FeedbackItem {
  id: string;
  user_id: string;
  category: string;
  subject: string;
  message: string;
  status: 'open' | 'in_review' | 'resolved';
  admin_response: string;
  created_at: string;
  profiles?: Pick<Profile, 'username' | 'email' | 'name'>;
}

export interface AuditLog {
  id: string;
  actor_id: string | null;
  action: string;
  target_type: string;
  target_id: string;
  details: Record<string, unknown>;
  created_at: string;
  profiles?: Pick<Profile, 'username' | 'email'>;
}

export interface UserSettings {
  user_id: string;
  theme: 'light' | 'dark' | 'system';
  language: string;
  email_notifications: boolean;
  quest_reminders: boolean;
  daily_study_target_minutes: number;
  learning_goal: string;
  preferred_subjects: string[];
  updated_at: string;
}

export interface SiteSettings {
  id: number;
  site_name: string;
  tagline: string;
  logo_url: string;
  default_lesson_xp: number;
  daily_login_xp: number;
  maintenance_mode: boolean;
  allow_registration: boolean;
  updated_at: string;
}

export interface Discussion {
  id: string;
  course_id: string | null;
  author_id: string;
  category: 'Question' | 'Showcase' | 'Study Group' | 'Career';
  title: string;
  content: string;
  upvotes: number;
  is_resolved: boolean;
  is_flagged: boolean;
  created_at: string;
  profiles?: Pick<Profile, 'username' | 'name' | 'avatar_url' | 'role' | 'level'>;
  courses?: Pick<Course, 'title' | 'slug'> | null;
}

export interface DiscussionComment {
  id: string;
  discussion_id: string;
  author_id: string;
  content: string;
  is_helpful: boolean;
  is_flagged: boolean;
  created_at: string;
  profiles?: Pick<Profile, 'username' | 'name' | 'avatar_url' | 'role' | 'level'>;
}

export interface LeaderboardEntry {
  user_id: string;
  username: string;
  name: string;
  avatar_url: string;
  level: number;
  xp: number;
  streak: number;
  badge_count: number;
  rank: number;
}

export interface DashboardStats {
  total_xp: number;
  streak: number;
  level: number;
  enrolled_courses: number;
  completed_lessons: number;
  earned_badges: number;
  weekly_activity: { day: string; date: string; xp: number }[];
}
