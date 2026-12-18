import { api } from './api';
import { ApiResponse, Complaint } from '../types';

export interface DashboardSummary {
  role: 'STUDENT' | 'STAFF' | 'ADMIN';
  kpis: Record<string, number>;
  statusBreakdown?: Array<{ status: string; count: number }>;
  priorityBreakdown?: Array<{ priority: string; count: number }>;
  recentComplaints: Complaint[];
  recentlyResolved?: Complaint[];
}

export interface AnalyticsData {
  statusDistribution: Array<{ name: string; value: number }>;
  categoryDistribution: Array<{ name: string; count: number }>;
  priorityDistribution: Array<{ name: string; count: number }>;
  totals: {
    students: number;
    activeStaff: number;
  };
}

export interface StaffWorkloadItem {
  _id: string;
  name: string;
  email: string;
  department: string;
  isActive: boolean;
  total: number;
  assigned: number;
  inProgress: number;
  resolved: number;
}

export const dashboardService = {
  async getSummary() {
    const { data } = await api.get<ApiResponse<DashboardSummary>>('/dashboard/summary');
    return data.data;
  },

  async getAnalytics() {
    const { data } = await api.get<ApiResponse<AnalyticsData>>('/dashboard/analytics');
    return data.data;
  },

  async getStaffWorkload() {
    const { data } = await api.get<ApiResponse<{ staff: StaffWorkloadItem[] }>>(
      '/dashboard/staff-workload'
    );
    return data.data.staff;
  },
};
