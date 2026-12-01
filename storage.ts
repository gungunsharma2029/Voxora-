import { AuthUser, Submission, SubmissionComment } from './types';
import {
  upsertSubmissionCloud,
  deleteSubmissionCloud,
  fetchSubmissionsCloud,
  bulkSyncSubmissionsCloud,
  recordUserActivityCloud,
  extractAdminRatingFromComments,
  embedAdminRatingInComments,
} from './supabase';

const STORAGE_KEY_SUBMISSIONS = 'voxora_submissions';
const STORAGE_KEY_USER = 'voxora_auth_user';
const STORAGE_CLEAN_KEY = 'voxora_cleaned_v3';

// One-time automatic cleanup of all previous data
if (typeof window !== 'undefined' && !localStorage.getItem(STORAGE_CLEAN_KEY)) {
  try {
    localStorage.removeItem(STORAGE_KEY_SUBMISSIONS);
    localStorage.setItem(STORAGE_CLEAN_KEY, 'true');
  } catch (e) {
    console.error('Storage clear error', e);
  }
}

/**
 * Retrieves all submissions stored in local storage cache.
 * Fast, synchronous access for instant component rendering.
 */
export function getSubmissions(): Submission[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_SUBMISSIONS);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.map((s) => {
      const { rating, ratedAt, cleanComments } = extractAdminRatingFromComments(s.comments);
      const resolvedRating =
        typeof s.adminRating === 'number' && s.adminRating >= 1 && s.adminRating <= 5
          ? s.adminRating
          : rating;

      return {
        ...s,
        votes: typeof s.votes === 'number' ? s.votes : 0,
        votedBy: Array.isArray(s.votedBy) ? s.votedBy : [],
        comments: cleanComments,
        authorEmail: s.authorEmail || s.submitterEmail || '',
        adminRating: resolvedRating,
        adminRatedAt: s.adminRatedAt || ratedAt || null,
      };
    });
  } catch (error) {
    console.error('Failed to read submissions from localStorage', error);
    return [];
  }
}

/**
 * Persists an array of submissions into localStorage.
 */
export function saveSubmissions(submissions: Submission[]): void {
  try {
    localStorage.setItem(STORAGE_KEY_SUBMISSIONS, JSON.stringify(submissions));
  } catch (error) {
    console.error('Failed to save submissions to localStorage', error);
  }
}

/**
 * Syncs localStorage with Supabase cloud database.
 * Merges cloud records with local state so missing/unmigrated cloud columns never wipe local admin ratings.
 */
export async function syncSubmissionsWithCloud(): Promise<{
  submissions: Submission[];
  syncedWithCloud: boolean;
  tableName: string;
}> {
  const localList = getSubmissions();

  try {
    const { data: cloudList, error, tableName } = await fetchSubmissionsCloud();

    if (!error && cloudList && cloudList.length > 0) {
      const localMap = new Map(localList.map((s) => [s.id, s]));

      // Merge cloud records with local cache to preserve admin ratings
      const mergedList: Submission[] = cloudList.map((cloudItem) => {
        const localItem = localMap.get(cloudItem.id);
        let adminRating = cloudItem.adminRating;
        let adminRatedAt = cloudItem.adminRatedAt;

        // If cloud does not have a rating yet, but local had one recorded, preserve it
        if (adminRating === null && localItem && typeof localItem.adminRating === 'number') {
          adminRating = localItem.adminRating;
          adminRatedAt = localItem.adminRatedAt || new Date().toISOString();
        }

        return {
          ...cloudItem,
          adminRating,
          adminRatedAt,
        };
      });

      saveSubmissions(mergedList);
      return { submissions: mergedList, syncedWithCloud: true, tableName };
    }

    if (!error && cloudList && cloudList.length === 0 && localList.length > 0) {
      // Supabase is empty, but local has items -> push to Supabase
      await bulkSyncSubmissionsCloud(localList);
      return { submissions: localList, syncedWithCloud: true, tableName };
    }

    // If tables aren't created yet or error encountered, return local data gracefully
    return { submissions: localList, syncedWithCloud: false, tableName };
  } catch (err) {
    console.warn('Cloud sync fallback to local cache:', err);
    return { submissions: localList, syncedWithCloud: false, tableName: 'voxora_submissions' };
  }
}

/**
 * Adds a new submission, persisting locally and sending to Supabase cloud.
 */
export function createSubmission(
  data: Pick<Submission, 'title' | 'description' | 'type' | 'category' | 'isAnonymous' | 'submitterEmail'> & {
    authorEmail?: string;
  }
): Submission {
  const current = getSubmissions();
  const now = new Date().toISOString();

  // Generate a sequential clean ticket ID (e.g. VOX-101, VOX-102...)
  const nextNumber = 100 + current.length + 1;
  const realAuthor = (data.authorEmail || data.submitterEmail || '').trim().toLowerCase();

  const newSubmission: Submission = {
    id: `VOX-${nextNumber}`,
    title: data.title.trim(),
    description: data.description.trim(),
    type: data.type,
    category: data.category,
    isAnonymous: Boolean(data.isAnonymous),
    submitterEmail: data.isAnonymous ? 'anonymous@voxora.internal' : data.submitterEmail.trim(),
    authorEmail: realAuthor,
    status: 'Open',
    priority: 'Medium',
    department: 'Unassigned',
    createdAt: now,
    updatedAt: now,
    comments: [],
    votes: 0,
    votedBy: [],
    adminRating: null,
    adminRatedAt: null,
  };

  const updated = [newSubmission, ...current];
  saveSubmissions(updated);

  // Background sync to Supabase
  upsertSubmissionCloud(newSubmission).catch((err) => {
    console.warn('Supabase submission save error:', err);
  });

  return newSubmission;
}

