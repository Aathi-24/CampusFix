import { useQuery } from '@tanstack/react-query';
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
import { Users, Wrench } from 'lucide-react';
import { dashboardService } from '../../services/dashboard.service';
import { KpiCard } from '../../components/dashboard/KpiCard';
import { ErrorState, LoadingSkeleton } from '../../components/common/States';
import { getApiErrorMessage } from '../../utils/formatters';

const COLORS = ['#2563EB', '#0EA5E9', '#8B5CF6', '#D97706', '#16A34A', '#DC2626'];

export function AnalyticsPage() {
  const analyticsQuery = useQuery({
    queryKey: ['dashboard', 'analytics'],
    queryFn: () => dashboardService.getAnalytics(),
  });

  const workloadQuery = useQuery({
    queryKey: ['dashboard', 'staff-workload'],
    queryFn: () => dashboardService.getStaffWorkload(),
  });

  if (analyticsQuery.isLoading || workloadQuery.isLoading) {
    return <LoadingSkeleton rows={5} />;
  }

  if (analyticsQuery.isError) {
    return (
      <ErrorState
        message={getApiErrorMessage(analyticsQuery.error)}
        onRetry={() => analyticsQuery.refetch()}
      />
    );
  }

  const data = analyticsQuery.data!;
  const staff = workloadQuery.data || [];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <KpiCard
          title="Registered Students"
          value={data.totals.students}
          icon={Users}
          accent="blue"
        />
        <KpiCard
          title="Active Maintenance Staff"
          value={data.totals.activeStaff}
          icon={Wrench}
          accent="green"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-[#E2E8F0] rounded-lg p-5 shadow-sm">
          <h3 className="text-base font-semibold text-[#0F172A] mb-4">Status Breakdown</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={data.statusDistribution}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  outerRadius={85}
                  label
                >
                  {data.statusDistribution.map((_, i) => (
                    <Cell key={i} fill={COLORS[i % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white border border-[#E2E8F0] rounded-lg p-5 shadow-sm">
          <h3 className="text-base font-semibold text-[#0F172A] mb-4">Priority Distribution</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.priorityDistribution}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#64748B' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#64748B' }} />
                <Tooltip />
                <Bar dataKey="count" fill="#0EA5E9" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="bg-white border border-[#E2E8F0] rounded-lg p-5 shadow-sm">
        <h3 className="text-base font-semibold text-[#0F172A] mb-4">Category Volume</h3>
        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={data.categoryDistribution}
              margin={{ top: 10, right: 16, left: 0, bottom: 28 }}
            >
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
      </div>

      <div className="bg-white border border-[#E2E8F0] rounded-lg p-5 shadow-sm">
        <h3 className="text-base font-semibold text-[#0F172A] mb-4">Staff Resolution Performance</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="border-b border-[#E2E8F0] text-[#64748B]">
              <tr>
                <th className="py-2.5 pr-4 font-medium">Staff</th>
                <th className="py-2.5 px-4 font-medium">Department</th>
                <th className="py-2.5 px-4 font-medium">Assigned</th>
                <th className="py-2.5 px-4 font-medium">In Progress</th>
                <th className="py-2.5 px-4 font-medium">Resolved</th>
                <th className="py-2.5 pl-4 font-medium">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {staff.map((s) => (
                <tr key={s._id}>
                  <td className="py-3 pr-4 font-medium text-[#0F172A]">{s.name}</td>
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
      </div>
    </div>
  );
}
