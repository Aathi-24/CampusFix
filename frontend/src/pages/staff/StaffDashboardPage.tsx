import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowRight, CheckCircle2, ClipboardList, Clock, Wrench } from 'lucide-react';
import { dashboardService } from '../../services/dashboard.service';
import { KpiCard } from '../../components/dashboard/KpiCard';
import { EmptyState, ErrorState, LoadingSkeleton } from '../../components/common/States';
import { PriorityBadge, StatusBadge } from '../../components/common/Badges';
import { formatDate, getApiErrorMessage } from '../../utils/formatters';

export function StaffDashboardPage() {
  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['dashboard', 'summary'],
    queryFn: () => dashboardService.getSummary(),
  });

  if (isLoading) return <LoadingSkeleton rows={5} />;
  if (isError) {
    return <ErrorState message={getApiErrorMessage(error)} onRetry={() => refetch()} />;
  }

  const kpis = data?.kpis || {};
  const recent = data?.recentComplaints || [];
  const priorities = data?.priorityBreakdown || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white border border-[#E2E8F0] rounded-lg p-5 shadow-sm">
        <div>
          <h2 className="text-lg font-semibold text-[#0F172A]">Maintenance Staff Dashboard</h2>
          <p className="text-sm text-[#64748B]">
            Review assigned campus complaints and update resolution progress.
          </p>
        </div>
        <Link
          to="/complaints"
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-md bg-[#2563EB] text-white text-sm font-medium hover:bg-blue-700 transition-colors shrink-0"
        >
          Open Assigned Queue
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard title="Total Assigned" value={kpis.total ?? 0} icon={ClipboardList} accent="blue" />
        <KpiCard
          title="Pending Start"
          value={kpis.pendingAssignments ?? 0}
          icon={Wrench}
          accent="purple"
        />
        <KpiCard title="In Progress" value={kpis.inProgress ?? 0} icon={Clock} accent="amber" />
        <KpiCard title="Resolved" value={kpis.resolved ?? 0} icon={CheckCircle2} accent="green" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white border border-[#E2E8F0] rounded-lg p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-base font-semibold text-[#0F172A]">Recently Assigned</h3>
            <Link
              to="/complaints"
              className="inline-flex items-center gap-1 text-sm font-medium text-[#2563EB] hover:underline"
            >
              View queue <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          {recent.length === 0 ? (
            <EmptyState
              title="No assigned complaints"
              description="You currently have no complaints assigned to you."
            />
          ) : (
            <div className="divide-y divide-[#E2E8F0]">
              {recent.map((c) => (
                <Link
                  key={c._id}
                  to={`/complaints/${c._id}`}
                  className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 hover:bg-slate-50 -mx-2 px-2 rounded transition-colors"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-mono font-semibold text-[#2563EB]">
                        {c.complaintId}
                      </span>
                      <span className="text-xs text-[#64748B]">{formatDate(c.updatedAt)}</span>
                    </div>
                    <p className="text-sm font-medium text-[#0F172A] truncate mt-0.5">{c.title}</p>
                    <p className="text-xs text-[#64748B]">
                      {c.location} {c.room ? `• ${c.room}` : ''}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <PriorityBadge priority={c.priority} />
                    <StatusBadge status={c.status} />
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white border border-[#E2E8F0] rounded-lg p-5 shadow-sm">
          <h3 className="text-base font-semibold text-[#0F172A] mb-4">Priority Breakdown</h3>
          {priorities.length === 0 ? (
            <p className="text-sm text-[#64748B]">No priority data yet.</p>
          ) : (
            <div className="space-y-3">
              {priorities.map((p) => (
                <div
                  key={p.priority}
                  className="flex items-center justify-between py-2 border-b border-[#E2E8F0] last:border-0"
                >
                  <PriorityBadge priority={p.priority as 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT'} />
                  <span className="text-sm font-semibold text-[#0F172A]">{p.count}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
