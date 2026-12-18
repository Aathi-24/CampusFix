import { Clock } from 'lucide-react';
import { StatusHistoryEntry } from '../../types';
import { formatDateTime } from '../../utils/formatters';
import { StatusBadge } from '../common/Badges';

export function ComplaintTimeline({ history }: { history: StatusHistoryEntry[] }) {
  if (!history || history.length === 0) {
    return <p className="text-sm text-[#64748B]">No status updates recorded yet.</p>;
  }

  return (
    <ol className="relative border-l border-[#E2E8F0] ml-3 space-y-6">
      {history.map((entry, idx) => {
        const updaterName =
          typeof entry.updatedBy === 'object' && entry.updatedBy !== null
            ? entry.updatedBy.name
            : 'System';
        return (
          <li key={idx} className="ml-6">
            <span className="absolute -left-2.5 flex h-5 w-5 items-center justify-center rounded-full bg-blue-50 ring-4 ring-white border border-blue-200">
              <Clock className="h-3 w-3 text-[#2563EB]" />
            </span>
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge status={entry.newStatus} />
              <span className="text-xs text-[#64748B]">{formatDateTime(entry.timestamp)}</span>
            </div>
            <p className="mt-1.5 text-sm text-[#0F172A]">
              Updated by <span className="font-medium">{updaterName}</span>
              {entry.previousStatus ? ` (from ${entry.previousStatus.replace('_', ' ')})` : ''}
            </p>
            {entry.note && (
              <p className="mt-1 text-sm text-[#64748B] bg-[#F8FAFC] border border-[#E2E8F0] rounded px-3 py-1.5">
                {entry.note}
              </p>
            )}
          </li>
        );
      })}
    </ol>
  );
}
