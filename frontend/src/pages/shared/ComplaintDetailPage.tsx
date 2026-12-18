import { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertTriangle,
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Edit3,
  MapPin,
  RotateCcw,
  UserCheck,
  Wrench,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { complaintService } from '../../services/complaint.service';
import { userService } from '../../services/user.service';
import { ComplaintPriority, ComplaintStatus } from '../../types';
import {
  COMPLAINT_CATEGORIES,
  COMPLAINT_PRIORITIES,
  COMPLAINT_STATUSES,
  PRIORITY_LABELS,
  STATUS_LABELS,
} from '../../utils/constants';
import { PriorityBadge, StatusBadge } from '../../components/common/Badges';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { ErrorState, LoadingSkeleton } from '../../components/common/States';
import { ComplaintTimeline } from '../../components/complaints/ComplaintTimeline';
import { CommentSection } from '../../components/complaints/CommentSection';
import { formatDateTime, getApiErrorMessage, resolveAttachmentUrl } from '../../utils/formatters';

export function ComplaintDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const { showToast } = useToast();
  const queryClient = useQueryClient();

  const [confirmOpen, setConfirmOpen] = useState(false);
  const [reopenOpen, setReopenOpen] = useState(false);
  const [reopenReason, setReopenReason] = useState('');
  const [editOpen, setEditOpen] = useState(false);
  const [selectedStaffId, setSelectedStaffId] = useState('');
  const [assignNote, setAssignNote] = useState('');
  const [statusNote, setStatusNote] = useState('');
  const [overrideStatus, setOverrideStatus] = useState<ComplaintStatus | ''>('');
  const [activeTab, setActiveTab] = useState<'timeline' | 'activity' | 'assignments'>('timeline');

  const [editForm, setEditForm] = useState({
    title: '',
    description: '',
    category: '',
    location: '',
    room: '',
  });

  const complaintQuery = useQuery({
    queryKey: ['complaint', id],
    queryFn: () => complaintService.getById(id!),
    enabled: Boolean(id),
  });

  const commentsQuery = useQuery({
    queryKey: ['complaint', id, 'comments'],
    queryFn: () => complaintService.getComments(id!),
    enabled: Boolean(id),
  });

  const activityQuery = useQuery({
    queryKey: ['complaint', id, 'activity'],
    queryFn: () => complaintService.getActivity(id!),
    enabled: Boolean(id),
  });

  const assignmentHistoryQuery = useQuery({
    queryKey: ['complaint', id, 'assignment-history'],
    queryFn: () => complaintService.getAssignmentHistory(id!),
    enabled: Boolean(id),
  });

  const staffQuery = useQuery({
    queryKey: ['users', 'STAFF'],
    queryFn: () => userService.list({ role: 'STAFF' }),
    enabled: user?.role === 'ADMIN',
  });

  const invalidateAll = () => {
    queryClient.invalidateQueries({ queryKey: ['complaint', id] });
    queryClient.invalidateQueries({ queryKey: ['complaints'] });
    queryClient.invalidateQueries({ queryKey: ['dashboard'] });
  };

  const assignMutation = useMutation({
    mutationFn: () =>
      complaintService.assign(id!, { staffId: selectedStaffId, note: assignNote || undefined }),
    onSuccess: () => {
      invalidateAll();
      setAssignNote('');
      showToast('Complaint assigned successfully.', 'success');
    },
    onError: (err) => showToast(getApiErrorMessage(err), 'error'),
  });

  const statusMutation = useMutation({
    mutationFn: (payload: { status: ComplaintStatus; note?: string }) =>
      complaintService.updateStatus(id!, payload),
    onSuccess: () => {
      invalidateAll();
      setStatusNote('');
      setOverrideStatus('');
      showToast('Complaint status updated.', 'success');
    },
    onError: (err) => showToast(getApiErrorMessage(err), 'error'),
  });

  const priorityMutation = useMutation({
    mutationFn: (priority: ComplaintPriority) => complaintService.update(id!, { priority }),
    onSuccess: () => {
      invalidateAll();
      showToast('Complaint priority updated.', 'success');
    },
    onError: (err) => showToast(getApiErrorMessage(err), 'error'),
  });

  const editMutation = useMutation({
    mutationFn: () =>
      complaintService.update(id!, {
        title: editForm.title,
        description: editForm.description,
        category: editForm.category as (typeof COMPLAINT_CATEGORIES)[number],
        location: editForm.location,
        room: editForm.room,
      }),
    onSuccess: () => {
      invalidateAll();
      setEditOpen(false);
      showToast('Complaint details updated.', 'success');
    },
    onError: (err) => showToast(getApiErrorMessage(err), 'error'),
  });

  const confirmMutation = useMutation({
    mutationFn: () => complaintService.confirm(id!),
    onSuccess: () => {
      invalidateAll();
      setConfirmOpen(false);
      showToast('Resolution confirmed. Complaint is now closed.', 'success');
    },
    onError: (err) => showToast(getApiErrorMessage(err), 'error'),
  });

  const reopenMutation = useMutation({
    mutationFn: () => complaintService.reopen(id!, reopenReason),
    onSuccess: () => {
      invalidateAll();
      setReopenOpen(false);
      setReopenReason('');
      showToast('Complaint has been reopened.', 'info');
    },
    onError: (err) => showToast(getApiErrorMessage(err), 'error'),
  });

  const commentMutation = useMutation({
    mutationFn: ({ message, isInternal }: { message: string; isInternal: boolean }) =>
      complaintService.addComment(id!, { message, isInternal }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['complaint', id, 'comments'] });
      queryClient.invalidateQueries({ queryKey: ['complaint', id, 'activity'] });
      showToast('Comment posted.', 'success');
    },
    onError: (err) => showToast(getApiErrorMessage(err), 'error'),
  });

  if (complaintQuery.isLoading) return <LoadingSkeleton rows={6} />;
  if (complaintQuery.isError) {
    return (
      <ErrorState
        message={getApiErrorMessage(complaintQuery.error)}
        onRetry={() => complaintQuery.refetch()}
      />
    );
  }

  const complaint = complaintQuery.data!;
  const staffList = staffQuery.data || [];
  const chosenStaff = staffList.find((s) => s._id === selectedStaffId);
  const inactiveStaffSelected = Boolean(chosenStaff && !chosenStaff.isActive);

  const openEditModal = () => {
    setEditForm({
      title: complaint.title,
      description: complaint.description,
      category: complaint.category,
      location: complaint.location,
      room: complaint.room || '',
    });
    setEditOpen(true);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <Link
          to="/complaints"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#64748B] hover:text-[#0F172A]"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Complaints
        </Link>
      </div>

      {/* Main Header Card */}
      <div className="bg-white border border-[#E2E8F0] rounded-lg p-6 shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="text-xs font-mono font-bold px-2.5 py-1 rounded bg-blue-50 text-[#2563EB] border border-blue-200">
                {complaint.complaintId}
              </span>
              <StatusBadge status={complaint.status} />
              <PriorityBadge priority={complaint.priority} />
            </div>
            <h2 className="text-xl font-bold text-[#0F172A]">{complaint.title}</h2>
            <div className="flex flex-wrap items-center gap-4 text-xs text-[#64748B]">
              <span className="inline-flex items-center gap-1">
                <MapPin className="h-3.5 w-3.5" />
                {complaint.location}
                {complaint.room ? ` — ${complaint.room}` : ''}
              </span>
              <span className="inline-flex items-center gap-1">
                <Calendar className="h-3.5 w-3.5" />
                Submitted {formatDateTime(complaint.createdAt)}
              </span>
            </div>
          </div>

          {/* Student Actions */}
          {user?.role === 'STUDENT' && (
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {complaint.status === 'OPEN' && (
                <button
                  type="button"
                  onClick={openEditModal}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md border border-[#E2E8F0] bg-white text-sm font-medium text-[#0F172A] hover:bg-slate-50"
                >
                  <Edit3 className="h-4 w-4" />
                  Edit Complaint
                </button>
              )}
              {complaint.status === 'RESOLVED' && (
                <>
                  <button
                    type="button"
                    onClick={() => setConfirmOpen(true)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-[#16A34A] text-white text-sm font-medium hover:bg-emerald-700"
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    Confirm Resolution
                  </button>
                  <button
                    type="button"
                    onClick={() => setReopenOpen(true)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md border border-orange-300 bg-orange-50 text-orange-800 text-sm font-medium hover:bg-orange-100"
                  >
                    <RotateCcw className="h-4 w-4" />
                    Reopen Issue
                  </button>
                </>
              )}
            </div>
          )}
        </div>

        <div className="mt-5 pt-5 border-t border-[#E2E8F0] grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-4">
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[#64748B] mb-1.5">
                Description
              </h3>
              <p className="text-sm text-[#0F172A] whitespace-pre-wrap leading-relaxed">
                {complaint.description}
              </p>
            </div>

            {complaint.attachments && complaint.attachments.length > 0 && (
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[#64748B] mb-2">
                  Supporting Attachment
                </h3>
                <div className="flex flex-wrap gap-3">
                  {complaint.attachments.map((att, i) => (
                    <a
                      key={i}
                      href={resolveAttachmentUrl(att.url)}
                      target="_blank"
                      rel="noreferrer"
                      className="block border border-[#E2E8F0] rounded-lg overflow-hidden hover:opacity-90"
                    >
                      <img
                        src={resolveAttachmentUrl(att.url)}
                        alt={att.filename}
                        className="max-h-56 object-cover"
                      />
                    </a>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg p-4 space-y-3 text-sm h-fit">
            <div>
              <span className="text-xs text-[#64748B]">Category</span>
              <p className="font-medium text-[#0F172A]">{complaint.category}</p>
            </div>
            <div>
              <span className="text-xs text-[#64748B]">Submitted By</span>
              <p className="font-medium text-[#0F172A]">{complaint.submittedBy?.name}</p>
              <p className="text-xs text-[#64748B]">{complaint.submittedBy?.department}</p>
            </div>
            <div>
              <span className="text-xs text-[#64748B]">Assigned Staff</span>
              <p className="font-medium text-[#0F172A]">
                {complaint.assignedTo?.name || 'Not yet assigned'}
              </p>
              {complaint.assignedTo?.department && (
                <p className="text-xs text-[#64748B]">{complaint.assignedTo.department}</p>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Staff Progress Controls */}
      {user?.role === 'STAFF' && (
        <div className="bg-white border border-[#E2E8F0] rounded-lg p-5 shadow-sm space-y-4">
          <div className="flex items-center gap-2">
            <Wrench className="h-5 w-5 text-[#2563EB]" />
            <h3 className="text-base font-semibold text-[#0F172A]">Update Work Progress</h3>
          </div>

          {complaint.status === 'RESOLVED' || complaint.status === 'CLOSED' ? (
            <p className="text-sm text-[#64748B]">
              This complaint is currently <strong>{STATUS_LABELS[complaint.status]}</strong>.
            </p>
          ) : (
            <div className="space-y-3">
              <input
                type="text"
                value={statusNote}
                onChange={(e) => setStatusNote(e.target.value)}
                placeholder="Optional progress or resolution note..."
                className="w-full rounded-md border border-[#E2E8F0] px-3 py-2 text-sm"
              />
              <div className="flex flex-wrap gap-3">
                {(complaint.status === 'ASSIGNED' || complaint.status === 'REOPENED') && (
                  <button
                    type="button"
                    disabled={statusMutation.isPending}
                    onClick={() =>
                      statusMutation.mutate({
                        status: 'IN_PROGRESS',
                        note: statusNote || 'Work started by maintenance staff',
                      })
                    }
                    className="px-4 py-2 rounded-md bg-amber-600 text-white text-sm font-medium hover:bg-amber-700 disabled:opacity-50"
                  >
                    Mark In Progress
                  </button>
                )}
                {(complaint.status === 'ASSIGNED' ||
                  complaint.status === 'REOPENED' ||
                  complaint.status === 'IN_PROGRESS') && (
                  <button
                    type="button"
                    disabled={statusMutation.isPending}
                    onClick={() =>
                      statusMutation.mutate({
                        status: 'RESOLVED',
                        note: statusNote || 'Issue resolved by maintenance staff',
                      })
                    }
                    className="px-4 py-2 rounded-md bg-[#16A34A] text-white text-sm font-medium hover:bg-emerald-700 disabled:opacity-50"
                  >
                    Mark as Resolved
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Admin Controls */}
      {user?.role === 'ADMIN' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white border border-[#E2E8F0] rounded-lg p-5 shadow-sm space-y-4">
            <div className="flex items-center gap-2">
              <UserCheck className="h-5 w-5 text-[#2563EB]" />
              <h3 className="text-base font-semibold text-[#0F172A]">
                {complaint.assignedTo ? 'Reassign Staff Member' : 'Assign Staff Member'}
              </h3>
            </div>

            <select
              value={selectedStaffId}
              onChange={(e) => setSelectedStaffId(e.target.value)}
              className="w-full rounded-md border border-[#E2E8F0] px-3 py-2 text-sm bg-white"
            >
              <option value="">Select a maintenance staff member...</option>
              {staffList.map((s) => (
                <option key={s._id} value={s._id}>
                  {s.name} ({s.department}){!s.isActive ? ' — INACTIVE' : ''}
                </option>
              ))}
            </select>

            {inactiveStaffSelected && (
              <div className="flex items-start gap-2 rounded-md bg-amber-50 border border-amber-200 p-3 text-xs text-amber-800">
                <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-amber-600" />
                <span>
                  Warning: <strong>{chosenStaff?.name}</strong> is currently inactive and cannot be
                  assigned complaints. Activate the account in Staff Management or choose another
                  staff member.
                </span>
              </div>
            )}

            <input
              type="text"
              value={assignNote}
              onChange={(e) => setAssignNote(e.target.value)}
              placeholder="Optional assignment instructions..."
              className="w-full rounded-md border border-[#E2E8F0] px-3 py-2 text-sm"
            />

            <button
              type="button"
              disabled={!selectedStaffId || inactiveStaffSelected || assignMutation.isPending}
              onClick={() => assignMutation.mutate()}
              className="px-4 py-2 rounded-md bg-[#2563EB] text-white text-sm font-medium hover:bg-blue-700 disabled:opacity-50"
            >
              {assignMutation.isPending
                ? 'Assigning...'
                : complaint.assignedTo
                  ? 'Reassign Complaint'
                  : 'Assign Complaint'}
            </button>
          </div>

          <div className="bg-white border border-[#E2E8F0] rounded-lg p-5 shadow-sm space-y-4">
            <h3 className="text-base font-semibold text-[#0F172A]">
              Priority &amp; Status Override
            </h3>

            <div>
              <label className="block text-xs font-medium text-[#64748B] mb-1">Priority</label>
              <select
                value={complaint.priority}
                disabled={priorityMutation.isPending}
                onChange={(e) => priorityMutation.mutate(e.target.value as ComplaintPriority)}
                className="w-full rounded-md border border-[#E2E8F0] px-3 py-2 text-sm bg-white"
              >
                {COMPLAINT_PRIORITIES.map((p) => (
                  <option key={p} value={p}>
                    {PRIORITY_LABELS[p]}
                  </option>
                ))}
              </select>
            </div>

            <div className="pt-2 border-t border-[#E2E8F0] space-y-2.5">
              <label className="block text-xs font-medium text-[#64748B]">Override Status</label>
              <div className="flex gap-2">
                <select
                  value={overrideStatus}
                  onChange={(e) => setOverrideStatus(e.target.value as ComplaintStatus)}
                  className="flex-1 rounded-md border border-[#E2E8F0] px-3 py-2 text-sm bg-white"
                >
                  <option value="">Select status...</option>
                  {COMPLAINT_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {STATUS_LABELS[s]}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  disabled={!overrideStatus || statusMutation.isPending}
                  onClick={() =>
                    overrideStatus &&
                    statusMutation.mutate({
                      status: overrideStatus,
                      note: statusNote || 'Status updated by administrator',
                    })
                  }
                  className="px-4 py-2 rounded-md bg-[#0F172A] text-white text-sm font-medium hover:bg-slate-800 disabled:opacity-50"
                >
                  Update
                </button>
              </div>
              <input
                type="text"
                value={statusNote}
                onChange={(e) => setStatusNote(e.target.value)}
                placeholder="Reason for status change (optional)"
                className="w-full rounded-md border border-[#E2E8F0] px-3 py-2 text-sm"
              />
            </div>
          </div>
        </div>
      )}

      {/* History & Comments */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-[#E2E8F0] rounded-lg p-5 shadow-sm">
          <div className="flex items-center gap-4 border-b border-[#E2E8F0] pb-3 mb-4">
            <button
              type="button"
              onClick={() => setActiveTab('timeline')}
              className={`text-sm font-medium pb-1 border-b-2 ${
                activeTab === 'timeline'
                  ? 'border-[#2563EB] text-[#2563EB]'
                  : 'border-transparent text-[#64748B]'
              }`}
            >
              Status Timeline
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('assignments')}
              className={`text-sm font-medium pb-1 border-b-2 ${
                activeTab === 'assignments'
                  ? 'border-[#2563EB] text-[#2563EB]'
                  : 'border-transparent text-[#64748B]'
              }`}
            >
              Assignment History
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('activity')}
              className={`text-sm font-medium pb-1 border-b-2 ${
                activeTab === 'activity'
                  ? 'border-[#2563EB] text-[#2563EB]'
                  : 'border-transparent text-[#64748B]'
              }`}
            >
              Activity Log
            </button>
          </div>

          {activeTab === 'timeline' && <ComplaintTimeline history={complaint.statusHistory} />}

          {activeTab === 'assignments' && (
            <div className="space-y-3">
              {(assignmentHistoryQuery.data || []).length === 0 ? (
                <p className="text-sm text-[#64748B]">No assignment records yet.</p>
              ) : (
                (assignmentHistoryQuery.data || []).map((item) => (
                  <div
                    key={item._id}
                    className="border border-[#E2E8F0] rounded-md p-3 text-sm bg-[#F8FAFC]"
                  >
                    <p className="font-medium text-[#0F172A]">{item.description}</p>
                    <p className="text-xs text-[#64748B] mt-1">{formatDateTime(item.createdAt)}</p>
                  </div>
                ))
              )}
            </div>
          )}

          {activeTab === 'activity' && (
            <div className="space-y-3 max-h-96 overflow-y-auto">
              {(activityQuery.data || []).length === 0 ? (
                <p className="text-sm text-[#64748B]">No activity logged yet.</p>
              ) : (
                (activityQuery.data || []).map((item) => (
                  <div
                    key={item._id}
                    className="border border-[#E2E8F0] rounded-md p-3 text-sm bg-[#F8FAFC]"
                  >
                    <p className="text-[#0F172A]">{item.description}</p>
                    <p className="text-xs text-[#64748B] mt-1">{formatDateTime(item.createdAt)}</p>
                  </div>
                ))
              )}
            </div>
          )}
        </div>

        <CommentSection
          comments={commentsQuery.data || []}
          userRole={user?.role || 'STUDENT'}
          isSubmitting={commentMutation.isPending}
          onAddComment={async (message, isInternal) => {
            await commentMutation.mutateAsync({ message, isInternal });
          }}
        />
      </div>

      {/* Confirm Resolution Dialog */}
      <ConfirmDialog
        isOpen={confirmOpen}
        title="Confirm Issue Resolution"
        message="Are you sure the issue has been completely fixed? Confirming will close this complaint."
        confirmLabel="Confirm & Close"
        isLoading={confirmMutation.isPending}
        onConfirm={() => confirmMutation.mutate()}
        onCancel={() => setConfirmOpen(false)}
      />

      {/* Reopen Modal */}
      {reopenOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="bg-white border border-[#E2E8F0] rounded-lg max-w-md w-full p-6 shadow-xl">
            <h3 className="text-base font-semibold text-[#0F172A]">Reopen Complaint</h3>
            <p className="text-sm text-[#64748B] mt-1">
              Explain why the issue still persists so maintenance staff can follow up.
            </p>
            <textarea
              rows={3}
              value={reopenReason}
              onChange={(e) => setReopenReason(e.target.value)}
              placeholder="Describe the remaining problem..."
              className="mt-3 w-full rounded-md border border-[#E2E8F0] px-3 py-2 text-sm"
            />
            <div className="mt-4 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setReopenOpen(false)}
                className="px-4 py-2 text-sm border border-[#E2E8F0] rounded-md"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={reopenReason.trim().length < 5 || reopenMutation.isPending}
                onClick={() => reopenMutation.mutate()}
                className="px-4 py-2 text-sm bg-orange-600 text-white rounded-md hover:bg-orange-700 disabled:opacity-50"
              >
                {reopenMutation.isPending ? 'Reopening...' : 'Reopen Complaint'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Complaint Modal */}
      {editOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="bg-white border border-[#E2E8F0] rounded-lg max-w-lg w-full p-6 shadow-xl space-y-4">
            <h3 className="text-base font-semibold text-[#0F172A]">Edit Open Complaint</h3>
            <div>
              <label className="block text-xs font-medium text-[#64748B] mb-1">Title</label>
              <input
                type="text"
                value={editForm.title}
                onChange={(e) => setEditForm((f) => ({ ...f, title: e.target.value }))}
                className="w-full rounded-md border border-[#E2E8F0] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#64748B] mb-1">Category</label>
              <select
                value={editForm.category}
                onChange={(e) => setEditForm((f) => ({ ...f, category: e.target.value }))}
                className="w-full rounded-md border border-[#E2E8F0] px-3 py-2 text-sm bg-white"
              >
                {COMPLAINT_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#64748B] mb-1">Location</label>
                <input
                  type="text"
                  value={editForm.location}
                  onChange={(e) => setEditForm((f) => ({ ...f, location: e.target.value }))}
                  className="w-full rounded-md border border-[#E2E8F0] px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#64748B] mb-1">Room</label>
                <input
                  type="text"
                  value={editForm.room}
                  onChange={(e) => setEditForm((f) => ({ ...f, room: e.target.value }))}
                  className="w-full rounded-md border border-[#E2E8F0] px-3 py-2 text-sm"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#64748B] mb-1">Description</label>
              <textarea
                rows={3}
                value={editForm.description}
                onChange={(e) => setEditForm((f) => ({ ...f, description: e.target.value }))}
                className="w-full rounded-md border border-[#E2E8F0] px-3 py-2 text-sm"
              />
            </div>
            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setEditOpen(false)}
                className="px-4 py-2 text-sm border border-[#E2E8F0] rounded-md"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={editMutation.isPending}
                onClick={() => editMutation.mutate()}
                className="px-4 py-2 text-sm bg-[#2563EB] text-white rounded-md hover:bg-blue-700 disabled:opacity-50"
              >
                {editMutation.isPending ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
