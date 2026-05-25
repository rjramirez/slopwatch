-- Phase 2: Engineering Quality Engine

-- Add new columns to quality_scores
ALTER TABLE quality_scores ADD COLUMN IF NOT EXISTS trend_direction VARCHAR(20) DEFAULT 'stable';
ALTER TABLE quality_scores ADD COLUMN IF NOT EXISTS previous_score DECIMAL(5,2);
ALTER TABLE quality_scores ADD COLUMN IF NOT EXISTS score_change DECIMAL(5,2);

-- Add new columns to pull_requests
ALTER TABLE pull_requests ADD COLUMN IF NOT EXISTS complexity_score DECIMAL(5,2) DEFAULT 50;
ALTER TABLE pull_requests ADD COLUMN IF NOT EXISTS test_coverage DECIMAL(5,2) DEFAULT 0;
ALTER TABLE pull_requests ADD COLUMN IF NOT EXISTS review_time_hours INTEGER DEFAULT 0;

-- Create score_history table
CREATE TABLE IF NOT EXISTS score_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  pull_request_id UUID NOT NULL REFERENCES pull_requests(id) ON DELETE CASCADE,
  repository_id UUID NOT NULL REFERENCES repositories(id) ON DELETE CASCADE,
  overall_score DECIMAL(5,2),
  maintainability_score DECIMAL(5,2),
  review_quality_score DECIMAL(5,2),
  consistency_score DECIMAL(5,2),
  test_coverage_score DECIMAL(5,2),
  trend_direction VARCHAR(20),
  recorded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create developer_metrics table
CREATE TABLE IF NOT EXISTS developer_metrics (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  repository_id UUID REFERENCES repositories(id) ON DELETE CASCADE,
  total_prs INTEGER DEFAULT 0,
  avg_score DECIMAL(5,2) DEFAULT 0,
  avg_review_quality DECIMAL(5,2) DEFAULT 0,
  avg_maintainability DECIMAL(5,2) DEFAULT 0,
  total_reviews INTEGER DEFAULT 0,
  avg_review_time_hours DECIMAL(10,2) DEFAULT 0,
  slop_count INTEGER DEFAULT 0,
  last_updated TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(user_id, repository_id)
);

-- Create repository_metrics table
CREATE TABLE IF NOT EXISTS repository_metrics (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  repository_id UUID NOT NULL UNIQUE REFERENCES repositories(id) ON DELETE CASCADE,
  total_prs INTEGER DEFAULT 0,
  avg_score DECIMAL(5,2) DEFAULT 0,
  health_status VARCHAR(50) DEFAULT 'unknown',
  trend_direction VARCHAR(20) DEFAULT 'stable',
  slop_count INTEGER DEFAULT 0,
  avg_review_time_hours DECIMAL(10,2) DEFAULT 0,
  last_updated TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create trend_data table
CREATE TABLE IF NOT EXISTS trend_data (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  repository_id UUID NOT NULL REFERENCES repositories(id) ON DELETE CASCADE,
  metric_type VARCHAR(100),
  metric_value DECIMAL(10,2),
  recorded_date DATE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(repository_id, metric_type, recorded_date)
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_score_history_repo_date ON score_history(repository_id, recorded_at);
CREATE INDEX IF NOT EXISTS idx_score_history_pr ON score_history(pull_request_id);
CREATE INDEX IF NOT EXISTS idx_developer_metrics_user ON developer_metrics(user_id);
CREATE INDEX IF NOT EXISTS idx_developer_metrics_repo ON developer_metrics(repository_id);
CREATE INDEX IF NOT EXISTS idx_repository_metrics_repo ON repository_metrics(repository_id);
CREATE INDEX IF NOT EXISTS idx_trend_data_repo_date ON trend_data(repository_id, recorded_date);
CREATE INDEX IF NOT EXISTS idx_pull_requests_complexity ON pull_requests(complexity_score);
CREATE INDEX IF NOT EXISTS idx_pull_requests_test_coverage ON pull_requests(test_coverage);
