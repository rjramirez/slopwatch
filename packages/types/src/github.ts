// GitHub-related types

export interface Repository {
  id: number;
  name: string;
  fullName: string;
  description: string | null;
  url: string;
  owner: {
    login: string;
    id: number;
    avatarUrl: string;
  };
  isPrivate: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface PullRequest {
  id: number;
  number: number;
  title: string;
  description: string | null;
  state: 'open' | 'closed' | 'merged';
  author: {
    login: string;
    id: number;
    avatarUrl: string;
  };
  createdAt: Date;
  updatedAt: Date;
  mergedAt: Date | null;
  additions: number;
  deletions: number;
  changedFiles: number;
}

export interface Review {
  id: number;
  pullRequestId: number;
  author: {
    login: string;
    id: number;
    avatarUrl: string;
  };
  state: 'approved' | 'changes_requested' | 'commented' | 'pending';
  body: string | null;
  createdAt: Date;
  submittedAt: Date | null;
}

export interface Commit {
  sha: string;
  message: string;
  author: {
    name: string;
    email: string;
    date: Date;
  };
  additions: number;
  deletions: number;
  changedFiles: number;
}