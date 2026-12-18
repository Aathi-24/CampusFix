import { FormEvent, useState } from 'react';
import { Lock, MessageSquare, Send } from 'lucide-react';
import { CommentItem, UserRole } from '../../types';
import { formatDateTime } from '../../utils/formatters';
import { RoleBadge } from '../common/Badges';

interface CommentSectionProps {
  comments: CommentItem[];
  userRole: UserRole;
  isSubmitting: boolean;
  onAddComment: (message: string, isInternal: boolean) => Promise<void>;
}

export function CommentSection({
  comments,
  userRole,
  isSubmitting,
  onAddComment,
}: CommentSectionProps) {
  const [message, setMessage] = useState('');
  const [isInternal, setIsInternal] = useState(false);

  const canPostInternal = userRole === 'STAFF' || userRole === 'ADMIN';

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!message.trim()) return;
    await onAddComment(message.trim(), canPostInternal ? isInternal : false);
    setMessage('');
    setIsInternal(false);
  };

  return (
    <div className="bg-white border border-[#E2E8F0] rounded-lg p-5 shadow-sm">
      <div className="flex items-center gap-2 mb-4">
        <MessageSquare className="h-5 w-5 text-[#2563EB]" />
        <h3 className="text-base font-semibold text-[#0F172A]">
          Comments &amp; Communication ({comments.length})
        </h3>
      </div>

      <div className="space-y-3 max-h-96 overflow-y-auto pr-1">
        {comments.length === 0 ? (
          <p className="text-sm text-[#64748B] py-4 text-center border border-dashed border-[#E2E8F0] rounded-md">
            No comments yet. Start a conversation below.
          </p>
        ) : (
          comments.map((comment) => (
            <div
              key={comment._id}
              className={`rounded-lg border p-3.5 ${
                comment.isInternal
                  ? 'bg-amber-50/70 border-amber-200'
                  : 'bg-[#F8FAFC] border-[#E2E8F0]'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold text-[#0F172A]">
                    {comment.author?.name || 'Unknown'}
                  </span>
                  {comment.author?.role && <RoleBadge role={comment.author.role} />}
                  {comment.isInternal && (
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-800 bg-amber-100 px-2 py-0.5 rounded">
                      <Lock className="h-3 w-3" />
                      Internal Note
                    </span>
                  )}
                </div>
                <span className="text-xs text-[#64748B]">{formatDateTime(comment.createdAt)}</span>
              </div>
              <p className="mt-2 text-sm text-[#0F172A] whitespace-pre-wrap">{comment.message}</p>
            </div>
          ))
        )}
      </div>

      <form onSubmit={handleSubmit} className="mt-4 pt-4 border-t border-[#E2E8F0]">
        <textarea
          rows={3}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Write a comment or update..."
          className="w-full rounded-md border border-[#E2E8F0] px-3 py-2 text-sm text-[#0F172A] placeholder:text-[#64748B] focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-blue-500/20"
        />
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
          {canPostInternal ? (
            <label className="inline-flex items-center gap-2 text-sm text-[#64748B] cursor-pointer">
              <input
                type="checkbox"
                checked={isInternal}
                onChange={(e) => setIsInternal(e.target.checked)}
                className="rounded border-[#E2E8F0] text-[#2563EB] focus:ring-[#2563EB]"
              />
              <Lock className="h-3.5 w-3.5 text-amber-600" />
              <span>Internal note (visible to staff &amp; admins only)</span>
            </label>
          ) : (
            <span />
          )}

          <button
            type="submit"
            disabled={isSubmitting || !message.trim()}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-[#2563EB] text-white text-sm font-medium hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            <Send className="h-4 w-4" />
            {isSubmitting ? 'Posting...' : 'Post Comment'}
          </button>
        </div>
      </form>
    </div>
  );
}
