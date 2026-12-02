import { Award, Crown, FileCode2, Flame, Footprints, Hammer, Palette, Terminal, Trophy } from 'lucide-react';
import type { Badge } from '../../types/database';

const ICON_MAP: Record<string, React.ComponentType<{ className?: string }>> = {
  Award,
  Crown,
  FileCode2,
  Flame,
  Footprints,
  Hammer,
  Palette,
  Terminal,
  Trophy,
};

interface BadgeCardProps {
  badge: Badge;
  earned?: boolean;
  awardedAt?: string;
}

export function BadgeCard({ badge, earned = false, awardedAt }: BadgeCardProps) {
  const Icon = ICON_MAP[badge.icon] || Award;

  return (
    <div
      className={`flex items-start gap-3.5 rounded-xl border p-4 transition-colors ${
        earned
          ? 'border-orange-200 bg-orange-50/40 dark:border-orange-900/40 dark:bg-orange-950/10'
          : 'border-slate-200 bg-slate-50/50 opacity-60 dark:border-slate-800 dark:bg-slate-900/40'
      }`}
    >
      <div
        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${
          earned
            ? 'border-orange-200 bg-white text-orange-500 dark:border-orange-800/60 dark:bg-slate-900 dark:text-orange-400'
            : 'border-slate-200 bg-white text-slate-400 dark:border-slate-700 dark:bg-slate-800'
        }`}
      >
        <Icon className="h-5 w-5" />
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-2">
          <h4 className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
            {badge.name}
          </h4>
          <span className="text-xs font-medium text-orange-600 tabular-nums dark:text-orange-400 whitespace-nowrap shrink-0">
            +{badge.xp_bonus} XP
          </span>
        </div>
        <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
          {badge.description}
        </p>
        {earned && awardedAt && (
          <p className="mt-1.5 text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
            Unlocked {new Date(awardedAt).toLocaleDateString()}
          </p>
        )}
      </div>
    </div>
  );
}
