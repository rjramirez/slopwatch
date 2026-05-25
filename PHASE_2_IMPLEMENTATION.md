# Phase 2: Engineering Quality Engine - Implementation Guide

## Overview

Phase 2 builds the explainable quality scoring system with historical tracking and trend analysis.

## Architecture

```
Pull Request Data
    ↓
Quality Scoring Engine
    ↓
Score Calculation (Maintainability, Review, Consistency, Tests)
    ↓
Historical Storage & Trends
    ↓
Explanation Generation
    ↓
Dashboard Visualization
```

## Completed in Phase 1

- ✅ Basic scoring service with 4 metrics
- ✅ Score storage in database
- ✅ Basic explanations
- ✅ Slop detection

## Phase 2 Tasks

### 1. Enhanced Scoring Schema
- [ ] Add score history tracking
- [ ] Add trend calculations
- [ ] Add developer metrics
- [ ] Add repository health metrics

### 2. Score Calculation Engine Improvements
- [ ] Implement file-level analysis
- [ ] Add test coverage detection
- [ ] Improve commit message analysis
- [ ] Add code complexity scoring

### 3. Historical Tracking
- [ ] Track score changes over time
- [ ] Calculate trend direction
- [ ] Identify improvement/regression
- [ ] Store developer contribution metrics

### 4. Trend Analysis
- [ ] Weekly score trends
- [ ] Developer performance trends
- [ ] Repository health trends
- [ ] Team collaboration metrics

### 5. Enhanced Explanations
- [ ] Detailed factor breakdowns
- [ ] Actionable recommendations
- [ ] Comparative analysis
- [ ] Historical context

### 6. Frontend Enhancements
- [ ] Trend charts
- [ ] Historical score views
- [ ] Developer leaderboards
- [ ] Repository health cards

## Database Migrations

### New Tables
- `score_history` - Track score changes
- `developer_metrics` - Developer performance
- `repository_metrics` - Repository health
- `trend_data` - Calculated trends

### New Columns
- `quality_scores.trend_direction` - up/down/stable
- `quality_scores.previous_score` - for comparison
- `pull_requests.complexity_score` - code complexity
- `pull_requests.test_coverage` - test coverage %

## API Endpoints (New)

### Scoring
- `GET /api/scoring/trends/:repoId` - Repository trends
- `GET /api/scoring/developer/:userId` - Developer metrics
- `GET /api/scoring/health/:repoId` - Repository health
- `GET /api/scoring/compare/:prId` - Compare to baseline

### Analytics
- `GET /api/analytics/trends` - Organization trends
- `GET /api/analytics/developers` - Developer leaderboard
- `GET /api/analytics/repositories` - Repository health

## Frontend Pages (New)

- [ ] `/analytics/trends` - Trend visualization
- [ ] `/analytics/developers` - Developer metrics
- [ ] `/analytics/repositories` - Repository health
- [ ] `/pull-requests/[id]/compare` - PR comparison

## Success Criteria

✅ Phase 2 is complete when:
- [ ] Scores tracked historically
- [ ] Trends calculated accurately
- [ ] Explanations are detailed and actionable
- [ ] Visualizations show clear patterns
- [ ] Developer metrics tracked
- [ ] Repository health visible
- [ ] All tests pass
- [ ] Performance optimized

## Implementation Order

1. Database migrations (new tables/columns)
2. Enhanced scoring service
3. Trend calculation service
4. API endpoints
5. Frontend components
6. Visualizations
7. Testing & optimization

## Key Files to Create/Modify

- `apps/backend/src/services/trend.service.ts` - NEW
- `apps/backend/src/services/analytics.service.ts` - NEW
- `apps/backend/src/routes/analytics.ts` - NEW
- `apps/backend/src/migrations/002_phase2_schema.sql` - NEW
- `apps/frontend/src/pages/analytics/` - NEW
- `apps/frontend/src/components/Charts/` - NEW

## Notes

- Maintain backward compatibility with Phase 1
- Keep scoring explainable
- Focus on actionable insights
- Optimize database queries for trends
- Cache trend calculations
