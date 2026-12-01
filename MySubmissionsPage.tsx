import React, { useState } from 'react';
import { Submission, Status, AuthUser } from '../types';
import {
  ListFilter,
  Search,
  Eye,
  PlusCircle,
  Inbox,
  Lock,
  ThumbsUp,
  Star,
  Clock,
  Trash2,
  AlertTriangle,
} from 'lucide-react';

interface MySubmissionsPageProps {
  currentUser: AuthUser;
  submissions: Submission[];
  onSelectSubmission: (submission: Submission) => void;
  onNavigateToSubmit: () => void;
  onVote: (submissionId: string) => void;
  onDelete?: (submissionId: string) => void;
}

export const MySubmissionsPage: React.FC<MySubmissionsPageProps> = ({
  currentUser,
  submissions,
  onSelectSubmission,
  onNavigateToSubmit,
  onVote,
  onDelete,
}) => {
  const [deleteTarget, setDeleteTarget] = useState<Submission | null>(null);

  // Strictly display submissions submitted by the currently logged-in user (prevents seeing other users' submissions)
  const normalizedUserEmail = currentUser.email.toLowerCase().trim();
  const mySubmissions = submissions.filter((s) => {
    const submitter = (s.authorEmail || s.submitterEmail || '').toLowerCase().trim();
    return submitter === normalizedUserEmail;
  });

  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | Status>('All');
  const [typeFilter, setTypeFilter] = useState<'All' | 'Issue' | 'Suggestion'>('All');

  const filtered = mySubmissions
    .filter((item) => {
      const matchesSearch =
        item.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.category.toLowerCase().includes(searchTerm.toLowerCase());

      const matchesStatus = statusFilter === 'All' || item.status === statusFilter;
      const matchesType = typeFilter === 'All' || item.type === typeFilter;

      return matchesSearch && matchesStatus && matchesType;
    })
    .sort((a, b) => {
      const diff = (b.votes || 0) - (a.votes || 0);
      if (diff !== 0) return diff;
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });

  const getStatusBadge = (status: Status) => {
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

  const isUserVoted = (item: Submission) => {
    return Array.isArray(item.votedBy) && item.votedBy.includes(currentUser.email.toLowerCase().trim());
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header (No dashboard metric cards, clean display) */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-white/10 pb-5">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-violet-600/20 border border-violet-500/30 flex items-center justify-center text-violet-400">
              <ListFilter className="w-5 h-5" />
            </div>
            <h1 className="text-2xl font-bold text-white tracking-tight">
              My Submissions
            </h1>
          </div>
          <p className="text-xs sm:text-sm text-slate-400 mt-1">
            Displaying your submitted issues, grievances, and campus suggestions.
          </p>
        </div>

        <button
          type="button"
          onClick={onNavigateToSubmit}
          className="btn-glow-primary inline-flex items-center gap-2 px-4 py-2.5 bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-white text-xs font-semibold rounded-xl shadow-lg shadow-violet-600/25 self-start sm:self-auto cursor-pointer"
        >
          <PlusCircle className="w-4 h-4 text-cyan-300" />
          <span>Submit New Idea or Issue</span>
        </button>
      </div>

      {/* Main Content Area */}
      <div className="glass-panel rounded-2xl border border-white/10 overflow-hidden shadow-2xl">
        {/* Search & Filter Toolbar */}
        <div className="p-4 border-b border-white/10 bg-[#0E1527]/70 flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Filter by title, category, or ticket ID..."
              className="w-full text-xs pl-9 pr-3 py-2 bg-[#0B1020]/80 border border-white/10 rounded-xl focus:outline-none focus:border-violet-500 focus:ring-2 focus:ring-violet-500/30 text-white placeholder-slate-400 transition-all"
            />
          </div>

          <div className="flex items-center gap-2">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as 'All' | Status)}
              className="text-xs bg-[#0B1020]/80 border border-white/10 rounded-xl px-3 py-2 text-slate-300 font-medium focus:outline-none focus:border-violet-500 hover:border-white/20 transition-all cursor-pointer"
            >
              <option value="All">All Statuses</option>
              <option value="Open">Open</option>
              <option value="In Progress">In Progress</option>
              <option value="Resolved">Resolved</option>
            </select>

            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value as 'All' | 'Issue' | 'Suggestion')}
              className="text-xs bg-[#0B1020]/80 border border-white/10 rounded-xl px-3 py-2 text-slate-300 font-medium focus:outline-none focus:border-violet-500 hover:border-white/20 transition-all cursor-pointer"
            >
              <option value="All">All Types</option>
              <option value="Issue">Issues</option>
              <option value="Suggestion">Suggestions</option>
            </select>
          </div>
        </div>

        {/* List / Table */}
        {mySubmissions.length === 0 ? (
          <div className="py-20 px-4 text-center">
            <div className="w-14 h-14 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center mx-auto text-slate-400 mb-4 shadow-inner">
              <Inbox className="w-7 h-7 text-violet-400" />
            </div>
            <h3 className="text-base font-bold text-white">
              No submissions submitted yet
            </h3>
            <p className="text-xs text-slate-400 max-w-sm mx-auto mt-1 leading-relaxed">
              You haven&apos;t created any feedback tickets yet. Have a suggestion to improve campus facilities or an issue to report?
            </p>
            <div className="mt-6">
              <button
                type="button"
                onClick={onNavigateToSubmit}
                className="btn-glow-primary inline-flex items-center gap-2 px-4 py-2.5 bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-white text-xs font-semibold rounded-xl shadow-lg shadow-violet-600/25 cursor-pointer"
              >
                <PlusCircle className="w-4 h-4 text-cyan-300" />
                <span>Submit Your First Ticket</span>
              </button>
            </div>
          </div>
        ) : filtered.length === 0 ? (
          <div className="py-16 px-4 text-center text-xs text-slate-400">
            No submissions matched your search or filters.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-white/10 bg-[#0E1527]/50 text-slate-400 font-semibold uppercase tracking-wider text-[11px]">
                  <th className="py-3.5 px-4">Ticket</th>
                  <th className="py-3.5 px-4">Title & Details</th>
                  <th className="py-3.5 px-4">Type</th>
                  <th className="py-3.5 px-4">Category</th>
                  <th className="py-3.5 px-4 text-center">Student Votes</th>
                  <th className="py-3.5 px-4">Department</th>
                  <th className="py-3.5 px-4">
                    {typeFilter === 'Suggestion' ? 'Admin Rating' : 'Status / Rating'}
                  </th>
                  <th className="py-3.5 px-4">Submitted On</th>
                  <th className="py-3.5 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {filtered.map((item) => {
                  const voted = isUserVoted(item);
                  return (
                    <tr
                      key={item.id}
                      className="table-row-hover cursor-pointer group"
                      onClick={() => onSelectSubmission(item)}
                    >
                      <td className="py-4 px-4 font-mono font-medium text-slate-300 whitespace-nowrap">
                        <span className="px-2 py-0.5 rounded-md bg-white/[0.04] border border-white/10 text-cyan-300 group-hover:border-cyan-500/30 transition-colors">
                          {item.id}
                        </span>
                      </td>

                      <td className="py-4 px-4 max-w-xs">
                        <div className="font-semibold text-white group-hover:text-cyan-300 transition-colors line-clamp-1">
                          {item.title}
                        </div>
                        <div className="text-[11px] text-slate-400 line-clamp-1 mt-0.5">
                          {item.description}
                        </div>
                        {item.isAnonymous && (
                          <div className="flex items-center gap-1 text-[10px] text-slate-500 mt-1 italic">
                            <Lock className="w-3 h-3 text-slate-400" />
                            <span>Submitted anonymously</span>
                          </div>
                        )}
                      </td>

                      <td className="py-4 px-4 whitespace-nowrap">
                        <span className="font-medium text-slate-300">{item.type}</span>
                      </td>

                      <td className="py-4 px-4 whitespace-nowrap">
                        <span className="text-slate-400 font-medium">{item.category}</span>
                      </td>

                      {/* Voting by students with signature lift and glow */}
                      <td
                        className="py-4 px-4 whitespace-nowrap text-center"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          onClick={() => onVote(item.id)}
                          title={voted ? 'Remove your vote' : 'Vote for this submission'}
                          className={`btn-vote-glow inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
                            voted
                              ? 'bg-gradient-to-r from-violet-600 to-indigo-600 text-white border-violet-500 shadow-md shadow-violet-500/30'
                              : 'bg-white/5 border-white/10 text-slate-300 hover:bg-white/10 hover:text-white'
                          }`}
                        >
                          <ThumbsUp className={`w-3.5 h-3.5 ${voted ? 'fill-white text-white' : 'text-slate-400'}`} />
                          <span className={`font-mono tabular-nums font-bold ${voted ? 'text-white' : 'text-slate-300'}`}>
                            {item.votes || 0}
                          </span>
                        </button>
                      </td>

                      {/* Department column: N/A for suggestions */}
                      <td className="py-4 px-4 whitespace-nowrap">
                        {item.type === 'Suggestion' ? (
                          <span className="text-slate-500 font-mono text-xs">—</span>
                        ) : (
                          <span className="text-slate-300 text-xs truncate max-w-[140px] inline-block font-medium">
                            {item.department}
                          </span>
                        )}
                      </td>

                      {/* Status / Rating column: Displays Admin Rating for suggestions */}
                      <td className="py-4 px-4 whitespace-nowrap">
                        {item.type === 'Suggestion' ? (
                          item.adminRating ? (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold bg-amber-500/15 text-amber-300 border border-amber-500/30 shadow-[0_0_8px_rgba(245,158,11,0.15)]">
                              <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                              <span>{item.adminRating}/5 ★</span>
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-white/5 text-slate-400 border border-white/10">
                              <Clock className="w-3 h-3 text-slate-400" />
                              <span>Pending Rating</span>
                            </span>
                          )
                        ) : (
                          <span
                            className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${getStatusBadge(
                              item.status
                            )}`}
                          >
                            {item.status}
                          </span>
                        )}
                      </td>

                      <td className="py-4 px-4 whitespace-nowrap font-mono text-slate-400">
                        {new Date(item.createdAt).toLocaleDateString(undefined, {
                          month: 'short',
                          day: 'numeric',
                          year: 'numeric',
                        })}
                      </td>

                      <td className="py-4 px-4 whitespace-nowrap text-right">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onSelectSubmission(item);
                            }}
                            className="btn-glow-secondary inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-cyan-300 hover:text-white bg-cyan-500/10 hover:bg-cyan-500/20 border border-cyan-500/20 rounded-lg cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>View</span>
                          </button>

                          {onDelete && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setDeleteTarget(item);
                              }}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-rose-300 hover:text-white bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/20 hover:border-rose-500/40 rounded-lg cursor-pointer transition-all"
                              title="Delete this submission"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              <span className="hidden sm:inline">Delete</span>
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* DELETE CONFIRMATION MODAL */}
      {deleteTarget && (
        <div
          className="fixed inset-0 z-50 overflow-y-auto bg-black/80 backdrop-blur-md flex items-center justify-center p-4 animate-fade-in"
          onClick={() => setDeleteTarget(null)}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="bg-[#151B2E] rounded-2xl shadow-2xl w-full max-w-md border border-white/10 p-6 animate-fade-in relative overflow-hidden"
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
              <strong className="text-white font-mono">{deleteTarget.id}</strong> (
              <span className="text-slate-200 font-semibold">{deleteTarget.title}</span>)?
              This will remove the ticket from all dashboards.
            </p>

            <div className="mt-6 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="btn-glow-secondary px-4 py-2 text-xs font-semibold text-slate-300 bg-white/5 border border-white/10 rounded-xl hover:bg-white/10 hover:text-white cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  if (onDelete && deleteTarget) {
                    onDelete(deleteTarget.id);
                  }
                  setDeleteTarget(null);
                }}
                className="btn-glow-primary px-4 py-2 text-xs font-semibold text-white bg-gradient-to-r from-rose-600 to-red-600 hover:from-rose-500 hover:to-red-500 rounded-xl shadow-lg shadow-rose-500/25 transition-all cursor-pointer"
              >
                Yes, Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
