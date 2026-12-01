import React, { useState } from 'react';
import { Submission, CATEGORIES, DEPARTMENTS } from '../types';
import {
  BarChart3,
  PieChart,
  Building,
  Tag,
  Layers,
  PlusCircle,
  Sparkles,
  TrendingUp,
  ThumbsUp,
  AlertTriangle,
  Lightbulb,
  CheckCircle2,
  Clock,
} from 'lucide-react';

interface AnalyticsPageProps {
  submissions: Submission[];
  onNavigateToSubmit: () => void;
  isAdmin?: boolean;
}

export const AnalyticsPage: React.FC<AnalyticsPageProps> = ({
  submissions,
  onNavigateToSubmit,
  isAdmin = false,
}) => {
  const hasData = submissions.length > 0;
  const totalSubmissions = submissions.length;

  const [hoveredCategory, setHoveredCategory] = useState<string | null>(null);
  const [hoveredStatus, setHoveredStatus] = useState<string | null>(null);

  // 1. Most reported category
  let mostReportedCategory: string = 'No data available';
  let mostReportedCount = 0;

  if (hasData) {
    const categoryCounts: Record<string, number> = {};
    submissions.forEach((s) => {
      categoryCounts[s.category] = (categoryCounts[s.category] || 0) + 1;
    });

    let maxCount = 0;
    let topCat = '';
    Object.entries(categoryCounts).forEach(([cat, count]) => {
      if (count > maxCount) {
        maxCount = count;
        topCat = cat;
      }
    });

    if (maxCount > 0) {
      mostReportedCategory = topCat;
      mostReportedCount = maxCount;
    }
  }

  // 2. Open vs In Progress vs Resolved
  const openCount = submissions.filter((s) => s.status === 'Open').length;
  const inProgressCount = submissions.filter((s) => s.status === 'In Progress').length;
  const resolvedCount = submissions.filter((s) => s.status === 'Resolved').length;

  const openPct = hasData ? Math.round((openCount / totalSubmissions) * 100) : 0;
  const inProgressPct = hasData ? Math.round((inProgressCount / totalSubmissions) * 100) : 0;
  const resolvedPct = hasData ? Math.round((resolvedCount / totalSubmissions) * 100) : 0;

  // 3. Modality (Issues vs Suggestions)
  const issues = submissions.filter((s) => s.type === 'Issue');
  const suggestions = submissions.filter((s) => s.type === 'Suggestion');

  const issueCount = issues.length;
  const suggestionCount = suggestions.length;

  const issuePct = hasData ? Math.round((issueCount / totalSubmissions) * 100) : 0;
  const suggestionPct = hasData ? Math.round((suggestionCount / totalSubmissions) * 100) : 0;

  const issueVotes = issues.reduce((acc, s) => acc + (s.votes || 0), 0);
  const suggestionVotes = suggestions.reduce((acc, s) => acc + (s.votes || 0), 0);
  const totalVotes = issueVotes + suggestionVotes;

  const issueResolvedCount = issues.filter((s) => s.status === 'Resolved').length;
  const suggestionResolvedCount = suggestions.filter((s) => s.status === 'Resolved').length;

  const issueResolveRate = issueCount > 0 ? Math.round((issueResolvedCount / issueCount) * 100) : 0;
  const suggestionResolveRate = suggestionCount > 0 ? Math.round((suggestionResolvedCount / suggestionCount) * 100) : 0;

  // 4. Submissions by Department
  const departmentCounts: Record<string, number> = {};
  DEPARTMENTS.forEach((dept) => {
    departmentCounts[dept] = 0;
  });
  submissions.forEach((s) => {
    departmentCounts[s.department] = (departmentCounts[s.department] || 0) + 1;
  });

  const activeDepartments = DEPARTMENTS.map((dept) => ({
    name: dept,
    count: departmentCounts[dept] || 0,
    pct: hasData ? Math.round(((departmentCounts[dept] || 0) / totalSubmissions) * 100) : 0,
  })).sort((a, b) => b.count - a.count);

  // 5. Category breakdown for Bar Graph
  const categoryData = CATEGORIES.map((cat) => {
    const total = submissions.filter((s) => s.category === cat).length;
    const catIssues = submissions.filter((s) => s.category === cat && s.type === 'Issue').length;
    const catSuggestions = submissions.filter((s) => s.category === cat && s.type === 'Suggestion').length;
    const catVotes = submissions.filter((s) => s.category === cat).reduce((sum, s) => sum + (s.votes || 0), 0);
    return {
      name: cat,
      count: total,
      issues: catIssues,
      suggestions: catSuggestions,
      votes: catVotes,
      pct: hasData ? Math.round((total / totalSubmissions) * 100) : 0,
    };
  });

  const maxCategoryCount = Math.max(1, ...categoryData.map((c) => c.count));

  // 6. Anonymous ratio
  const anonymousCount = submissions.filter((s) => s.isAnonymous).length;

  // SVG Donut calculation helpers (circumference = 2 * PI * r)
  const radius = 54;
  const circumference = 2 * Math.PI * radius; // ~339.29
  const openStroke = (openPct / 100) * circumference;
  const inProgressStroke = (inProgressPct / 100) * circumference;
  const resolvedStroke = (resolvedPct / 100) * circumference;

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-violet-600/20 border border-violet-500/30 flex items-center justify-center text-violet-400">
              <BarChart3 className="w-5 h-5" />
            </div>
            <h1 className="text-2xl font-bold text-white tracking-tight">
              Institutional Graph Analysis & Metrics
            </h1>
          </div>
          <p className="text-xs sm:text-sm text-slate-400 mt-1">
            Visual graphs and real-time comparative distributions calculated strictly from actual submissions.
          </p>
        </div>

        {!hasData && !isAdmin && (
          <button
            type="button"
            onClick={onNavigateToSubmit}
            className="btn-glow-primary inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 rounded-xl shadow-lg shadow-violet-600/25 self-start sm:self-auto cursor-pointer"
          >
            <PlusCircle className="w-4 h-4 text-cyan-300" />
            <span>Create Test Record</span>
          </button>
        )}
      </div>

      {/* TOP ANALYTICAL CARDS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Submissions */}
        <div className="card-hover-glow p-5 rounded-2xl relative overflow-hidden group cursor-default">
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
            Total Submissions
          </span>
          <div className="mt-2 text-3xl font-extrabold text-white font-mono tabular-nums tracking-tight">
            {totalSubmissions}
          </div>
          <div className="mt-2 text-xs text-slate-400 flex items-center justify-between">
            <span>{hasData ? `${issueCount} Grievances · ${suggestionCount} Ideas` : 'No data available'}</span>
          </div>
        </div>

        {/* Most Reported Category */}
        <div className="card-hover-cyan p-5 rounded-2xl relative overflow-hidden group cursor-default">
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
            Most Active Category
          </span>
          <div className="mt-2 text-xl font-extrabold text-white truncate">
            {mostReportedCategory}
          </div>
          <div className="mt-2 text-xs text-slate-400">
            {hasData
              ? `${mostReportedCount} record${mostReportedCount === 1 ? '' : 's'} (${Math.round(
                  (mostReportedCount / totalSubmissions) * 100
                )}% concentration)`
              : 'No data available'}
          </div>
        </div>

        {/* Total Student Upvotes */}
        <div className="card-hover-glow p-5 rounded-2xl relative overflow-hidden group cursor-default">
          <span className="text-[11px] font-bold text-violet-400 uppercase tracking-wider block">
            Student Upvotes Cast
          </span>
          <div className="mt-2 text-3xl font-extrabold text-violet-300 font-mono tabular-nums tracking-tight">
            {totalVotes}
          </div>
          <div className="mt-2 text-xs text-slate-400">
            {hasData ? `${suggestionVotes} on suggestions · ${issueVotes} on issues` : 'No data available'}
          </div>
        </div>

        {/* Resolution Rate */}
        <div className="card-hover-emerald p-5 rounded-2xl relative overflow-hidden group cursor-default">
          <span className="text-[11px] font-bold text-emerald-400 uppercase tracking-wider block">
            Resolution Rate
          </span>
          <div className="mt-2 text-3xl font-extrabold text-emerald-400 font-mono tabular-nums tracking-tight">
            {resolvedPct}%
          </div>
          <div className="mt-2 text-xs text-slate-400">
            {hasData ? `${resolvedCount} of ${totalSubmissions} closed` : 'No data available'}
          </div>
        </div>
      </div>

      {!hasData ? (
        /* MANDATORY EMPTY STATE: If no data, show "No data available" */
        <div className="glass-panel rounded-2xl border border-white/10 p-16 text-center shadow-2xl">
          <div className="w-16 h-16 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center mx-auto text-slate-400 mb-4 shadow-inner">
            <BarChart3 className="w-8 h-8 text-violet-400" />
          </div>
          <h2 className="text-lg font-bold text-white">No data available</h2>
          <p className="text-xs text-slate-400 max-w-md mx-auto mt-1 leading-relaxed">
            Visual graphs, comparative modality charts, and category frequencies are dynamically computed when actual grievances or suggestions exist. Voxora never generates fake statistics.
          </p>
          {!isAdmin && (
            <div className="mt-6">
              <button
                type="button"
                onClick={onNavigateToSubmit}
                className="btn-glow-primary inline-flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-white text-xs font-semibold rounded-xl shadow-lg shadow-violet-600/25 cursor-pointer"
              >
                <PlusCircle className="w-4 h-4 text-cyan-300" />
                <span>Submit First Record</span>
              </button>
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-6">
          {/* GRAPH 1: INTERACTIVE CATEGORY FREQUENCY BAR GRAPH */}
          <div className="card-hover-glow p-6 rounded-2xl border border-white/10 shadow-2xl space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-white/10 pb-3">
              <div className="flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-cyan-400" />
                <h3 className="text-sm font-bold text-white">
                  Institutional Category Distribution (Interactive Bar Graph)
                </h3>
              </div>
              <div className="flex items-center gap-4 text-[11px] text-slate-400">
                <span className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded bg-amber-400/80"></span>
                  <span>Grievances</span>
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded bg-cyan-400/80"></span>
                  <span>Suggestions</span>
                </span>
              </div>
            </div>

            {/* SVG Visual Bar Chart */}
            <div className="pt-2">
              <div className="relative h-64 w-full">
                {/* Horizontal reference grid lines */}
                <div className="absolute inset-0 flex flex-col justify-between pointer-events-none opacity-20">
                  <div className="border-b border-white/40 w-full flex justify-end text-[10px] text-slate-400 pr-1">
                    {maxCategoryCount}
                  </div>
                  <div className="border-b border-white/40 w-full flex justify-end text-[10px] text-slate-400 pr-1">
                    {Math.round(maxCategoryCount * 0.75)}
                  </div>
                  <div className="border-b border-white/40 w-full flex justify-end text-[10px] text-slate-400 pr-1">
                    {Math.round(maxCategoryCount * 0.5)}
                  </div>
                  <div className="border-b border-white/40 w-full flex justify-end text-[10px] text-slate-400 pr-1">
                    {Math.round(maxCategoryCount * 0.25)}
                  </div>
                  <div className="border-b border-white/40 w-full flex justify-end text-[10px] text-slate-400 pr-1">
                    0
                  </div>
                </div>

                {/* Bars Container */}
                <div className="absolute inset-x-0 bottom-6 top-2 flex items-end justify-between gap-2 sm:gap-4 px-2">
                  {categoryData.map((cat) => {
                    const heightPct = maxCategoryCount > 0 ? (cat.count / maxCategoryCount) * 100 : 0;
                    const isHovered = hoveredCategory === cat.name;
                    return (
                      <div
                        key={cat.name}
                        onMouseEnter={() => setHoveredCategory(cat.name)}
                        onMouseLeave={() => setHoveredCategory(null)}
                        className="flex-1 flex flex-col items-center h-full justify-end group cursor-pointer relative"
                      >
                        {/* Hover Tooltip Popup */}
                        {isHovered && (
                          <div className="absolute -top-16 z-20 bg-[#0B1020]/95 backdrop-blur-md border border-cyan-500/40 px-3 py-2 rounded-xl text-left shadow-2xl whitespace-nowrap animate-fade-in pointer-events-none">
                            <div className="text-xs font-bold text-white">{cat.name}</div>
                            <div className="text-[11px] text-slate-300 font-mono mt-0.5">
                              {cat.count} Total ({cat.pct}%)
                            </div>
                            <div className="text-[10px] text-slate-400 flex gap-2 mt-0.5">
                              <span className="text-amber-400">{cat.issues} Issues</span>
                              <span className="text-cyan-400">{cat.suggestions} Ideas</span>
                              <span className="text-violet-400">{cat.votes} Votes</span>
                            </div>
                          </div>
                        )}

                        {/* Visual Bar Column */}
                        <div
                          style={{ height: `${Math.max(6, heightPct)}%` }}
                          className={`w-full max-w-[42px] rounded-t-lg transition-all duration-300 relative flex flex-col justify-end overflow-hidden ${
                            isHovered
                              ? 'bg-gradient-to-t from-violet-600 to-cyan-400 shadow-[0_0_20px_rgba(34,211,238,0.5)] scale-y-[1.02]'
                              : cat.count > 0
                              ? 'bg-gradient-to-t from-violet-700/80 to-indigo-500/90 hover:from-violet-600 hover:to-cyan-400 shadow-[0_0_10px_rgba(139,92,246,0.2)]'
                              : 'bg-white/5'
                          }`}
                        >
                          {/* Segment showing Grievance vs Suggestion ratio */}
                          {cat.count > 0 && cat.suggestions > 0 && (
                            <div
                              style={{ height: `${(cat.suggestions / cat.count) * 100}%` }}
                              className="w-full bg-cyan-400/30 border-b border-cyan-400/50"
                            />
                          )}
                        </div>

                        {/* Count Badge on top of bar */}
                        <span className="text-[11px] font-mono font-bold text-slate-300 mt-1 tabular-nums">
                          {cat.count}
                        </span>
                      </div>
                    );
                  })}
                </div>

                {/* X-Axis Labels */}
                <div className="absolute inset-x-0 bottom-0 h-6 flex items-center justify-between gap-2 sm:gap-4 px-2">
                  {categoryData.map((cat) => (
                    <div
                      key={cat.name}
                      className="flex-1 text-center truncate text-[10px] text-slate-400 font-medium"
                      title={cat.name}
                    >
                      {cat.name.slice(0, 4)}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* DUAL GRAPH ROW: STATUS DONUT CHART + COMPARATIVE MODALITY GRAPH */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* GRAPH 2: INTERACTIVE STATUS DONUT GRAPH */}
            <div className="card-hover-glow p-6 rounded-2xl border border-white/10 shadow-2xl space-y-4">
              <div className="flex items-center justify-between border-b border-white/10 pb-3">
                <div className="flex items-center gap-2">
                  <PieChart className="w-4 h-4 text-emerald-400" />
                  <h3 className="text-sm font-bold text-white">
                    Resolution Status Donut Graph
                  </h3>
                </div>
                <span className="text-xs font-mono text-slate-400">{totalSubmissions} Total</span>
              </div>

              <div className="flex flex-col sm:flex-row items-center justify-center gap-8 py-4">
                {/* SVG Donut Circle */}
                <div className="relative w-44 h-44 flex items-center justify-center shrink-0">
                  <svg className="w-full h-full -rotate-90" viewBox="0 0 140 140">
                    {/* Background Track */}
                    <circle
                      cx="70"
                      cy="70"
                      r={radius}
                      fill="transparent"
                      stroke="rgba(255, 255, 255, 0.05)"
                      strokeWidth="16"
                    />

                    {/* Open Segment (Amber) */}
                    {openCount > 0 && (
                      <circle
                        cx="70"
                        cy="70"
                        r={radius}
                        fill="transparent"
                        stroke="#F59E0B"
                        strokeWidth="16"
                        strokeDasharray={`${openStroke} ${circumference}`}
                        strokeDashoffset="0"
                        className="transition-all duration-500 cursor-pointer hover:opacity-80"
                        onMouseEnter={() => setHoveredStatus('Open')}
                        onMouseLeave={() => setHoveredStatus(null)}
                      />
                    )}

                    {/* In Progress Segment (Cyan) */}
                    {inProgressCount > 0 && (
                      <circle
                        cx="70"
                        cy="70"
                        r={radius}
                        fill="transparent"
                        stroke="#22D3EE"
                        strokeWidth="16"
                        strokeDasharray={`${inProgressStroke} ${circumference}`}
                        strokeDashoffset={`-${openStroke}`}
                        className="transition-all duration-500 cursor-pointer hover:opacity-80"
                        onMouseEnter={() => setHoveredStatus('In Progress')}
                        onMouseLeave={() => setHoveredStatus(null)}
                      />
                    )}

                    {/* Resolved Segment (Emerald) */}
                    {resolvedCount > 0 && (
                      <circle
                        cx="70"
                        cy="70"
                        r={radius}
                        fill="transparent"
                        stroke="#10B981"
                        strokeWidth="16"
                        strokeDasharray={`${resolvedStroke} ${circumference}`}
                        strokeDashoffset={`-${openStroke + inProgressStroke}`}
                        className="transition-all duration-500 cursor-pointer hover:opacity-80"
                        onMouseEnter={() => setHoveredStatus('Resolved')}
                        onMouseLeave={() => setHoveredStatus(null)}
                      />
                    )}
                  </svg>

                  {/* Centered Donut KPI */}
                  <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none">
                    <span className="text-2xl font-black text-white font-mono">{resolvedPct}%</span>
                    <span className="text-[10px] text-slate-400 uppercase tracking-widest font-semibold">
                      Resolved
                    </span>
                  </div>
                </div>

                {/* Status Breakdown Legend & Counts */}
                <div className="space-y-2.5 flex-1 w-full">
                  <div
                    onMouseEnter={() => setHoveredStatus('Open')}
                    onMouseLeave={() => setHoveredStatus(null)}
                    className={`p-3 rounded-xl border transition-all cursor-pointer ${
                      hoveredStatus === 'Open'
                        ? 'bg-amber-500/20 border-amber-500/50 shadow-md shadow-amber-500/15'
                        : 'bg-amber-500/10 border-amber-500/20'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="w-2.5 h-2.5 rounded-full bg-amber-400 shadow-[0_0_6px_#F59E0B]"></span>
                        <span className="text-xs font-semibold text-amber-300">Open Tickets</span>
                      </div>
                      <span className="font-mono text-xs font-bold text-white">{openCount} ({openPct}%)</span>
                    </div>
                  </div>

                  <div
                    onMouseEnter={() => setHoveredStatus('In Progress')}
                    onMouseLeave={() => setHoveredStatus(null)}
                    className={`p-3 rounded-xl border transition-all cursor-pointer ${
                      hoveredStatus === 'In Progress'
                        ? 'bg-cyan-500/20 border-cyan-500/50 shadow-md shadow-cyan-500/15'
                        : 'bg-cyan-500/10 border-cyan-500/20'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="w-2.5 h-2.5 rounded-full bg-cyan-400 shadow-[0_0_6px_#22D3EE]"></span>
                        <span className="text-xs font-semibold text-cyan-300">In Progress / Study</span>
                      </div>
                      <span className="font-mono text-xs font-bold text-white">{inProgressCount} ({inProgressPct}%)</span>
                    </div>
                  </div>

                  <div
                    onMouseEnter={() => setHoveredStatus('Resolved')}
                    onMouseLeave={() => setHoveredStatus(null)}
                    className={`p-3 rounded-xl border transition-all cursor-pointer ${
                      hoveredStatus === 'Resolved'
                        ? 'bg-emerald-500/20 border-emerald-500/50 shadow-md shadow-emerald-500/15'
                        : 'bg-emerald-500/10 border-emerald-500/20'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 shadow-[0_0_6px_#10B981]"></span>
                        <span className="text-xs font-semibold text-emerald-300">Resolved / Closed</span>
                      </div>
                      <span className="font-mono text-xs font-bold text-white">{resolvedCount} ({resolvedPct}%)</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* GRAPH 3: COMPARATIVE MODALITY (GRIEVANCES VS SUGGESTIONS) */}
            <div className="card-hover-glow p-6 rounded-2xl border border-white/10 shadow-2xl space-y-4">
              <div className="flex items-center justify-between border-b border-white/10 pb-3">
                <div className="flex items-center gap-2">
                  <TrendingUp className="w-4 h-4 text-violet-400" />
                  <h3 className="text-sm font-bold text-white">
                    Modality Comparison: Grievances vs Suggestions
                  </h3>
                </div>
                <span className="text-xs text-slate-400">Two Distinct Channels</span>
              </div>

              <div className="space-y-4 pt-1">
                {/* 1. Volume Bar Comparison */}
                <div>
                  <div className="flex justify-between text-xs mb-1.5">
                    <span className="text-slate-300">Volume Share</span>
                    <span className="font-mono text-slate-400">
                      {issueCount} Grievances ({issuePct}%) vs {suggestionCount} Ideas ({suggestionPct}%)
                    </span>
                  </div>
                  <div className="h-3 w-full bg-[#0B1020] rounded-full overflow-hidden flex border border-white/5">
                    <div
                      style={{ width: `${issuePct}%` }}
                      className="bg-amber-500 shadow-[0_0_8px_rgba(245,158,11,0.5)] transition-all duration-300"
                      title={`Grievances: ${issueCount}`}
                    />
                    <div
                      style={{ width: `${suggestionPct}%` }}
                      className="bg-cyan-500 shadow-[0_0_8px_rgba(34,211,238,0.5)] transition-all duration-300"
                      title={`Suggestions: ${suggestionCount}`}
                    />
                  </div>
                </div>

                {/* 2. Student Upvotes Comparison */}
                <div>
                  <div className="flex justify-between text-xs mb-1.5">
                    <span className="text-slate-300">Community Engagement (Votes)</span>
                    <span className="font-mono text-slate-400">
                      {issueVotes} Grievance Votes vs {suggestionVotes} Suggestion Votes
                    </span>
                  </div>
                  <div className="h-3 w-full bg-[#0B1020] rounded-full overflow-hidden flex border border-white/5">
                    <div
                      style={{ width: `${totalVotes > 0 ? (issueVotes / totalVotes) * 100 : 50}%` }}
                      className="bg-amber-400 shadow-[0_0_8px_rgba(245,158,11,0.5)] transition-all duration-300"
                      title={`Issue Votes: ${issueVotes}`}
                    />
                    <div
                      style={{ width: `${totalVotes > 0 ? (suggestionVotes / totalVotes) * 100 : 50}%` }}
                      className="bg-cyan-400 shadow-[0_0_8px_rgba(34,211,238,0.5)] transition-all duration-300"
                      title={`Suggestion Votes: ${suggestionVotes}`}
                    />
                  </div>
                </div>

                {/* 3. Resolution Rate Comparison */}
                <div className="grid grid-cols-2 gap-3 pt-2">
                  <div className="p-3 bg-amber-500/10 border border-amber-500/20 rounded-xl">
                    <div className="flex items-center gap-1.5 text-amber-300 text-xs font-semibold mb-1">
                      <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />
                      <span>Grievance Fixed</span>
                    </div>
                    <div className="text-xl font-bold font-mono text-white">{issueResolveRate}%</div>
                    <span className="text-[10px] text-slate-400">{issueResolvedCount} of {issueCount} fixed</span>
                  </div>

                  <div className="p-3 bg-cyan-500/10 border border-cyan-500/20 rounded-xl">
                    <div className="flex items-center gap-1.5 text-cyan-300 text-xs font-semibold mb-1">
                      <Lightbulb className="w-3.5 h-3.5 text-cyan-400" />
                      <span>Ideas Implemented</span>
                    </div>
                    <div className="text-xl font-bold font-mono text-white">{suggestionResolveRate}%</div>
                    <span className="text-[10px] text-slate-400">{suggestionResolvedCount} of {suggestionCount} adopted</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* DEPARTMENTAL ALLOCATION DISTRIBUTION GRAPH */}
          <div className="card-hover-glow p-6 rounded-2xl border border-white/10 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div className="flex items-center gap-2">
                <Building className="w-4 h-4 text-violet-400" />
                <h3 className="text-sm font-bold text-white">
                  Departmental Allocation & Workload Distribution
                </h3>
              </div>
              <span className="text-xs text-slate-400">Institutional Departments</span>
            </div>

            <div className="space-y-3 pt-1">
              {activeDepartments.map((dept) => (
                <div key={dept.name} className="space-y-1.5 group">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-200 group-hover:text-cyan-300 transition-colors truncate max-w-[280px]">
                      {dept.name}
                    </span>
                    <span className="font-mono text-slate-400 tabular-nums">
                      {dept.count} ticket{dept.count === 1 ? '' : 's'} ({dept.pct}%)
                    </span>
                  </div>
                  <div className="h-2.5 w-full bg-[#0B1020] rounded-full overflow-hidden border border-white/5">
                    <div
                      style={{ width: `${dept.pct}%` }}
                      className={`h-full rounded-full transition-all duration-300 ${
                        dept.count > 0
                          ? 'bg-gradient-to-r from-violet-600 to-cyan-400 shadow-[0_0_8px_rgba(139,92,246,0.4)]'
                          : 'bg-transparent'
                      }`}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
