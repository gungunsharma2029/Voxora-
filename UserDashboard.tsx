import React, { useState } from 'react';
import { Submission, Status, AuthUser } from '../types';
import {
  Inbox,
  Clock,
  CheckCircle,
  AlertCircle,
  PlusCircle,
  Search,
  Eye,
  ThumbsUp,
  Sparkles,
  Lightbulb,
  AlertTriangle,
  Flame,
  ArrowUpDown,
  Star,
} from 'lucide-react';

interface UserDashboardProps {
  currentUser: AuthUser;
  submissions: Submission[];
  onSelectSubmission: (submission: Submission) => void;
  onNavigateToSubmit: () => void;
  onVote: (submissionId: string) => void;
}

export const UserDashboard: React.FC<UserDashboardProps> = ({
  currentUser,
  submissions,
  onSelectSubmission,
  onNavigateToSubmit,
  onVote,
}) => {
  // Separate panels: 'suggestions' (dedicated suggestions panel), 'issues' (grievances), or 'all'
  const [activePanel, setActivePanel] = useState<'suggestions' | 'issues' | 'all'>('suggestions');

  // Search & Filter state
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | Status>('All');
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [ratingFilter, setRatingFilter] = useState<
    'All' | 'rated' | 'unrated' | '5' | '4' | '3' | '2' | '1'
  >('All');

  // Metrics calculation
  const allSuggestions = submissions.filter((s) => s.type === 'Suggestion');
  const allIssues = submissions.filter((s) => s.type === 'Issue');

  const suggestionTotal = allSuggestions.length;
  const topSuggestionVotes = allSuggestions.reduce((max, s) => Math.max(max, s.votes || 0), 0);
  const ratedSuggestions = allSuggestions.filter(
    (s) => typeof s.adminRating === 'number' && s.adminRating > 0
  );
  const ratedSuggestionCount = ratedSuggestions.length;
  const averageAdminRating =
    ratedSuggestionCount > 0
      ? (
          ratedSuggestions.reduce((sum, s) => sum + (s.adminRating || 0), 0) /
          ratedSuggestionCount
        ).toFixed(1)
      : null;

  const issueTotal = allIssues.length;
  const issueOpen = allIssues.filter((s) => s.status === 'Open').length;
  const issueInProgress = allIssues.filter((s) => s.status === 'In Progress').length;
  const issueResolved = allIssues.filter((s) => s.status === 'Resolved').length;

  // Active pool based on selected panel
  const activePool =
    activePanel === 'suggestions'
      ? allSuggestions
      : activePanel === 'issues'
      ? allIssues
      : submissions;

  // Filter pool
  const filteredList = activePool.filter((s) => {
    const matchesSearch =
      s.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      s.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
      s.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
      s.category.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesCategory = categoryFilter === 'All' || s.category === categoryFilter;

    if (activePanel === 'suggestions') {
      let matchesRating = true;
      if (ratingFilter === 'rated') {
        matchesRating = typeof s.adminRating === 'number' && s.adminRating > 0;
      } else if (ratingFilter === 'unrated') {
        matchesRating = s.adminRating == null || s.adminRating === 0;
      } else if (ratingFilter !== 'All') {
        matchesRating = s.adminRating === Number(ratingFilter);
      }
      return matchesSearch && matchesCategory && matchesRating;
    }

    const matchesStatus = statusFilter === 'All' || s.status === statusFilter;
    return matchesSearch && matchesStatus && matchesCategory;
  });

  // STRICT REQUIREMENT: Arrange issues and suggestions as per to the no. of votes (highest votes at top)
  const sortedList = [...filteredList].sort((a, b) => {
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
      {/* Welcome Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold text-white tracking-tight">
              Institutional Feedback Portal
            </h1>
            <span className="hidden sm:inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-violet-500/10 text-violet-300 border border-violet-500/20">
              <Sparkles className="w-2.5 h-2.5 text-cyan-400" />
              GL Bajaj Group
            </span>
          </div>
          <p className="text-xs sm:text-sm text-slate-400 mt-1">
            Browse campus suggestions, vote on community proposals, and track grievance reports.
          </p>
        </div>

        <button
          type="button"
          onClick={onNavigateToSubmit}
          className="btn-glow-primary inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-white text-xs font-semibold rounded-xl shadow-lg shadow-violet-600/25 self-start sm:self-auto cursor-pointer"
        >
          <PlusCircle className="w-4 h-4 text-cyan-300" />
          <span>Submit Issue / Suggestion</span>
        </button>
      </div>

      {/* DISTINCT PANEL SELECTION TABS */}
      <div className="flex flex-wrap items-center gap-2 border-b border-white/10 pb-3">
        <button
          type="button"
          onClick={() => setActivePanel('suggestions')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
            activePanel === 'suggestions'
              ? 'bg-cyan-500/15 border border-cyan-500/40 text-cyan-300 shadow-[0_0_15px_rgba(34,211,238,0.2)]'
              : 'text-slate-400 hover:text-white hover:bg-white/5 border border-transparent'
          }`}
        >
          <Lightbulb className="w-4 h-4 text-cyan-400" />
          <span>Campus Suggestions Panel</span>
          <span className="ml-1 text-[10px] font-mono px-2 py-0.5 rounded-full bg-cyan-500/20 text-cyan-200">
            {suggestionTotal}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActivePanel('issues')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
            activePanel === 'issues'
              ? 'bg-amber-500/15 border border-amber-500/40 text-amber-300 shadow-[0_0_15px_rgba(245,158,11,0.2)]'
              : 'text-slate-400 hover:text-white hover:bg-white/5 border border-transparent'
          }`}
        >
          <AlertTriangle className="w-4 h-4 text-amber-400" />
          <span>Grievance Reports Panel</span>
          <span className="ml-1 text-[10px] font-mono px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-200">
            {issueTotal}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActivePanel('all')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
            activePanel === 'all'
              ? 'bg-violet-500/15 border border-violet-500/40 text-violet-300 shadow-[0_0_15px_rgba(139,92,246,0.2)]'
              : 'text-slate-400 hover:text-white hover:bg-white/5 border border-transparent'
          }`}
        >
          <Inbox className="w-4 h-4 text-violet-400" />
          <span>All Submissions Feed</span>
          <span className="ml-1 text-[10px] font-mono px-2 py-0.5 rounded-full bg-violet-500/20 text-violet-200">
            {submissions.length}
          </span>
        </button>
      </div>

      {/* CONTEXTUAL METRIC CARDS BASED ON SELECTED PANEL */}
      {activePanel === 'suggestions' ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="card-hover-cyan p-5 rounded-2xl relative overflow-hidden group cursor-default">
            <div className="flex items-center justify-between text-cyan-400">
              <span className="text-[11px] font-bold uppercase tracking-wider">
                Total Suggestions
              </span>
              <div className="w-8 h-8 rounded-lg bg-cyan-500/10 flex items-center justify-center text-cyan-400">
                <Lightbulb className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-2 text-3xl font-extrabold text-white font-mono tabular-nums tracking-tight">
              {suggestionTotal}
            </div>
            <p className="mt-1 text-[11px] text-slate-400">Student & faculty innovation proposals</p>
          </div>

          <div className="card-hover-glow p-5 rounded-2xl relative overflow-hidden group cursor-default">
            <div className="flex items-center justify-between text-violet-400">
              <span className="text-[11px] font-bold uppercase tracking-wider">
                Highest Votes
              </span>
              <div className="w-8 h-8 rounded-lg bg-violet-500/10 flex items-center justify-center text-violet-400">
                <Flame className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-2 text-3xl font-extrabold text-white font-mono tabular-nums tracking-tight">
              {topSuggestionVotes}
            </div>
            <p className="mt-1 text-[11px] text-slate-400">Top community upvote count</p>
          </div>

          <div className="card-hover-amber p-5 rounded-2xl relative overflow-hidden group cursor-default">
            <div className="flex items-center justify-between text-amber-400">
              <span className="text-[11px] font-bold uppercase tracking-wider">
                Evaluated by Admin
              </span>
              <div className="w-8 h-8 rounded-lg bg-amber-500/10 flex items-center justify-center text-amber-400">
                <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
              </div>
            </div>
            <div className="mt-2 text-3xl font-extrabold text-white font-mono tabular-nums tracking-tight">
              {ratedSuggestionCount}
              <span className="text-sm font-normal text-slate-400 ml-1.5">/ {suggestionTotal}</span>
            </div>
            <p className="mt-1 text-[11px] text-slate-400">Proposals reviewed with rating</p>
          </div>

          <div className="card-hover-emerald p-5 rounded-2xl relative overflow-hidden group cursor-default">
            <div className="flex items-center justify-between text-amber-400">
              <span className="text-[11px] font-bold uppercase tracking-wider flex items-center gap-1">
                <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                <span>Average Admin Rating</span>
              </span>
              <div className="w-8 h-8 rounded-lg bg-amber-500/10 flex items-center justify-center text-amber-400">
                <Star className="w-4 h-4 text-amber-400" />
              </div>
            </div>
            <div className="mt-2 text-3xl font-extrabold text-amber-300 font-mono tabular-nums tracking-tight flex items-baseline gap-1">
              <span>{averageAdminRating ? averageAdminRating : '—'}</span>
              <span className="text-sm font-normal text-slate-400">/ 5.0</span>
            </div>
            <p className="mt-1 text-[11px] text-slate-400">
              {averageAdminRating ? 'Calculated score from administration' : 'Pending evaluations'}
            </p>
          </div>
        </div>
      ) : activePanel === 'issues' ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="card-hover-amber p-5 rounded-2xl relative overflow-hidden group cursor-default">
            <div className="flex items-center justify-between text-amber-400">
              <span className="text-[11px] font-bold uppercase tracking-wider">
                Total Grievances
              </span>
              <div className="w-8 h-8 rounded-lg bg-amber-500/10 flex items-center justify-center text-amber-400">
                <AlertTriangle className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-2 text-3xl font-extrabold text-white font-mono tabular-nums tracking-tight">
              {issueTotal}
            </div>
            <p className="mt-1 text-[11px] text-slate-400">Facility & operational issues</p>
          </div>

          <div className="card-hover-glow p-5 rounded-2xl relative overflow-hidden group cursor-default">
            <div className="flex items-center justify-between text-rose-400">
              <span className="text-[11px] font-bold uppercase tracking-wider">
                Open Issues
              </span>
              <div className="w-8 h-8 rounded-lg bg-rose-500/10 flex items-center justify-center text-rose-400">
                <AlertCircle className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-2 text-3xl font-extrabold text-white font-mono tabular-nums tracking-tight">
              {issueOpen}
            </div>
            <p className="mt-1 text-[11px] text-slate-400">Awaiting department triage</p>
          </div>

          <div className="card-hover-cyan p-5 rounded-2xl relative overflow-hidden group cursor-default">
            <div className="flex items-center justify-between text-cyan-400">
              <span className="text-[11px] font-bold uppercase tracking-wider">
                In Progress
              </span>
              <div className="w-8 h-8 rounded-lg bg-cyan-500/10 flex items-center justify-center text-cyan-400">
                <Clock className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-2 text-3xl font-extrabold text-white font-mono tabular-nums tracking-tight">
              {issueInProgress}
            </div>
            <p className="mt-1 text-[11px] text-slate-400">Work order assigned</p>
          </div>

          <div className="card-hover-emerald p-5 rounded-2xl relative overflow-hidden group cursor-default">
            <div className="flex items-center justify-between text-emerald-400">
              <span className="text-[11px] font-bold uppercase tracking-wider">
                Resolved
              </span>
              <div className="w-8 h-8 rounded-lg bg-emerald-500/10 flex items-center justify-center text-emerald-400">
                <CheckCircle className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-2 text-3xl font-extrabold text-white font-mono tabular-nums tracking-tight">
              {issueResolved}
            </div>
            <p className="mt-1 text-[11px] text-slate-400">Fully resolved tickets</p>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="card-hover-glow p-5 rounded-2xl relative overflow-hidden group cursor-default">
            <div className="flex items-center justify-between text-slate-400">
              <span className="text-[11px] font-bold uppercase tracking-wider">
                Total Submissions
              </span>
              <div className="w-8 h-8 rounded-lg bg-white/5 flex items-center justify-center text-slate-300">
                <Inbox className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-2 text-3xl font-extrabold text-white font-mono tabular-nums tracking-tight">
              {submissions.length}
            </div>
            <p className="mt-1 text-[11px] text-slate-400">Issues and suggestions combined</p>
          </div>

          <div className="card-hover-amber p-5 rounded-2xl relative overflow-hidden group cursor-default">
            <div className="flex items-center justify-between text-amber-400">
              <span className="text-[11px] font-bold uppercase tracking-wider">
                Open Status
              </span>
              <div className="w-8 h-8 rounded-lg bg-amber-500/10 flex items-center justify-center text-amber-400">
                <AlertCircle className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-2 text-3xl font-extrabold text-white font-mono tabular-nums tracking-tight">
              {submissions.filter((s) => s.status === 'Open').length}
            </div>
            <p className="mt-1 text-[11px] text-slate-400">Pending review</p>
          </div>

          <div className="card-hover-cyan p-5 rounded-2xl relative overflow-hidden group cursor-default">
            <div className="flex items-center justify-between text-cyan-400">
              <span className="text-[11px] font-bold uppercase tracking-wider">
                In Progress
              </span>
              <div className="w-8 h-8 rounded-lg bg-cyan-500/10 flex items-center justify-center text-cyan-400">
                <Clock className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-2 text-3xl font-extrabold text-white font-mono tabular-nums tracking-tight">
              {submissions.filter((s) => s.status === 'In Progress').length}
            </div>
            <p className="mt-1 text-[11px] text-slate-400">Active resolution</p>
          </div>

          <div className="card-hover-emerald p-5 rounded-2xl relative overflow-hidden group cursor-default">
            <div className="flex items-center justify-between text-emerald-400">
              <span className="text-[11px] font-bold uppercase tracking-wider">
                Resolved
              </span>
              <div className="w-8 h-8 rounded-lg bg-emerald-500/10 flex items-center justify-center text-emerald-400">
                <CheckCircle className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-2 text-3xl font-extrabold text-white font-mono tabular-nums tracking-tight">
              {submissions.filter((s) => s.status === 'Resolved').length}
            </div>
            <p className="mt-1 text-[11px] text-slate-400">Completed items</p>
          </div>
        </div>
      )}

      {/* SUBMISSIONS LIST / TABLE */}
      <div className="glass-panel rounded-2xl border border-white/10 overflow-hidden shadow-2xl">
        {/* Table Filters and Search Toolbar */}
        <div className="p-4 border-b border-white/10 flex flex-col md:flex-row md:items-center justify-between gap-3 bg-[#0E1527]/70">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder={`Search in ${activePanel === 'suggestions' ? 'suggestions' : activePanel === 'issues' ? 'grievances' : 'all feedback'}...`}
              className="w-full text-xs pl-9 pr-3 py-2 bg-[#0B1020]/80 border border-white/10 rounded-xl focus:outline-none focus:border-violet-500 focus:ring-2 focus:ring-violet-500/30 text-white placeholder-slate-400 transition-all"
            />
          </div>

          <div className="flex items-center gap-2">
            {/* Sorting Indicator (Highest votes top) */}
            <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-violet-600/15 border border-violet-500/30 text-violet-300 text-xs font-semibold">
              <ArrowUpDown className="w-3.5 h-3.5 text-cyan-400" />
              <span>Highest Votes First</span>
            </div>

            {/* Status or Admin Rating Filter based on active panel */}
            {activePanel === 'suggestions' ? (
              <div className="flex items-center gap-1.5 bg-[#0B1020]/80 border border-amber-500/30 rounded-xl px-3 py-2 text-xs text-amber-300">
                <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                <select
                  value={ratingFilter}
                  onChange={(e) => setRatingFilter(e.target.value as any)}
                  className="bg-transparent font-medium text-amber-200 focus:outline-none cursor-pointer"
                >
                  <option value="All" className="bg-[#151B2E] text-white">All Ratings</option>
                  <option value="rated" className="bg-[#151B2E] text-white">Rated Only</option>
                  <option value="unrated" className="bg-[#151B2E] text-white">Unrated Only</option>
                  <option value="5" className="bg-[#151B2E] text-white">★★★★★ 5 Stars</option>
                  <option value="4" className="bg-[#151B2E] text-white">★★★★☆ 4 Stars</option>
                  <option value="3" className="bg-[#151B2E] text-white">★★★☆☆ 3 Stars</option>
                  <option value="2" className="bg-[#151B2E] text-white">★★☆☆☆ 2 Stars</option>
                  <option value="1" className="bg-[#151B2E] text-white">★☆☆☆☆ 1 Star</option>
                </select>
              </div>
            ) : (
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
            )}
          </div>
        </div>

        {/* Table / List */}
        {activePool.length === 0 ? (
          <div className="py-20 px-4 text-center">
            <div className="w-14 h-14 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center mx-auto text-slate-400 mb-4 shadow-inner">
              {activePanel === 'suggestions' ? (
                <Lightbulb className="w-7 h-7 text-cyan-400" />
              ) : (
                <Inbox className="w-7 h-7 text-violet-400" />
              )}
            </div>
            <h3 className="text-base font-bold text-white">
              {activePanel === 'suggestions'
                ? 'No suggestions submitted yet'
                : activePanel === 'issues'
                ? 'No grievance reports submitted yet'
                : 'No submissions yet'}
            </h3>
            <p className="text-xs text-slate-400 max-w-sm mx-auto mt-1 leading-relaxed">
              {activePanel === 'suggestions'
                ? 'Be the first student or faculty member to submit an innovative campus suggestion!'
                : 'No active tickets found. Submit your report using the button below.'}
            </p>
            <div className="mt-6">
              <button
                type="button"
                onClick={onNavigateToSubmit}
                className="btn-glow-primary inline-flex items-center gap-2 px-4 py-2.5 bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-white text-xs font-semibold rounded-xl shadow-lg shadow-violet-600/25 cursor-pointer"
              >
                <PlusCircle className="w-4 h-4 text-cyan-300" />
                <span>
                  {activePanel === 'suggestions' ? 'Post Campus Suggestion' : 'Submit Feedback Ticket'}
                </span>
              </button>
            </div>
          </div>
        ) : sortedList.length === 0 ? (
          <div className="py-16 px-4 text-center text-xs text-slate-400">
            No submissions matched your search or filters.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-white/10 bg-[#0E1527]/50 text-slate-400 font-semibold uppercase tracking-wider text-[11px]">
                  <th className="py-3.5 px-4 text-center">Rank</th>
                  <th className="py-3.5 px-4">Ticket</th>
                  <th className="py-3.5 px-4">Title & Details</th>
                  <th className="py-3.5 px-4">Type</th>
                  <th className="py-3.5 px-4">Category</th>
                  <th className="py-3.5 px-4 text-center">Student Votes</th>
                  <th className="py-3.5 px-4">
                    {activePanel === 'suggestions' ? 'Admin Rating' : 'Status'}
                  </th>
                  <th className="py-3.5 px-4">Date</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {sortedList.map((item, index) => {
                  const voted = isUserVoted(item);
                  const isTopVoted = index === 0 && (item.votes || 0) > 0;
                  return (
                    <tr
                      key={item.id}
                      className="table-row-hover cursor-pointer group"
                      onClick={() => onSelectSubmission(item)}
                    >
                      {/* Rank Indicator */}
                      <td className="py-4 px-4 whitespace-nowrap text-center font-mono">
                        {isTopVoted ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30 text-[10px] font-bold shadow-[0_0_10px_rgba(245,158,11,0.25)]">
                            <Flame className="w-3 h-3 text-amber-400" />
                            <span>#1 Top</span>
                          </span>
                        ) : (
                          <span className="text-slate-400 font-semibold text-xs">
                            #{index + 1}
                          </span>
                        )}
                      </td>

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
                      </td>

                      <td className="py-4 px-4 whitespace-nowrap">
                        <span
                          className={`font-semibold inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] ${
                            item.type === 'Suggestion'
                              ? 'bg-cyan-500/10 text-cyan-300 border border-cyan-500/20'
                              : 'bg-amber-500/10 text-amber-300 border border-amber-500/20'
                          }`}
                        >
                          {item.type === 'Suggestion' ? (
                            <Lightbulb className="w-3 h-3 text-cyan-400" />
                          ) : (
                            <AlertTriangle className="w-3 h-3 text-amber-400" />
                          )}
                          <span>{item.type}</span>
                        </span>
                      </td>

                      <td className="py-4 px-4 whitespace-nowrap">
                        <span className="text-slate-400 font-medium">{item.category}</span>
                      </td>

                      {/* Interactive Student Voting with Signature Glow & Lift */}
                      <td
                        className="py-4 px-4 whitespace-nowrap text-center"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          onClick={() => onVote(item.id)}
                          title={voted ? 'Remove your vote' : 'Vote for this item'}
                          className={`btn-vote-glow inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
                            voted
                              ? 'bg-gradient-to-r from-violet-600 to-indigo-600 text-white border-violet-500 shadow-md shadow-violet-500/30'
                              : 'bg-white/5 border-white/10 text-slate-300 hover:bg-white/10 hover:text-white'
                          }`}
                        >
                          <ThumbsUp
                            className={`w-3.5 h-3.5 ${
                              voted ? 'fill-white text-white' : 'text-slate-400'
                            }`}
                          />
                          <span className="font-mono tabular-nums font-bold">
                            {item.votes || 0}
                          </span>
                        </button>
                      </td>

                      {/* Status or Admin Rating column */}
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
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onSelectSubmission(item);
                          }}
                          className="btn-glow-secondary inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-cyan-300 hover:text-white bg-cyan-500/10 hover:bg-cyan-500/20 border border-cyan-500/20 rounded-lg cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>View Details</span>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
