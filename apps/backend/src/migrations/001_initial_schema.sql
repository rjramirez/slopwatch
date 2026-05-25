-- Create users table
CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email VARCHAR(255) UNIQUE,
  name VARCHAR(255),
  avatar_url VARCHAR(500),
  github_id INTEGER UNIQUE,
  github_login VARCHAR(255) UNIQUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create organizations table
CREATE TABLE IF NOT EXISTS organizations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(255),
  github_id INTEGER UNIQUE,
  avatar_url VARCHAR(500),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create team_members table
CREATE TABLE IF NOT EXISTS team_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  role VARCHAR(50) DEFAULT 'developer',
  joined_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create repositories table
CREATE TABLE IF NOT EXISTS repositories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  github_id INTEGER UNIQUE,
  organization_id UUID REFERENCES organizations(id) ON DELETE SET NULL,
  name VARCHAR(255),
  full_name VARCHAR(255),
  description TEXT,
  url VARCHAR(500),
  is_private BOOLEAN DEFAULT false,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  last_synced_at TIMESTAMP
);

-- Create pull_requests table
CREATE TABLE IF NOT EXISTS pull_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  github_id INTEGER,
  repository_id UUID NOT NULL REFERENCES repositories(id) ON DELETE CASCADE,
  number INTEGER,
  title VARCHAR(500),
  description TEXT,
  state VARCHAR(50),
  author_id UUID REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  merged_at TIMESTAMP,
  additions INTEGER DEFAULT 0,
  deletions INTEGER DEFAULT 0,
  changed_files INTEGER DEFAULT 0
);

-- Create commits table
CREATE TABLE IF NOT EXISTS commits (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  github_id VARCHAR(255) UNIQUE,
  pull_request_id UUID REFERENCES pull_requests(id) ON DELETE CASCADE,
  repository_id UUID NOT NULL REFERENCES repositories(id) ON DELETE CASCADE,
  message TEXT,
  author_name VARCHAR(255),
  author_email VARCHAR(255),
  author_date TIMESTAMP,
  additions INTEGER DEFAULT 0,
  deletions INTEGER DEFAULT 0,
  changed_files INTEGER DEFAULT 0
);

-- Create reviews table
CREATE TABLE IF NOT EXISTS reviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  github_id INTEGER,
  pull_request_id UUID NOT NULL REFERENCES pull_requests(id) ON DELETE CASCADE,
  reviewer_id UUID REFERENCES users(id) ON DELETE SET NULL,
  state VARCHAR(50),
  body TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  submitted_at TIMESTAMP
);

-- Create quality_scores table
CREATE TABLE IF NOT EXISTS quality_scores (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  pull_request_id UUID NOT NULL REFERENCES pull_requests(id) ON DELETE CASCADE,
  repository_id UUID NOT NULL REFERENCES repositories(id) ON DELETE CASCADE,
  overall_score DECIMAL(5,2),
  maintainability_score DECIMAL(5,2),
  review_quality_score DECIMAL(5,2),
  consistency_score DECIMAL(5,2),
  test_coverage_score DECIMAL(5,2),
  calculated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create score_explanations table
CREATE TABLE IF NOT EXISTS score_explanations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  quality_score_id UUID NOT NULL REFERENCES quality_scores(id) ON DELETE CASCADE,
  category VARCHAR(255),
  score DECIMAL(5,2),
  factors JSONB,
  recommendation TEXT
);

-- Create slop_detections table
CREATE TABLE IF NOT EXISTS slop_detections (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  pull_request_id UUID NOT NULL REFERENCES pull_requests(id) ON DELETE CASCADE,
  repository_id UUID NOT NULL REFERENCES repositories(id) ON DELETE CASCADE,
  risk_level VARCHAR(50),
  issues JSONB,
  detected_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_repositories_org_created ON repositories(organization_id, created_at);
CREATE INDEX IF NOT EXISTS idx_pull_requests_repo_created ON pull_requests(repository_id, created_at);
CREATE INDEX IF NOT EXISTS idx_pull_requests_author_created ON pull_requests(author_id, created_at);
CREATE INDEX IF NOT EXISTS idx_reviews_pr_created ON reviews(pull_request_id, created_at);
CREATE INDEX IF NOT EXISTS idx_quality_scores_repo_calculated ON quality_scores(repository_id, calculated_at);
CREATE INDEX IF NOT EXISTS idx_quality_scores_pr ON quality_scores(pull_request_id);
CREATE INDEX IF NOT EXISTS idx_slop_detections_repo_detected ON slop_detections(repository_id, detected_at);
CREATE INDEX IF NOT EXISTS idx_users_github_id ON users(github_id);
CREATE INDEX IF NOT EXISTS idx_repositories_github_id ON repositories(github_id);
CREATE INDEX IF NOT EXISTS idx_pull_requests_github_id ON pull_requests(github_id);