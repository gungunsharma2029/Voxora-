import React, { useState } from 'react';
import { AuthUser } from '../types';
import {
  LayoutDashboard,
  Send,
  ListFilter,
  BarChart3,
  ShieldAlert,
  LogOut,
  Building2,
  Menu,
  X,
  UserCheck,
  AlertTriangle,
  Lightbulb,
  Sparkles,
} from 'lucide-react';

export type AppPage =
  | 'dashboard'
  | 'submit'
  | 'my-submissions'
  | 'admin'
  | 'admin-issues'
  | 'admin-suggestions'
  | 'analytics';

interface NavigationProps {
  currentUser: AuthUser;
  activePage: AppPage;
  onNavigate: (page: AppPage) => void;
  onLogout: () => void;
  mobileMenuOpen: boolean;
  setMobileMenuOpen: (open: boolean) => void;
}

export const Navigation: React.FC<NavigationProps> = ({
  currentUser,
  activePage,
  onNavigate,
  onLogout,
  mobileMenuOpen,
  setMobileMenuOpen,
}) => {
  const isAdmin = currentUser.role === 'admin';
  const [showLogoutModal, setShowLogoutModal] = useState(false);

  // Distinct dashboards for Admin to analyse Reports vs Suggestions
  const navItems = isAdmin
    ? [
        {
          id: 'admin-issues' as AppPage,
          label: 'Grievance Reports',
          icon: AlertTriangle,
          desc: 'Triage & resolve malfunction and grievance tickets',
        },
        {
          id: 'admin-suggestions' as AppPage,
          label: 'Campus Suggestions',
          icon: Lightbulb,
          desc: 'Analyze & evaluate community ideas and proposals',
        },
        {
          id: 'analytics' as AppPage,
          label: 'Graph Analytics',
          icon: BarChart3,
          desc: 'Institutional visual graph analysis & charts',
        },
      ]
    : [
        {
          id: 'dashboard' as AppPage,
          label: 'Dashboard',
          icon: LayoutDashboard,
          desc: 'Overview & status metrics',
        },
        {
          id: 'submit' as AppPage,
          label: 'Submit Feedback',
          icon: Send,
          desc: 'Raise issue or suggestion',
        },
        {
          id: 'my-submissions' as AppPage,
          label: 'My Submissions',
          icon: ListFilter,
          desc: 'Track your submitted tickets',
        },
        {
          id: 'analytics' as AppPage,
          label: 'Graph Analytics',
          icon: BarChart3,
          desc: 'Campus feedback trends & charts',
        },
      ];

  const handleNavClick = (page: AppPage) => {
    onNavigate(page);
    setMobileMenuOpen(false);
  };

  const confirmLogout = () => {
    setShowLogoutModal(false);
    onLogout();
  };

  const currentActivePage = (activePage === 'admin' && isAdmin) ? 'admin-issues' : activePage;

  return (
    <>
      {/* Top Header Bar */}
      <header className="sticky top-0 z-30 bg-[#0B1020]/80 backdrop-blur-xl border-b border-white/[0.08] transition-all">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            {/* Brand Logo & Title */}
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className="md:hidden p-2 text-slate-400 hover:text-white rounded-lg hover:bg-white/5 transition-colors cursor-pointer"
                aria-label="Toggle navigation menu"
              >
                {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>

              <div
                onClick={() => handleNavClick(isAdmin ? 'admin-issues' : 'dashboard')}
                className="flex items-center gap-3 cursor-pointer select-none group transition-transform duration-200 hover:scale-[1.01]"
              >
                <div className="relative w-9 h-9 rounded-xl bg-gradient-to-br from-violet-600 via-indigo-600 to-cyan-500 p-[1px] shadow-lg shadow-violet-500/25 group-hover:shadow-violet-500/50 group-hover:scale-105 transition-all duration-300">
                  <div className="w-full h-full bg-[#0B1020] rounded-[11px] flex items-center justify-center text-violet-400 group-hover:text-cyan-300 transition-colors">
                    <Building2 className="w-5 h-5" />
                  </div>
                </div>
                <div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-xl font-bold tracking-tight text-white group-hover:text-transparent group-hover:bg-clip-text group-hover:bg-gradient-to-r group-hover:from-violet-400 group-hover:to-cyan-400 transition-all">
                      Voxora
                    </span>
                    <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 shadow-[0_0_8px_#22D3EE] animate-pulse"></span>
                  </div>
                  <span className="hidden sm:inline-block text-[11px] font-medium text-slate-400">
                    GL Bajaj Group · Feedback & Issue Management
                  </span>
                </div>
              </div>
            </div>

            {/* Right Side Header Items */}
            <div className="flex items-center gap-3 sm:gap-4">
              {/* Role badge */}
              <div className="flex items-center gap-2">
                <span
                  className={`inline-flex items-center gap-1.5 px-3 py-1 text-xs font-semibold rounded-full border backdrop-blur-md transition-all ${
                    isAdmin
                      ? 'bg-violet-950/40 text-violet-300 border-violet-500/30 shadow-[0_0_14px_rgba(139,92,246,0.2)]'
                      : 'bg-cyan-950/40 text-cyan-300 border-cyan-500/30 shadow-[0_0_14px_rgba(34,211,238,0.2)]'
                  }`}
                >
                  {isAdmin ? (
                    <ShieldAlert className="w-3.5 h-3.5 text-violet-400" />
                  ) : (
                    <UserCheck className="w-3.5 h-3.5 text-cyan-400" />
                  )}
                  <span>{isAdmin ? 'Administrator' : 'Student / Faculty'}</span>
                </span>
              </div>

              {/* User email info */}
              <div className="hidden sm:flex flex-col text-right">
                <span className="text-xs font-semibold text-slate-200 truncate max-w-[170px]">
                  {currentUser.email}
                </span>
                <span className="text-[11px] text-slate-400 capitalize">{currentUser.role} Account</span>
              </div>

              {/* Logout Button */}
              <button
                type="button"
                onClick={() => setShowLogoutModal(true)}
                className="btn-glow-secondary inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-300 hover:text-red-300 hover:bg-red-500/10 rounded-xl border border-white/10 hover:border-red-500/30 transition-all cursor-pointer"
                title="Log out of Voxora"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Logout</span>
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden fixed inset-0 z-40 bg-[#0B1020]/70 backdrop-blur-md">
          <div className="fixed inset-y-0 left-0 w-72 bg-[#151B2E] border-r border-white/10 shadow-2xl p-5 flex flex-col justify-between animate-fade-in">
            <div>
              <div className="flex items-center justify-between pb-4 border-b border-white/10">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-violet-600 to-cyan-500 p-[1px]">
                    <div className="w-full h-full bg-[#0B1020] rounded-[7px] flex items-center justify-center text-violet-400">
                      <Building2 className="w-4 h-4" />
                    </div>
                  </div>
                  <span className="text-lg font-bold text-white tracking-tight">Voxora</span>
                </div>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  className="p-1.5 text-slate-400 hover:text-white rounded-md hover:bg-white/5 transition-colors cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="mt-5 py-2">
                <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-2 px-1">
                  Navigation
                </div>
                <div className="space-y-1.5">
                  {navItems.map((item) => {
                    const Icon = item.icon;
                    const isActive = currentActivePage === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleNavClick(item.id)}
                        className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all cursor-pointer ${
                          isActive
                            ? 'bg-gradient-to-r from-violet-600/30 to-cyan-600/15 text-white font-semibold border-l-2 border-violet-400 shadow-md shadow-violet-500/10'
                            : 'text-slate-300 hover:bg-white/5 hover:text-white'
                        }`}
                      >
                        <Icon className={`w-4 h-4 ${isActive ? 'text-violet-400' : 'text-slate-400'}`} />
                        <span>{item.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-white/10 space-y-3">
              <div className="text-xs text-slate-300 p-2.5 rounded-xl bg-white/[0.03] border border-white/5">
                <div className="font-semibold text-white truncate">{currentUser.email}</div>
                <div className="text-slate-400 capitalize mt-0.5">Role: {currentUser.role}</div>
              </div>

              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  setShowLogoutModal(true);
                }}
                className="w-full flex items-center justify-center gap-2 py-2.5 text-xs font-semibold text-red-400 hover:text-red-300 bg-red-500/10 hover:bg-red-500/20 rounded-xl border border-red-500/20 transition-all active:scale-98 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Log Out</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* LOGOUT CONFIRMATION MODAL */}
      {showLogoutModal && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/75 backdrop-blur-md flex items-center justify-center p-4">
          <div
            className="bg-[#151B2E] rounded-2xl shadow-2xl w-full max-w-sm border border-white/10 p-6 animate-fade-in relative overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="absolute -top-12 -right-12 w-32 h-32 bg-red-500/15 rounded-full blur-2xl pointer-events-none"></div>

            <div className="w-11 h-11 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 flex items-center justify-center mb-4 shadow-[0_0_16px_rgba(239,68,68,0.2)]">
              <AlertTriangle className="w-5 h-5" />
            </div>

            <h3 className="text-base font-bold text-white tracking-tight">
              Confirm Logout
            </h3>
            <p className="mt-1.5 text-xs text-slate-300 leading-relaxed">
              Are you sure you want to end your current Voxora session? You can sign back in at any time.
            </p>

            <div className="mt-6 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setShowLogoutModal(false)}
                className="btn-glow-secondary px-4 py-2 text-xs font-semibold text-slate-300 bg-white/5 border border-white/10 rounded-xl hover:bg-white/10 hover:text-white cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmLogout}
                className="btn-glow-primary px-4 py-2 text-xs font-semibold text-white bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-500 hover:to-rose-500 rounded-xl shadow-lg shadow-red-500/25 transition-all cursor-pointer"
              >
                Yes, Log Out
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

interface SidebarProps {
  currentUser: AuthUser;
  activePage: AppPage;
  onNavigate: (page: AppPage) => void;
  openIssuesCount?: number;
  openSuggestionsCount?: number;
}

export const Sidebar: React.FC<SidebarProps> = ({
  currentUser,
  activePage,
  onNavigate,
  openIssuesCount = 0,
  openSuggestionsCount = 0,
}) => {
  const isAdmin = currentUser.role === 'admin';
  const currentActivePage = (activePage === 'admin' && isAdmin) ? 'admin-issues' : activePage;

  // Distinct dashboards for Admin to analyse Reports vs Suggestions
  const navItems = isAdmin
    ? [
        {
          id: 'admin-issues' as AppPage,
          label: 'Grievance Reports',
          icon: AlertTriangle,
          badge: openIssuesCount > 0 ? openIssuesCount : null,
          badgeColor: 'amber',
        },
        {
          id: 'admin-suggestions' as AppPage,
          label: 'Campus Suggestions',
          icon: Lightbulb,
          badge: openSuggestionsCount > 0 ? openSuggestionsCount : null,
          badgeColor: 'cyan',
        },
        {
          id: 'analytics' as AppPage,
          label: 'Graph Analytics',
          icon: BarChart3,
          badge: null,
          badgeColor: 'violet',
        },
      ]
    : [
        { id: 'dashboard' as AppPage, label: 'Dashboard', icon: LayoutDashboard, badge: null, badgeColor: 'violet' },
        { id: 'submit' as AppPage, label: 'Submit Feedback', icon: Send, badge: null, badgeColor: 'violet' },
        {
          id: 'my-submissions' as AppPage,
          label: 'My Submissions',
          icon: ListFilter,
          badge: null,
          badgeColor: 'violet',
        },
        { id: 'analytics' as AppPage, label: 'Graph Analytics', icon: BarChart3, badge: null, badgeColor: 'cyan' },
      ];

  return (
    <aside className="hidden md:flex flex-col w-64 bg-[#0B1020]/90 backdrop-blur-xl border-r border-white/[0.08] shrink-0 min-h-[calc(100vh-4rem)] p-4 transition-all">
      <div className="mb-4 px-2">
        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest flex items-center gap-1.5">
          <Sparkles className="w-3 h-3 text-violet-400" />
          <span>{isAdmin ? 'Admin Intelligence' : 'Student & Faculty Portal'}</span>
        </span>
      </div>

      <nav className="space-y-1.5">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = currentActivePage === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              className={`nav-link-glow w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 group cursor-pointer ${
                isActive
                  ? 'bg-gradient-to-r from-violet-600/30 to-cyan-600/15 text-white font-semibold border-l-2 border-violet-400 shadow-md shadow-violet-500/15'
                  : 'text-slate-400 hover:text-white hover:bg-white/[0.05]'
              }`}
            >
              <div className="flex items-center gap-3">
                <Icon
                  className={`w-4 h-4 transition-colors ${
                    isActive
                      ? 'text-violet-400'
                      : item.id === 'admin-issues'
                      ? 'text-amber-400/80 group-hover:text-amber-300'
                      : item.id === 'admin-suggestions'
                      ? 'text-cyan-400/80 group-hover:text-cyan-300'
                      : 'text-slate-400 group-hover:text-cyan-300'
                  }`}
                />
                <span>{item.label}</span>
              </div>
              {item.badge !== null && (
                <span
                  className={`text-xs px-2 py-0.5 rounded-full font-mono font-semibold ${
                    item.badgeColor === 'amber'
                      ? 'bg-amber-500/20 border border-amber-500/30 text-amber-300 shadow-[0_0_8px_rgba(245,158,11,0.25)]'
                      : item.badgeColor === 'cyan'
                      ? 'bg-cyan-500/20 border border-cyan-500/30 text-cyan-300 shadow-[0_0_8px_rgba(34,211,238,0.25)]'
                      : 'bg-violet-500/20 border border-violet-500/30 text-violet-300 shadow-[0_0_8px_rgba(139,92,246,0.25)]'
                  }`}
                >
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* College Project Viva / System Info Card */}
      <div className="mt-auto pt-6">
        <div className="card-hover-glow p-4 rounded-xl border border-white/[0.08] relative overflow-hidden group cursor-pointer">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-white tracking-tight">Voxora Institutional</span>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-cyan-500/10 text-cyan-300 border border-cyan-500/25">
              v1.2
            </span>
          </div>
          <p className="text-[11px] text-slate-400 mt-2 leading-relaxed">
            Separate analysis pipelines for institutional grievance reports and student innovation suggestions.
          </p>
        </div>
      </div>
    </aside>
  );
};
