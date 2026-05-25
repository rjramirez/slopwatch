# SlopWatch Database Schema

## Phase 1 - GitHub Intelligence Foundation

### Tables

#### users
- id (UUID, PK)
- email (VARCHAR, UNIQUE)
- name (VARCHAR)
- avatar_url (VARCHAR, nullable)
- github_id (INTEGER, UNIQUE)
- github_login (VARCHAR, UNIQUE)
- created_at (TIMESTAMP)
- updated_at (TIMESTAMP)

#### organizations
- id (UUID, PK)
- name (VARCHAR)
- github_id (INTEGER, UNIQUE)
- avatar_url (VARCHAR, nullable)
- created_at (TIMESTAMP)
- updated_at (TIMESTAMP)

#### team_members
- id (UUID, PK)
- user_id (UUID, FK -> users)
- organization_id (UUID, FK -> organizations)
- role (ENUM: admin, manager, developer)
- joined_at (TIMESTAMP)

#### repositories
- id (UUID, PK)
- github_id (INTEGER, UNIQUE)
- organization_id (UUID, FK -> organizations)
- name (VARCHAR)
- full_name (VARCHAR)
- description (TEXT, nullable)
- url (VARCHAR)
- is_private (BOOLEAN)
- created_at (TIMESTAMP)
- updated_at (TIMESTAMP)
- last_synced_at (TIMESTAMP, nullable)

#### pull_requests
- id (UUID, PK)
- github_id (INTEGER)
- repository_id (UUID, FK -> repositories)
- number (INTEGER)
- title (VARCHAR)
- description (TEXT, nullable)
- state (ENUM: open, closed, merged)
- author_id (UUID, FK -> users)
- created_at (TIMESTAMP)
- updated_at (TIMESTAMP)
- merged_at (TIMESTAMP, nullable)
- additions (INTEGER)
- deletions (INTEGER)
- changed_files (INTEGER)

#### commits
- id (UUID, PK)
- github_id (VARCHAR, UNIQUE)
- pull_request_id (UUID, FK -> pull_requests)
- repository_id (UUID, FK -> repositories)
- message (TEXT)
- author_name (VARCHAR)
- author_email (VARCHAR)
- author_date (TIMESTAMP)
- additions (INTEGER)
- deletions (INTEGER)
- changed_files (INTEGER)

#### reviews
- id (UUID, PK)
- github_id (INTEGER)
- pull_request_id (UUID, FK -> pull_requests)
- reviewer_id (UUID, FK -> users)
- state (ENUM: approved, changes_requested, commented, pending)
- body (TEXT, nullable)
- created_at (TIMESTAMP)
- submitted_at (TIMESTAMP, nullable)

#### quality_scores
- id (UUID, PK)
- pull_request_id (UUID, FK -> pull_requests)
- repository_id (UUID, FK -> repositories)
- overall_score (DECIMAL)
- maintainability_score (DECIMAL)
- review_quality_score (DECIMAL)
- consistency_score (DECIMAL)
- test_coverage_score (DECIMAL)
- calculated_at (TIMESTAMP)

#### score_explanations
- id (UUID, PK)
- quality_score_id (UUID, FK -> quality_scores)
- category (VARCHAR)
- score (DECIMAL)
- factors (JSONB)
- recommendation (TEXT)

#### slop_detections
- id (UUID, PK)
- pull_request_id (UUID, FK -> pull_requests)
- repository_id (UUID, FK -> repositories)
- risk_level (ENUM: low, medium, high, critical)
- issues (JSONB)
- detected_at (TIMESTAMP)

### Indexes

- repositories: (organization_id, created_at)
- pull_requests: (repository_id, created_at)
- pull_requests: (author_id, created_at)
- reviews: (pull_request_id, created_at)
- quality_scores: (repository_id, calculated_at)
- quality_scores: (pull_request_id)
- slop_detections: (repository_id, detected_at)
