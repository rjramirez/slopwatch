import express from 'express';
import dotenv from 'dotenv';
import healthRoutes from './routes/health';
import repositoriesRoutes, { setRepositoriesServices } from './routes/repositories';
import pullRequestsRoutes, { setPullRequestsServices } from './routes/pull-requests';
import scoringRoutes, { setScoringServices } from './routes/scoring';
import authRoutes, { setAuthServices } from './routes/auth';
import webhookRoutes, { setWebhookServices } from './routes/webhooks';
import analyticsRoutes, { setAnalyticsServices } from './routes/analytics';
import slopDetectionRoutes, { setSlopDetectionServices } from './routes/slop-detection';
import { GitHubService } from './services/github.service';
import { DatabaseService } from './services/database.service';
import { AuthService } from './services/auth.service';
import { TrendService } from './services/trend.service';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;

// Initialize services
const githubToken = process.env.GITHUB_TOKEN || '';
const databaseUrl = process.env.DATABASE_URL || 'postgresql://localhost/slopwatch';
const githubClientId = process.env.GITHUB_CLIENT_ID || '';
const githubClientSecret = process.env.GITHUB_CLIENT_SECRET || '';

const githubService = new GitHubService(githubToken);
const dbService = new DatabaseService(databaseUrl);
const authService = new AuthService(dbService, githubClientId, githubClientSecret);

// Set services for routes
setRepositoriesServices(githubService, dbService);
setPullRequestsServices(githubService, dbService);
setScoringServices(dbService);
setAuthServices(authService, dbService);
setWebhookServices(githubService, dbService);
setAnalyticsServices(dbService);
setSlopDetectionServices(dbService);

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// CORS
app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept');
  next();
});

// Routes
app.use('/health', healthRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/repositories', repositoriesRoutes);
app.use('/api/pull-requests', pullRequestsRoutes);
app.use('/api/scoring', scoringRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/slop', slopDetectionRoutes);
app.use('/api/webhooks', webhookRoutes);

// Error handling
app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error('Error:', err);
  res.status(err.status || 500).json({
    error: err.message || 'Internal Server Error',
  });
});

// Start server
app.listen(PORT, () => {
  console.log(`🚀 SlopWatch Backend running on port ${PORT}`);
  console.log(`📊 Engineering Intelligence Engine initialized`);
  console.log(`🔗 Health check: http://localhost:${PORT}/health`);
});

export default app;
