import { ComplaintPriority, ComplaintStatus, UserRole } from '../../types';
import { PRIORITY_LABELS, STATUS_LABELS } from '../../utils/constants';

const STATUS_STYLES: Record<ComplaintStatus, string> = {
  OPEN: 'bg-blue-50 text-blue-700 border-blue-200',
  ASSIGNED: 'bg-purple-50 text-purple-700 border-purple-200',
  IN_PROGRESS: 'bg-amber-50 text-amber-700 border-amber-200',
  RESOLVED: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  CLOSED: 'bg-slate-100 text-slate-700 border-slate-300',
  REOPENED: 'bg-orange-50 text-orange-700 border-orange-200',
};

const PRIORITY_STYLES: Record<ComplaintPriority, string> = {
  LOW: 'bg-slate-100 text-slate-700 border-slate-200',
  MEDIUM: 'bg-sky-50 text-sky-700 border-sky-200',
  HIGH: 'bg-amber-50 text-amber-700 border-amber-200',
  URGENT: 'bg-red-50 text-red-700 border-red-200',
};

const ROLE_STYLES: Record<UserRole, string> = {
  STUDENT: 'bg-blue-50 text-blue-700 border-blue-200',
  STAFF: 'bg-teal-50 text-teal-700 border-teal-200',
  ADMIN: 'bg-indigo-50 text-indigo-700 border-indigo-200',
};

export function StatusBadge({ status }: { status: ComplaintStatus }) {
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-md text-xs font-medium border ${STATUS_STYLES[status]}`}
    >
      {STATUS_LABELS[status] || status}
    </span>
  );
}

export function PriorityBadge({ priority }: { priority: ComplaintPriority }) {
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-md text-xs font-medium border ${PRIORITY_STYLES[priority]}`}
    >
      {PRIORITY_LABELS[priority] || priority}
    </span>
  );
}

export function RoleBadge({ role }: { role: UserRole }) {
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded-md text-xs font-medium border ${ROLE_STYLES[role]}`}
    >
      {role}
    </span>
  );
}
