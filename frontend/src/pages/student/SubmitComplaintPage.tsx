import { ChangeEvent, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Loader2, Upload, X } from 'lucide-react';
import { complaintService } from '../../services/complaint.service';
import { useToast } from '../../context/ToastContext';
import { COMPLAINT_CATEGORIES, STUDENT_PRIORITIES } from '../../utils/constants';
import { getApiErrorMessage } from '../../utils/formatters';

const MAX_FILE_SIZE = 5 * 1024 * 1024;
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

const submitSchema = z.object({
  title: z.string().trim().min(5, 'Title must be at least 5 characters').max(150),
  description: z.string().trim().min(10, 'Description must be at least 10 characters').max(2000),
  category: z.enum(COMPLAINT_CATEGORIES as [string, ...string[]], {
    errorMap: () => ({ message: 'Please select a category' }),
  }),
  location: z.string().trim().min(2, 'Campus building or location is required').max(120),
  room: z.string().trim().max(60).optional(),
  priority: z.enum(['LOW', 'MEDIUM', 'HIGH']),
});

type SubmitValues = z.infer<typeof submitSchema>;

export function SubmitComplaintPage() {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState('');

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<SubmitValues>({
    resolver: zodResolver(submitSchema),
    defaultValues: {
      priority: 'MEDIUM',
      category: COMPLAINT_CATEGORIES[0],
    },
  });

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    setFileError('');
    const file = e.target.files?.[0];
    if (!file) {
      setSelectedFile(null);
      return;
    }
    if (!ALLOWED_TYPES.includes(file.type)) {
      setFileError('Only JPEG, PNG, and WebP images are accepted.');
      setSelectedFile(null);
      return;
    }
    if (file.size > MAX_FILE_SIZE) {
      setFileError('Image size must be 5 MB or less.');
      setSelectedFile(null);
      return;
    }
    setSelectedFile(file);
  };

  const onSubmit = async (values: SubmitValues) => {
    if (fileError) return;
    try {
      const created = await complaintService.create({
        title: values.title,
        description: values.description,
        category: values.category as (typeof COMPLAINT_CATEGORIES)[number],
        location: values.location,
        room: values.room,
        priority: values.priority,
        attachment: selectedFile,
      });
      showToast(`Complaint ${created.complaintId} submitted!`, 'success');
      navigate(`/complaints/${created._id}`);
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Failed to submit complaint'), 'error');
    }
  };

  return (
    <div className="max-w-3xl mx-auto">
      <div className="bg-white border border-[#E2E8F0] rounded-lg p-6 sm:p-8 shadow-sm">
        <h2 className="text-xl font-bold text-[#0F172A]">Submit a New Complaint</h2>
        <p className="text-sm text-[#64748B] mt-1">
          Provide clear details so our maintenance team can resolve the issue quickly.
        </p>

        <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-5" noValidate>
          <div>
            <label htmlFor="title" className="block text-sm font-medium text-[#0F172A] mb-1">
              Complaint Title <span className="text-[#DC2626]">*</span>
            </label>
            <input
              id="title"
              type="text"
              placeholder="e.g., Projector not turning on in Lecture Hall 204"
              {...register('title')}
              className="w-full rounded-md border border-[#E2E8F0] px-3 py-2 text-sm text-[#0F172A] focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            />
            {errors.title && <p className="mt-1 text-xs text-[#DC2626]">{errors.title.message}</p>}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="category" className="block text-sm font-medium text-[#0F172A] mb-1">
                Category <span className="text-[#DC2626]">*</span>
              </label>
              <select
                id="category"
                {...register('category')}
                className="w-full rounded-md border border-[#E2E8F0] px-3 py-2 text-sm text-[#0F172A] bg-white focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              >
                {COMPLAINT_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
              {errors.category && (
                <p className="mt-1 text-xs text-[#DC2626]">{errors.category.message}</p>
              )}
            </div>

            <div>
              <label htmlFor="priority" className="block text-sm font-medium text-[#0F172A] mb-1">
                Priority Level <span className="text-[#DC2626]">*</span>
              </label>
              <select
                id="priority"
                {...register('priority')}
                className="w-full rounded-md border border-[#E2E8F0] px-3 py-2 text-sm text-[#0F172A] bg-white focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              >
                {STUDENT_PRIORITIES.map((p) => (
                  <option key={p} value={p}>
                    {p.charAt(0) + p.slice(1).toLowerCase()}
                  </option>
                ))}
              </select>
              <p className="mt-1 text-xs text-[#64748B]">
                Administrators can escalate priority to Urgent if required.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="location" className="block text-sm font-medium text-[#0F172A] mb-1">
                Campus Building / Location <span className="text-[#DC2626]">*</span>
              </label>
              <input
                id="location"
                type="text"
                placeholder="e.g., Academic Block B"
                {...register('location')}
                className="w-full rounded-md border border-[#E2E8F0] px-3 py-2 text-sm text-[#0F172A] focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              />
              {errors.location && (
                <p className="mt-1 text-xs text-[#DC2626]">{errors.location.message}</p>
              )}
            </div>

            <div>
              <label htmlFor="room" className="block text-sm font-medium text-[#0F172A] mb-1">
                Room Number / Specific Area
              </label>
              <input
                id="room"
                type="text"
                placeholder="e.g., Room 204, 2nd Floor"
                {...register('room')}
                className="w-full rounded-md border border-[#E2E8F0] px-3 py-2 text-sm text-[#0F172A] focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              />
            </div>
          </div>

          <div>
            <label htmlFor="description" className="block text-sm font-medium text-[#0F172A] mb-1">
              Detailed Description <span className="text-[#DC2626]">*</span>
            </label>
            <textarea
              id="description"
              rows={4}
              placeholder="Describe the issue clearly, including when it started and any safety concerns..."
              {...register('description')}
              className="w-full rounded-md border border-[#E2E8F0] px-3 py-2 text-sm text-[#0F172A] focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            />
            {errors.description && (
              <p className="mt-1 text-xs text-[#DC2626]">{errors.description.message}</p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-[#0F172A] mb-1">
              Supporting Image (Optional)
            </label>
            <div className="border border-dashed border-[#E2E8F0] rounded-lg p-4 bg-[#F8FAFC]">
              {selectedFile ? (
                <div className="flex items-center justify-between gap-3">
                  <span className="text-sm text-[#0F172A] truncate">
                    {selectedFile.name} ({(selectedFile.size / 1024 / 1024).toFixed(2)} MB)
                  </span>
                  <button
                    type="button"
                    onClick={() => setSelectedFile(null)}
                    className="text-[#64748B] hover:text-[#DC2626]"
                    aria-label="Remove image"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              ) : (
                <label className="flex flex-col items-center justify-center cursor-pointer py-2">
                  <Upload className="h-6 w-6 text-[#64748B] mb-1.5" />
                  <span className="text-sm font-medium text-[#2563EB]">Click to upload image</span>
                  <span className="text-xs text-[#64748B] mt-0.5">
                    JPEG, PNG, or WebP up to 5 MB
                  </span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                </label>
              )}
            </div>
            {fileError && <p className="mt-1 text-xs text-[#DC2626]">{fileError}</p>}
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => navigate('/complaints')}
              className="px-4 py-2 rounded-md border border-[#E2E8F0] bg-white text-sm font-medium text-[#0F172A] hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-md bg-[#2563EB] text-white text-sm font-medium hover:bg-blue-700 disabled:opacity-50"
            >
              {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
              {isSubmitting ? 'Submitting...' : 'Submit Complaint'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
