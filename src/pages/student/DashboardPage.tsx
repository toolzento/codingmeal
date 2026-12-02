import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowRight,
  Award,
  BookOpen,
  Calendar,
  CheckCircle2,
  Compass,
  Flame,
  FolderGit2,
  Sparkles,
  Target,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { StatCard } from '../../components/common/StatCard';
import { ProgressBar } from '../../components/common/ProgressBar';
import { SkeletonLoader } from '../../components/common/SkeletonLoader';
import { NotificationItem } from '../../components/common/NotificationItem';
import { CourseCard } from '../../components/courses/CourseCard';
import { BadgeCard } from '../../components/gamification/BadgeCard';
import { useAuth } from '../../hooks/useAuth';
import {
  fetchDashboardStats,
  fetchEvents,
  fetchLearningPaths,
  fetchNotifications,
  fetchProjectSubmissions,
  fetchPublishedCourses,
  fetchQuestsAndCompletions,
  fetchUserBadges,
  fetchUserEnrollments,
  markNotificationRead,
} from '../../services/api';
import { getLevelProgress } from '../../utils/gamification';

export default function DashboardPage() {
  const { user, profile } = useAuth();

  const { data: stats, isLoading: loadingStats } = useQuery({
    queryKey: ['dashboard-stats', user?.id],
    queryFn: fetchDashboardStats,
    enabled: Boolean(user?.id),
  });

  const { data: enrollments = [] } = useQuery({
    queryKey: ['enrollments', user?.id],
    queryFn: () => fetchUserEnrollments(user!.id),
    enabled: Boolean(user?.id),
  });

  const { data: courses = [] } = useQuery({
    queryKey: ['courses'],
    queryFn: fetchPublishedCourses,
  });

  const { data: paths = [] } = useQuery({
    queryKey: ['learning-paths'],
    queryFn: fetchLearningPaths,
  });

  const { data: questsData } = useQuery({
    queryKey: ['quests', user?.id],
    queryFn: () => fetchQuestsAndCompletions(user!.id),
    enabled: Boolean(user?.id),
  });

  const { data: userBadges = [] } = useQuery({
    queryKey: ['user-badges', user?.id],
    queryFn: () => fetchUserBadges(user!.id),
    enabled: Boolean(user?.id),
  });

  const { data: events = [] } = useQuery({
    queryKey: ['events'],
    queryFn: fetchEvents,
  });

  const { data: notifications = [], refetch: refetchNotifs } = useQuery({
    queryKey: ['notifications', user?.id],
    queryFn: () => fetchNotifications(user!.id),
    enabled: Boolean(user?.id),
  });

  const { data: myProjects = [] } = useQuery({
    queryKey: ['my-projects', user?.id],
    queryFn: () => fetchProjectSubmissions(user!.id),
    enabled: Boolean(user?.id),
  });

  const xp = stats?.total_xp ?? profile?.total_xp ?? 0;
  const levelInfo = getLevelProgress(xp);
  const activeEnrollment = enrollments.find((e) => e.completion_percentage < 100) || enrollments[0];
  const recommendedCourses = courses
    .filter((c) => !enrollments.some((e) => e.course_id === c.id))
    .slice(0, 3);

  const todayKey = new Date().toISOString().slice(0, 10);
  const dailyQuests = (questsData?.quests || []).filter((q) => q.period_type === 'daily');
  const weeklyMissions = (questsData?.quests || []).filter((q) => q.period_type === 'weekly');

  const getQuestStatus = (questId: string, periodType: 'daily' | 'weekly') => {
    const completions = questsData?.completions || [];
    if (periodType === 'daily') {
      return completions.find((c) => c.quest_id === questId && c.period_key === todayKey);
    }
    return completions.find((c) => c.quest_id === questId);
  };

  return (
    <DashboardLayout title="Student Dashboard">
      <div className="space-y-8">
        {/* Welcome & Level Banner */}
        <section className="flex flex-col justify-between gap-6 rounded-xl border border-slate-200 bg-white p-6 lg:flex-row lg:items-center dark:border-slate-800 dark:bg-[#111827]">
          <div className="flex items-center gap-4">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-full border border-slate-200 bg-orange-500/15 text-lg font-bold text-orange-600 dark:border-slate-700 dark:text-orange-400">
              {profile?.avatar_url ? (
                <img
                  src={profile.avatar_url}
                  alt={profile.username}
                  className="h-full w-full object-cover"
                  referrerPolicy="no-referrer"
                />
              ) : (
                (profile?.name || profile?.username || 'CM').slice(0, 2).toUpperCase()
              )}
            </div>
            <div>
              <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                Welcome back, {profile?.name || profile?.username}
              </h2>
              <p className="mt-0.5 text-sm text-slate-600 dark:text-slate-400 tabular-nums">
                Level {levelInfo.tier.level} · {levelInfo.tier.title} · {xp.toLocaleString()} XP
                {levelInfo.tier.nextXp !== null && ` (${levelInfo.xpForNextLevel} XP to next tier)`}
              </p>
              <div className="mt-2.5 w-64 max-w-full">
                <ProgressBar
                  value={levelInfo.progressPercent}
                  showPercentage={false}
                  height="sm"
                />
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm font-semibold tabular-nums dark:border-slate-800 dark:bg-slate-900">
              <Flame className="h-4 w-4 text-orange-500" />
              <span>{stats?.streak ?? profile?.streak ?? 0} Day Streak</span>
            </div>

            {activeEnrollment?.course ? (
              <Link
                to={`/courses/${activeEnrollment.course.slug}`}
                className="inline-flex items-center gap-2 rounded-lg bg-orange-500 px-5 py-2.5 text-sm font-semibold text-white hover:bg-orange-600 whitespace-nowrap shrink-0"
              >
                Continue Learning
                <ArrowRight className="h-4 w-4" />
              </Link>
            ) : (
              <Link
                to="/courses"
                className="inline-flex items-center gap-2 rounded-lg bg-orange-500 px-5 py-2.5 text-sm font-semibold text-white hover:bg-orange-600 whitespace-nowrap shrink-0"
              >
                Explore Courses
                <ArrowRight className="h-4 w-4" />
              </Link>
            )}
          </div>
        </section>

        {/* 6 Core Statistics */}
        {loadingStats ? (
          <SkeletonLoader rows={2} />
        ) : (
          <section className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-6">
            <StatCard label="Total XP" value={xp.toLocaleString()} icon={<Sparkles className="h-4 w-4" />} />
            <StatCard
              label="Current Streak"
              value={`${stats?.streak ?? profile?.streak ?? 0}d`}
              icon={<Flame className="h-4 w-4" />}
            />
            <StatCard
              label="Level"
              value={`${levelInfo.tier.level} (${levelInfo.tier.title})`}
              icon={<Target className="h-4 w-4" />}
            />
            <StatCard
              label="Enrolled Courses"
              value={stats?.enrolled_courses ?? enrollments.length}
              icon={<BookOpen className="h-4 w-4" />}
            />
            <StatCard
              label="Lessons Done"
              value={stats?.completed_lessons ?? 0}
              icon={<CheckCircle2 className="h-4 w-4" />}
            />
            <StatCard
              label="Earned Badges"
              value={stats?.earned_badges ?? userBadges.length}
              icon={<Award className="h-4 w-4" />}
            />
          </section>
        )}

        {/* Continue Learning + Weekly Activity Chart */}
        <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-6 dark:border-slate-800 dark:bg-[#111827]">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                Enrolled Courses
              </h3>
              <Link to="/courses" className="text-xs font-semibold text-orange-600 hover:underline">
                Browse Catalog
              </Link>
            </div>
            <div className="mt-4 space-y-4">
              {enrollments.length === 0 ? (
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  You have not enrolled in a course yet. Pick a beginner course to start earning XP.
                </p>
              ) : (
                enrollments.slice(0, 3).map((en) => (
                  <div
                    key={en.id}
                    className="rounded-lg border border-slate-200 p-4 dark:border-slate-800"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <Link
                        to={`/courses/${en.course?.slug}`}
                        className="font-semibold text-slate-900 hover:text-orange-600 dark:text-white"
                      >
                        {en.course?.title}
                      </Link>
                      <Link
                        to={`/courses/${en.course?.slug}`}
                        className="text-xs font-semibold text-orange-600 hover:underline whitespace-nowrap"
                      >
                        Resume →
                      </Link>
                    </div>
                    <div className="mt-2.5">
                      <ProgressBar value={en.completion_percentage} height="sm" />
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-6 dark:border-slate-800 dark:bg-[#111827]">
            <h3 className="text-base font-semibold text-slate-900 dark:text-white">
              Weekly Learning Activity (XP)
            </h3>
            <div className="mt-4 h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={stats?.weekly_activity || []}>
                  <XAxis dataKey="day" stroke="#94A3B8" fontSize={12} tickLine={false} axisLine={false} />
                  <YAxis stroke="#94A3B8" fontSize={12} tickLine={false} axisLine={false} />
                  <Tooltip
                    contentStyle={{
                      borderRadius: '8px',
                      border: '1px solid #E2E8F0',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="xp" fill="#F97316" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </section>

        {/* Daily Quests & Weekly Missions */}
        <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#111827]">
            <h3 className="text-base font-semibold text-slate-900 dark:text-white">Daily Quests</h3>
            <div className="mt-4 space-y-3">
              {dailyQuests.map((q) => {
                const prog = getQuestStatus(q.id, 'daily');
                const pct = Math.min(100, Math.round(((prog?.progress_count || 0) / q.target_count) * 100));
                return (
                  <div key={q.id} className="rounded-lg border border-slate-200 p-3.5 dark:border-slate-800">
                    <div className="flex items-center justify-between text-sm">
                      <span className="font-semibold text-slate-900 dark:text-white">{q.title}</span>
                      <span className="font-mono text-xs font-semibold text-orange-600 tabular-nums">
                        +{q.xp_reward} XP
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{q.description}</p>
                    <div className="mt-2.5">
                      <ProgressBar value={pct} label={prog?.completed ? 'Completed' : 'Progress'} height="sm" />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#111827]">
            <h3 className="text-base font-semibold text-slate-900 dark:text-white">Weekly Missions</h3>
            <div className="mt-4 space-y-3">
              {weeklyMissions.map((q) => {
                const prog = getQuestStatus(q.id, 'weekly');
                const pct = Math.min(100, Math.round(((prog?.progress_count || 0) / q.target_count) * 100));
                return (
                  <div key={q.id} className="rounded-lg border border-slate-200 p-3.5 dark:border-slate-800">
                    <div className="flex items-center justify-between text-sm">
                      <span className="font-semibold text-slate-900 dark:text-white">{q.title}</span>
                      <span className="font-mono text-xs font-semibold text-orange-600 tabular-nums">
                        +{q.xp_reward} XP
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{q.description}</p>
                    <div className="mt-2.5">
                      <ProgressBar value={pct} label={prog?.completed ? 'Completed' : 'Progress'} height="sm" />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* My Learning Paths, Achievements, Projects & Events */}
        <section className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#111827]">
            <div className="flex items-center justify-between">
              <h3 className="flex items-center gap-2 text-base font-semibold text-slate-900 dark:text-white">
                <Compass className="h-4 w-4 text-orange-500" />
                Learning Paths
              </h3>
              <Link to="/paths" className="text-xs font-semibold text-orange-600 hover:underline">
                All
              </Link>
            </div>
            <div className="mt-4 space-y-3">
              {paths.slice(0, 3).map((p) => (
                <Link
                  key={p.id}
                  to={`/paths/${p.slug}`}
                  className="block rounded-lg border border-slate-200 p-3 hover:border-orange-400 dark:border-slate-800"
                >
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">{p.title}</p>
                  <p className="mt-0.5 text-xs text-slate-500">{p.estimated_duration} · {p.courses.length} courses</p>
                </Link>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#111827]">
            <div className="flex items-center justify-between">
              <h3 className="flex items-center gap-2 text-base font-semibold text-slate-900 dark:text-white">
                <FolderGit2 className="h-4 w-4 text-orange-500" />
                My Projects
              </h3>
              <Link to="/projects" className="text-xs font-semibold text-orange-600 hover:underline">
                Project Hub
              </Link>
            </div>
            <div className="mt-4 space-y-3">
              {myProjects.length === 0 ? (
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  Submit your first project in the Project Hub for teacher feedback.
                </p>
              ) : (
                myProjects.slice(0, 3).map((sub) => (
                  <div key={sub.id} className="rounded-lg border border-slate-200 p-3 dark:border-slate-800">
                    <p className="text-sm font-semibold text-slate-900 dark:text-white">
                      {sub.projects?.title}
                    </p>
                    <p className="mt-0.5 text-xs capitalize text-slate-500">
                      Status: {sub.status} · Score: {sub.score}/100
                    </p>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#111827]">
            <div className="flex items-center justify-between">
              <h3 className="flex items-center gap-2 text-base font-semibold text-slate-900 dark:text-white">
                <Calendar className="h-4 w-4 text-orange-500" />
                Upcoming Events
              </h3>
              <Link to="/events" className="text-xs font-semibold text-orange-600 hover:underline">
                All
              </Link>
            </div>
            <div className="mt-4 space-y-3">
              {events.slice(0, 3).map((ev) => (
                <Link
                  key={ev.id}
                  to="/events"
                  className="block rounded-lg border border-slate-200 p-3 hover:border-orange-400 dark:border-slate-800"
                >
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">{ev.title}</p>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {new Date(ev.start_date).toLocaleDateString()} · +{ev.reward_points} XP
                  </p>
                </Link>
              ))}
            </div>
          </div>
        </section>

        {/* Recent Achievements & Recent Notifications */}
        <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#111827]">
            <h3 className="text-base font-semibold text-slate-900 dark:text-white">
              Recent Achievements
            </h3>
            <div className="mt-4 space-y-3">
              {userBadges.length === 0 ? (
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  Complete your first lesson to unlock the First Steps badge.
                </p>
              ) : (
                userBadges.slice(0, 3).map((ub) =>
                  ub.badges ? (
                    <BadgeCard key={ub.id} badge={ub.badges} earned awardedAt={ub.awarded_at} />
                  ) : null
                )
              )}
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#111827]">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                Recent Notifications
              </h3>
              <Link to="/notifications" className="text-xs font-semibold text-orange-600 hover:underline">
                View All
              </Link>
            </div>
            <div className="mt-4 space-y-3">
              {notifications.slice(0, 3).map((n) => (
                <NotificationItem
                  key={n.id}
                  item={n}
                  onMarkRead={async (id) => {
                    await markNotificationRead(id);
                    refetchNotifs();
                  }}
                />
              ))}
            </div>
          </div>
        </section>

        {/* Recommended Courses */}
        {recommendedCourses.length > 0 && (
          <section>
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">Recommended Next</h3>
            <div className="mt-4 grid grid-cols-1 gap-6 md:grid-cols-3">
              {recommendedCourses.map((c) => (
                <CourseCard key={c.id} course={c} />
              ))}
            </div>
          </section>
        )}
      </div>
    </DashboardLayout>
  );
}
