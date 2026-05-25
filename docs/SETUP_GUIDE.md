# SlopWatch Development Setup Guide

## Phase 1: GitHub Intelligence Foundation

### Prerequisites

- Node.js 18+
- npm or yarn
- PostgreSQL 14+
- Redis 6+
- Git

### Environment Setup

1. **Clone the repository**
   ```bash
   git clone https://github.com/your-org/slopwatch.git
   cd slopwatch
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Setup environment variables**
   
   Backend (`apps/backend/.env`):
   ```
   PORT=3001
   NODE_ENV=development
   DATABASE_URL=postgresql://user:password@localhost:5432/slopwatch
   REDIS_URL=redis://localhost:6379
   SUPABASE_URL=https://your-project.supabase.co
   SUPABASE_ANON_KEY=your-anon-key
   SUPABASE_SERVICE_KEY=your-service-key
   GITHUB_APP_ID=your-app-id
   GITHUB_PRIVATE_KEY=your-private-key
   GITHUB_WEBHOOK_SECRET=your-webhook-secret
   GITHUB_CLIENT_ID=your-client-id
   GITHUB_CLIENT_SECRET=your-client-secret
   ```
   
   Frontend (`apps/frontend/.env.local`):
   ```
   NEXT_PUBLIC_API_URL=http://localhost:3001
   NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
   ```

4. **Setup databases**
   
   PostgreSQL:
   ```bash
   createdb slopwatch
   psql slopwatch < docs/schema.sql
   ```
   
   Redis:
   ```bash
   redis-server
   ```

### Development

1. **Start development servers**
   ```bash
   npm run dev
   ```
   
   This will start:
   - Backend: http://localhost:3001
   - Frontend: http://localhost:3000

2. **Run tests**
   ```bash
   npm run test
   ```

3. **Type checking**
   ```bash
   npm run type-check
   ```

4. **Linting**
   ```bash
   npm run lint
   ```

### GitHub OAuth Setup

1. Create a GitHub OAuth App at https://github.com/settings/developers
2. Set Authorization callback URL to `http://localhost:3000/api/auth/callback`
3. Add credentials to `.env` files

### Supabase Setup

1. Create a Supabase project at https://supabase.com
2. Run migrations to setup database schema
3. Add credentials to `.env` files

### Troubleshooting

**Port already in use:**
```bash
# Change PORT in .env or kill process
lsof -i :3001
kill -9 <PID>
```

**Database connection error:**
```bash
# Check PostgreSQL is running
psql -U postgres -d slopwatch
```

**Redis connection error:**
```bash
# Check Redis is running
redis-cli ping
```
