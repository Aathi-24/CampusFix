import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Loader2, User as UserIcon } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { userService } from '../../services/user.service';
import { RoleBadge } from '../../components/common/Badges';
import { formatDate, getApiErrorMessage } from '../../utils/formatters';

const profileSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters'),
  department: z.string().trim().min(2, 'Department is required'),
  phone: z.string().trim().optional(),
});

type ProfileValues = z.infer<typeof profileSchema>;

export function ProfilePage() {
  const { user, setUser } = useAuth();
  const { showToast } = useToast();

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ProfileValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      name: user?.name || '',
      department: user?.department || '',
      phone: user?.phone || '',
    },
  });

  if (!user) return null;

  const onSubmit = async (values: ProfileValues) => {
    try {
      const updated = await userService.updateProfile(user._id, values);
      setUser(updated);
      showToast('Profile updated successfully.', 'success');
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Failed to update profile'), 'error');
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="bg-white border border-[#E2E8F0] rounded-lg p-6 shadow-sm flex items-center gap-4">
        <div className="h-14 w-14 rounded-full bg-[#2563EB] text-white flex items-center justify-center text-xl font-bold">
          {user.name.charAt(0).toUpperCase()}
        </div>
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-lg font-bold text-[#0F172A]">{user.name}</h2>
            <RoleBadge role={user.role} />
          </div>
          <p className="text-sm text-[#64748B]">{user.email}</p>
          <p className="text-xs text-[#64748B] mt-0.5">Member since {formatDate(user.createdAt)}</p>
        </div>
      </div>

      <div className="bg-white border border-[#E2E8F0] rounded-lg p-6 shadow-sm">
        <div className="flex items-center gap-2 mb-4">
          <UserIcon className="h-5 w-5 text-[#2563EB]" />
          <h3 className="text-base font-semibold text-[#0F172A]">Account Information</h3>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-[#0F172A] mb-1">Full Name</label>
            <input
              type="text"
              {...register('name')}
              className="w-full rounded-md border border-[#E2E8F0] px-3 py-2 text-sm"
            />
            {errors.name && <p className="mt-1 text-xs text-[#DC2626]">{errors.name.message}</p>}
          </div>

          <div>
            <label className="block text-sm font-medium text-[#0F172A] mb-1">Department</label>
            <input
              type="text"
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

          <div className="pt-2">
            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-[#2563EB] text-white text-sm font-medium hover:bg-blue-700 disabled:opacity-50"
            >
              {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
              Save Changes
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
