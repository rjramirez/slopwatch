-- Phase 3: Slop Detection Intelligence

-- Add columns to pull_requests for AI analysis
ALTER TABLE pull_requests ADD COLUMN IF NOT EXISTS ai_generated_probability DECIMAL(5,2) DEFAULT 0;
ALTER TABLE pull_requests ADD COLUMN IF NOT EXISTS unsafe_patterns_count INTEGER DEFAULT 0;
ALTER TABLE pull_requests ADD COLUMN IF NOT EXISTS duplicate_logic_score DECIMAL(5,2) DEFAULT 0;
ALTER TABLE pull_requests ADD COLUMN IF NOT EXISTS architecture_drift_score DECIMAL(5,2) DEFAULT 0;

-- Create ai_analysis table
CREATE TABLE IF NOT EXISTS ai_analysis (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  pull_request_id UUID NOT NULL REFERENCES pull_requests(id) ON DELETE CASCADE,
  repository_id UUID NOT NULL REFERENCES repositories(id) ON DELETE CASCADE,
  ai_generated_probability DECIMAL(5,2),
  unsafe_patterns TEXT[],
  duplicate_logic_detected BOOLEAN DEFAULT false,
  architecture_drift_detected BOOLEAN DEFAULT false,
  analysis_details JSONB,
  analyzed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create slop_patterns table
CREATE TABLE IF NOT EXISTS slop_patterns (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  pull_request_id UUID NOT NULL REFERENCES pull_requests(id) ON DELETE CASCADE,
  pattern_type VARCHAR(100),
  severity VARCHAR(50),
  description TEXT,
  code_snippet TEXT,
  recommendation TEXT,
  detected_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create maintainability_issues table
CREATE TABLE IF NOT EXISTS maintainability_issues (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  pull_request_id UUID NOT NULL REFERENCES pull_requests(id) ON DELETE CASCADE,
  repository_id UUID NOT NULL REFERENCES repositories(id) ON DELETE CASCADE,
  issue_type VARCHAR(100),
  severity VARCHAR(50),
  file_path VARCHAR(500),
  line_number INTEGER,
  description TEXT,
  suggestion TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create architecture_violations table
CREATE TABLE IF NOT EXISTS architecture_violations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  pull_request_id UUID NOT NULL REFERENCES pull_requests(id) ON DELETE CASCADE,
  repository_id UUID NOT NULL REFERENCES repositories(id) ON DELETE CASCADE,
  violation_type VARCHAR(100),
  severity VARCHAR(50),
  affected_components TEXT[],
  description TEXT,
  impact TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create code_duplication table
CREATE TABLE IF NOT EXISTS code_duplication (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  pull_request_id UUID NOT NULL REFERENCES pull_requests(id) ON DELETE CASCADE,
  repository_id UUID NOT NULL REFERENCES repositories(id) ON DELETE CASCADE,
  file_path_1 VARCHAR(500),
  file_path_2 VARCHAR(500),
  similarity_score DECIMAL(5,2),
  lines_duplicated INTEGER,
  description TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_ai_analysis_pr ON ai_analysis(pull_request_id);
CREATE INDEX IF NOT EXISTS idx_ai_analysis_repo ON ai_analysis(repository_id);
CREATE INDEX IF NOT EXISTS idx_slop_patterns_pr ON slop_patterns(pull_request_id);
CREATE INDEX IF NOT EXISTS idx_maintainability_issues_pr ON maintainability_issues(pull_request_id);
CREATE INDEX IF NOT EXISTS idx_maintainability_issues_repo ON maintainability_issues(repository_id);
CREATE INDEX IF NOT EXISTS idx_architecture_violations_pr ON architecture_violations(pull_request_id);
CREATE INDEX IF NOT EXISTS idx_architecture_violations_repo ON architecture_violations(repository_id);
CREATE INDEX IF NOT EXISTS idx_code_duplication_pr ON code_duplication(pull_request_id);
CREATE INDEX IF NOT EXISTS idx_code_duplication_repo ON code_duplication(repository_id);
