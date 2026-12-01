import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { AuthUser, Submission, SubmissionComment } from './types';

// Supabase credentials provided by user
export const SUPABASE_PROJECT_ID = 'eewlitqrdnnvlbmgfzjf';
export const SUPABASE_URL =
  import.meta.env.VITE_SUPABASE_URL || 'https://eewlitqrdnnvlbmgfzjf.supabase.co';
export const SUPABASE_ANON_KEY =
  import.meta.env.VITE_SUPABASE_ANON_KEY ||
  'sb_publishable_DHHgJGLHmYQjiEdWU5rvGg_NwReN8aH';

// Initialize Supabase Client
export const supabase: SupabaseClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
  },
});

export interface SupabaseHealth {
  connected: boolean;
  projectId: string;
  url: string;
  tableFound: boolean;
  message: string;
  lastChecked: string;
}

export const ADMIN_RATING_TAG_PREFIX = '[[VOXORA_ADMIN_RATING:';

/**
 * Embeds or removes admin rating system metadata in comments array for dual-storage persistence.
 */
export function embedAdminRatingInComments(
  comments: SubmissionComment[] | undefined | null,
  rating: number | null | undefined,
  ratedAt?: string | null
): SubmissionComment[] {
  const current = Array.isArray(comments) ? comments : [];
  // Strip any previous system rating entries
  const filtered = current.filter(
    (c) =>
      c &&
      c.id !== '__SYS_ADMIN_RATING__' &&
      (!c.text || !c.text.includes(ADMIN_RATING_TAG_PREFIX))
  );

  if (typeof rating === 'number' && rating >= 1 && rating <= 5) {
    const timestamp = ratedAt || new Date().toISOString();
    const systemComment: SubmissionComment = {
      id: '__SYS_ADMIN_RATING__',
      author: 'Institutional Administration',
      authorRole: 'admin',
      text: `${ADMIN_RATING_TAG_PREFIX}${rating}:${timestamp}]]`,
      createdAt: timestamp,
    };
    return [...filtered, systemComment];
  }

  return filtered;
}

/**
 * Extracts admin rating from comments JSONB and returns clean user-facing comments.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function extractAdminRatingFromComments(comments: any[] | undefined | null): {
  rating: number | null;
  ratedAt: string | null;
  cleanComments: SubmissionComment[];
} {
  let foundRating: number | null = null;
  let foundRatedAt: string | null = null;
  const cleanComments: SubmissionComment[] = [];

  if (!Array.isArray(comments)) {
    return { rating: null, ratedAt: null, cleanComments: [] };
  }

  for (const c of comments) {
    if (!c) continue;
    if (typeof c.text === 'string' && c.text.includes(ADMIN_RATING_TAG_PREFIX)) {
      const match = c.text.match(/\[\[VOXORA_ADMIN_RATING:([1-5])(?::([^\]]+))?\]\]/);
      if (match) {
        foundRating = parseInt(match[1], 10);
        foundRatedAt = match[2] || c.createdAt || null;
      }
    } else if (c.id !== '__SYS_ADMIN_RATING__') {
      cleanComments.push(c as SubmissionComment);
    }
  }

  return { rating: foundRating, ratedAt: foundRatedAt, cleanComments };
}

/**
 * Format local submission to Supabase record (snake_case column names)
 */
export function submissionToRecord(sub: Submission) {
  // If anonymous, encode author email as 'anon:user@email' so user can see it in My Submissions without exposing it to others
  const realAuthor = sub.authorEmail || sub.submitterEmail;
  const storedSubmitter = sub.isAnonymous ? `anon:${realAuthor}` : sub.submitterEmail;

  // Dual-embed rating in comments JSONB so Supabase saves it even if table schema is missing the admin_rating column
  const enrichedComments = embedAdminRatingInComments(
    sub.comments,
    sub.adminRating,
    sub.adminRatedAt
  );

  return {
    id: sub.id,
    title: sub.title,
    description: sub.description,
    type: sub.type,
    category: sub.category,
    is_anonymous: sub.isAnonymous,
    submitter_email: storedSubmitter,
    status: sub.status,
    priority: sub.priority,
    department: sub.department,
    created_at: sub.createdAt,
    updated_at: sub.updatedAt,
    comments: enrichedComments,
    votes: sub.votes,
    voted_by: sub.votedBy,
    admin_rating: sub.adminRating ?? null,
    admin_rated_at: sub.adminRatedAt ?? null,
  };
}

