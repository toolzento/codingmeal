import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { toast } from 'sonner';
import { CheckCheck } from 'lucide-react';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { NotificationItem } from '../../components/common/NotificationItem';
import { SkeletonLoader } from '../../components/common/SkeletonLoader';
import { EmptyState } from '../../components/common/EmptyState';
import { useAuth } from '../../hooks/useAuth';
import {
  fetchNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from '../../services/api';

export default function NotificationsPage() {
  const { user } = useAuth();
  const [filter, setFilter] = useState<'all' | 'unread'>('all');

  const { data: notifications = [], isLoading, refetch } = useQuery({
    queryKey: ['notifications', user?.id],
    queryFn: () => fetchNotifications(user!.id),
    enabled: Boolean(user?.id),
  });

  const visible = notifications.filter((n) => (filter === 'unread' ? !n.read : true));

  const handleMarkAll = async () => {
    if (!user) return;
    await markAllNotificationsRead(user.id);
    await refetch();
    toast.success('All notifications marked as read');
  };

  return (
    <DashboardLayout title="Notifications">
      <div className="mx-auto max-w-4xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-900">
            {(['all', 'unread'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setFilter(tab)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium capitalize ${
                  filter === tab
                    ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-white'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={handleMarkAll}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
          >
            <CheckCheck className="h-4 w-4 text-orange-500" />
            Mark All as Read
          </button>
        </div>

        {isLoading ? (
          <SkeletonLoader rows={4} />
        ) : visible.length === 0 ? (
          <EmptyState
            title="You are all caught up"
            description="Notifications for completed lessons, badges, events, and reviews appear here."
          />
        ) : (
          <div className="space-y-3">
            {visible.map((item) => (
              <NotificationItem
                key={item.id}
                item={item}
                onMarkRead={async (id) => {
                  await markNotificationRead(id);
                  refetch();
                }}
              />
            ))}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
