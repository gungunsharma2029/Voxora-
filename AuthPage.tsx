import React, { useState } from 'react';
import { AuthUser, Role } from '../types';
import { Building2, Shield, User, ArrowRight, Sparkles } from 'lucide-react';

interface AuthPageProps {
  onLogin: (user: AuthUser) => void;
}

export const AuthPage: React.FC<AuthPageProps> = ({ onLogin }) => {
  const [role, setRole] = useState<Role>('user');
  const [email, setEmail] = useState('student@glbajajgroup.org');
  const [password, setPassword] = useState('password123');
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanEmail = email.trim().toLowerCase();

    if (!cleanEmail) {
      setError('Please provide your institutional email.');
      return;
    }

    // MANDATORY REQUIREMENT: email must end with @glbajajgroup.org
    if (!cleanEmail.endsWith('@glbajajgroup.org')) {
      setError('Access restricted: Email must end with @glbajajgroup.org (e.g. name@glbajajgroup.org)');
      return;
    }

    if (!password.trim()) {
      setError('Please provide your password.');
      return;
    }

    const authUser: AuthUser = {
      email: cleanEmail,
      role,
      name: role === 'admin' ? 'Administrator' : cleanEmail.split('@')[0],
    };

    onLogin(authUser);
  };

  const handleQuickRole = (selectedRole: Role) => {
    setRole(selectedRole);
    if (selectedRole === 'admin') {
      setEmail('admin@glbajajgroup.org');
    } else {
      setEmail('student@glbajajgroup.org');
    }
  };

  return (
    <div className="min-h-screen bg-[#0B1020] text-slate-100 flex flex-col justify-center py-12 sm:px-6 lg:px-8 relative overflow-hidden selection:bg-violet-500/30 selection:text-cyan-200">
      {/* Ambient background glows */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[550px] h-[550px] bg-gradient-to-tr from-violet-600/20 via-indigo-600/15 to-cyan-500/10 rounded-full blur-[140px] pointer-events-none animate-pulse-glow" />

      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center relative z-10">
        {/* Brand Icon & Name with Hover Lift */}
        <div className="inline-flex items-center justify-center p-[1px] rounded-2xl bg-gradient-to-br from-violet-500 via-indigo-500 to-cyan-400 shadow-xl shadow-violet-500/20 mb-4 transition-transform duration-300 hover:scale-105 hover:shadow-violet-500/40">
          <div className="w-14 h-14 bg-[#0B1020] rounded-[15px] flex items-center justify-center text-cyan-400">
            <Building2 className="w-8 h-8" />
          </div>
        </div>
        <h1 className="text-3xl font-extrabold text-white tracking-tight flex items-center justify-center gap-2">
          <span>Voxora</span>
          <span className="w-2 h-2 rounded-full bg-cyan-400 shadow-[0_0_10px_#22D3EE] animate-pulse"></span>
        </h1>
        <p className="mt-1.5 text-xs text-slate-400 font-medium">
          Institutional Feedback & Issue Management System
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md px-4 relative z-10">
        <div className="card-hover-glow py-8 px-6 shadow-2xl rounded-2xl sm:px-10 relative overflow-hidden cursor-default">
          {/* Subtle top border gradient glow */}
          <div className="absolute top-0 inset-x-0 h-[2px] bg-gradient-to-r from-transparent via-violet-500 to-cyan-400" />

          <form className="space-y-5" onSubmit={handleSubmit}>
            {/* Role Selection Tabs */}
            <div>
              <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-2">
                Select Your Role
              </label>
              <div className="grid grid-cols-2 gap-2 p-1 bg-[#0B1020]/80 border border-white/10 rounded-xl">
                <button
                  type="button"
                  onClick={() => handleQuickRole('user')}
                  className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg text-xs font-semibold transition-all duration-200 cursor-pointer ${
                    role === 'user'
                      ? 'bg-gradient-to-r from-violet-600 to-indigo-600 text-white shadow-md shadow-violet-600/30'
                      : 'text-slate-400 hover:text-white hover:bg-white/5'
                  }`}
                >
                  <User className="w-3.5 h-3.5" />
                  <span>Student / Faculty</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleQuickRole('admin')}
                  className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg text-xs font-semibold transition-all duration-200 cursor-pointer ${
                    role === 'admin'
                      ? 'bg-gradient-to-r from-violet-600 to-indigo-600 text-white shadow-md shadow-violet-600/30'
                      : 'text-slate-400 hover:text-white hover:bg-white/5'
                  }`}
                >
                  <Shield className="w-3.5 h-3.5" />
                  <span>Administrator</span>
                </button>
              </div>
            </div>

            {error && (
              <div className="p-3 bg-red-500/10 border border-red-500/20 text-red-300 rounded-xl text-xs font-medium animate-fade-in">
                {error}
              </div>
            )}

            {/* Email Field with Mandatory glbajajgroup.org domain */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label
                  htmlFor="email"
                  className="block text-xs font-medium text-slate-300"
                >
                  Institutional Email
                </label>
                <span className="text-[10px] font-semibold text-cyan-300 bg-cyan-500/10 px-2 py-0.5 rounded-full border border-cyan-500/20">
                  @glbajajgroup.org required
                </span>
              </div>
              <input
                id="email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@glbajajgroup.org"
                className="w-full text-sm px-3.5 py-2.5 border border-white/10 rounded-xl bg-[#0B1020]/90 text-white placeholder-slate-500 focus:outline-none focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20 hover:border-white/20 transition-all font-mono"
              />
            </div>

            {/* Password Field */}
            <div>
              <label
                htmlFor="password"
                className="block text-xs font-medium text-slate-300 mb-1.5"
              >
                Password
              </label>
              <input
                id="password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password"
                className="w-full text-sm px-3.5 py-2.5 border border-white/10 rounded-xl bg-[#0B1020]/90 text-white placeholder-slate-500 focus:outline-none focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20 hover:border-white/20 transition-all"
              />
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              className="btn-glow-primary w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-gradient-to-r from-violet-600 via-indigo-600 to-cyan-500 hover:from-violet-500 hover:to-cyan-400 text-white text-sm font-semibold shadow-lg shadow-violet-600/25 cursor-pointer"
            >
              <span>Continue to Voxora</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          {/* Viva Helper Pill */}
          <div className="mt-6 pt-5 border-t border-white/10 text-center">
            <div className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2 flex items-center justify-center gap-1.5">
              <Sparkles className="w-3 h-3 text-cyan-400" />
              <span>Viva & Demonstration Presets</span>
            </div>
            <div className="flex items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => handleQuickRole('user')}
                className="btn-glow-secondary text-xs px-3 py-1.5 rounded-lg bg-white/5 border border-white/10 text-slate-300 hover:text-white font-medium cursor-pointer"
              >
                Demo as Student
              </button>
              <button
                type="button"
                onClick={() => handleQuickRole('admin')}
                className="btn-glow-secondary text-xs px-3 py-1.5 rounded-lg bg-white/5 border border-white/10 text-slate-300 hover:text-white font-medium cursor-pointer"
              >
                Demo as Admin
              </button>
            </div>
            <div className="mt-4 flex items-center justify-center gap-1.5 text-[11px] text-emerald-400 font-medium">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
              <span>Connected to Supabase (eewlitqrdnnvlbmgfzjf)</span>
            </div>
            <p className="text-[11px] text-slate-400 mt-1 leading-relaxed">
              All logins, issues, suggestions, feedback, and votes persist in your Supabase database.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
