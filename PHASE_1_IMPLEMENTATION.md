# Phase 1: GitHub Intelligence Foundation - Implementation Guide

## Overview

Phase 1 establishes the core infrastructure for SlopWatch, focusing on GitHub integration, data ingestion, and foundational dashboards.

## Architecture

```
GitHub Events
    ↓
Webhook Ingestion Service
    ↓
Queue Workers (Redis)
    ↓
Database Storage (PostgreSQL)
    ↓
Dashboard APIs
    ↓
Frontend (Next.js)
```

## Project Structure

```
slopwatch/
├── apps/
│   ├── backend/              # Node.js/Express API
│   │   ├── src/
│   │   │   ├── index.ts      # Main application
│   │   │   ├── routes/       # API routes
│   │   │   ├── services/     # Business logic
│   │   │   ├── middleware/   # Express middleware
│   │   │   └── utils/        # Utilities
│   │   └── package.json
│   └── frontend/             # Next.js dashboard
│       ├── src/
│       │   ├── pages/        # Next.js pages
│       │   ├── components/   # React components
│       │   └── lib/          # Client utilities
│       └── package.json
├── packages/
│   ├── types/                # Shared TypeScript types
│   └── config/               # Shared configuration
├── docs/
│   ├── DATABASE_SCHEMA.md    # Database design
│   └── SETUP_GUIDE.md        # Development setup
└── package.json              # Monorepo root
```

## Completed Tasks

### ✅ Monorepo Setup
- [x] Turbo configuration
- [x] Workspace structure
- [x] TypeScript configuration
- [x] Package management

### ✅ Backend Foundation
- [x] Express.js application
- [x] Health check endpoint
- [x] Error handling middleware
- [x] CORS configuration
- [x] GitHub service (Octokit integration)
- [x] Database service (PostgreSQL)
- [x] Environment configuration

### ✅ Frontend Foundation
- [x] Next.js application
- [x] TailwindCSS setup
- [x] Landing page
- [x] Environment configuration

### ✅ Shared Packages
- [x] TypeScript types (GitHub, Scoring, User)
- [x] Configuration (Scoring rules, weights)
- [x] Database schema documentation

## Next Steps (Immediate)

### 1. Database Setup
```bash
# Create PostgreSQL database
creatdb slopwatch

# Run migrations
psql slopwatch < docs/schema.sql
```

### 2. GitHub OAuth Configuration
1. Create GitHub OAuth App: https://github.com/settings/developers
2. Set callback URL: `http://localhost:3000/api/auth/callback`
3. Add credentials to `.env` files

### 3. Implement Core Services

**Backend Services to Build:**
- [ ] Repository sync service
- [ ] Pull request ingestion service
- [ ] Webhook handler service
- [ ] Queue worker service
- [ ] Authentication service

**API Routes to Build:**
- [ ] `GET /api/repositories` - List repositories
- [ ] `POST /api/repositories/sync` - Sync repository
- [ ] `GET /api/repositories/:id/pull-requests` - List PRs
- [ ] `GET /api/pull-requests/:id` - Get PR details
- [ ] `POST /api/auth/github` - GitHub OAuth
- [ ] `GET /api/auth/user` - Get current user

**Frontend Pages to Build:**
- [ ] `/dashboard` - Main dashboard
- [ ] `/repositories` - Repository list
- [ ] `/repositories/[id]` - Repository details
- [ ] `/pull-requests/[id]` - PR details
- [ ] `/auth/login` - Login page
- [ ] `/auth/callback` - OAuth callback

### 4. Database Migrations
- [ ] Create migration system
- [ ] Write initial schema migrations
- [ ] Setup seed data

### 5. Testing
- [ ] Setup test framework (Vitest)
- [ ] Write unit tests for services
- [ ] Write integration tests for APIs

## Development Commands

```bash
# Install dependencies
npm install

# Start development servers
npm run dev

# Build all packages
npm run build

# Run tests
npm run test

# Type checking
npm run type-check

# Linting
npm run lint

# Clean build artifacts
npm run clean
```

## Environment Variables

**Backend (.env)**
```
PORT=3001
NODE_ENV=development
DATABASE_URL=postgresql://user:password@localhost:5432/slopwatch
REDIS_URL=redis://localhost:6379
GITHUB_APP_ID=your-app-id
GITHUB_PRIVATE_KEY=your-private-key
GITHUB_WEBHOOK_SECRET=your-webhook-secret
GITHUB_CLIENT_ID=your-client-id
GITHUB_CLIENT_SECRET=your-client-secret
```

**Frontend (.env.local)**
```
NEXT_PUBLIC_API_URL=http://localhost:3001
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
```

## Success Criteria

✅ Phase 1 is complete when:
- [ ] Repositories sync successfully from GitHub
- [ ] GitHub events process correctly via webhooks
- [ ] Pull requests and reviews are stored in database
- [ ] Developer dashboard displays accurate metrics
- [ ] Repository dashboard shows activity trends
- [ ] OAuth authentication works end-to-end
- [ ] All tests pass
- [ ] Code follows engineering principles

## Key Files

- `apps/backend/src/services/github.service.ts` - GitHub API integration
- `apps/backend/src/services/database.service.ts` - Database operations
- `packages/types/src/` - Shared type definitions
- `docs/DATABASE_SCHEMA.md` - Database design
- `docs/SETUP_GUIDE.md` - Development setup

## Resources

- [GitHub API Documentation](https://docs.github.com/en/rest)
- [Octokit.js Documentation](https://octokit.github.io/rest.js/)
- [PostgreSQL Documentation](https://www.postgresql.org/docs/)
- [Express.js Guide](https://expressjs.com/)
- [Next.js Documentation](https://nextjs.org/docs)
- [Turbo Documentation](https://turbo.build/repo/docs)

## Notes

- All code must follow the engineering principles defined in `.agents/engineering/principles.md`
- Maintain explainability in all scoring and analysis
- Keep pull requests focused and well-documented
- Ensure comprehensive test coverage
- Document all API endpoints
