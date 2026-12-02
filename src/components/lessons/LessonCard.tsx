import { Link } from 'react-router-dom';
import { CheckCircle2, Circle, Lock, PlayCircle } from 'lucide-react';
import type { Lesson } from '../../types/database';

interface LessonCardProps {
  courseSlug: string;
  lesson: Lesson;
  index: number;
  completed?: boolean;
  locked?: boolean;
  score?: number;
}

export function LessonCard({
  courseSlug,
  lesson,
  index,
  completed = false,
  locked = false,
  score,
}: LessonCardProps) {
  const content = (
    <div
      className={`flex items-center justify-between gap-4 rounded-xl border px-4 py-3.5 transition-colors ${
        locked
          ? 'border-slate-200/70 bg-slate-50/70 opacity-65 dark:border-slate-800/60 dark:bg-slate-900/40'
          : 'border-slate-200 bg-white hover:border-orange-300 dark:border-slate-800 dark:bg-[#111827] dark:hover:border-orange-500/50'
      }`}
    >
      <div className="flex min-w-0 items-center gap-3.5">
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-700 tabular-nums dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
          {String(index + 1).padStart(2, '0')}
        </div>
        <div className="min-w-0">
          <h4 className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
            {lesson.title}
          </h4>
          <div className="mt-0.5 flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <span className="capitalize">{lesson.game_type}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{lesson.points} XP</span>
            {completed && typeof score === 'number' && (
              <>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums text-emerald-600 dark:text-emerald-400">
                  Best score: {score}%
                </span>
              </>
            )}
          </div>
        </div>
      </div>

      <div className="shrink-0">
        {locked ? (
          <Lock className="h-4 w-4 text-slate-400" aria-label="Locked lesson" />
        ) : completed ? (
          <CheckCircle2 className="h-5 w-5 text-emerald-600 dark:text-emerald-400" aria-label="Completed" />
        ) : (
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-orange-600 dark:text-orange-400">
            <PlayCircle className="h-4 w-4" />
            Open
          </span>
        )}
      </div>
    </div>
  );

  if (locked) {
    return <div>{content}</div>;
  }

  return (
    <Link to={`/learn/${courseSlug}/${lesson.slug}`} className="block focus:outline-none">
      {content}
    </Link>
  );
}
