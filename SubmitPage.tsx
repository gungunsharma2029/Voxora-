import React, { useState } from 'react';
import {
  Category,
  CATEGORIES,
  FeedbackType,
  AuthUser,
  Submission,
} from '../types';
import {
  Send,
  AlertTriangle,
  Lightbulb,
  Lock,
  Sparkles,
} from 'lucide-react';

interface SubmitPageProps {
  currentUser: AuthUser;
  onSubmitSuccess: (newSubmission: Submission) => void;
  onCancel: () => void;
}

export const SubmitPage: React.FC<SubmitPageProps> = ({
  currentUser,
  onSubmitSuccess,
  onCancel,
}) => {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [type, setType] = useState<FeedbackType>('Issue');
  const [category, setCategory] = useState<Category>('Infrastructure');
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitted, setIsSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError(
        type === 'Suggestion'
          ? 'Please provide a clear title or summary of your suggestion.'
          : 'Please provide a brief title describing the issue.'
      );
      return;
    }
    if (!description.trim()) {
      setError(
        type === 'Suggestion'
          ? 'Please provide detailed information on how your suggestion can improve campus life.'
          : 'Please provide specific details so the administration can investigate and resolve the issue.'
      );
      return;
    }

    setError(null);

    // Call submit handler with the user's input
    const submissionData = {
      title: title.trim(),
      description: description.trim(),
      type,
      category,
      isAnonymous,
      submitterEmail: isAnonymous ? 'anonymous@voxora.internal' : currentUser.email,
      authorEmail: currentUser.email,
    };

    setIsSubmitted(true);
    setTimeout(() => {
      // @ts-expect-error Parent will handle and store to localStorage
      onSubmitSuccess(submissionData);
    }, 350);
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6 animate-fade-in">
      {/* Page Header */}
      <div>
        <div className="flex items-center gap-2">
          <h1 className="text-2xl font-bold text-white tracking-tight">
            Submit Issue or Suggestion
          </h1>
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-cyan-500/10 text-cyan-300 border border-cyan-500/20">
            <Sparkles className="w-2.5 h-2.5" />
            Institutional Portal
          </span>
        </div>
        <p className="text-xs sm:text-sm text-slate-400 mt-1">
          Provide your feedback. Grievances and suggestions are routed to separate administrative review workflows.
        </p>
      </div>

      <div className="glass-panel rounded-2xl border border-white/10 shadow-2xl p-6 sm:p-8 relative overflow-hidden">
        {/* Subtle accent line */}
        <div className="absolute top-0 inset-x-0 h-[2px] bg-gradient-to-r from-violet-600 via-indigo-500 to-cyan-400" />

        {error && (
          <div className="mb-6 p-3.5 bg-red-500/10 border border-red-500/25 text-red-300 rounded-xl text-xs font-medium animate-fade-in">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Feedback Type (Issue vs Suggestion) with Signature Hover Lift */}
          <div>
            <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-2">
              Select Feedback Type
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label
                className={`card-hover-glow relative flex items-center p-4 rounded-xl border cursor-pointer ${
                  type === 'Issue'
                    ? 'border-amber-500/80 bg-amber-500/15 shadow-lg shadow-amber-500/10'
                    : 'border-white/10 bg-[#0B1020]/60'
                }`}
              >
                <input
                  type="radio"
                  name="feedbackType"
                  value="Issue"
                  checked={type === 'Issue'}
                  onChange={() => setType('Issue')}
                  className="sr-only"
                />
                <div className="flex items-center gap-3">
                  <div
                    className={`w-10 h-10 rounded-xl flex items-center justify-center transition-all ${
                      type === 'Issue'
                        ? 'bg-gradient-to-br from-amber-600 to-rose-600 text-white shadow-md'
                        : 'bg-white/5 text-slate-400'
                    }`}
                  >
                    <AlertTriangle className="w-5 h-5 text-amber-200" />
                  </div>
                  <div>
                    <div className="text-sm font-semibold text-white">Issue / Grievance Report</div>
                    <div className="text-xs text-slate-400">Report a problem, breakdown, or safety concern</div>
                  </div>
                </div>
              </label>

              <label
                className={`card-hover-cyan relative flex items-center p-4 rounded-xl border cursor-pointer ${
                  type === 'Suggestion'
                    ? 'border-cyan-500 bg-cyan-600/20 shadow-lg shadow-cyan-500/15'
                    : 'border-white/10 bg-[#0B1020]/60'
                }`}
              >
                <input
                  type="radio"
                  name="feedbackType"
                  value="Suggestion"
                  checked={type === 'Suggestion'}
                  onChange={() => setType('Suggestion')}
                  className="sr-only"
                />
                <div className="flex items-center gap-3">
                  <div
                    className={`w-10 h-10 rounded-xl flex items-center justify-center transition-all ${
                      type === 'Suggestion'
                        ? 'bg-gradient-to-br from-cyan-600 to-indigo-600 text-white shadow-md'
                        : 'bg-white/5 text-slate-400'
                    }`}
                  >
                    <Lightbulb className="w-5 h-5 text-cyan-300" />
                  </div>
                  <div>
                    <div className="text-sm font-semibold text-white">Campus Suggestion & Idea</div>
                    <div className="text-xs text-slate-400">Propose an improvement, facility, or innovation</div>
                  </div>
                </div>
              </label>
            </div>
          </div>

          {/* Category Dropdown */}
          <div>
            <label
              htmlFor="category"
              className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-2"
            >
              Institutional Category
            </label>
            <select
              id="category"
              value={category}
              onChange={(e) => setCategory(e.target.value as Category)}
              className="w-full text-sm border border-white/10 rounded-xl px-3.5 py-2.5 bg-[#0B1020]/90 text-white focus:outline-none focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20 hover:border-white/20 transition-all cursor-pointer"
            >
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat} className="bg-[#151B2E] text-white">
                  {cat}
                </option>
              ))}
            </select>
            <p className="mt-1.5 text-xs text-slate-400">
              Select the area most relevant to your feedback so it routes to the correct authority.
            </p>
          </div>

          {/* Title with Context-Sensitive Appropriate Placeholders */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label
                htmlFor="title"
                className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider"
              >
                {type === 'Suggestion' ? 'Suggestion Title / Idea' : 'Issue Title / Grievance Subject'}
              </label>
              <span className="text-[10px] text-slate-500">
                {type === 'Suggestion' ? 'Idea headline' : 'Problem summary'}
              </span>
            </div>
            <input
              id="title"
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={
                type === 'Suggestion'
                  ? 'e.g., Introduce 24/7 digital library access, Install EV charging bays on campus, Extended cafeteria hours during exam week'
                  : 'e.g., Broken projector in Hall B, Library Wi-Fi connection drops repeatedly, AC unit leaking in Computer Lab 3'
              }
              className="w-full text-sm border border-white/10 rounded-xl px-3.5 py-2.5 bg-[#0B1020]/90 text-white placeholder-slate-500 focus:outline-none focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20 hover:border-white/20 transition-all"
            />
          </div>

          {/* Description with Context-Sensitive Appropriate Placeholders */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label
                htmlFor="description"
                className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider"
              >
                {type === 'Suggestion'
                  ? 'Suggestion Details & Expected Campus Impact'
                  : 'Detailed Description of Grievance'}
              </label>
              <span className="text-[10px] text-slate-500">
                {type === 'Suggestion' ? 'Explain the benefit & feasibility' : 'Include room / equipment info'}
              </span>
            </div>
            <textarea
              id="description"
              required
              rows={5}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={
                type === 'Suggestion'
                  ? 'Describe your innovative suggestion: What positive change will this bring to student life or faculty work? How could the college implement it, and what are the benefits?'
                  : 'Provide specific details: Exact location, classroom or lab number, equipment ID, or circumstances of the malfunction so the maintenance team can investigate and fix it...'
              }
              className="w-full text-sm border border-white/10 rounded-xl p-3.5 bg-[#0B1020]/90 text-white placeholder-slate-500 focus:outline-none focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20 hover:border-white/20 transition-all resize-y"
            />
          </div>

          {/* Anonymous Option */}
          <div className="p-4 bg-[#0B1020]/70 rounded-xl border border-white/10 transition-all hover:border-white/20">
            <label className="flex items-start gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={isAnonymous}
                onChange={(e) => setIsAnonymous(e.target.checked)}
                className="mt-1 w-4 h-4 rounded border-white/20 text-violet-600 focus:ring-violet-500/30 bg-[#151B2E]"
              />
              <div className="text-xs">
                <div className="font-semibold text-white flex items-center gap-1.5">
                  <Lock className="w-3.5 h-3.5 text-cyan-400" />
                  <span>Submit Anonymously</span>
                </div>
                <p className="text-slate-400 mt-0.5 leading-relaxed">
                  When enabled, your email will not be displayed to administrators or faculty reviewers. Your feedback remains confidential.
                </p>
              </div>
            </label>
          </div>

          {/* Actions */}
          <div className="pt-2 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onCancel}
              className="btn-glow-secondary px-4 py-2.5 text-xs font-semibold text-slate-300 bg-white/5 border border-white/10 rounded-xl hover:bg-white/10 hover:text-white cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitted}
              className="btn-glow-primary inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold text-white bg-gradient-to-r from-violet-600 via-indigo-600 to-cyan-500 hover:from-violet-500 hover:to-cyan-400 rounded-xl shadow-lg shadow-violet-600/25 disabled:opacity-50 cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
              <span>
                {isSubmitted
                  ? 'Submitting...'
                  : type === 'Suggestion'
                  ? 'Submit Suggestion to Voxora'
                  : 'Submit Grievance Report'}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
