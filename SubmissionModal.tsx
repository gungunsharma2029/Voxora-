import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import {
  Submission,
  Status,
  Priority,
  Department,
  DEPARTMENTS,
  PRIORITIES,
  STATUSES,
  AuthUser,
  AIAnalysisResult,
  Category,
} from '../types';
import {
  X,
  Clock,
  User,
  Shield,
  MessageSquare,
  Sparkles,
  Send,
  Building,
  CheckCircle2,
  AlertCircle,
  Cpu,
  ThumbsUp,
  RefreshCw,
  AlertTriangle,
  ArrowRight,
  FileSearch,
  Check,
  Star,
  Trash2,
} from 'lucide-react';

interface SubmissionModalProps {
  submission: Submission | null;
  currentUser: AuthUser;
  allSubmissions?: Submission[];
  onClose: () => void;
  onUpdateSubmission: (id: string, updates: Partial<Submission>) => void;
  onAddComment: (
    submissionId: string,
    comment: { author: string; authorRole: 'user' | 'admin'; text: string }
  ) => void;
  onVote?: (submissionId: string) => void;
  onDelete?: (submissionId: string) => void;
}

export const SubmissionModal: React.FC<SubmissionModalProps> = ({
  submission,
  currentUser,
  allSubmissions = [],
  onClose,
  onUpdateSubmission,
  onAddComment,
  onVote,
  onDelete,
}) => {
  if (!submission) return null;

  const isAdmin = currentUser.role === 'admin';
  const isAuthor =
    (Boolean(submission.authorEmail) && submission.authorEmail?.toLowerCase().trim() === currentUser.email.toLowerCase().trim()) ||
    (Boolean(submission.submitterEmail) && submission.submitterEmail?.toLowerCase().trim() === currentUser.email.toLowerCase().trim());
  const canDelete = isAdmin || isAuthor;
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [commentText, setCommentText] = useState('');
  const [isSubmittingComment, setIsSubmittingComment] = useState(false);

  // Administrative controls state
  const [selectedStatus, setSelectedStatus] = useState<Status>(submission.status);
  const [selectedDepartment, setSelectedDepartment] = useState<Department>(submission.department);
  const [selectedPriority, setSelectedPriority] = useState<Priority>(submission.priority);
  const [selectedRating, setSelectedRating] = useState<number | null>(
    typeof submission.adminRating === 'number' ? submission.adminRating : null
  );
  const [adminActionSuccess, setAdminActionSuccess] = useState<string | null>(null);

  // AI Analysis state
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisError, setAnalysisError] = useState<string | null>(null);
  const [currentAnalysis, setCurrentAnalysis] = useState<AIAnalysisResult | null>(
    submission.aiAnalysis || null
  );

  // Lock body scroll and listen for Escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = originalOverflow;
    };
  }, [onClose]);

  // Keep admin inputs in sync if submission prop changes
  useEffect(() => {
    setSelectedStatus(submission.status);
    setSelectedDepartment(submission.department);
    setSelectedPriority(submission.priority);
    setSelectedRating(typeof submission.adminRating === 'number' ? submission.adminRating : null);
    if (submission.aiAnalysis) {
      setCurrentAnalysis(submission.aiAnalysis);
    }
  }, [submission]);

  // Trigger AI Analysis automatically on first open if not analyzed yet
  useEffect(() => {
    if (!submission.aiAnalysis && !currentAnalysis && !isAnalyzing && !analysisError) {
      runAIAnalysis();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [submission.id]);

  const runAIAnalysis = async () => {
    setIsAnalyzing(true);
    setAnalysisError(null);

    try {
      const response = await fetch('/api/ai/analyze-submission', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          submission: {
            id: submission.id,
            title: submission.title,
            description: submission.description,
            type: submission.type,
            category: submission.category,
          },
          existingSubmissions: allSubmissions.map((s) => ({
            id: s.id,
            title: s.title,
            description: s.description,
            category: s.category,
            type: s.type,
          })),
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.error || data.message || 'AI backend failed to process submission.');
      }

      const analysis: AIAnalysisResult = data.analysis;
      setCurrentAnalysis(analysis);

      // Persist to local storage and trigger update
      onUpdateSubmission(submission.id, { aiAnalysis: analysis });
    } catch (err) {
      console.error('AI Analysis request failed:', err);
      setAnalysisError(
        err instanceof Error
          ? err.message
          : 'Could not connect to Voxora AI backend inference service.'
      );
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleApplySuggestedDepartment = (dept: Department) => {
    setSelectedDepartment(dept);
    onUpdateSubmission(submission.id, { department: dept });
    setAdminActionSuccess(`Assigned department updated to: ${dept}`);
    setTimeout(() => setAdminActionSuccess(null), 3500);
  };

  const handleApplySuggestedPriority = (priority: Priority) => {
    setSelectedPriority(priority);
    onUpdateSubmission(submission.id, { priority });
    setAdminActionSuccess(`Ticket priority updated to: ${priority}`);
    setTimeout(() => setAdminActionSuccess(null), 3500);
  };

  const handleSaveAIToLog = () => {
    if (!currentAnalysis) return;
    const aiNote = `[AI Triage Report]
• Predicted Category: ${currentAnalysis.predictedCategory}
• Sentiment: ${currentAnalysis.sentiment} (${currentAnalysis.sentimentScore > 0 ? '+' : ''}${currentAnalysis.sentimentScore})
• Suggested Priority: ${currentAnalysis.suggestedPriority}
• Recommended Department: ${currentAnalysis.suggestedDepartment}
• Duplicate Status: ${currentAnalysis.isDuplicate ? `Duplicate of ${currentAnalysis.duplicateTicketId}` : 'Unique'}

Executive Summary:
${currentAnalysis.executiveSummary}

Action Recommendations:
${currentAnalysis.actionableRecommendations.map((r, i) => `${i + 1}. ${r}`).join('\n')}`;

    onAddComment(submission.id, {
      author: 'Voxora Intelligence Engine',
      authorRole: 'admin',
      text: aiNote,
    });
    setAdminActionSuccess('AI Triage Report posted to ticket activity log.');
    setTimeout(() => setAdminActionSuccess(null), 3500);
  };

  const isUserVoted =
    Array.isArray(submission.votedBy) &&
    submission.votedBy.includes(currentUser.email.toLowerCase().trim());

  const handleStatusChange = (newStatus: Status) => {
    setSelectedStatus(newStatus);
    onUpdateSubmission(submission.id, { status: newStatus });
    setAdminActionSuccess(`Status updated to ${newStatus}`);
    setTimeout(() => setAdminActionSuccess(null), 3000);
  };

  const handleDepartmentChange = (newDept: Department) => {
    setSelectedDepartment(newDept);
    onUpdateSubmission(submission.id, { department: newDept });
    setAdminActionSuccess(`Assigned to ${newDept}`);
    setTimeout(() => setAdminActionSuccess(null), 3000);
  };

  const handlePriorityChange = (newPriority: Priority) => {
    setSelectedPriority(newPriority);
    onUpdateSubmission(submission.id, { priority: newPriority });
    setAdminActionSuccess(`Priority set to ${newPriority}`);
    setTimeout(() => setAdminActionSuccess(null), 3000);
  };

  const handleAdminRatingChange = (nextRating: number | null) => {
    setSelectedRating(nextRating);
    onUpdateSubmission(submission.id, {
      adminRating: nextRating,
      adminRatedAt: nextRating ? new Date().toISOString() : null,
    });
    setAdminActionSuccess(
      nextRating ? `Admin rating updated to ${nextRating} / 5 stars` : 'Admin rating cleared'
    );
    setTimeout(() => setAdminActionSuccess(null), 3000);
  };

  const handlePostComment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentText.trim()) return;

    setIsSubmittingComment(true);
    onAddComment(submission.id, {
      author: isAdmin ? 'Institutional Administration' : currentUser.email,
      authorRole: currentUser.role,
      text: commentText.trim(),
    });
    setCommentText('');
    setIsSubmittingComment(false);
  };

  const getStatusColor = (status: Status) => {
    switch (status) {
      case 'Open':
        return 'text-amber-300 bg-amber-500/15 border-amber-500/30';
      case 'In Progress':
        return 'text-cyan-300 bg-cyan-500/15 border-cyan-500/30';
      case 'Resolved':
        return 'text-emerald-300 bg-emerald-500/15 border-emerald-500/30';
      default:
        return 'text-slate-300 bg-slate-500/15 border-slate-500/30';
    }
  };

  const getPriorityColor = (priority: Priority) => {
    switch (priority) {
      case 'Urgent':
        return 'text-rose-300 bg-rose-500/15 border-rose-500/30';
      case 'High':
        return 'text-orange-300 bg-orange-500/15 border-orange-500/30';
      case 'Medium':
        return 'text-violet-300 bg-violet-500/15 border-violet-500/30';
      case 'Low':
        return 'text-slate-400 bg-slate-500/15 border-slate-500/30';
    }
  };

  const getSentimentBadge = (sentiment: string) => {
    switch (sentiment) {
      case 'Positive':
        return 'text-emerald-300 bg-emerald-500/15 border-emerald-500/30';
      case 'Neutral':
        return 'text-cyan-300 bg-cyan-500/15 border-cyan-500/30';
      case 'Negative':
        return 'text-amber-300 bg-amber-500/15 border-amber-500/30';
      case 'Critical':
        return 'text-rose-300 bg-rose-500/15 border-rose-500/30';
      default:
        return 'text-slate-300 bg-slate-500/15 border-slate-500/30';
    }
  };

  const effectiveRating = selectedRating !== null ? selectedRating : submission.adminRating;

  // Render via React Portal to ensure ONLY ONE instance is mounted directly onto document.body
  return createPortal(
    <div
      className="fixed inset-0 z-50 overflow-y-auto bg-black/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-6 animate-fade-in"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-ticket-title"
    >
      <div
        className="bg-[#151B2E] rounded-2xl shadow-2xl w-full max-w-3xl overflow-hidden border border-white/10 flex flex-col max-h-[88vh] relative my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top ambient glow line */}
        <div className="absolute top-0 inset-x-0 h-[2px] bg-gradient-to-r from-violet-600 via-cyan-400 to-indigo-500" />

        {/* Modal Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/10 bg-[#0E1527]/90 shrink-0">
          <div className="flex items-center gap-3">
            <span className="font-mono text-xs font-semibold px-2.5 py-1 bg-white/5 rounded-md border border-white/10 text-cyan-300 shadow-sm">
              {submission.id}
            </span>
            {submission.type === 'Suggestion' ? (
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full border border-amber-500/40 bg-amber-500/15 text-amber-300 shadow-[0_0_10px_rgba(245,158,11,0.15)]">
                <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                <span>
                  {effectiveRating
                    ? `Admin Rating: ${effectiveRating}/5 ★`
                    : 'Admin Rating: Pending'}
                </span>
              </span>
            ) : (
              <span
                className={`text-xs font-semibold px-2.5 py-1 rounded-full border ${getStatusColor(
                  submission.status
                )}`}
              >
                {submission.status}
              </span>
            )}
            <span className="text-xs font-medium text-slate-400 hidden sm:inline">
              {submission.type} · {submission.category}
            </span>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white hover:bg-white/10 rounded-lg transition-colors cursor-pointer"
            aria-label="Close details dialog"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Scrollable Body */}
        <div className="p-6 overflow-y-auto space-y-6 flex-1 text-slate-100">
          {adminActionSuccess && (
            <div className="p-3 bg-emerald-500/15 border border-emerald-500/30 rounded-xl flex items-center gap-2 text-xs font-medium text-emerald-300 animate-fade-in">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>{adminActionSuccess}</span>
            </div>
          )}

          {/* Submission Main Details */}
          <div>
            <div className="flex items-start justify-between gap-4">
              <h2 id="modal-ticket-title" className="text-xl font-bold text-white leading-snug">
                {submission.title}
              </h2>

              {onVote && (
                <button
                  type="button"
                  onClick={() => onVote(submission.id)}
                  title={isUserVoted ? 'Remove your vote' : 'Vote for this item'}
                  className={`btn-vote-glow inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-semibold border shrink-0 cursor-pointer ${
                    isUserVoted
                      ? 'bg-gradient-to-r from-violet-600 to-indigo-600 text-white border-violet-500 shadow-md shadow-violet-500/30'
                      : 'bg-white/5 border-white/10 text-slate-300 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <ThumbsUp
                    className={`w-4 h-4 ${
                      isUserVoted ? 'fill-white text-white' : 'text-slate-400'
                    }`}
                  />
                  <span>{isUserVoted ? 'Upvoted' : 'Vote'}</span>
                  <span
                    className={`font-mono tabular-nums font-bold ml-1 px-1.5 py-0.2 rounded text-[11px] ${
                      isUserVoted ? 'bg-violet-700 text-white' : 'bg-white/10 text-slate-200'
                    }`}
                  >
                    {submission.votes || 0}
                  </span>
                </button>
              )}
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-y-2 gap-x-4 text-xs text-slate-400">
              <div className="flex items-center gap-1.5">
                <User className="w-3.5 h-3.5 text-slate-400" />
                <span>
                  {submission.isAnonymous ? (
                    <span className="italic text-slate-400">Submitted Anonymously</span>
                  ) : (
                    <span className="text-slate-300 font-mono">{submission.submitterEmail}</span>
                  )}
                </span>
              </div>
              <span aria-hidden="true" className="text-slate-600">·</span>
              <div className="flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-slate-400" />
                <span>
                  {new Date(submission.createdAt).toLocaleDateString(undefined, {
                    year: 'numeric',
                    month: 'short',
                    day: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </span>
              </div>

              {submission.type === 'Issue' ? (
                <>
                  <span aria-hidden="true" className="text-slate-600">·</span>
                  <div className="flex items-center gap-1.5">
                    <Building className="w-3.5 h-3.5 text-slate-400" />
                    <span>
                      Assigned: <strong className="text-white font-semibold">{submission.department}</strong>
                    </span>
                  </div>
                  <span aria-hidden="true" className="text-slate-600">·</span>
                  <div className="flex items-center gap-1.5">
                    <span>Priority:</span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[11px] font-semibold border ${getPriorityColor(
                        submission.priority
                      )}`}
                    >
                      {submission.priority}
                    </span>
                  </div>
                </>
              ) : (
                <>
                  <span aria-hidden="true" className="text-slate-600">·</span>
                  <div className="flex items-center gap-1.5 text-amber-300 font-semibold">
                    <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                    <span>
                      {effectiveRating
                        ? `Admin Rating: ${effectiveRating} / 5 Stars`
                        : 'Awaiting Admin Rating'}
                    </span>
                  </div>
                </>
              )}
            </div>

            {/* Description box */}
            <div className="mt-4 p-4 bg-[#0B1020]/80 rounded-xl border border-white/10 transition-all hover:border-white/20">
              <h4 className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-2">
                Submission Description
              </h4>
              <p className="text-sm text-slate-200 whitespace-pre-wrap leading-relaxed">
                {submission.description}
              </p>
            </div>

            {/* ADMIN RATING CARD (Visible to ALL users when viewing a campus suggestion) */}
            {submission.type === 'Suggestion' && (
              <div className="mt-4 p-4 rounded-xl border border-amber-500/30 bg-gradient-to-r from-amber-500/15 via-[#151B2E] to-amber-500/5 shadow-lg shadow-amber-500/5 space-y-2">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] font-bold text-amber-400 uppercase tracking-wider flex items-center gap-1">
                        <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                        <span>Admin Innovation Rating (Visible to all)</span>
                      </span>
                      {effectiveRating ? (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-400/20 text-amber-200 border border-amber-400/30">
                          Evaluated by Administration
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-white/5 text-slate-400 border border-white/10">
                          Pending Evaluation
                        </span>
                      )}
                    </div>
                    <div className="mt-1 flex items-center gap-3">
                      {effectiveRating ? (
                        <div className="flex flex-wrap items-center gap-2.5">
                          <div className="flex items-center gap-1">
                            {[1, 2, 3, 4, 5].map((star) => (
                              <Star
                                key={star}
                                className={`w-5 h-5 ${
                                  star <= (effectiveRating || 0)
                                    ? 'fill-amber-400 text-amber-400 drop-shadow-[0_0_8px_rgba(251,191,36,0.6)]'
                                    : 'text-slate-600'
                                }`}
                              />
                            ))}
                          </div>
                          <span className="text-base font-extrabold text-amber-300 font-mono">
                            {effectiveRating} / 5
                          </span>
                          <span className="text-xs text-slate-300 font-medium">
                            —{' '}
                            {effectiveRating === 5
                              ? 'Outstanding Strategic Priority'
                              : effectiveRating === 4
                              ? 'High Impact Innovation'
                              : effectiveRating === 3
                              ? 'Promising & Feasible Idea'
                              : effectiveRating === 2
                              ? 'Moderate Campus Feasibility'
                              : 'Low Feasibility / Narrow Scope'}
                          </span>
                        </div>
                      ) : (
                        <div className="flex items-center gap-2 text-slate-400 text-xs">
                          <Clock className="w-4 h-4 text-slate-400" />
                          <span>This campus proposal is currently in the institutional evaluation queue.</span>
                        </div>
                      )}
                    </div>
                  </div>

                  {submission.adminRatedAt && (
                    <span className="text-[11px] text-slate-400 font-mono self-start sm:self-auto">
                      Evaluated on{' '}
                      {new Date(submission.adminRatedAt).toLocaleDateString(undefined, {
                        year: 'numeric',
                        month: 'short',
                        day: 'numeric',
                      })}
                    </span>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* ADMIN CONTROLS (Only visible if Admin) */}
          {isAdmin && (
            submission.type === 'Suggestion' ? (
              /* ADMIN'S SUGGESTION CONSOLE: Interactive Rating Controls (Assigned department, adoption status & feasibility priority removed) */
              <div className="p-4 bg-gradient-to-r from-amber-500/15 via-[#151B2E] to-amber-500/10 rounded-xl border border-amber-500/30 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Shield className="w-4 h-4 text-amber-400" />
                    <h3 className="text-sm font-bold text-white">
                      Admin Suggestion Rating Console
                    </h3>
                  </div>
                  <span className="text-[11px] text-amber-300/90 font-medium hidden sm:inline">
                    Rating set by admin · Publicly visible to all users
                  </span>
                </div>

                <div className="space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                    <label className="block text-[11px] font-bold text-slate-300 uppercase tracking-wider">
                      Set Rating for this Proposal (1 - 5 Stars)
                    </label>

                    {/* Quick Dropdown Selector */}
                    <select
                      value={effectiveRating || ''}
                      onChange={(e) => {
                        const val = e.target.value ? Number(e.target.value) : null;
                        handleAdminRatingChange(val);
                      }}
                      className="text-xs bg-[#0B1020] border border-amber-500/40 rounded-xl px-3 py-1.5 text-amber-200 font-semibold focus:outline-none focus:border-amber-400 hover:border-amber-400 cursor-pointer transition-all self-start sm:self-auto"
                    >
                      <option value="" className="bg-[#151B2E] text-slate-300">
                        Select Rating (Unrated)
                      </option>
                      <option value="5" className="bg-[#151B2E] text-amber-300">
                        ★★★★★ 5 Stars (Outstanding)
                      </option>
                      <option value="4" className="bg-[#151B2E] text-amber-300">
                        ★★★★☆ 4 Stars (High Impact)
                      </option>
                      <option value="3" className="bg-[#151B2E] text-amber-300">
                        ★★★☆☆ 3 Stars (Promising)
                      </option>
                      <option value="2" className="bg-[#151B2E] text-amber-300">
                        ★★☆☆☆ 2 Stars (Moderate)
                      </option>
                      <option value="1" className="bg-[#151B2E] text-amber-300">
                        ★☆☆☆☆ 1 Star (Low Impact)
                      </option>
                    </select>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {[1, 2, 3, 4, 5].map((star) => {
                      const isSelected = effectiveRating === star;
                      const isAtOrBelow = (effectiveRating || 0) >= star;
                      return (
                        <button
                          key={star}
                          type="button"
                          onClick={() => {
                            const nextRating = effectiveRating === star ? null : star;
                            handleAdminRatingChange(nextRating);
                          }}
                          className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                            isSelected
                              ? 'bg-amber-400 text-black border border-amber-300 shadow-lg shadow-amber-400/30 scale-105'
                              : isAtOrBelow
                              ? 'bg-amber-500/20 text-amber-200 border border-amber-500/40'
                              : 'bg-[#0B1020] text-slate-400 hover:text-white border border-white/10 hover:border-amber-500/40'
                          }`}
                        >
                          <Star
                            className={`w-3.5 h-3.5 ${
                              isSelected
                                ? 'fill-black text-black'
                                : isAtOrBelow
                                ? 'fill-amber-400 text-amber-400'
                                : 'text-slate-400'
                            }`}
                          />
                          <span>
                            {star} Star{star > 1 ? 's' : ''}
                          </span>
                        </button>
                      );
                    })}

                    {effectiveRating && (
                      <button
                        type="button"
                        onClick={() => handleAdminRatingChange(null)}
                        className="text-[11px] text-slate-400 hover:text-rose-400 px-2.5 py-1.5 rounded-lg border border-white/10 hover:border-rose-500/30 transition-colors cursor-pointer ml-auto"
                      >
                        Clear rating
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ) : (
              /* GRIEVANCE REPORT CONTROLS (Status, Department, Priority for breakdown / complaint tickets) */
              <div className="p-4 bg-violet-600/10 rounded-xl border border-violet-500/20 space-y-4">
                <div className="flex items-center gap-2">
                  <Shield className="w-4 h-4 text-violet-400" />
                  <h3 className="text-sm font-bold text-white">
                    Grievance Administrative Controls
                  </h3>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {/* Status selector */}
                  <div>
                    <label className="block text-[11px] font-bold text-slate-300 uppercase tracking-wider mb-1.5">
                      Update Status
                    </label>
                    <select
                      value={selectedStatus}
                      onChange={(e) => handleStatusChange(e.target.value as Status)}
                      className="w-full text-xs bg-[#0B1020] border border-white/15 rounded-xl px-3 py-2 font-medium text-white focus:outline-none focus:border-violet-500 hover:border-violet-500/40 transition-all cursor-pointer"
                    >
                      {STATUSES.map((st) => (
                        <option key={st} value={st} className="bg-[#151B2E] text-white">
                          {st}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Department selector */}
                  <div>
                    <label className="block text-[11px] font-bold text-slate-300 uppercase tracking-wider mb-1.5">
                      Assign Department
                    </label>
                    <select
                      value={selectedDepartment}
                      onChange={(e) => handleDepartmentChange(e.target.value as Department)}
                      className="w-full text-xs bg-[#0B1020] border border-white/15 rounded-xl px-3 py-2 font-medium text-white focus:outline-none focus:border-violet-500 hover:border-violet-500/40 truncate transition-all cursor-pointer"
                    >
                      {DEPARTMENTS.map((dept) => (
                        <option key={dept} value={dept} className="bg-[#151B2E] text-white">
                          {dept}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Priority selector */}
                  <div>
                    <label className="block text-[11px] font-bold text-slate-300 uppercase tracking-wider mb-1.5">
                      Set Priority
                    </label>
                    <select
                      value={selectedPriority}
                      onChange={(e) => handlePriorityChange(e.target.value as Priority)}
                      className="w-full text-xs bg-[#0B1020] border border-white/15 rounded-xl px-3 py-2 font-medium text-white focus:outline-none focus:border-violet-500 hover:border-violet-500/40 transition-all cursor-pointer"
                    >
                      {PRIORITIES.map((pri) => (
                        <option key={pri} value={pri} className="bg-[#151B2E] text-white">
                          {pri}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>
            )
          )}

          {/* AI ANALYSIS SECTION: CONNECTED REAL-TIME INTELLIGENCE ENGINE */}
          <div className="rounded-xl border border-white/15 bg-[#0E1527]/85 overflow-hidden shadow-xl transition-all hover:border-cyan-500/40">
            <div className="px-4 py-3 bg-white/[0.03] border-b border-white/10 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center text-cyan-400">
                  <Sparkles className="w-3.5 h-3.5" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-white uppercase tracking-wider">
                      Voxora AI Intelligence
                    </span>
                    <span className="text-[10px] font-mono text-cyan-300 bg-cyan-500/10 border border-cyan-500/20 px-2 py-0.5 rounded-full">
                      Gemini 3.8 Flash
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2">
                {isAnalyzing ? (
                  <div className="flex items-center gap-1.5 text-xs text-cyan-300 bg-cyan-500/10 px-3 py-1 rounded-full border border-cyan-500/30 font-medium animate-pulse">
                    <RefreshCw className="w-3.5 h-3.5 animate-spin text-cyan-400" />
                    <span>Analyzing Ticket...</span>
                  </div>
                ) : currentAnalysis ? (
                  <div className="flex items-center gap-1.5 text-xs text-emerald-300 bg-emerald-500/10 px-3 py-1 rounded-full border border-emerald-500/30 font-medium">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Inference Connected</span>
                  </div>
                ) : analysisError ? (
                  <div className="flex items-center gap-1.5 text-xs text-rose-300 bg-rose-500/10 px-3 py-1 rounded-full border border-rose-500/30 font-medium">
                    <AlertTriangle className="w-3.5 h-3.5 text-rose-400" />
                    <span>Analysis Error</span>
                  </div>
                ) : (
                  <div className="flex items-center gap-1.5 text-xs text-violet-300 bg-violet-500/10 px-3 py-1 rounded-full border border-violet-500/30 font-medium">
                    <Cpu className="w-3.5 h-3.5" />
                    <span>Ready</span>
                  </div>
                )}

                <button
                  type="button"
                  onClick={runAIAnalysis}
                  disabled={isAnalyzing}
                  className="btn-glow-secondary inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-semibold text-cyan-300 bg-cyan-500/10 hover:bg-cyan-500/20 border border-cyan-500/30 rounded-lg cursor-pointer transition-all disabled:opacity-50"
                  title="Run or refresh AI evaluation"
                >
                  <RefreshCw className={`w-3 h-3 ${isAnalyzing ? 'animate-spin' : ''}`} />
                  <span>{currentAnalysis ? 'Re-analyze' : 'Run Analysis'}</span>
                </button>
              </div>
            </div>

            <div className="p-4 space-y-4">
              {/* Error State Banner */}
              {analysisError && (
                <div className="p-3.5 bg-rose-500/15 border border-rose-500/30 rounded-xl flex items-start gap-3 text-xs text-rose-200 animate-fade-in">
                  <AlertTriangle className="w-4 h-4 text-rose-400 mt-0.5 shrink-0" />
                  <div className="space-y-1">
                    <div className="font-semibold text-rose-100">AI Analysis Connection Error</div>
                    <p className="text-[11px] text-rose-200/90 leading-relaxed">{analysisError}</p>
                    <button
                      type="button"
                      onClick={runAIAnalysis}
                      className="mt-2 inline-flex items-center gap-1 text-[11px] font-semibold text-rose-200 underline hover:text-white cursor-pointer"
                    >
                      <span>Retry AI Inference</span>
                    </button>
                  </div>
                </div>
              )}

              {/* Loading State Spinner */}
              {isAnalyzing && (
                <div className="py-8 px-4 text-center rounded-xl bg-[#0B1020]/60 border border-white/5 space-y-3 animate-fade-in">
                  <div className="w-10 h-10 rounded-xl bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center mx-auto text-cyan-400">
                    <RefreshCw className="w-5 h-5 animate-spin" />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-white">
                      Evaluating Ticket via Gemini 3.8 Flash
                    </h4>
                    <p className="text-xs text-slate-400 mt-1 max-w-md mx-auto">
                      Executing automated categorization, sentiment polarity score, priority recommendation, department routing, and duplicate screening.
                    </p>
                  </div>
                </div>
              )}

              {/* Analysis Active Results View */}
              {currentAnalysis && !isAnalyzing && (
                <div className="space-y-4 animate-fade-in">
                  {/* Grid of the 6 AI parameters */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                    {/* 1. Category (Predicted) */}
                    <div className="card-hover-glow p-3.5 bg-[#0B1020]/90 rounded-xl border border-white/10 cursor-default">
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                        Category (Predicted)
                      </span>
                      <div className="mt-2 flex items-center gap-2">
                        <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold text-cyan-300 bg-cyan-500/15 border border-cyan-500/30">
                          {currentAnalysis.predictedCategory}
                        </span>
                        {currentAnalysis.predictedCategory.toLowerCase() ===
                        submission.category.toLowerCase() ? (
                          <span className="text-[10px] text-emerald-400 font-medium flex items-center gap-0.5">
                            <Check className="w-3 h-3" />
                            <span>Matches Stated</span>
                          </span>
                        ) : (
                          <span className="text-[10px] text-slate-400">
                            (Stated: {submission.category})
                          </span>
                        )}
                      </div>
                    </div>

                    {/* 2. Sentiment Analysis */}
                    <div className="card-hover-glow p-3.5 bg-[#0B1020]/90 rounded-xl border border-white/10 cursor-default">
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                        Sentiment Tone
                      </span>
                      <div className="mt-2 flex items-center gap-2">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-xs font-semibold border ${getSentimentBadge(
                            currentAnalysis.sentiment
                          )}`}
                        >
                          {currentAnalysis.sentiment}
                        </span>
                        <span className="text-[11px] font-mono text-slate-400">
                          Score: {currentAnalysis.sentimentScore > 0 ? '+' : ''}
                          {currentAnalysis.sentimentScore.toFixed(2)}
                        </span>
                      </div>
                    </div>

                    {/* 3. Priority (Suggested) */}
                    <div className="card-hover-glow p-3.5 bg-[#0B1020]/90 rounded-xl border border-white/10 cursor-default">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                          Priority (Suggested)
                        </span>
                        {isAdmin && currentAnalysis.suggestedPriority !== submission.priority && (
                          <button
                            type="button"
                            onClick={() =>
                              handleApplySuggestedPriority(currentAnalysis.suggestedPriority)
                            }
                            className="text-[10px] text-cyan-300 hover:text-white underline cursor-pointer"
                          >
                            Apply
                          </button>
                        )}
                      </div>
                      <div className="mt-2 flex items-center gap-2">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-xs font-semibold border ${getPriorityColor(
                            currentAnalysis.suggestedPriority
                          )}`}
                        >
                          {currentAnalysis.suggestedPriority}
                        </span>
                        {currentAnalysis.suggestedPriority === submission.priority ? (
                          <span className="text-[10px] text-emerald-400">Current</span>
                        ) : (
                          <span className="text-[10px] text-amber-300">
                            (Current: {submission.priority})
                          </span>
                        )}
                      </div>
                    </div>

                    {/* 4. Suggested Department */}
                    <div className="card-hover-glow p-3.5 bg-[#0B1020]/90 rounded-xl border border-white/10 cursor-default">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                          Department Routing
                        </span>
                        {isAdmin && currentAnalysis.suggestedDepartment !== submission.department && (
                          <button
                            type="button"
                            onClick={() =>
                              handleApplySuggestedDepartment(currentAnalysis.suggestedDepartment)
                            }
                            className="text-[10px] text-cyan-300 hover:text-white underline cursor-pointer"
                          >
                            Assign
                          </button>
                        )}
                      </div>
                      <div className="mt-2 text-xs font-semibold text-white truncate" title={currentAnalysis.suggestedDepartment}>
                        {currentAnalysis.suggestedDepartment}
                      </div>
                    </div>

                    {/* 5. Duplicate Detection */}
                    <div className="card-hover-glow p-3.5 bg-[#0B1020]/90 rounded-xl border border-white/10 cursor-default">
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                        Duplicate Detection
                      </span>
                      <div className="mt-2">
                        {currentAnalysis.isDuplicate ? (
                          <div className="space-y-1">
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-rose-500/20 text-rose-300 border border-rose-500/30">
                              <AlertTriangle className="w-3 h-3 text-rose-400" />
                              <span>Potential Duplicate</span>
                            </span>
                            {currentAnalysis.duplicateTicketId && (
                              <span className="block text-[11px] font-mono text-cyan-300 mt-0.5">
                                Ref: {currentAnalysis.duplicateTicketId}
                              </span>
                            )}
                          </div>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                            <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                            <span>Unique Submission</span>
                          </span>
                        )}
                      </div>
                    </div>

                    {/* 6. AI Inference Timestamp */}
                    <div className="card-hover-glow p-3.5 bg-[#0B1020]/90 rounded-xl border border-white/10 cursor-default">
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                        Evaluation Timestamp
                      </span>
                      <div className="mt-2 text-xs font-mono text-slate-300">
                        {new Date(currentAnalysis.analyzedAt).toLocaleTimeString(undefined, {
                          hour: '2-digit',
                          minute: '2-digit',
                          second: '2-digit',
                        })}{' '}
                        ·{' '}
                        {new Date(currentAnalysis.analyzedAt).toLocaleDateString(undefined, {
                          month: 'short',
                          day: 'numeric',
                        })}
                      </div>
                    </div>
                  </div>

                  {/* Duplicate Reason Details if detected */}
                  {currentAnalysis.isDuplicate && (
                    <div className="p-3 bg-amber-500/10 border border-amber-500/25 rounded-xl text-xs text-amber-200">
                      <div className="font-semibold text-amber-100 flex items-center gap-1.5">
                        <FileSearch className="w-3.5 h-3.5 text-amber-400" />
                        <span>Duplicate Screening Rationale:</span>
                      </div>
                      <p className="mt-1 text-[11px] text-amber-200/90 leading-relaxed">
                        {currentAnalysis.duplicateReason}
                      </p>
                    </div>
                  )}

                  {/* Executive Summary */}
                  <div className="p-3.5 bg-[#0B1020]/90 rounded-xl border border-white/10">
                    <h5 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
                      <Sparkles className="w-3 h-3 text-cyan-400" />
                      <span>Executive Triage Summary</span>
                    </h5>
                    <p className="text-xs text-slate-200 leading-relaxed">
                      {currentAnalysis.executiveSummary}
                    </p>
                  </div>

                  {/* Actionable Recommendations */}
                  {Array.isArray(currentAnalysis.actionableRecommendations) &&
                    currentAnalysis.actionableRecommendations.length > 0 && (
                      <div className="p-3.5 bg-violet-600/10 rounded-xl border border-violet-500/20">
                        <h5 className="text-[10px] font-bold text-violet-300 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                          <ArrowRight className="w-3 h-3 text-cyan-400" />
                          <span>Actionable Recommendations for Operations</span>
                        </h5>
                        <ul className="space-y-1.5 text-xs text-slate-200">
                          {currentAnalysis.actionableRecommendations.map((rec, idx) => (
                            <li key={idx} className="flex items-start gap-2">
                              <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 mt-1.5 shrink-0" />
                              <span className="leading-relaxed">{rec}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                  {/* Admin Action: Post AI Summary to Ticket Log */}
                  {isAdmin && (
                    <div className="flex justify-end pt-1">
                      <button
                        type="button"
                        onClick={handleSaveAIToLog}
                        className="btn-glow-secondary inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-cyan-300 bg-white/5 border border-white/10 hover:border-cyan-500/40 rounded-xl cursor-pointer"
                      >
                        <MessageSquare className="w-3.5 h-3.5 text-cyan-400" />
                        <span>Log AI Triage Report to Discussion Thread</span>
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* COMMENTS & RESOLUTION LOG SECTION */}
          {(() => {
            const displayComments = submission.comments.filter(
              (c) =>
                c &&
                c.id !== '__SYS_ADMIN_RATING__' &&
                (!c.text || !c.text.includes('[[VOXORA_ADMIN_RATING:'))
            );

            return (
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <MessageSquare className="w-4 h-4 text-cyan-400" />
                  <h3 className="text-sm font-bold text-white">
                    Institutional Activity & Comments ({displayComments.length})
                  </h3>
                </div>

                {/* Comments List */}
                {displayComments.length === 0 ? (
                  <div className="p-4 bg-[#0B1020]/60 rounded-xl border border-white/10 text-center text-xs text-slate-400">
                    No official notes or comments added yet.
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {displayComments.map((cmt) => (
                  <div
                    key={cmt.id}
                    className={`p-3.5 rounded-xl border text-xs transition-all hover:border-white/20 ${
                      cmt.authorRole === 'admin'
                        ? 'bg-violet-600/10 border-violet-500/25'
                        : 'bg-[#0B1020]/80 border-white/10'
                    }`}
                  >
                    <div className="flex items-center justify-between font-medium mb-1">
                      <div className="flex items-center gap-2">
                        <span
                          className={`font-semibold ${
                            cmt.authorRole === 'admin' ? 'text-violet-300' : 'text-white'
                          }`}
                        >
                          {cmt.author}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] uppercase font-bold tracking-wider ${
                            cmt.authorRole === 'admin'
                              ? 'bg-violet-500/20 text-violet-300 border border-violet-500/30'
                              : 'bg-white/10 text-slate-300'
                          }`}
                        >
                          {cmt.authorRole}
                        </span>
                      </div>
                      <span className="text-slate-400 font-mono text-[11px]">
                        {new Date(cmt.createdAt).toLocaleDateString(undefined, {
                          month: 'short',
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                    </div>
                    <p className="text-slate-200 whitespace-pre-wrap leading-relaxed mt-1">
                      {cmt.text}
                    </p>
                  </div>
                ))}
              </div>
            )}

            {/* Add Comment Form */}
            <form onSubmit={handlePostComment} className="pt-2">
              <div className="space-y-2">
                <textarea
                  rows={2}
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                  placeholder={
                    isAdmin
                      ? 'Add an administrative resolution note or update for the submitter...'
                      : 'Add a clarification note regarding this ticket...'
                  }
                  className="w-full text-xs p-3.5 border border-white/10 rounded-xl focus:outline-none focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20 hover:border-white/20 resize-none bg-[#0B1020]/90 text-white placeholder-slate-500 transition-all"
                />
                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={isSubmittingComment || !commentText.trim()}
                    className="btn-glow-primary inline-flex items-center gap-1.5 px-4 py-2 bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 disabled:opacity-40 text-white text-xs font-semibold rounded-xl shadow-md shadow-violet-600/20 cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>{isAdmin ? 'Post Admin Note' : 'Add Note'}</span>
                  </button>
                </div>
              </div>
            </form>
          </div>
        );
      })()}
    </div>

        {/* Modal Footer */}
        <div className="px-6 py-3.5 border-t border-white/10 bg-[#0E1527]/90 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <span className="text-[11px] text-slate-400">
              Created on {new Date(submission.createdAt).toLocaleDateString()}
            </span>
            {canDelete && onDelete && (
              <button
                type="button"
                onClick={() => setShowDeleteConfirm(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-rose-300 hover:text-white bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/20 hover:border-rose-500/40 rounded-xl transition-all cursor-pointer"
                title="Delete this submission"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete Submission</span>
              </button>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="btn-glow-secondary px-4 py-2 text-xs font-semibold text-slate-300 bg-white/5 border border-white/10 rounded-xl hover:bg-white/10 hover:text-white cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>

      {/* DELETE CONFIRMATION DIALOG */}
      {showDeleteConfirm && (
        <div
          className="fixed inset-0 z-[60] bg-black/85 backdrop-blur-md flex items-center justify-center p-4 animate-fade-in"
          onClick={(e) => {
            e.stopPropagation();
            setShowDeleteConfirm(false);
          }}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="bg-[#151B2E] rounded-2xl shadow-2xl w-full max-w-sm border border-white/10 p-6 animate-fade-in relative overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="absolute -top-12 -right-12 w-32 h-32 bg-rose-500/15 rounded-full blur-2xl pointer-events-none" />

            <div className="w-11 h-11 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400 flex items-center justify-center mb-4 shadow-[0_0_16px_rgba(244,63,94,0.2)]">
              <Trash2 className="w-5 h-5" />
            </div>

            <h3 className="text-base font-bold text-white tracking-tight">
              Delete Submission
            </h3>
            <p className="mt-1.5 text-xs text-slate-300 leading-relaxed">
              Are you sure you want to permanently delete ticket{' '}
              <strong className="text-white font-mono">{submission.id}</strong> (
              <span className="text-slate-200 font-semibold">{submission.title}</span>)?
              This action cannot be undone.
            </p>

            <div className="mt-6 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setShowDeleteConfirm(false)}
                className="btn-glow-secondary px-4 py-2 text-xs font-semibold text-slate-300 bg-white/5 border border-white/10 rounded-xl hover:bg-white/10 hover:text-white cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowDeleteConfirm(false);
                  if (onDelete) {
                    onDelete(submission.id);
                  }
                  onClose();
                }}
                className="btn-glow-primary px-4 py-2 text-xs font-semibold text-white bg-gradient-to-r from-rose-600 to-red-600 hover:from-rose-500 hover:to-red-500 rounded-xl shadow-lg shadow-rose-500/25 transition-all cursor-pointer"
              >
                Yes, Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>,
    document.body
  );
};
