export type Role = 'user' | 'admin';

export type FeedbackType = 'Issue' | 'Suggestion';

export type Category =
  | 'Infrastructure'
  | 'IT'
  | 'HR'
  | 'Maintenance'
  | 'Security'
  | 'Cafeteria'
  | 'Academic'
  | 'Administration';

export const CATEGORIES: Category[] = [
  'Infrastructure',
  'IT',
  'HR',
  'Maintenance',
  'Security',
  'Cafeteria',
  'Academic',
  'Administration',
];

export type Status = 'Open' | 'In Progress' | 'Resolved';

export const STATUSES: Status[] = ['Open', 'In Progress', 'Resolved'];

export type Priority = 'Low' | 'Medium' | 'High' | 'Urgent';

export const PRIORITIES: Priority[] = ['Low', 'Medium', 'High', 'Urgent'];

export type Department =
  | 'Unassigned'
  | 'Infrastructure & Campus Facilities'
  | 'IT & Technical Services'
  | 'Human Resources'
  | 'Maintenance & Sanitation'
  | 'Campus Security & Safety'
  | 'Cafeteria & Dining Services'
  | 'Academic & Examination Cell'
  | 'General Administration';

export const DEPARTMENTS: Department[] = [
  'Unassigned',
  'Infrastructure & Campus Facilities',
  'IT & Technical Services',
  'Human Resources',
  'Maintenance & Sanitation',
  'Campus Security & Safety',
  'Cafeteria & Dining Services',
  'Academic & Examination Cell',
  'General Administration',
];

export interface SubmissionComment {
  id: string;
  author: string;
  authorRole: Role;
  text: string;
  createdAt: string;
}

export interface AIAnalysisResult {
  predictedCategory: Category;
  sentiment: 'Positive' | 'Neutral' | 'Negative' | 'Critical';
  sentimentScore: number;
  suggestedPriority: Priority;
  suggestedDepartment: Department;
  isDuplicate: boolean;
  duplicateTicketId?: string | null;
  duplicateReason?: string | null;
  executiveSummary: string;
  actionableRecommendations: string[];
  analyzedAt: string;
}

export interface Submission {
  id: string;
  title: string;
  description: string;
  type: FeedbackType;
  category: Category;
  isAnonymous: boolean;
  submitterEmail: string;
  authorEmail?: string;
  status: Status;
  priority: Priority;
  department: Department;
  createdAt: string;
  updatedAt: string;
  comments: SubmissionComment[];
  votes: number;
  votedBy: string[];
  adminRating?: number | null;
  adminRatedAt?: string | null;
  aiAnalysis?: AIAnalysisResult;
}

export interface AuthUser {
  email: string;
  role: Role;
  name: string;
}