/**
 * Toggles a student/user vote on a submission, updating locally and on Supabase.
 */
export function toggleVoteSubmission(submissionId: string, userEmail: string): Submission | null {
  const current = getSubmissions();
  const index = current.findIndex((s) => s.id === submissionId);
  if (index === -1) return null;

  const target = current[index];
  const votedBy = Array.isArray(target.votedBy) ? [...target.votedBy] : [];
  const normalizedEmail = userEmail.toLowerCase().trim();
  const hasVoted = votedBy.includes(normalizedEmail);

  let updatedVotedBy: string[];
  let newVoteCount: number;

  if (hasVoted) {
    updatedVotedBy = votedBy.filter((e) => e !== normalizedEmail);
    newVoteCount = Math.max(0, (target.votes || 1) - 1);
  } else {
    updatedVotedBy = [...votedBy, normalizedEmail];
    newVoteCount = (target.votes || 0) + 1;
  }

  const updated: Submission = {
    ...target,
    votes: newVoteCount,
    votedBy: updatedVotedBy,
    updatedAt: new Date().toISOString(),
  };

  current[index] = updated;
  saveSubmissions(current);

  // Background sync to Supabase
  upsertSubmissionCloud(updated).catch((err) => {
    console.warn('Supabase vote sync error:', err);
  });

  return updated;
}

export function updateSubmission(id: string, updates: Partial<Submission>): Submission | null {
  const current = getSubmissions();
  const index = current.findIndex((s) => s.id === id);
  if (index === -1) return null;

  const target = current[index];
  const nextRatedAt =
    updates.adminRating !== undefined
      ? updates.adminRating
        ? updates.adminRatedAt || new Date().toISOString()
        : null
      : target.adminRatedAt;

  const updatedSubmission: Submission = {
    ...target,
    ...updates,
    ...(updates.adminRating !== undefined ? { adminRatedAt: nextRatedAt } : {}),
    updatedAt: new Date().toISOString(),
  };

  current[index] = updatedSubmission;
  saveSubmissions(current);

  // Background sync to Supabase (which also encodes rating tag into comments JSONB)
  upsertSubmissionCloud(updatedSubmission).catch((err) => {
    console.warn('Supabase status update error:', err);
  });

  return updatedSubmission;
}

/**
 * Adds a comment/note to a submission (e.g. admin resolution note or student remark).
 */
export function addCommentToSubmission(
  submissionId: string,
  commentData: { author: string; authorRole: 'user' | 'admin'; text: string }
): Submission | null {
  const current = getSubmissions();
  const index = current.findIndex((s) => s.id === submissionId);
  if (index === -1) return null;

  const newComment: SubmissionComment = {
    id: `CMT-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    author: commentData.author,
    authorRole: commentData.authorRole,
    text: commentData.text.trim(),
    createdAt: new Date().toISOString(),
  };

  const updatedSubmission: Submission = {
    ...current[index],
    updatedAt: new Date().toISOString(),
    comments: [...current[index].comments, newComment],
  };

  current[index] = updatedSubmission;
  saveSubmissions(current);

  // Background sync to Supabase
  upsertSubmissionCloud(updatedSubmission).catch((err) => {
    console.warn('Supabase comment sync error:', err);
  });

  return updatedSubmission;
}

/**
 * Auth state management
 */
export function getStoredUser(): AuthUser | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_USER);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || !parsed.email || !parsed.email.toLowerCase().endsWith('@glbajajgroup.org')) {
      localStorage.removeItem(STORAGE_KEY_USER);
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function saveStoredUser(user: AuthUser | null): void {
  try {
    if (!user) {
      localStorage.removeItem(STORAGE_KEY_USER);
    } else {
      localStorage.setItem(STORAGE_KEY_USER, JSON.stringify(user));
      // Save login activity in Supabase
      recordUserActivityCloud(user).catch((err) => {
        console.warn('Supabase user activity record error:', err);
      });
    }
  } catch (error) {
    console.error('Failed to save user session', error);
  }
}

/**
 * Deletes a single submission by ID from localStorage and syncs deletion to Supabase cloud.
 */
export function deleteSubmission(id: string): boolean {
  try {
    const current = getSubmissions();
    const filtered = current.filter((s) => s.id !== id);
    if (filtered.length === current.length) return false;

    saveSubmissions(filtered);

    // Background delete in Supabase
    deleteSubmissionCloud(id).catch((err) => {
      console.warn('Supabase submission deletion error:', err);
    });

    return true;
  } catch (error) {
    console.error('Failed to delete submission', error);
    return false;
  }
}

/**
 * Clears all submissions from localStorage.
 */
export function clearAllSubmissions(): void {
  localStorage.removeItem(STORAGE_KEY_SUBMISSIONS);
}
