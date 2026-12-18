import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Plus, UserCheck, UserX, Loader2, X } from 'lucide-react';
import { userService } from '../../services/user.service';
import { useToast } from '../../context/ToastContext';
import { EmptyState, ErrorState, LoadingSkeleton } from '../../components/common/States';
import { getApiErrorMessage } from '../../utils/formatters';

const createStaffSchema = z.object({
  name: z.string().trim().min(2, 'Name is required'),
  email: z.string().trim().email('Valid email is required'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  department: z.string().trim().min(2, 'Department is required'),
  phone: z.string().trim().optional(),
});

type CreateStaffValues = z.infer<typeof createStaffSchema>;

export function StaffManagementPage() {
  const { showToast } = useToast();
  const queryClient = useQueryClient();
  const [modalOpen, setModalOpen] = useState(false);

  const { data: staffList, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['users', 'STAFF'],
    queryFn: () => userService.list({ role: 'STAFF' }),
  });

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<CreateStaffValues>({
    resolver: zodResolver(createStaffSchema),
  });

  const toggleStatusMutation = useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) =>
      userService.updateStatus(id, isActive),
    onSuccess: (updated) => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      showToast(
        `${updated.name} ${updated.isActive ? 'activated' : 'deactivated'}.`,
        'success'
      );
    },
    onError: (err) => showToast(getApiErrorMessage(err), 'error'),
  });

  const onCreateStaff = async (values: CreateStaffValues) => {
    try {
      await userService.createStaff({ ...values, role: 'STAFF' });
      queryClient.invalidateQueries({ queryKey: ['users'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      showToast('Maintenance staff account created!', 'success');
      reset();
      setModalOpen(false);
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Failed to create staff account'), 'error');
    }
  };

  if (isLoading) return <LoadingSkeleton rows={4} />;
  if (isError) return <ErrorState message={getApiErrorMessage(error)} onRetry={() => refetch()} />;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white border border-[#E2E8F0] rounded-lg p-5 shadow-sm">
        <div>
          <h2 className="text-lg font-semibold text-[#0F172A]">Maintenance Staff Management</h2>
          <p className="text-sm text-[#64748B]">
            Create maintenance staff accounts and manage their active status.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-md bg-[#2563EB] text-white text-sm font-medium hover:bg-blue-700"
        >
          <Plus className="h-4 w-4" />
          Add Staff Member
        </button>
      </div>

      {!staffList || staffList.length === 0 ? (
        <EmptyState
          title="No maintenance staff yet"
          description="Create your first maintenance staff account to start assigning complaints."
        />
      ) : (
        <div className="bg-white border border-[#E2E8F0] rounded-lg overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[#64748B]">
                <tr>
                  <th className="py-3 px-4 font-medium">Name</th>
                  <th className="py-3 px-4 font-medium">Email</th>
                  <th className="py-3 px-4 font-medium">Department</th>
                  <th className="py-3 px-4 font-medium">Status</th>
                  <th className="py-3 px-4 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {staffList.map((staff) => (
                  <tr key={staff._id} className="hover:bg-slate-50/70">
                    <td className="py-3.5 px-4 font-medium text-[#0F172A]">{staff.name}</td>
                    <td className="py-3.5 px-4 text-[#64748B]">{staff.email}</td>
                    <td className="py-3.5 px-4 text-[#64748B]">{staff.department}</td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-md text-xs font-medium border ${
                          staff.isActive
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : 'bg-red-50 text-red-700 border-red-200'
                        }`}
                      >
                        {staff.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <button
                        type="button"
                        disabled={toggleStatusMutation.isPending}
                        onClick={() =>
                          toggleStatusMutation.mutate({
                            id: staff._id,
                            isActive: !staff.isActive,
                          })
                        }
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium border ${
                          staff.isActive
                            ? 'border-red-200 text-[#DC2626] hover:bg-red-50'
                            : 'border-emerald-200 text-[#16A34A] hover:bg-emerald-50'
                        }`}
                      >
                        {staff.isActive ? (
                          <>
                            <UserX className="h-3.5 w-3.5" /> Deactivate
                          </>
                        ) : (
                          <>
                            <UserCheck className="h-3.5 w-3.5" /> Activate
                          </>
                        )}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Create Staff Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="bg-white border border-[#E2E8F0] rounded-lg max-w-md w-full p-6 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-semibold text-[#0F172A]">Create Staff Account</h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="text-[#64748B] hover:text-[#0F172A]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit(onCreateStaff)} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-[#0F172A] mb-1">Full Name</label>
                <input
                  type="text"
                  {...register('name')}
                  className="w-full rounded-md border border-[#E2E8F0] px-3 py-2 text-sm"
                />
                {errors.name && (
                  <p className="mt-1 text-xs text-[#DC2626]">{errors.name.message}</p>
                )}
              </div>
              <div>
                <label className="block text-sm font-medium text-[#0F172A] mb-1">Email</label>
                <input
                  type="email"
                  {...register('email')}
                  className="w-full rounded-md border border-[#E2E8F0] px-3 py-2 text-sm"
                />
                {errors.email && (
                  <p className="mt-1 text-xs text-[#DC2626]">{errors.email.message}</p>
                )}
              </div>
              <div>
                <label className="block text-sm font-medium text-[#0F172A] mb-1">Department</label>
                <input
                  type="text"
                  placeholder="e.g., Electrical & HVAC"
                  {...register('department')}
                  className="w-full rounded-md border border-[#E2E8F0] px-3 py-2 text-sm"
                />
                {errors.department && (
                  <p className="mt-1 text-xs text-[#DC2626]">{errors.department.message}</p>
                )}
              </div>
              <div>
                <label className="block text-sm font-medium text-[#0F172A] mb-1">Phone</label>
                <input
                  type="tel"
                  {...register('phone')}
                  className="w-full rounded-md border border-[#E2E8F0] px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-[#0F172A] mb-1">
                  Temporary Password
                </label>
                <input
                  type="password"
                  {...register('password')}
                  className="w-full rounded-md border border-[#E2E8F0] px-3 py-2 text-sm"
                />
                {errors.password && (
                  <p className="mt-1 text-xs text-[#DC2626]">{errors.password.message}</p>
                )}
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 text-sm font-medium border border-[#E2E8F0] rounded-md"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium bg-[#2563EB] text-white rounded-md hover:bg-blue-700 disabled:opacity-50"
                >
                  {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
                  Create Staff
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
