import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  CheckCircle2,
  ClipboardList,
  Clock,
  FilePlus2,
  FolderOpen,
  ArrowRight,
} from 'lucide-react';
import { dashboardService } from '../../services/dashboard.service';
import { KpiCard } from '../../components/dashboard/KpiCard';
import { EmptyState, ErrorState, LoadingSkeleton } from '../../components/common/States';
import { PriorityBadge, StatusBadge } from '../../components/common/Badges';
import { formatDate, getApiErrorMessage } from '../../utils/formatters';

export function StudentDashboardPage() {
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
  const breakdown = data?.statusBreakdown || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white border border-[#E2E8F0] rounded-lg p-5 shadow-sm">
        <div>
          <h2 className="text-lg font-semibold text-[#0F172A]">Student Dashboard</h2>
          <p className="text-sm text-[#64748B]">
            Track your reported campus issues and submit new maintenance requests.
          </p>
        </div>
        <Link
          to="/complaints/new"
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-md bg-[#2563EB] text-white text-sm font-medium hover:bg-blue-700 transition-colors shrink-0"
        >
          <FilePlus2 className="h-4 w-4" />
          Submit New Complaint
        </Link>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard
          title="Total Submitted"
          value={kpis.total ?? 0}
          icon={ClipboardList}
          accent="blue"
        />
        <KpiCard title="Open / Assigned" value={kpis.open ?? 0} icon={FolderOpen} accent="purple" />
        <KpiCard
          title="In Progress"
          value={kpis.inProgress ?? 0}
          icon={Clock}
          accent="amber"
        />
        <KpiCard
          title="Resolved & Closed"
          value={kpis.resolved ?? 0}
          icon={CheckCircle2}
          accent="green"
          subtitle={
            kpis.pendingConfirmation
              ? `${kpis.pendingConfirmation} awaiting your confirmation`
              : undefined
          }
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white border border-[#E2E8F0] rounded-lg p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-base font-semibold text-[#0F172A]">Recently Submitted</h3>
            <Link
              to="/complaints"
              className="inline-flex items-center gap-1 text-sm font-medium text-[#2563EB] hover:underline"
            >
              View all <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          {recent.length === 0 ? (
            <EmptyState
              title="No complaints yet"
              description="You haven't submitted any campus complaints yet."
              action={
                <Link
                  to="/complaints/new"
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-[#2563EB] text-white text-sm font-medium hover:bg-blue-700"
                >
                  <FilePlus2 className="h-4 w-4" />
                  Submit First Complaint
                </Link>
              }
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
                      <span className="text-xs text-[#64748B]">{formatDate(c.createdAt)}</span>
                    </div>
                    <p className="text-sm font-medium text-[#0F172A] truncate mt-0.5">{c.title}</p>
                    <p className="text-xs text-[#64748B]">{c.category}</p>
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
          <h3 className="text-base font-semibold text-[#0F172A] mb-4">Status Overview</h3>
          <div className="space-y-3">
            {breakdown.map((item) => (
              <div
                key={item.status}
                className="flex items-center justify-between py-2 border-b border-[#E2E8F0] last:border-0"
              >
                <span className="text-sm text-[#64748B]">{item.status.replace('_', ' ')}</span>
                <span className="text-sm font-semibold text-[#0F172A]">{item.count}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
