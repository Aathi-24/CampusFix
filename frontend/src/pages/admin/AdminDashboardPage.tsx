import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  Archive,
  CheckCircle2,
  ClipboardList,
  Clock,
  FolderOpen,
  UserCheck,
  ArrowRight,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { dashboardService } from '../../services/dashboard.service';
import { KpiCard } from '../../components/dashboard/KpiCard';
import { ErrorState, LoadingSkeleton } from '../../components/common/States';
import { PriorityBadge, StatusBadge } from '../../components/common/Badges';
import { formatDate, getApiErrorMessage } from '../../utils/formatters';

const STATUS_COLORS = ['#2563EB', '#8B5CF6', '#D97706', '#16A34A', '#64748B', '#EA580C'];

export function AdminDashboardPage() {
  const summaryQuery = useQuery({
    queryKey: ['dashboard', 'summary'],
    queryFn: () => dashboardService.getSummary(),
  });

  const analyticsQuery = useQuery({
    queryKey: ['dashboard', 'analytics'],
    queryFn: () => dashboardService.getAnalytics(),
  });

  const workloadQuery = useQuery({
    queryKey: ['dashboard', 'staff-workload'],
    queryFn: () => dashboardService.getStaffWorkload(),
  });

  if (summaryQuery.isLoading || analyticsQuery.isLoading) {
    return <LoadingSkeleton rows={6} />;
  }

  if (summaryQuery.isError) {
    return (
      <ErrorState
        message={getApiErrorMessage(summaryQuery.error)}
        onRetry={() => summaryQuery.refetch()}
      />
    );
  }

  const kpis = summaryQuery.data?.kpis || {};
  const recent = summaryQuery.data?.recentComplaints || [];
  const recentlyResolved = summaryQuery.data?.recentlyResolved || [];
  const statusDist = analyticsQuery.data?.statusDistribution || [];
  const categoryDist = analyticsQuery.data?.categoryDistribution || [];
  const staffWorkload = workloadQuery.data || [];

  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        <KpiCard title="Total" value={kpis.total ?? 0} icon={ClipboardList} accent="blue" />
        <KpiCard title="Open" value={kpis.open ?? 0} icon={FolderOpen} accent="blue" />
        <KpiCard title="Assigned" value={kpis.assigned ?? 0} icon={UserCheck} accent="purple" />
        <KpiCard title="In Progress" value={kpis.inProgress ?? 0} icon={Clock} accent="amber" />
        <KpiCard title="Resolved" value={kpis.resolved ?? 0} icon={CheckCircle2} accent="green" />
        <KpiCard title="Closed" value={kpis.closed ?? 0} icon={Archive} accent="slate" />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-[#E2E8F0] rounded-lg p-5 shadow-sm">
          <h3 className="text-base font-semibold text-[#0F172A] mb-4">
            Complaint Status Distribution
          </h3>
          {statusDist.length === 0 ? (
            <p className="text-sm text-[#64748B] py-12 text-center">No complaint data yet.</p>
          ) : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={statusDist}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    outerRadius={85}
                    label
                  >
                    {statusDist.map((_, idx) => (
                      <Cell key={idx} fill={STATUS_COLORS[idx % STATUS_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="bg-white border border-[#E2E8F0] rounded-lg p-5 shadow-sm">
          <h3 className="text-base font-semibold text-[#0F172A] mb-4">Complaints by Category</h3>
          {categoryDist.length === 0 ? (
            <p className="text-sm text-[#64748B] py-12 text-center">No category data yet.</p>
          ) : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={categoryDist} margin={{ top: 10, right: 16, left: 0, bottom: 24 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis
                    dataKey="name"
                    tick={{ fontSize: 11, fill: '#64748B' }}
                    interval={0}
                    angle={-15}
                    textAnchor="end"
                  />
                  <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#64748B' }} />
                  <Tooltip />
                  <Bar dataKey="count" fill="#2563EB" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      {/* Recent & Recently Resolved */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-[#E2E8F0] rounded-lg p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-base font-semibold text-[#0F172A]">Recent Complaints</h3>
            <Link
              to="/complaints"
              className="inline-flex items-center gap-1 text-sm font-medium text-[#2563EB] hover:underline"
            >
              Manage all <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          {recent.length === 0 ? (
            <p className="text-sm text-[#64748B]">No complaints submitted yet.</p>
          ) : (
            <div className="divide-y divide-[#E2E8F0]">
              {recent.map((c) => (
                <Link
                  key={c._id}
                  to={`/complaints/${c._id}`}
                  className="py-3 flex items-center justify-between gap-3 hover:bg-slate-50 -mx-2 px-2 rounded"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-mono font-semibold text-[#2563EB]">
                        {c.complaintId}
                      </span>
                      <span className="text-xs text-[#64748B]">{formatDate(c.createdAt)}</span>
                    </div>
                    <p className="text-sm font-medium text-[#0F172A] truncate">{c.title}</p>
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
          <h3 className="text-base font-semibold text-[#0F172A] mb-4">Recently Resolved</h3>
          {recentlyResolved.length === 0 ? (
            <p className="text-sm text-[#64748B]">No resolved complaints yet.</p>
          ) : (
            <div className="divide-y divide-[#E2E8F0]">
              {recentlyResolved.map((c) => (
                <Link
                  key={c._id}
                  to={`/complaints/${c._id}`}
                  className="py-3 flex items-center justify-between gap-3 hover:bg-slate-50 -mx-2 px-2 rounded"
                >
                  <div className="min-w-0">
                    <span className="text-xs font-mono font-semibold text-[#2563EB]">
                      {c.complaintId}
                    </span>
                    <p className="text-sm font-medium text-[#0F172A] truncate">{c.title}</p>
                    <p className="text-xs text-[#64748B]">
                      Staff: {c.assignedTo?.name || 'Unassigned'}
                    </p>
                  </div>
                  <StatusBadge status={c.status} />
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Staff Workload Overview */}
      <div className="bg-white border border-[#E2E8F0] rounded-lg p-5 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-base font-semibold text-[#0F172A]">Staff Workload Overview</h3>
          <Link
            to="/admin/staff"
            className="text-sm font-medium text-[#2563EB] hover:underline"
          >
            Manage Staff
          </Link>
        </div>
        {staffWorkload.length === 0 ? (
          <p className="text-sm text-[#64748B]">No maintenance staff accounts found.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead>
                <tr className="border-b border-[#E2E8F0] text-[#64748B]">
                  <th className="py-2.5 pr-4 font-medium">Staff Member</th>
                  <th className="py-2.5 px-4 font-medium">Department</th>
                  <th className="py-2.5 px-4 font-medium">Assigned</th>
                  <th className="py-2.5 px-4 font-medium">In Progress</th>
                  <th className="py-2.5 px-4 font-medium">Resolved</th>
                  <th className="py-2.5 pl-4 font-medium">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {staffWorkload.map((s) => (
                  <tr key={s._id}>
                    <td className="py-3 pr-4 font-medium text-[#0F172A]">
                      {s.name}
                      {!s.isActive && (
                        <span className="ml-2 text-xs text-[#DC2626]">(Inactive)</span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-[#64748B]">{s.department}</td>
                    <td className="py-3 px-4">{s.assigned}</td>
                    <td className="py-3 px-4">{s.inProgress}</td>
                    <td className="py-3 px-4 text-[#16A34A] font-medium">{s.resolved}</td>
                    <td className="py-3 pl-4 font-semibold">{s.total}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
