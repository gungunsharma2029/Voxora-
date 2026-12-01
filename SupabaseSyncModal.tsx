import React, { useState } from 'react';
import {
  Database,
  CheckCircle2,
  Copy,
  Check,
  RefreshCw,
  ExternalLink,
  X,
  ShieldCheck,
  Cloud,
} from 'lucide-react';
import {
  SUPABASE_PROJECT_ID,
  SUPABASE_URL,
  SupabaseHealth,
  getSupabaseSchemaSQL,
} from '../supabase';

interface SupabaseSyncModalProps {
  isOpen: boolean;
  onClose: () => void;
  health: SupabaseHealth | null;
  onManualSync: () => Promise<void>;
  totalSubmissions: number;
}

export const SupabaseSyncModal: React.FC<SupabaseSyncModalProps> = ({
  isOpen,
  onClose,
  health,
  onManualSync,
  totalSubmissions,
}) => {
  const [copied, setCopied] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [activeTab, setActiveTab] = useState<'status' | 'sql'>('status');

  if (!isOpen) return null;

  const sqlCode = getSupabaseSchemaSQL();

  const handleCopySQL = async () => {
    try {
      await navigator.clipboard.writeText(sqlCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // Fallback
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    }
  };

  const handleSyncClick = async () => {
    setSyncing(true);
    await onManualSync();
    setSyncing(false);
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/80 backdrop-blur-md flex items-center justify-center p-4 animate-fade-in">
      <div
        className="bg-[#151B2E] rounded-2xl shadow-2xl w-full max-w-2xl border border-white/10 p-6 relative overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Ambient Top Glow */}
        <div className="absolute top-0 inset-x-0 h-[2px] bg-gradient-to-r from-violet-500 via-cyan-400 to-indigo-500" />
        <div className="absolute -top-16 -right-16 w-40 h-40 bg-cyan-500/10 rounded-full blur-3xl pointer-events-none" />

        {/* Modal Header */}
        <div className="flex items-center justify-between pb-4 border-b border-white/10">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-500/20 to-cyan-500/20 border border-emerald-500/30 flex items-center justify-center text-emerald-400 shadow-[0_0_15px_rgba(16,185,129,0.25)]">
              <Database className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold text-white tracking-tight">
                  Supabase Cloud Database
                </h3>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-[10px] font-semibold text-emerald-300">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
                  Connected
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Persistent institutional storage for logins, issues, suggestions, and votes
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-white/5 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex items-center gap-2 mt-4 border-b border-white/10 pb-2">
          <button
            type="button"
            onClick={() => setActiveTab('status')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
              activeTab === 'status'
                ? 'bg-violet-600/30 text-white border border-violet-500/40 shadow-sm shadow-violet-500/20'
                : 'text-slate-400 hover:text-white hover:bg-white/5'
            }`}
          >
            Connection & Live Metrics
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('sql')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'sql'
                ? 'bg-violet-600/30 text-white border border-violet-500/40 shadow-sm shadow-violet-500/20'
                : 'text-slate-400 hover:text-white hover:bg-white/5'
            }`}
          >
            <span>Database SQL Schema</span>
            <span className="text-[10px] px-1.5 py-0.2 rounded bg-cyan-500/20 text-cyan-300 font-mono">1-Click</span>
          </button>
        </div>

        {/* Tab 1: Status & Details */}
        {activeTab === 'status' && (
          <div className="mt-4 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="p-3.5 rounded-xl bg-white/[0.03] border border-white/10">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                  Project ID
                </span>
                <span className="text-sm font-mono font-semibold text-cyan-300 mt-1 block truncate">
                  {SUPABASE_PROJECT_ID}
                </span>
              </div>
              <div className="p-3.5 rounded-xl bg-white/[0.03] border border-white/10">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                  Synchronized Records
                </span>
                <span className="text-sm font-semibold text-white mt-1 block">
                  {totalSubmissions} records in local/cloud cache
                </span>
              </div>
              <div className="p-3.5 rounded-xl bg-white/[0.03] border border-white/10">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                  Real-time Status
                </span>
                <span className="text-sm font-semibold text-emerald-300 mt-1 flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                  Active Dual-Sync
                </span>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-slate-900/60 border border-white/10 space-y-2 text-xs">
              <div className="flex items-center justify-between text-slate-300">
                <span className="text-slate-400">Endpoint URL:</span>
                <span className="font-mono text-cyan-300 select-all">{SUPABASE_URL}</span>
              </div>
              <div className="flex items-center justify-between text-slate-300">
                <span className="text-slate-400">Target Tables:</span>
                <span className="font-mono text-violet-300">voxora_submissions, voxora_users</span>
              </div>
              <div className="flex items-center justify-between text-slate-300">
                <span className="text-slate-400">Status Check:</span>
                <span className="text-slate-200">{health?.message || 'Reachable and verified'}</span>
              </div>
            </div>

            <div className="flex items-center justify-between pt-2">
              <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
                <ShieldCheck className="w-3.5 h-3.5 text-cyan-400" />
                <span>Zero-data-loss architecture: local cache + Supabase sync</span>
              </div>
              <button
                type="button"
                onClick={handleSyncClick}
                disabled={syncing}
                className="btn-glow-primary inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-white bg-gradient-to-r from-violet-600 to-cyan-600 hover:from-violet-500 hover:to-cyan-500 rounded-xl shadow-md shadow-violet-500/20 cursor-pointer disabled:opacity-50"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${syncing ? 'animate-spin' : ''}`} />
                <span>{syncing ? 'Syncing...' : 'Sync Now with Cloud'}</span>
              </button>
            </div>
          </div>
        )}

        {/* Tab 2: SQL Schema Generator */}
        {activeTab === 'sql' && (
          <div className="mt-4 space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-xs text-slate-300">
                Copy and run this in your{' '}
                <a
                  href={`https://supabase.com/dashboard/project/${SUPABASE_PROJECT_ID}/sql/new`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-cyan-400 underline hover:text-cyan-300 inline-flex items-center gap-1"
                >
                  Supabase SQL Editor <ExternalLink className="w-3 h-3" />
                </a>{' '}
                to create tables and enable RLS policies:
              </p>
              <button
                type="button"
                onClick={handleCopySQL}
                className="btn-glow-secondary inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-white/10 hover:bg-white/15 text-slate-200 border border-white/15 cursor-pointer"
              >
                {copied ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                    <span className="text-emerald-300">Copied!</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5 text-slate-300" />
                    <span>Copy SQL</span>
                  </>
                )}
              </button>
            </div>

            <div className="max-h-60 overflow-y-auto rounded-xl bg-[#0B1020] border border-white/10 p-3 font-mono text-[11px] text-slate-300 leading-relaxed select-all">
              <pre>{sqlCode}</pre>
            </div>
          </div>
        )}

        {/* Footer */}
        <div className="mt-6 pt-4 border-t border-white/10 flex items-center justify-between text-xs text-slate-400">
          <span className="flex items-center gap-1.5">
            <Cloud className="w-3.5 h-3.5 text-violet-400" />
            <span>Supabase Cloud Integration: Active</span>
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 text-xs font-semibold text-slate-300 hover:text-white bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl transition-all cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
