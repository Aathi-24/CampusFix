import { createBrowserRouter, Navigate, RouterProvider } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { DashboardLayout } from '../layouts/DashboardLayout';
import { ProtectedRoute } from './ProtectedRoute';
import { LoginPage } from '../pages/auth/LoginPage';
import { RegisterPage } from '../pages/auth/RegisterPage';
import { StudentDashboardPage } from '../pages/student/StudentDashboardPage';
import { SubmitComplaintPage } from '../pages/student/SubmitComplaintPage';
import { StaffDashboardPage } from '../pages/staff/StaffDashboardPage';
import { AdminDashboardPage } from '../pages/admin/AdminDashboardPage';
import { StaffManagementPage } from '../pages/admin/StaffManagementPage';
import { UserManagementPage } from '../pages/admin/UserManagementPage';
import { AnalyticsPage } from '../pages/admin/AnalyticsPage';
import { ComplaintsListPage } from '../pages/shared/ComplaintsListPage';
import { ComplaintDetailPage } from '../pages/shared/ComplaintDetailPage';
import { NotificationsPage } from '../pages/shared/NotificationsPage';
import { ProfilePage } from '../pages/shared/ProfilePage';

function RoleDashboardRedirect() {
  const { user } = useAuth();
  if (user?.role === 'ADMIN') return <AdminDashboardPage />;
  if (user?.role === 'STAFF') return <StaffDashboardPage />;
  return <StudentDashboardPage />;
}

function PublicOnlyRoute({ children }: { children: React.ReactNode }) {
  const { user, isLoading } = useAuth();
  if (isLoading) return null;
  if (user) return <Navigate to="/dashboard" replace />;
  return <>{children}</>;
}

const router = createBrowserRouter([
  {
    path: '/login',
    element: (
      <PublicOnlyRoute>
        <LoginPage />
      </PublicOnlyRoute>
    ),
  },
  {
    path: '/register',
    element: (
      <PublicOnlyRoute>
        <RegisterPage />
      </PublicOnlyRoute>
    ),
  },
  {
    path: '/',
    element: (
      <ProtectedRoute>
        <DashboardLayout />
      </ProtectedRoute>
    ),
    children: [
      { index: true, element: <Navigate to="/dashboard" replace /> },
      {
        path: 'dashboard',
        element: <RoleDashboardRedirect />,
        handle: { title: 'Dashboard' },
      },
      {
        path: 'complaints',
        element: <ComplaintsListPage />,
        handle: { title: 'Complaints' },
      },
      {
        path: 'complaints/new',
        element: (
          <ProtectedRoute allowedRoles={['STUDENT']}>
            <SubmitComplaintPage />
          </ProtectedRoute>
        ),
        handle: { title: 'Submit Complaint' },
      },
      {
        path: 'complaints/:id',
        element: <ComplaintDetailPage />,
        handle: { title: 'Complaint Details' },
      },
      {
        path: 'admin/staff',
        element: (
          <ProtectedRoute allowedRoles={['ADMIN']}>
            <StaffManagementPage />
          </ProtectedRoute>
        ),
        handle: { title: 'Staff Management' },
      },
      {
        path: 'admin/users',
        element: (
          <ProtectedRoute allowedRoles={['ADMIN']}>
            <UserManagementPage />
          </ProtectedRoute>
        ),
        handle: { title: 'User Management' },
      },
      {
        path: 'admin/analytics',
        element: (
          <ProtectedRoute allowedRoles={['ADMIN']}>
            <AnalyticsPage />
          </ProtectedRoute>
        ),
        handle: { title: 'Analytics' },
      },
      {
        path: 'notifications',
        element: <NotificationsPage />,
        handle: { title: 'Notifications' },
      },
      {
        path: 'profile',
        element: <ProfilePage />,
        handle: { title: 'Profile' },
      },
    ],
  },
  { path: '*', element: <Navigate to="/dashboard" replace /> },
]);

export function AppRoutes() {
  return <RouterProvider router={router} />;
}
