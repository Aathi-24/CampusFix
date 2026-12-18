import { ChevronLeft, ChevronRight } from 'lucide-react';
import { PaginationMeta } from '../../types';

export function Pagination({
  pagination,
  onPageChange,
}: {
  pagination: PaginationMeta;
  onPageChange: (page: number) => void;
}) {
  if (pagination.totalPages <= 1) return null;

  return (
    <div className="flex items-center justify-between border-t border-[#E2E8F0] pt-4 mt-4">
      <p className="text-sm text-[#64748B]">
        Page <span className="font-medium text-[#0F172A]">{pagination.page}</span> of{' '}
        <span className="font-medium text-[#0F172A]">{pagination.totalPages}</span> ({pagination.total}{' '}
        total)
      </p>
      <div className="flex items-center gap-2">
        <button
          type="button"
          disabled={pagination.page <= 1}
          onClick={() => onPageChange(pagination.page - 1)}
          className="inline-flex items-center gap-1 px-3 py-1.5 text-sm font-medium rounded-md border border-[#E2E8F0] bg-white text-[#0F172A] hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <ChevronLeft className="h-4 w-4" />
          Prev
        </button>
        <button
          type="button"
          disabled={pagination.page >= pagination.totalPages}
          onClick={() => onPageChange(pagination.page + 1)}
          className="inline-flex items-center gap-1 px-3 py-1.5 text-sm font-medium rounded-md border border-[#E2E8F0] bg-white text-[#0F172A] hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          Next
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
