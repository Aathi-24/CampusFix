import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Bell, CheckCheck } from 'lucide-react';
import { notificationService } from '../../services/notification.service';
import { EmptyState, ErrorState, LoadingSkeleton } from '../../components/common/States';
import { Pagination } from '../../components/common/Pagination';
import { useToast } from '../../context/ToastContext';
import { formatDateTime, getApiErrorMessage } from '../../utils/formatters';

export function NotificationsPage() {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['notifications', 'page', page],
    queryFn: () => notificationService.list(page, 15),
  });

  const markReadMutation = useMutation({
    mutationFn: (id: string) => notificationService.markAsRead(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['notifications'] }),
  });

  const markAllMutation = useMutation({
    mutationFn: () => notificationService.markAllAsRead(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
      showToast('All notifications marked as read.', 'success');
    },
    onError: (err) => showToast(getApiErrorMessage(err), 'error'),
  });

  if (isLoading) return <LoadingSkeleton rows={5} />;
  if (isError) return <ErrorState message={getApiErrorMessage(error)} onRetry={() => refetch()} />;

  const notifications = data?.notifications || [];
  const unreadCount = data?.unreadCount || 0;
  const pagination = data?.pagination;

  return (
    <div className="max-w-4xl mx-auto space-y-5">
      <div className="bg-white border border-[#E2E8F0] rounded-lg p-5 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-lg bg-blue-50 text-[#2563EB] flex items-center justify-center">
            <Bell className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-[#0F172A]">Notifications</h2>
            <p className="text-sm text-[#64748B]">
              {unreadCount} unread notification{unreadCount === 1 ? '' : 's'}
            </p>
          </div>
        </div>

        {unreadCount > 0 && (
          <button
            type="button"
            disabled={markAllMutation.isPending}
            onClick={() => markAllMutation.mutate()}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-md border border-[#E2E8F0] bg-white text-sm font-medium text-[#0F172A] hover:bg-slate-50"
          >
            <CheckCheck className="h-4 w-4 text-[#2563EB]" />
            Mark all as read
          </button>
        )}
      </div>

      {notifications.length === 0 ? (
        <EmptyState
          title="No notifications"
          description="You will receive updates here when complaints are submitted, assigned, or updated."
        />
      ) : (
        <div className="bg-white border border-[#E2E8F0] rounded-lg divide-y divide-[#E2E8F0] shadow-sm">
          {notifications.map((n) => (
            <div
              key={n._id}
              onClick={() => {
                if (!n.isRead) markReadMutation.mutate(n._id);
                if (n.relatedComplaint?._id) {
                  navigate(`/complaints/${n.relatedComplaint._id}`);
                }
              }}
              className={`p-4 cursor-pointer hover:bg-slate-50 transition-colors flex items-start justify-between gap-4 ${
                !n.isRead ? 'bg-blue-50/40' : ''
              }`}
            >
              <div>
                <div className="flex items-center gap-2">
                  {!n.isRead && <span className="h-2 w-2 rounded-full bg-[#2563EB]" />}
                  <p className="text-sm font-semibold text-[#0F172A]">{n.title}</p>
                </div>
                <p className="text-sm text-[#64748B] mt-1">{n.message}</p>
                <p className="text-xs text-[#64748B] mt-1.5">{formatDateTime(n.createdAt)}</p>
              </div>

              {!n.isRead && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    markReadMutation.mutate(n._id);
                  }}
                  className="text-xs font-medium text-[#2563EB] hover:underline shrink-0"
                >
                  Mark read
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      {pagination && <Pagination pagination={pagination} onPageChange={setPage} />}
    </div>
  );
}
