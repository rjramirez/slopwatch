// User and authentication types

export interface User {
  id: string;
  email: string;
  name: string;
  avatarUrl: string | null;
  githubId: number;
  githubLogin: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface Organization {
  id: string;
  name: string;
  githubId: number;
  avatarUrl: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface TeamMember {
  id: string;
  userId: string;
  organizationId: string;
  role: 'admin' | 'manager' | 'developer';
  joinedAt: Date;
}

export interface AuthSession {
  user: User;
  accessToken: string;
  refreshToken: string | null;
  expiresAt: Date;
}