/**
 * Format Supabase record to TypeScript Submission model
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function recordToSubmission(record: any): Submission {
  const rawSubmitter = (record.submitter_email || record.submitterEmail || '').trim();
  let isAnon = Boolean(record.is_anonymous ?? record.isAnonymous);
  let submitter = rawSubmitter;
  let author = (record.author_email || record.authorEmail || '').trim();

  if (rawSubmitter.startsWith('anon:')) {
    isAnon = true;
    author = rawSubmitter.replace('anon:', '').trim();
    submitter = 'anonymous@voxora.internal';
  } else if (!author) {
    author = rawSubmitter;
  }

  // Extract rating from dedicated column OR fallback to comments JSONB tag
  const { rating: tagRating, ratedAt: tagRatedAt, cleanComments } = extractAdminRatingFromComments(
    record.comments
  );

  const columnRating =
    typeof record.admin_rating === 'number' && record.admin_rating >= 1 && record.admin_rating <= 5
      ? record.admin_rating
      : typeof record.adminRating === 'number' && record.adminRating >= 1 && record.adminRating <= 5
      ? record.adminRating
      : null;

  const columnRatedAt = record.admin_rated_at || record.adminRatedAt || null;

  const resolvedRating = columnRating !== null ? columnRating : tagRating;
  const resolvedRatedAt = columnRatedAt || tagRatedAt || null;

  return {
    id: record.id,
    title: record.title || '',
    description: record.description || '',
    type: (record.type === 'Suggestion' ? 'Suggestion' : 'Issue'),
    category: record.category || 'Infrastructure',
    isAnonymous: isAnon,
    submitterEmail: submitter,
    authorEmail: author,
    status: record.status || 'Open',
    priority: record.priority || 'Medium',
    department: record.department || 'Unassigned',
    createdAt: record.created_at || record.createdAt || new Date().toISOString(),
    updatedAt: record.updated_at || record.updatedAt || new Date().toISOString(),
    comments: cleanComments,
    votes: typeof record.votes === 'number' ? record.votes : 0,
    votedBy: Array.isArray(record.voted_by)
      ? record.voted_by
      : Array.isArray(record.votedBy)
      ? record.votedBy
      : [],
    adminRating: resolvedRating,
    adminRatedAt: resolvedRatedAt,
  };
}

/**
 * Fetch all submissions from Supabase with fallback to alternative table name.
 */
export async function fetchSubmissionsCloud(): Promise<{
  data: Submission[] | null;
  error: Error | null;
  tableName: string;
}> {
  try {
    // 1. Try 'voxora_submissions'
    const { data: voxoraData, error: voxoraErr } = await supabase
      .from('voxora_submissions')
      .select('*')
      .order('created_at', { ascending: false });

    if (!voxoraErr && voxoraData) {
      return {
        data: voxoraData.map(recordToSubmission),
        error: null,
        tableName: 'voxora_submissions',
      };
    }

    // 2. Try 'submissions' as fallback
    const { data: subData, error: subErr } = await supabase
      .from('submissions')
      .select('*')
      .order('created_at', { ascending: false });

    if (!subErr && subData) {
      return {
        data: subData.map(recordToSubmission),
        error: null,
        tableName: 'submissions',
      };
    }

    return {
      data: null,
      error: voxoraErr || subErr || new Error('Tables not found yet in Supabase'),
      tableName: 'voxora_submissions',
    };
  } catch (err) {
    return {
      data: null,
      error: err instanceof Error ? err : new Error(String(err)),
      tableName: 'voxora_submissions',
    };
  }
}

/**
 * Upsert a submission into Supabase cloud database
 */
export async function upsertSubmissionCloud(submission: Submission): Promise<{ success: boolean; error?: string }> {
  const record = submissionToRecord(submission);

  try {
    // Try primary table voxora_submissions
    let { error: err1 } = await supabase
      .from('voxora_submissions')
      .upsert(record, { onConflict: 'id' });

    if (err1 && (err1.message.includes('admin_rating') || err1.message.includes('admin_rated_at'))) {
      // If table lacks the new columns, strip them and retry so save succeeds
      const { admin_rating, admin_rated_at, ...strippedRecord } = record as any;
      const res = await supabase.from('voxora_submissions').upsert(strippedRecord, { onConflict: 'id' });
      err1 = res.error;
    }

    if (!err1) return { success: true };

    // Try fallback table submissions
    let { error: err2 } = await supabase
      .from('submissions')
      .upsert(record, { onConflict: 'id' });

    if (err2 && (err2.message.includes('admin_rating') || err2.message.includes('admin_rated_at'))) {
      const { admin_rating, admin_rated_at, ...strippedRecord } = record as any;
      const res = await supabase.from('submissions').upsert(strippedRecord, { onConflict: 'id' });
      err2 = res.error;
    }

    if (!err2) return { success: true };

    return { success: false, error: err1?.message || err2?.message };
  } catch (err) {
    return { success: false, error: err instanceof Error ? err.message : String(err) };
  }
}

/**
 * Delete a submission from Supabase cloud database
 */
export async function deleteSubmissionCloud(id: string): Promise<{ success: boolean; error?: string }> {
  try {
    // Delete from primary table
    const { error: err1 } = await supabase.from('voxora_submissions').delete().eq('id', id);

    // Also attempt delete from fallback table
    const { error: err2 } = await supabase.from('submissions').delete().eq('id', id);

    if (!err1 || !err2) {
      return { success: true };
    }

    return { success: false, error: err1?.message || err2?.message };
  } catch (err) {
    return { success: false, error: err instanceof Error ? err.message : String(err) };
  }
}

/**
 * Bulk sync array of submissions to Supabase
 */
