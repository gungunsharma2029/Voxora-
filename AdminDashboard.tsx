import React, { useState, useEffect } from 'react';
import {
  Submission,
  Status,
  Department,
  Priority,
  STATUSES,
  DEPARTMENTS,
  PRIORITIES,
  CATEGORIES,
} from '../types';
import {
  ShieldAlert,
  Search,
  FolderSync,
  ExternalLink,
  ThumbsUp,
  ArrowUpDown,
  Flame,
  AlertTriangle,
  Lightbulb,
  CheckCircle2,
  Clock,
  Inbox,
  Sparkles,
  Star,
} from 'lucide-react';

interface AdminDashboardProps {
  submissions: Submission[];
  onSelectSubmission: (submission: Submission) => void;
  onUpdateSubmission: (id: string, updates: Partial<Submission>) => void;
  initialMode?: 'issues' | 'suggestions';
  onModeChange?: (mode: 'issues' | 'suggestions') => void;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  submissions,
  onSelectSubmission,
  onUpdateSubmission,
  initialMode = 'issues',
  onModeChange,
}) => {
  // Two distinct dashboards: Grievance Reports (Issues) vs Campus Suggestions (Ideas)
  const [activeTab, setActiveTab] = useState<'issues' | 'suggestions'>(initialMode);

  useEffect(() => {
    if (initialMode) {
      setActiveTab(initialMode);
    }
  }, [initialMode]);

  const handleTabSwitch = (mode: 'issues' | 'suggestions') => {
    setActiveTab(mode);
    if (onModeChange) {
      onModeChange(mode);
    }
  };

  // Separate data streams for distinct analysis
  const allIssues = submissions.filter((s) => s.type === 'Issue');
  const allSuggestions = submissions.filter((s) => s.type === 'Suggestion');

  // Metrics for Grievance Reports Dashboard
  const issueTotal = allIssues.length;
  const issueUrgent = allIssues.filter((s) => s.priority === 'Urgent' || s.priority === 'High').length;
  const issueOpen = allIssues.filter((s) => s.status === 'Open').length;
  const issueResolved = allIssues.filter((s) => s.status === 'Resolved').length;

  // Metrics for Campus Suggestions Dashboard
  const suggestionTotal = allSuggestions.length;
  const topVotedSuggestionCount = allSuggestions.reduce((max, s) => Math.max(max, s.votes || 0), 0);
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

  // Filter & Sort state
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | Status>('All');
  const [priorityFilter, setPriorityFilter] = useState<'All' | Priority>('All');
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [departmentFilter, setDepartmentFilter] = useState<string>('All');
  const [ratingFilter, setRatingFilter] = useState<
    'All' | 'rated' | 'unrated' | '5' | '4' | '3' | '2' | '1'
  >('All');
  const [sortBy, setSortBy] = useState<
    'highest_votes' | 'lowest_votes' | 'highest_rating' | 'newest' | 'oldest'
  >('highest_votes');

  // Filter current active pool based on selected dashboard
  const activePool = activeTab === 'issues' ? allIssues : allSuggestions;

  const filteredSubmissions = activePool.filter((s) => {
    const matchesSearch =
      s.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      s.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
      s.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
      s.submitterEmail.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesCategory = categoryFilter === 'All' || s.category === categoryFilter;

    // In suggestions console, department, status, and priority are removed; instead rating filter applies
    if (activeTab === 'suggestions') {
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

    // In grievance reports console, status, priority, department apply
    const matchesStatus = statusFilter === 'All' || s.status === statusFilter;
    const matchesPriority = priorityFilter === 'All' || s.priority === priorityFilter;
    const matchesDepartment = departmentFilter === 'All' || s.department === departmentFilter;

    return matchesSearch && matchesStatus && matchesPriority && matchesCategory && matchesDepartment;
  });

  // Sort logic (default: highest student votes)
  const sortedSubmissions = [...filteredSubmissions].sort((a, b) => {
    if (sortBy === 'highest_votes') {
      const diff = (b.votes || 0) - (a.votes || 0);
      if (diff !== 0) return diff;
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    }
    if (sortBy === 'lowest_votes') {
      const diff = (a.votes || 0) - (b.votes || 0);
      if (diff !== 0) return diff;
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    }
    if (sortBy === 'highest_rating') {
      const diff = (b.adminRating || 0) - (a.adminRating || 0);
      if (diff !== 0) return diff;
      return (b.votes || 0) - (a.votes || 0);
    }
    if (sortBy === 'newest') {
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    }
    if (sortBy === 'oldest') {
      return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
    }
    return 0;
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

  const getPriorityBadge = (priority: Priority) => {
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

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Top Dashboard Mode Selector Tabs */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/10 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
              Institutional Admin Workspace
            </span>
          </div>
          <h1 className="text-2xl font-bold text-white tracking-tight mt-0.5">
            {activeTab === 'issues'
              ? 'Grievance Reports Dashboard'
              : 'Campus Suggestions Dashboard'}
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 mt-1">
            {activeTab === 'issues'
              ? 'Triage, assign, and resolve student & faculty infrastructure breakdowns, malfunctions, and complaints.'
              : 'Evaluate community innovation proposals, analyze student upvotes, and review idea feasibility.'}
          </p>
        </div>

        {/* Dashboard Switcher Pill */}
        <div className="flex items-center gap-1.5 p-1 bg-[#151B2E] border border-white/10 rounded-2xl shadow-inner self-start sm:self-auto">
          <button
            type="button"
            onClick={() => handleTabSwitch('issues')}
            className={`btn-glow-secondary flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
              activeTab === 'issues'
                ? 'bg-gradient-to-r from-amber-600/30 to-rose-600/20 text-white border border-amber-500/40 shadow-md shadow-amber-500/15'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <AlertTriangle className={`w-3.5 h-3.5 ${activeTab === 'issues' ? 'text-amber-400' : 'text-slate-400'}`} />
            <span>Grievance Reports</span>
            <span className="px-1.5 py-0.2 rounded-full font-mono text-[10px] bg-white/10 text-white">
              {allIssues.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => handleTabSwitch('suggestions')}
            className={`btn-glow-secondary flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
              activeTab === 'suggestions'
                ? 'bg-gradient-to-r from-cyan-600/30 to-violet-600/20 text-white border border-cyan-500/40 shadow-md shadow-cyan-500/15'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Lightbulb className={`w-3.5 h-3.5 ${activeTab === 'suggestions' ? 'text-cyan-400' : 'text-slate-400'}`} />
            <span>Campus Suggestions</span>
            <span className="px-1.5 py-0.2 rounded-full font-mono text-[10px] bg-white/10 text-white">
              {allSuggestions.length}
            </span>
          </button>
        </div>
      </div>

      {/* DASHBOARD 1: SPECIFIC GRIEVANCE REPORTS METRICS */}
      {activeTab === 'issues' ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 animate-fade-in">
          {/* Total Grievances */}
          <div className="card-hover-glow p-5 rounded-2xl relative overflow-hidden group cursor-default">
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
              Total Grievances
            </span>
            <div className="mt-2 text-3xl font-extrabold text-white font-mono tabular-nums tracking-tight">
              {issueTotal}
            </div>
            <p className="mt-1 text-[11px] text-slate-400">
              {issueTotal === 0 ? 'No grievance reports' : 'Logged issue tickets'}
            </p>
          </div>

          {/* Urgent & High Priority */}
          <div className="card-hover-amber p-5 rounded-2xl relative overflow-hidden group cursor-default">
            <span className="text-[11px] font-bold text-rose-400 uppercase tracking-wider block">
              Critical / High Urgency
            </span>
            <div className="mt-2 text-3xl font-extrabold text-rose-300 font-mono tabular-nums tracking-tight">
              {issueUrgent}
            </div>
            <p className="mt-1 text-[11px] text-slate-400">
              {issueUrgent === 0 ? 'No urgent issues' : 'Immediate attention needed'}
            </p>
          </div>

          {/* Open Issues */}
          <div className="card-hover-cyan p-5 rounded-2xl relative overflow-hidden group cursor-default">
            <span className="text-[11px] font-bold text-amber-400 uppercase tracking-wider block">
              Awaiting Resolution
            </span>
            <div className="mt-2 text-3xl font-extrabold text-amber-300 font-mono tabular-nums tracking-tight">
              {issueOpen}
            </div>
            <p className="mt-1 text-[11px] text-slate-400">
              {issueOpen === 0 ? 'Queue clear' : 'Unresolved grievance tickets'}
            </p>
          </div>

          {/* Resolved Issues */}
          <div className="card-hover-emerald p-5 rounded-2xl relative overflow-hidden group cursor-default">
            <span className="text-[11px] font-bold text-emerald-400 uppercase tracking-wider block">
              Resolved Grievances
            </span>
            <div className="mt-2 text-3xl font-extrabold text-emerald-300 font-mono tabular-nums tracking-tight">
              {issueResolved}
            </div>
            <p className="mt-1 text-[11px] text-slate-400">
              {issueResolved === 0 ? '0 closed tickets' : 'Successfully resolved'}
            </p>
          </div>
        </div>
      ) : (
        /* DASHBOARD 2: SPECIFIC CAMPUS SUGGESTIONS METRICS */
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 animate-fade-in">
          {/* Total Suggestions */}
          <div className="card-hover-glow p-5 rounded-2xl relative overflow-hidden group cursor-default">
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
              Total Proposals
            </span>
            <div className="mt-2 text-3xl font-extrabold text-white font-mono tabular-nums tracking-tight">
              {suggestionTotal}
            </div>
            <p className="mt-1 text-[11px] text-slate-400">
              {suggestionTotal === 0 ? 'No suggestions yet' : 'Student & faculty ideas'}
            </p>
          </div>

          {/* Top Voted Idea */}
          <div className="card-hover-cyan p-5 rounded-2xl relative overflow-hidden group cursor-default">
            <span className="text-[11px] font-bold text-cyan-400 uppercase tracking-wider block">
              Top Student Votes
            </span>
            <div className="mt-2 text-3xl font-extrabold text-cyan-300 font-mono tabular-nums tracking-tight">
              {topVotedSuggestionCount}
            </div>
            <p className="mt-1 text-[11px] text-slate-400">
              {topVotedSuggestionCount === 0 ? 'No votes recorded' : 'Peak community support'}
            </p>
          </div>

          {/* Evaluated by Admin */}
          <div className="card-hover-amber p-5 rounded-2xl relative overflow-hidden group cursor-default">
            <span className="text-[11px] font-bold text-amber-400 uppercase tracking-wider block">
              Evaluated by Admin
            </span>
            <div className="mt-2 text-3xl font-extrabold text-amber-300 font-mono tabular-nums tracking-tight">
              {ratedSuggestionCount}
              <span className="text-sm font-normal text-slate-400 ml-1.5">/ {suggestionTotal}</span>
            </div>
            <p className="mt-1 text-[11px] text-slate-400">
              {ratedSuggestionCount === 0 ? 'No suggestions rated yet' : 'Admin evaluations recorded'}
            </p>
          </div>

          {/* Average Admin Rating */}
          <div className="card-hover-emerald p-5 rounded-2xl relative overflow-hidden group cursor-default">
            <span className="text-[11px] font-bold text-amber-400 uppercase tracking-wider block flex items-center gap-1">
              <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
              <span>Average Admin Rating</span>
            </span>
            <div className="mt-2 text-3xl font-extrabold text-amber-300 font-mono tabular-nums tracking-tight flex items-baseline gap-1">
              <span>{averageAdminRating ? averageAdminRating : '—'}</span>
              <span className="text-sm font-normal text-slate-400">/ 5.0</span>
            </div>
            <p className="mt-1 text-[11px] text-slate-400">
              {averageAdminRating ? 'Calculated across rated ideas' : 'Rate ideas below (1-5★)'}
            </p>
          </div>
        </div>
      )}

      {/* SUBMISSIONS TABLE & CONTROLS */}
      <div className="glass-panel rounded-2xl border border-white/10 shadow-2xl overflow-hidden">
        {/* Filter controls toolbar */}
        <div className="p-4 border-b border-white/10 bg-[#0E1527]/70 space-y-3">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder={
                  activeTab === 'issues'
                    ? 'Search grievances by ticket ID, location, or problem...'
                    : 'Search suggestions by idea title, keyword, or submitter...'
                }
                className="w-full text-xs pl-9 pr-3 py-2 bg-[#0B1020]/80 border border-white/10 rounded-xl focus:outline-none focus:border-violet-500 focus:ring-2 focus:ring-violet-500/30 text-white placeholder-slate-400 transition-all"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {/* Sort Selector */}
              <div className="flex items-center gap-1.5 bg-[#0B1020]/80 border border-white/10 rounded-xl px-3 py-2 text-xs text-slate-300 transition-all hover:border-violet-500/30">
                <ArrowUpDown className="w-3.5 h-3.5 text-cyan-400" />
                <span className="font-semibold text-slate-400 text-[11px]">Sort:</span>
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as any)}
                  className="bg-transparent font-medium text-white focus:outline-none cursor-pointer"
                >
                  <option value="highest_votes" className="bg-[#151B2E] text-white">
                    Highest Votes First (Default)
                  </option>
                  {activeTab === 'suggestions' && (
                    <option value="highest_rating" className="bg-[#151B2E] text-white">
                      Highest Admin Rating First
                    </option>
                  )}
                  <option value="lowest_votes" className="bg-[#151B2E] text-white">
                    Lowest Votes First
                  </option>
                  <option value="newest" className="bg-[#151B2E] text-white">
                    Newest First
                  </option>
                  <option value="oldest" className="bg-[#151B2E] text-white">
                    Oldest First
                  </option>
                </select>
              </div>

              {/* Admin Rating Filter for Suggestions */}
              {activeTab === 'suggestions' && (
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
              )}

              {/* Priority Filter for Issues */}
              {activeTab === 'issues' && (
                <select
                  value={priorityFilter}
                  onChange={(e) => setPriorityFilter(e.target.value as 'All' | Priority)}
                  className="text-xs bg-[#0B1020]/80 border border-white/10 rounded-xl px-3 py-2 text-slate-300 font-medium focus:outline-none focus:border-violet-500 hover:border-white/20 transition-all cursor-pointer"
                >
                  <option value="All" className="bg-[#151B2E] text-white">All Priorities</option>
                  {PRIORITIES.map((pri) => (
                    <option key={pri} value={pri} className="bg-[#151B2E] text-white">
                      {pri} Priority
                    </option>
                  ))}
                </select>
              )}

              {/* Status Filter (Only for Grievance Issues) */}
              {activeTab === 'issues' && (
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value as 'All' | Status)}
                  className="text-xs bg-[#0B1020]/80 border border-white/10 rounded-xl px-3 py-2 text-slate-300 font-medium focus:outline-none focus:border-violet-500 hover:border-white/20 transition-all cursor-pointer"
                >
                  <option value="All" className="bg-[#151B2E] text-white">All Statuses</option>
                  {STATUSES.map((st) => (
                    <option key={st} value={st} className="bg-[#151B2E] text-white">
                      {st}
                    </option>
                  ))}
                </select>
              )}

              {/* Category Filter */}
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="text-xs bg-[#0B1020]/80 border border-white/10 rounded-xl px-3 py-2 text-slate-300 font-medium focus:outline-none focus:border-violet-500 hover:border-white/20 transition-all cursor-pointer"
              >
                <option value="All" className="bg-[#151B2E] text-white">All Categories</option>
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat} className="bg-[#151B2E] text-white">
                    {cat}
                  </option>
                ))}
              </select>

              {/* Department Filter (Only for Grievance Issues) */}
              {activeTab === 'issues' && (
                <select
                  value={departmentFilter}
                  onChange={(e) => setDepartmentFilter(e.target.value)}
                  className="text-xs bg-[#0B1020]/80 border border-white/10 rounded-xl px-3 py-2 text-slate-300 font-medium focus:outline-none focus:border-violet-500 hover:border-white/20 max-w-[160px] truncate transition-all cursor-pointer"
                >
                  <option value="All" className="bg-[#151B2E] text-white">All Departments</option>
                  {DEPARTMENTS.map((dept) => (
                    <option key={dept} value={dept} className="bg-[#151B2E] text-white">
                      {dept}
                    </option>
                  ))}
                </select>
              )}
            </div>
          </div>
        </div>

        {/* Empty state */}
        {activePool.length === 0 ? (
          <div className="py-20 px-4 text-center">
            <div className="w-14 h-14 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center mx-auto text-slate-400 mb-4 shadow-inner">
              {activeTab === 'issues' ? (
                <AlertTriangle className="w-7 h-7 text-amber-400" />
              ) : (
                <Lightbulb className="w-7 h-7 text-cyan-400" />
              )}
            </div>
            <h3 className="text-base font-bold text-white">
              {activeTab === 'issues' ? 'No grievance reports yet' : 'No campus suggestions yet'}
            </h3>
            <p className="text-xs text-slate-400 max-w-sm mx-auto mt-1 leading-relaxed">
              {activeTab === 'issues'
                ? 'No malfunction or breakdown reports have been logged in the system. When submitted, they will appear in this triage dashboard.'
                : 'No student innovation suggestions have been submitted yet. They will appear here ranked by community votes and admin ratings.'}
            </p>
          </div>
        ) : sortedSubmissions.length === 0 ? (
          <div className="py-16 px-4 text-center text-xs text-slate-400">
            No {activeTab === 'issues' ? 'grievances' : 'suggestions'} matched your search and filter criteria.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-white/10 bg-[#0E1527]/50 text-slate-400 font-semibold uppercase tracking-wider text-[11px]">
                  <th className="py-3.5 px-4">Ticket</th>
                  <th className="py-3.5 px-4">
                    {activeTab === 'issues' ? 'Grievance Subject' : 'Suggestion Title'}
                  </th>
                  <th className="py-3.5 px-4 text-center bg-violet-500/10 text-violet-200 border-x border-white/5">
                    <span className="flex items-center justify-center gap-1">
                      <ThumbsUp className="w-3.5 h-3.5 text-cyan-400" />
                      <span>Votes</span>
                    </span>
                  </th>
                  <th className="py-3.5 px-4">Submitter</th>
                  <th className="py-3.5 px-4">Category</th>
                  {activeTab === 'issues' ? (
                    <>
                      <th className="py-3.5 px-4">Assigned Department</th>
                      <th className="py-3.5 px-4">Severity</th>
                      <th className="py-3.5 px-4">Action Status</th>
                    </>
                  ) : (
                    <>
                      <th className="py-3.5 px-4 bg-amber-500/5 text-amber-300 border-x border-white/5">
                        <span className="flex items-center gap-1">
                          <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                          <span>Admin Rating (1-5★)</span>
                        </span>
                      </th>
                      <th className="py-3.5 px-4">Evaluation Status</th>
                    </>
                  )}
                  <th className="py-3.5 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {sortedSubmissions.map((item, index) => (
                  <tr
                    key={item.id}
                    className="table-row-hover cursor-pointer group"
                    onClick={() => onSelectSubmission(item)}
                  >
                    <td className="py-4 px-4 font-mono font-medium text-slate-300 whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        {sortBy === 'highest_votes' && index === 0 && (item.votes || 0) > 0 && (
                          <span
                            className="w-2 h-2 rounded-full bg-cyan-400 shadow-[0_0_8px_#22D3EE]"
                            title="Top voted"
                          ></span>
                        )}
                        <span className="px-2 py-0.5 rounded-md bg-white/[0.04] border border-white/10 text-cyan-300 group-hover:border-cyan-500/30 transition-colors">
                          {item.id}
                        </span>
                      </div>
                    </td>

                    <td className="py-4 px-4 max-w-xs">
                      <div className="font-semibold text-white group-hover:text-cyan-300 transition-colors line-clamp-1">
                        {item.title}
                      </div>
                      <div className="text-[11px] text-slate-400 line-clamp-1 mt-0.5">
                        {item.description}
                      </div>
                    </td>

                    {/* Dedicated Votes cell */}
                    <td className="py-4 px-4 text-center whitespace-nowrap bg-violet-500/5 border-x border-white/5">
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold font-mono tabular-nums bg-violet-600/20 text-cyan-300 border border-violet-500/30 shadow-[0_0_8px_rgba(139,92,246,0.15)] group-hover:shadow-[0_0_12px_rgba(139,92,246,0.3)] transition-all">
                        <ThumbsUp className="w-3 h-3 text-cyan-400" />
                        <span>{item.votes || 0}</span>
                      </span>
                    </td>

                    <td className="py-4 px-4 whitespace-nowrap">
                      {item.isAnonymous ? (
                        <span className="text-slate-400 italic">
                          Anonymous
                        </span>
                      ) : (
                        <span className="text-slate-300 font-mono text-[11px]">
                          {item.submitterEmail}
                        </span>
                      )}
                    </td>

                    <td className="py-4 px-4 whitespace-nowrap">
                      <span className="font-medium text-slate-300">{item.category}</span>
                    </td>

                    {activeTab === 'issues' ? (
                      <>
                        {/* Department (Editable inline for Grievance Issues) */}
                        <td
                          className="py-4 px-4 whitespace-nowrap"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <select
                            value={item.department}
                            onChange={(e) =>
                              onUpdateSubmission(item.id, {
                                department: e.target.value as Department,
                              })
                            }
                            className="text-xs bg-[#0B1020]/90 border border-white/10 rounded-lg px-2.5 py-1 text-slate-200 font-medium focus:outline-none focus:border-violet-500 hover:border-violet-500/40 max-w-[140px] truncate transition-all cursor-pointer"
                          >
                            {DEPARTMENTS.map((dept) => (
                              <option key={dept} value={dept} className="bg-[#151B2E] text-white">
                                {dept}
                              </option>
                            ))}
                          </select>
                        </td>

                        {/* Priority (Editable inline for Grievance Issues) */}
                        <td
                          className="py-4 px-4 whitespace-nowrap"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <select
                            value={item.priority}
                            onChange={(e) =>
                              onUpdateSubmission(item.id, {
                                priority: e.target.value as Priority,
                              })
                            }
                            className={`text-xs border rounded-lg px-2.5 py-1 font-semibold focus:outline-none cursor-pointer bg-[#0B1020]/90 transition-all hover:border-violet-500/40 ${getPriorityBadge(
                              item.priority
                            )}`}
                          >
                            {PRIORITIES.map((pri) => (
                              <option key={pri} value={pri} className="bg-[#151B2E] text-white">
                                {pri}
                              </option>
                            ))}
                          </select>
                        </td>

                        {/* Status (Editable inline for Grievance Issues) */}
                        <td
                          className="py-4 px-4 whitespace-nowrap"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <select
                            value={item.status}
                            onChange={(e) =>
                              onUpdateSubmission(item.id, {
                                status: e.target.value as Status,
                              })
                            }
                            className={`text-xs border rounded-lg px-2.5 py-1 font-semibold focus:outline-none cursor-pointer bg-[#0B1020]/90 transition-all hover:border-violet-500/40 ${getStatusBadge(
                              item.status
                            )}`}
                          >
                            {STATUSES.map((st) => (
                              <option key={st} value={st} className="bg-[#151B2E] text-white">
                                {st}
                              </option>
                            ))}
                          </select>
                        </td>
                      </>
                    ) : (
                      <>
                        {/* Interactive Admin Rating (1 - 5 Stars with Select & Stars) */}
                        <td
                          className="py-4 px-4 whitespace-nowrap bg-amber-500/5 border-x border-white/5"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <div className="flex items-center gap-2">
                            {/* Inline Rating Dropdown */}
                            <select
                              value={item.adminRating || ''}
                              onClick={(e) => e.stopPropagation()}
                              onChange={(e) => {
                                e.stopPropagation();
                                const val = e.target.value ? Number(e.target.value) : null;
                                onUpdateSubmission(item.id, {
                                  adminRating: val,
                                  adminRatedAt: val ? new Date().toISOString() : null,
                                });
                              }}
                              className="text-xs bg-[#0B1020]/90 border border-amber-500/30 rounded-lg px-2 py-1 text-amber-200 font-semibold focus:outline-none focus:border-amber-400 hover:border-amber-400 cursor-pointer transition-all"
                            >
                              <option value="" className="bg-[#151B2E] text-slate-300">
                                Unrated (—)
                              </option>
                              <option value="5" className="bg-[#151B2E] text-amber-300">
                                ★★★★★ 5 - Outstanding
                              </option>
                              <option value="4" className="bg-[#151B2E] text-amber-300">
                                ★★★★☆ 4 - High Impact
                              </option>
                              <option value="3" className="bg-[#151B2E] text-amber-300">
                                ★★★☆☆ 3 - Promising
                              </option>
                              <option value="2" className="bg-[#151B2E] text-amber-300">
                                ★★☆☆☆ 2 - Moderate
                              </option>
                              <option value="1" className="bg-[#151B2E] text-amber-300">
                                ★☆☆☆☆ 1 - Low Impact
                              </option>
                            </select>

                            {/* Clickable Star Buttons */}
                            <div className="flex items-center gap-0.5">
                              {[1, 2, 3, 4, 5].map((star) => {
                                const isFilled = (item.adminRating || 0) >= star;
                                return (
                                  <button
                                    key={star}
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      const nextRating = item.adminRating === star ? null : star;
                                      onUpdateSubmission(item.id, {
                                        adminRating: nextRating,
                                        adminRatedAt: nextRating ? new Date().toISOString() : null,
                                      });
                                    }}
                                    title={`Rate ${star} star${star > 1 ? 's' : ''}${
                                      item.adminRating === star ? ' (click to clear)' : ''
                                    }`}
                                    className="p-1 hover:scale-125 transition-transform cursor-pointer focus:outline-none"
                                  >
                                    <Star
                                      className={`w-3.5 h-3.5 transition-colors ${
                                        isFilled
                                          ? 'fill-amber-400 text-amber-400 drop-shadow-[0_0_6px_rgba(251,191,36,0.6)]'
                                          : 'text-slate-600 hover:text-amber-300'
                                      }`}
                                    />
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        </td>

                        {/* Rating Evaluation Badge */}
                        <td className="py-4 px-4 whitespace-nowrap">
                          {item.adminRating ? (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold bg-amber-500/15 text-amber-300 border border-amber-500/30 shadow-[0_0_8px_rgba(245,158,11,0.15)]">
                              <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                              <span>
                                {item.adminRating === 5
                                  ? 'Outstanding (5★)'
                                  : item.adminRating === 4
                                  ? 'High Impact (4★)'
                                  : item.adminRating === 3
                                  ? 'Promising (3★)'
                                  : item.adminRating === 2
                                  ? 'Moderate (2★)'
                                  : 'Low Impact (1★)'}
                              </span>
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium bg-white/5 text-slate-400 border border-white/10">
                              <Clock className="w-3 h-3 text-slate-400" />
                              <span>Awaiting Rating</span>
                            </span>
                          )}
                        </td>
                      </>
                    )}

                    <td className="py-4 px-4 whitespace-nowrap text-right">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectSubmission(item);
                        }}
                        className="btn-glow-secondary inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-cyan-300 hover:text-white bg-cyan-500/10 hover:bg-cyan-500/20 border border-cyan-500/20 rounded-lg cursor-pointer"
                      >
                        <span>Manage</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
