import { Award, Bell, BookOpen, Calendar, Check, MessageSquare, Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { NotificationItemData } from '../../types/database';
import { formatRelativeDate } from '../../utils/gamification';

interface NotificationItemProps {
  item: NotificationItemData;
  onMarkRead: (id: string) => void;
}

export function NotificationItem({ item, onMarkRead }: NotificationItemProps) {
  const iconMap: Record<string, React.ReactNode> = {
    badge: <Award className="h-4 w-4 text-orange-500" />,
    course: <BookOpen className="h-4 w-4 text-sky-500" />,
    event: <Calendar className="h-4 w-4 text-emerald-500" />,
    feedback: <MessageSquare className="h-4 w-4 text-amber-500" />,
    xp: <Sparkles className="h-4 w-4 text-orange-500" />,
  };

  return (
    <div
      className={`flex items-start justify-between gap-4 rounded-xl border p-4 transition-colors ${
        item.read
          ? 'border-slate-200 bg-white dark:border-slate-800 dark:bg-[#111827]'
          : 'border-orange-200 bg-orange-50/40 dark:border-orange-900/50 dark:bg-orange-950/15'
      }`}
    >
      <div className="flex min-w-0 items-start gap-3">
        <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-800">
          {iconMap[item.type] || <Bell className="h-4 w-4 text-slate-500" />}
        </div>
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              {item.title}
            </h4>
            {!item.read && (
              <span className="text-[11px] font-semibold text-orange-600 dark:text-orange-400">
                New
              </span>
            )}
          </div>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">{item.message}</p>
          <div className="mt-2 flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
            <span>{formatRelativeDate(item.created_at)}</span>
            {item.link && (
              <>
                <span aria-hidden="true">·</span>
                <Link
                  to={item.link}
                  onClick={() => !item.read && onMarkRead(item.id)}
                  className="font-medium text-orange-600 hover:underline dark:text-orange-400"
                >
                  Open
                </Link>
              </>
            )}
          </div>
        </div>
      </div>

      {!item.read && (
        <button
          type="button"
          onClick={() => onMarkRead(item.id)}
          title="Mark as read"
          aria-label="Mark notification as read"
          className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 shrink-0"
        >
          <Check className="h-3.5 w-3.5" />
        </button>
      )}
    </div>
  );
}
