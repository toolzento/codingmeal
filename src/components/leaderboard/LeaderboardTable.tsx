import { Link } from 'react-router-dom';
import { Flame, Medal } from 'lucide-react';
import type { LeaderboardEntry } from '../../types/database';
import { getLevelFromXp } from '../../utils/gamification';

interface LeaderboardTableProps {
  entries: LeaderboardEntry[];
  currentUserId?: string;
}

export function LeaderboardTable({ entries, currentUserId }: LeaderboardTableProps) {
  return (
    <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#111827]">
      <table className="w-full text-left text-sm">
        <thead>
          <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold text-slate-600 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-400">
            <th className="px-4 py-3 w-16">Rank</th>
            <th className="px-4 py-3">Learner</th>
            <th className="px-4 py-3">Tier</th>
            <th className="px-4 py-3 text-right">Streak</th>
            <th className="px-4 py-3 text-right">Badges</th>
            <th className="px-4 py-3 text-right">XP</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
          {entries.map((row) => {
            const isSelf = currentUserId === row.user_id;
            const tier = getLevelFromXp(Number(row.xp));
            return (
              <tr
                key={row.user_id}
                className={`transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/40 ${
                  isSelf ? 'bg-orange-50/50 dark:bg-orange-950/20' : ''
                }`}
              >
                <td className="px-4 py-3 font-mono font-semibold tabular-nums text-slate-700 dark:text-slate-300">
                  #{row.rank}
                </td>
                <td className="px-4 py-3">
                  <Link
                    to={`/profile/${row.username}`}
                    className="flex items-center gap-3 hover:text-orange-600 dark:hover:text-orange-400"
                  >
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-full bg-slate-200 text-xs font-bold text-slate-700 dark:bg-slate-700 dark:text-slate-200">
                      {row.avatar_url ? (
                        <img
                          src={row.avatar_url}
                          alt={row.username}
                          className="h-full w-full object-cover"
                          referrerPolicy="no-referrer"
                        />
                      ) : (
                        (row.name || row.username).slice(0, 2).toUpperCase()
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="truncate font-semibold text-slate-900 dark:text-slate-100">
                        {row.name || row.username}
                        {isSelf && (
                          <span className="ml-2 text-xs font-medium text-orange-600 dark:text-orange-400">
                            (You)
                          </span>
                        )}
                      </div>
                      <div className="truncate text-xs text-slate-500 dark:text-slate-400">
                        @{row.username}
                      </div>
                    </div>
                  </Link>
                </td>
                <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                  Lv.{row.level} · {tier.title}
                </td>
                <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-700 dark:text-slate-300">
                  <span className="inline-flex items-center gap-1">
                    <Flame className="h-3.5 w-3.5 text-orange-500" />
                    {row.streak}d
                  </span>
                </td>
                <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-700 dark:text-slate-300">
                  <span className="inline-flex items-center gap-1">
                    <Medal className="h-3.5 w-3.5 text-slate-400" />
                    {row.badge_count}
                  </span>
                </td>
                <td className="px-4 py-3 text-right font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                  {Number(row.xp).toLocaleString()} XP
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
