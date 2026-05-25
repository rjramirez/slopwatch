# SlopWatch Development Plan

## Phase 1 — GitHub Intelligence Foundation

Goal:
Build the ingestion and analytics foundation.

Deliverables:
- GitHub OAuth
- repository sync
- PR ingestion
- commit ingestion
- review ingestion
- dashboard UI

Required Stack:
Frontend:
- Next.js
- TailwindCSS
- TypeScript

Backend:
- Node.js
- PostgreSQL
- Redis
- Supabase

Tasks:
1. Setup monorepo
2. Configure database
3. Implement GitHub OAuth
4. Build webhook ingestion service
5. Store repository activity
6. Create developer dashboard
7. Create repository dashboard

Success Criteria:
- repositories sync successfully
- GitHub events process correctly
- dashboards display accurate metrics

---

## Phase 2 — Engineering Quality Engine

Goal:
Create explainable engineering quality scoring.

Deliverables:
- PR quality scoring
- review quality analysis
- maintainability scoring
- consistency scoring
- trend analysis

Tasks:
1. Define scoring schema
2. Build score calculation engine
3. Create historical scoring storage
4. Build score explanation system
5. Create trend visualizations

Success Criteria:
- explainable score calculations
- stable scoring consistency
- actionable insights

---

## Phase 3 — Slop Detection Intelligence

Goal:
Detect maintainability risks in AI-assisted development.

Deliverables:
- AI-generated code analysis
- unsafe PR detection
- duplicate logic analysis
- architecture drift detection

Tasks:
1. Build AI analysis pipeline
2. Integrate LLM analysis
3. Create slop heuristics
4. Implement maintainability scoring
5. Build explainability reports

Success Criteria:
- low false positives
- understandable risk reporting
- useful engineering insights

---

## Phase 4 — Leadership Intelligence

Goal:
Build executive-level engineering visibility.

Deliverables:
- engineering health dashboards
- technical debt trends
- collaboration analytics
- sprint quality analysis

Tasks:
1. Build team dashboards
2. Create org-wide analytics
3. Build reporting system
4. Generate weekly summaries

Success Criteria:
- leadership adoption
- actionable organizational insights
- measurable engineering visibility

---

## Phase 5 — AI Coaching

Goal:
Create growth-oriented engineering coaching.

Deliverables:
- AI-generated reports
- personalized recommendations
- engineering growth tracking

Tasks:
1. Build coaching prompts
2. Generate weekly reports
3. Create improvement recommendations
4. Build growth history tracking

Success Criteria:
- positive developer feedback
- increased engineering engagement
- sustainable improvement habits
