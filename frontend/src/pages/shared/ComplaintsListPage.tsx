import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { FilePlus2, Search } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { complaintService } from '../../services/complaint.service';
import {
  COMPLAINT_CATEGORIES,
  COMPLAINT_PRIORITIES,
  COMPLAINT_STATUSES,
  PRIORITY_LABELS,
  STATUS_LABELS,
} from '../../utils/constants';
import { PriorityBadge, StatusBadge } from '../../components/common/Badges';
import { Pagination } from '../../components/common/Pagination';
import { EmptyState, ErrorState, LoadingSkeleton } from '../../components/common/States';
import { formatDate, getApiErrorMessage } from '../../utils/formatters';

export function ComplaintsListPage() {
  const { user } = useAuth();
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [status, setStatus] = useState('');
  const [priority, setPriority] = useState('');
  const [sort, setSort] = useState('newest');
  const [page, setPage] = useState(1);

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['complaints', { search, category, status, priority, sort, page }],
    queryFn: () =>
      complaintService.list({
        search,
        category,
        status,
        priority,
        sort,
        page,
        limit: 10,
      }),
  });

  const title =
    user?.role === 'STUDENT'
      ? 'My Complaints'
      : user?.role === 'STAFF'
        ? 'Assigned Complaints'
        : 'All Campus Complaints';

  const complaints = data?.complaints || [];
  const pagination = data?.pagination;

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white border border-[#E2E8F0] rounded-lg p-5 shadow-sm">
        <div>
          <h2 className="text-lg font-semibold text-[#0F172A]">{title}</h2>
          <p className="text-sm text-[#64748B]">
            Search, filter, and track complaint progress.
          </p>
        </div>
        {user?.role === 'STUDENT' && (
          <Link
            to="/complaints/new"
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-md bg-[#2563EB] text-white text-sm font-medium hover:bg-blue-700"
          >
            <FilePlus2 className="h-4 w-4" />
            Submit Complaint
          </Link>
        )}
      </div>

      {/* Filters */}
      <div className="bg-white border border-[#E2E8F0] rounded-lg p-4 shadow-sm grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        <div className="relative">
          <Search className="h-4 w-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search ID or title..."
            className="w-full pl-9 pr-3 py-2 rounded-md border border-[#E2E8F0] text-sm focus:border-[#2563EB] focus:outline-none"
          />
        </div>

        <select
          value={category}
          onChange={(e) => {
            setCategory(e.target.value);
            setPage(1);
          }}
          className="rounded-md border border-[#E2E8F0] px-3 py-2 text-sm bg-white"
        >
          <option value="">All Categories</option>
          {COMPLAINT_CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>

        <select
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setPage(1);
          }}
          className="rounded-md border border-[#E2E8F0] px-3 py-2 text-sm bg-white"
        >
          <option value="">All Statuses</option>
          {COMPLAINT_STATUSES.map((s) => (
            <option key={s} value={s}>
              {STATUS_LABELS[s]}
            </option>
          ))}
        </select>

        <select
          value={priority}
          onChange={(e) => {
            setPriority(e.target.value);
            setPage(1);
          }}
          className="rounded-md border border-[#E2E8F0] px-3 py-2 text-sm bg-white"
        >
          <option value="">All Priorities</option>
          {COMPLAINT_PRIORITIES.map((p) => (
            <option key={p} value={p}>
              {PRIORITY_LABELS[p]}
            </option>
          ))}
        </select>

        <select
          value={sort}
          onChange={(e) => {
            setSort(e.target.value);
            setPage(1);
          }}
          className="rounded-md border border-[#E2E8F0] px-3 py-2 text-sm bg-white"
        >
          <option value="newest">Newest First</option>
          <option value="oldest">Oldest First</option>
        </select>
      </div>

      {isLoading ? (
        <LoadingSkeleton rows={5} />
      ) : isError ? (
        <ErrorState message={getApiErrorMessage(error)} onRetry={() => refetch()} />
      ) : complaints.length === 0 ? (
        <EmptyState
          title="No complaints match your filters"
          description="Try clearing some filters or submit a new complaint."
        />
      ) : (
        <>
          {/* Desktop Table */}
          <div className="hidden md:block bg-white border border-[#E2E8F0] rounded-lg overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[#64748B]">
                  <tr>
                    <th className="py-3 px-4 font-medium">Complaint ID</th>
                    <th className="py-3 px-4 font-medium">Title</th>
                    <th className="py-3 px-4 font-medium">Category</th>
                    <th className="py-3 px-4 font-medium">Priority</th>
                    <th className="py-3 px-4 font-medium">Status</th>
                    <th className="py-3 px-4 font-medium">Assigned Staff</th>
                    <th className="py-3 px-4 font-medium">Submitted</th>
                    <th className="py-3 px-4 font-medium">Updated</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0]">
                  {complaints.map((c) => (
                    <tr key={c._id} className="hover:bg-slate-50/70">
                      <td className="py-3.5 px-4 font-mono text-xs font-semibold text-[#2563EB]">
                        <Link to={`/complaints/${c._id}`} className="hover:underline">
                          {c.complaintId}
                        </Link>
                      </td>
                      <td className="py-3.5 px-4 max-w-xs">
                        <Link
                          to={`/complaints/${c._id}`}
                          className="font-medium text-[#0F172A] hover:text-[#2563EB] line-clamp-1"
                        >
                          {c.title}
                        </Link>
                      </td>
                      <td className="py-3.5 px-4 text-[#64748B]">{c.category}</td>
                      <td className="py-3.5 px-4">
                        <PriorityBadge priority={c.priority} />
                      </td>
                      <td className="py-3.5 px-4">
                        <StatusBadge status={c.status} />
                      </td>
                      <td className="py-3.5 px-4 text-[#64748B]">
                        {c.assignedTo?.name || 'Unassigned'}
                      </td>
                      <td className="py-3.5 px-4 text-[#64748B]">{formatDate(c.createdAt)}</td>
                      <td className="py-3.5 px-4 text-[#64748B]">{formatDate(c.updatedAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Mobile Cards */}
          <div className="md:hidden space-y-3">
            {complaints.map((c) => (
              <Link
                key={c._id}
                to={`/complaints/${c._id}`}
                className="block bg-white border border-[#E2E8F0] rounded-lg p-4 shadow-sm"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-mono font-semibold text-[#2563EB]">
                    {c.complaintId}
                  </span>
                  <StatusBadge status={c.status} />
                </div>
                <p className="mt-1.5 text-sm font-semibold text-[#0F172A]">{c.title}</p>
                <p className="text-xs text-[#64748B] mt-1">{c.category}</p>
                <div className="mt-3 flex items-center justify-between">
                  <PriorityBadge priority={c.priority} />
                  <span className="text-xs text-[#64748B]">{formatDate(c.createdAt)}</span>
                </div>
              </Link>
            ))}
          </div>

          {pagination && <Pagination pagination={pagination} onPageChange={setPage} />}
        </>
      )}
    </div>
  );
}