export async function bulkSyncSubmissionsCloud(submissions: Submission[]): Promise<boolean> {
  if (!submissions.length) return true;
  try {
    const records = submissions.map(submissionToRecord);
    const { error } = await supabase
      .from('voxora_submissions')
      .upsert(records, { onConflict: 'id' });

    if (!error) return true;

    const { error: err2 } = await supabase
      .from('submissions')
      .upsert(records, { onConflict: 'id' });

    return !err2;
  } catch (err) {
    console.warn('Supabase bulk sync skipped:', err);
    return false;
  }
}

/**
 * Record user login/session activity in Supabase
 */
export async function recordUserActivityCloud(user: AuthUser): Promise<void> {
  try {
    const userPayload = {
      email: user.email.toLowerCase().trim(),
      role: user.role,
      name: user.name,
      last_login_at: new Date().toISOString(),
    };

    // Try voxora_users
    const { error } = await supabase
      .from('voxora_users')
      .upsert(userPayload, { onConflict: 'email' });

    if (error) {
      // Fallback try users
      await supabase.from('users').upsert(userPayload, { onConflict: 'email' });
    }
  } catch (err) {
    console.info('Supabase user activity sync info:', err);
  }
}

/**
 * Verify Supabase connection health
 */
export async function checkSupabaseConnection(): Promise<SupabaseHealth> {
  const now = new Date().toLocaleTimeString();
  try {
    // Try querying 1 row from voxora_submissions
    const { error: voxoraErr } = await supabase
      .from('voxora_submissions')
      .select('id')
      .limit(1);

    if (!voxoraErr) {
      return {
        connected: true,
        projectId: SUPABASE_PROJECT_ID,
        url: SUPABASE_URL,
        tableFound: true,
        message: 'Connected to Supabase (voxora_submissions live)',
        lastChecked: now,
      };
    }

    // Try fallback table submissions
    const { error: subErr } = await supabase
      .from('submissions')
      .select('id')
      .limit(1);

    if (!subErr) {
      return {
        connected: true,
        projectId: SUPABASE_PROJECT_ID,
        url: SUPABASE_URL,
        tableFound: true,
        message: 'Connected to Supabase (submissions table live)',
        lastChecked: now,
      };
    }

    // Reachable, but table needs creation or RLS rule
    return {
      connected: true,
      projectId: SUPABASE_PROJECT_ID,
      url: SUPABASE_URL,
      tableFound: false,
      message: 'Supabase connected! Tables ready to be provisioned via SQL snippet.',
      lastChecked: now,
    };
  } catch (err) {
    return {
      connected: false,
      projectId: SUPABASE_PROJECT_ID,
      url: SUPABASE_URL,
      tableFound: false,
      message: err instanceof Error ? err.message : 'Connection pending',
      lastChecked: now,
    };
  }
}

/**
 * Generated SQL query for user to copy-paste into Supabase SQL editor if desired
 */
export function getSupabaseSchemaSQL(): string {
  return `-- ==========================================
-- VOXORA SUPABASE DATABASE SETUP SCHEMA
-- Project ID: eewlitqrdnnvlbmgfzjf
-- ==========================================

-- 1. Create voxora_submissions table
CREATE TABLE IF NOT EXISTS voxora_submissions (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('Issue', 'Suggestion')),
  category TEXT NOT NULL,
  is_anonymous BOOLEAN DEFAULT FALSE,
  submitter_email TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'Open' CHECK (status IN ('Open', 'In Progress', 'Resolved')),
  priority TEXT NOT NULL DEFAULT 'Medium' CHECK (priority IN ('Low', 'Medium', 'High', 'Urgent')),
  department TEXT NOT NULL DEFAULT 'Unassigned',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  comments JSONB DEFAULT '[]'::jsonb,
  votes INTEGER DEFAULT 0,
  voted_by JSONB DEFAULT '[]'::jsonb,
  admin_rating INTEGER CHECK (admin_rating >= 1 AND admin_rating <= 5),
  admin_rated_at TIMESTAMPTZ
);

-- 2. Create voxora_users table for login & profile records
CREATE TABLE IF NOT EXISTS voxora_users (
  email TEXT PRIMARY KEY,
  role TEXT NOT NULL CHECK (role IN ('user', 'admin')),
  name TEXT NOT NULL,
  last_login_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. Enable Row Level Security (RLS) & Allow Public Read/Write for client applet
ALTER TABLE voxora_submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE voxora_users ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow anon read/write on voxora_submissions" ON voxora_submissions;
CREATE POLICY "Allow anon read/write on voxora_submissions"
  ON voxora_submissions
  FOR ALL
  USING (true)
  WITH CHECK (true);

DROP POLICY IF EXISTS "Allow anon read/write on voxora_users" ON voxora_users;
CREATE POLICY "Allow anon read/write on voxora_users"
  ON voxora_users
  FOR ALL
  USING (true)
  WITH CHECK (true);

-- 4. Enable Realtime publication safely
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables 
    WHERE pubname = 'supabase_realtime' 
    AND tablename = 'voxora_submissions'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE voxora_submissions;
  END IF;
END $$;
`;
}
