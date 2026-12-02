import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Trophy } from 'lucide-react';
import { PublicLayout } from '../../components/layout/PublicLayout';
import { Breadcrumbs } from '../../components/common/Breadcrumbs';
import { LeaderboardTable } from '../../components/leaderboard/LeaderboardTable';
import { SkeletonLoader } from '../../components/common/SkeletonLoader';
import { EmptyState } from '../../components/common/EmptyState';
import { useAuth } from '../../hooks/useAuth';
import { fetchLeaderboard } from '../../services/api';
import { supabase } from '../../lib/supabase';

export default function LeaderboardPage() {
  const { user, profile, refreshProfile } = useAuth();
  const queryClient = useQueryClient();
  const [period, setPeriod] = useState<'weekly' | 'monthly' | 'all_time'>('weekly');

  const { data: entries = [], isLoading } = useQuery({
    queryKey: ['leaderboard', period],
    queryFn: () => fetchLeaderboard(period, 50),
  });

  const optInMutation = useMutation({
    mutationFn: async (nextOptIn: boolean) => {
      const { error } = await supabase
        .from('profiles')
        .update({ leaderboard_opt_in: nextOptIn })
        .eq('id', user!.id);
      if (error) throw error;
      return nextOptIn;
    },
    onSuccess: async (nextOptIn) => {
      await refreshProfile();
      queryClient.invalidateQueries({ queryKey: ['leaderboard'] });
      toast.success(
        nextOptIn
          ? 'You are now enrolled in CODINGMEAL rankings.'
          : 'You have opted out of public rankings.'
      );
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const topThree = entries.slice(0, 3);

  return (
    <PublicLayout>
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        <Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: 'Leaderboard' }]} />

        <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-6 md:flex-row md:items-end dark:border-slate-800">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
              CODINGMEAL Leaderboard
            </h1>
            <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
              Voluntary rankings based on verified lessons, quizzes, projects, and daily consistency.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {profile && (
              <button
                type="button"
                disabled={optInMutation.isPending}
                onClick={() => optInMutation.mutate(!profile.leaderboard_opt_in)}
                className="rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
              >
                {profile.leaderboard_opt_in ? 'Opt Out of Rankings' : 'Enroll in Rankings'}
              </button>
            )}

            <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-900">
              {[
                { key: 'weekly', label: 'Weekly' },
                { key: 'monthly', label: 'Monthly' },
                { key: 'all_time', label: 'All-time' },
              ].map((t) => (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => setPeriod(t.key as 'weekly' | 'monthly' | 'all_time')}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    period === t.key
                      ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-white'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Top 3 Highlight Cards */}
        {topThree.length > 0 && (
          <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-3">
            {topThree.map((entry, idx) => (
              <Link
                key={entry.user_id}
                to={`/profile/${entry.username}`}
                className={`flex items-center justify-between rounded-xl border p-5 transition-colors ${
                  idx === 0
                    ? 'border-orange-300 bg-orange-50/40 dark:border-orange-800/60 dark:bg-orange-950/15'
                    : 'border-slate-200 bg-white dark:border-slate-800 dark:bg-[#111827]'
                }`}
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white font-mono text-base font-bold text-orange-600 dark:border-slate-700 dark:bg-slate-900 dark:text-orange-400">
                    #{entry.rank}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-slate-900 dark:text-white">
                      {entry.name || entry.username}
                    </p>
                    <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                      @{entry.username} · Lv.{entry.level}
                    </p>
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <Trophy
                    className={`ml-auto h-4 w-4 ${
                      idx === 0 ? 'text-orange-500' : 'text-slate-400'
                    }`}
                  />
                  <p className="mt-1 font-mono text-sm font-bold text-slate-900 tabular-nums dark:text-white">
                    {Number(entry.xp).toLocaleString()} XP
                  </p>
                </div>
              </Link>
            ))}
          </div>
        )}

        <div className="mt-8">
          {isLoading ? (
            <SkeletonLoader rows={6} />
          ) : entries.length === 0 ? (
            <EmptyState
              title="No ranked learners yet"
              description="Complete lessons or opt in to rankings to claim the top spot."
            />
          ) : (
            <LeaderboardTable entries={entries} currentUserId={user?.id} />
          )}
        </div>
      </div>
    </PublicLayout>
  );
}
