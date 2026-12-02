import { useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { BookOpen, CheckCircle2, Flame, FolderGit2, Trophy } from 'lucide-react';
import { PublicLayout } from '../../components/layout/PublicLayout';
import { SkeletonLoader } from '../../components/common/SkeletonLoader';
import { ErrorState } from '../../components/common/ErrorState';
import { BadgeCard } from '../../components/gamification/BadgeCard';
import { fetchLeaderboard, fetchPublicProfileByUsername } from '../../services/api';
import { getLevelFromXp, sanitizeExternalUrl } from '../../utils/gamification';

export default function PublicProfilePage() {
  const { username } = useParams<{ username: string }>();

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ['public-profile', username],
    queryFn: () => fetchPublicProfileByUsername(username!),
    enabled: Boolean(username),
  });

  const { data: leaderboard = [] } = useQuery({
    queryKey: ['leaderboard', 'all_time'],
    queryFn: () => fetchLeaderboard('all_time', 100),
  });

  if (isLoading) {
    return (
      <PublicLayout>
        <div className="mx-auto max-w-5xl px-4 py-12">
          <SkeletonLoader rows={5} />
        </div>
      </PublicLayout>
    );
  }

  if (isError || !data) {
    return (
      <PublicLayout>
        <div className="mx-auto max-w-4xl px-4 py-12">
          <ErrorState
            title="Profile unavailable"
            message={(error as Error)?.message || 'This developer profile is private or does not exist.'}
          />
        </div>
      </PublicLayout>
    );
  }

  const { profile, badges, enrollments, approvedProjects, pointsLog } = data;
  const tier = getLevelFromXp(profile.total_xp);
  const rankEntry = leaderboard.find((l) => l.user_id === profile.id);

  // Build 12-week (84-day) learning activity heatmap
  const dailyXpMap = new Map<string, number>();
  for (const log of pointsLog) {
    const dayKey = log.created_at.slice(0, 10);
    dailyXpMap.set(dayKey, (dailyXpMap.get(dayKey) || 0) + log.points);
  }
  const heatmapDays = Array.from({ length: 84 }).map((_, idx) => {
    const d = new Date(Date.now() - (83 - idx) * 86400000);
    const key = d.toISOString().slice(0, 10);
    return { date: key, xp: dailyXpMap.get(key) || 0 };
  });

  return (
    <PublicLayout>
      <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
        {/* Developer Profile Header */}
        <div className="flex flex-col justify-between gap-6 rounded-xl border border-slate-200 bg-white p-6 sm:flex-row sm:items-center sm:p-8 dark:border-slate-800 dark:bg-[#111827]">
          <div className="flex items-center gap-5">
            <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-full border border-slate-200 bg-orange-500/15 text-2xl font-bold text-orange-600 dark:border-slate-700 dark:text-orange-400">
              {profile.avatar_url ? (
                <img
                  src={profile.avatar_url}
                  alt={profile.username}
                  className="h-full w-full object-cover"
                  referrerPolicy="no-referrer"
                />
              ) : (
                (profile.name || profile.username).slice(0, 2).toUpperCase()
              )}
            </div>
            <div>
              <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
                {profile.name || profile.username}
              </h1>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                @{profile.username} · Lv.{profile.level} {tier.title}
                {rankEntry ? ` · Global Rank #${rankEntry.rank}` : ''}
              </p>
              {profile.bio && (
                <p className="mt-2 max-w-xl text-sm text-slate-600 dark:text-slate-300">
                  {profile.bio}
                </p>
              )}
            </div>
          </div>

          <div className="flex gap-6 border-t border-slate-100 pt-4 sm:border-t-0 sm:pt-0 dark:border-slate-800">
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400">Total XP</p>
              <p className="font-mono text-xl font-bold text-slate-900 tabular-nums dark:text-white">
                {Number(profile.total_xp ?? profile.points ?? 0).toLocaleString()}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400">Streak</p>
              <p className="inline-flex items-center gap-1 font-mono text-xl font-bold text-orange-600 tabular-nums dark:text-orange-400">
                <Flame className="h-4 w-4" />
                {profile.streak ?? 0}d
              </p>
            </div>
          </div>
        </div>

        {/* 12-Week Learning Activity Graph */}
        <section className="mt-8 rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#111827]">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              12-Week Learning Activity
            </h2>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              Verified XP entries
            </span>
          </div>
          <div className="mt-4 grid grid-cols-12 gap-1.5 sm:grid-cols-14">
            {heatmapDays.map((day) => {
              const intensity =
                day.xp >= 100
                  ? 'bg-orange-600'
                  : day.xp >= 40
                  ? 'bg-orange-400'
                  : day.xp > 0
                  ? 'bg-orange-200 dark:bg-orange-900/60'
                  : 'bg-slate-100 dark:bg-slate-800';
              return (
                <div
                  key={day.date}
                  title={`${day.date}: ${day.xp} XP`}
                  className={`h-4 rounded-xs ${intensity}`}
                />
              );
            })}
          </div>
        </section>

        {/* Skills & Achievements */}
        <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-7">
            <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#111827]">
              <h2 className="flex items-center gap-2 text-base font-semibold text-slate-900 dark:text-white">
                <Trophy className="h-4 w-4 text-orange-500" />
                Earned Badges ({badges.length})
              </h2>
              {badges.length === 0 ? (
                <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">
                  No badges earned yet.
                </p>
              ) : (
                <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {badges.map((ub) =>
                    ub.badges ? (
                      <BadgeCard
                        key={ub.id}
                        badge={ub.badges}
                        earned
                        awardedAt={ub.awarded_at}
                      />
                    ) : null
                  )}
                </div>
              )}
            </section>

            <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#111827]">
              <h2 className="flex items-center gap-2 text-base font-semibold text-slate-900 dark:text-white">
                <FolderGit2 className="h-4 w-4 text-orange-500" />
                Approved Projects ({approvedProjects.length})
              </h2>
              {approvedProjects.length === 0 ? (
                <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">
                  No approved showcase projects yet.
                </p>
              ) : (
                <div className="mt-4 space-y-3">
                  {approvedProjects.map((proj) => {
                    const safeUrl = sanitizeExternalUrl(proj.demo_url || proj.submission_url);
                    return (
                      <div
                        key={proj.id}
                        className="flex items-center justify-between rounded-lg border border-slate-200 p-3.5 dark:border-slate-800"
                      >
                        <div>
                          <p className="text-sm font-semibold text-slate-900 dark:text-white">
                            {proj.projects?.title}
                          </p>
                          <p className="text-xs text-slate-500 tabular-nums">
                            Score: {proj.score}/100
                          </p>
                        </div>
                        {safeUrl && (
                          <a
                            href={safeUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-xs font-semibold text-orange-600 hover:underline dark:text-orange-400"
                          >
                            View
                          </a>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          </div>

          <div className="space-y-6 lg:col-span-5">
            <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#111827]">
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">Skills</h2>
              <p className="mt-3 text-sm text-slate-600 dark:text-slate-300">
                {profile.skills && profile.skills.length > 0
                  ? profile.skills.join(' · ')
                  : 'HTML · CSS · JavaScript'}
              </p>
            </section>

            <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#111827]">
              <h2 className="flex items-center gap-2 text-base font-semibold text-slate-900 dark:text-white">
                <BookOpen className="h-4 w-4 text-orange-500" />
                Completed Courses ({enrollments.length})
              </h2>
              {enrollments.length === 0 ? (
                <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">
                  Courses completed at 100% will appear here.
                </p>
              ) : (
                <ul className="mt-3 space-y-2.5">
                  {enrollments.map((en) => (
                    <li key={en.id} className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300">
                      <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" />
                      <span>{en.course?.title}</span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        </div>
      </div>
    </PublicLayout>
  );
}
