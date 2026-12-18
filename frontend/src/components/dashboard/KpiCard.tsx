import { LucideIcon } from 'lucide-react';

interface KpiCardProps {
  title: string;
  value: number | string;
  icon: LucideIcon;
  accent?: 'blue' | 'amber' | 'green' | 'purple' | 'slate' | 'red';
  subtitle?: string;
}

const ACCENT_MAP = {
  blue: 'bg-blue-50 text-[#2563EB]',
  amber: 'bg-amber-50 text-[#D97706]',
  green: 'bg-emerald-50 text-[#16A34A]',
  purple: 'bg-purple-50 text-purple-600',
  slate: 'bg-slate-100 text-slate-700',
  red: 'bg-red-50 text-[#DC2626]',
};

export function KpiCard({ title, value, icon: Icon, accent = 'blue', subtitle }: KpiCardProps) {
  return (
    <div className="bg-white border border-[#E2E8F0] rounded-lg p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-[#64748B]">{title}</p>
          <p className="mt-1.5 text-2xl font-bold text-[#0F172A]">{value}</p>
          {subtitle && <p className="mt-1 text-xs text-[#64748B]">{subtitle}</p>}
        </div>
        <div className={`h-11 w-11 rounded-lg flex items-center justify-center ${ACCENT_MAP[accent]}`}>
          <Icon className="h-5 w-5" />
        </div>
      </div>
    </div>
  );
}
