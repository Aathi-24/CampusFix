import { NavLink } from 'react-router-dom';
import {
  BarChart3,
  Bell,
  ClipboardList,
  FilePlus2,
  LayoutDashboard,
  LogOut,
  ShieldCheck,
  User as UserIcon,
  Users,
  Wrench,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

export function Sidebar({ isOpen, onClose }: SidebarProps) {
  const { user, logout } = useAuth();

  if (!user) return null;

  const navItems = [
    {
      to: '/dashboard',
      label: 'Dashboard',
      icon: LayoutDashboard,
      roles: ['STUDENT', 'STAFF', 'ADMIN'],
    },
    {
      to: '/complaints',
      label:
        user.role === 'STUDENT'
          ? 'My Complaints'
          : user.role === 'STAFF'
            ? 'Assigned Complaints'
            : 'Manage Complaints',
      icon: ClipboardList,
      roles: ['STUDENT', 'STAFF', 'ADMIN'],
    },
    {
      to: '/complaints/new',
      label: 'Submit Complaint',
      icon: FilePlus2,
      roles: ['STUDENT'],
    },
    {
      to: '/admin/staff',
      label: 'Staff Management',
      icon: Wrench,
      roles: ['ADMIN'],
    },
    {
      to: '/admin/users',
      label: 'User Management',
      icon: Users,
      roles: ['ADMIN'],
    },
    {
      to: '/admin/analytics',
      label: 'Analytics',
      icon: BarChart3,
      roles: ['ADMIN'],
    },
    {
      to: '/notifications',
      label: 'Notifications',
      icon: Bell,
      roles: ['STUDENT', 'STAFF', 'ADMIN'],
    },
    {
      to: '/profile',
      label: 'Profile',
      icon: UserIcon,
      roles: ['STUDENT', 'STAFF', 'ADMIN'],
    },
  ].filter((item) => item.roles.includes(user.role));

  return (
    <>
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/40 lg:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 bg-white border-r border-[#E2E8F0] flex flex-col transition-transform duration-200 lg:static lg:translate-x-0 ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="h-16 px-5 flex items-center justify-between border-b border-[#E2E8F0]">
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-lg bg-[#2563EB] flex items-center justify-center text-white">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <span className="text-base font-bold text-[#0F172A] tracking-tight">CampusFix</span>
              <p className="text-[11px] text-[#64748B] leading-none">Smart Campus Care</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="lg:hidden text-[#64748B] hover:text-[#0F172A]"
            aria-label="Close sidebar"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/complaints' || item.to === '/dashboard'}
                onClick={onClose}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3 py-2.5 rounded-md text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-blue-50 text-[#2563EB]'
                      : 'text-[#64748B] hover:bg-slate-50 hover:text-[#0F172A]'
                  }`
                }
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="p-3 border-t border-[#E2E8F0]">
          <button
            type="button"
            onClick={() => logout()}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-md text-sm font-medium text-[#DC2626] hover:bg-red-50 transition-colors"
          >
            <LogOut className="h-4 w-4 shrink-0" />
            <span>Logout</span>
          </button>
        </div>
      </aside>
    </>
  );
}
