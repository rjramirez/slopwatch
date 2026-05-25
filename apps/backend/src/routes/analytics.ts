import { Router, Request, Response } from 'express';
import { AnalyticsService } from '../services/analytics.service';
import { TrendService } from '../services/trend.service';
import { DatabaseService } from '../services/database.service';

const router = Router();

let analyticsService: AnalyticsService;
let trendService: TrendService;
let dbService: DatabaseService;

export function setAnalyticsServices(db: DatabaseService) {
  dbService = db;
  analyticsService = new AnalyticsService(db);
  trendService = new TrendService(db);
}

// GET /api/analytics/leaderboard/developers - Developer leaderboard
router.get('/leaderboard/developers', async (req: Request, res: Response) => {
  try {
    const { limit = 50 } = req.query;
    const data = await analyticsService.getDeveloperLeaderboard(parseInt(limit as string));

    res.json({
      success: true,
      data,
      count: data.length,
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

// GET /api/analytics/leaderboard/repositories - Repository leaderboard
router.get('/leaderboard/repositories', async (req: Request, res: Response) => {
  try {
    const { limit = 50 } = req.query;
    const data = await analyticsService.getRepositoryLeaderboard(parseInt(limit as string));

    res.json({
      success: true,
      data,
      count: data.length,
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

// GET /api/analytics/organization - Organization metrics
router.get('/organization', async (req: Request, res: Response) => {
  try {
    const trends = await analyticsService.getOrganizationTrends();
    const weeklyTrends = await analyticsService.getWeeklyTrends();
    const healthDist = await analyticsService.getHealthDistribution();
    const scoreDist = await analyticsService.getScoreDistribution();

    res.json({
      success: true,
      data: {
        metrics: trends,
        weeklyTrends,
        healthDistribution: healthDist,
        scoreDistribution: scoreDist,
      },
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

// GET /api/analytics/top-performers - Top performing developers
router.get('/top-performers', async (req: Request, res: Response) => {
  try {
    const { limit = 10 } = req.query;
    const data = await analyticsService.getTopPerformers(parseInt(limit as string));

    res.json({
      success: true,
      data,
      count: data.length,
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

// GET /api/analytics/trends/repository/:repoId - Repository trends
router.get('/trends/repository/:repoId', async (req: Request, res: Response) => {
  try {
    const { repoId } = req.params;
    const { days = 30 } = req.query;

    const trendData = await trendService.getRepositoryTrendData(repoId, parseInt(days as string));
    const health = await trendService.calculateRepositoryHealth(repoId);
    const trends = await trendService.calculateRepositoryTrends(repoId);

    res.json({
      success: true,
      data: {
        health,
        trends,
        trendData,
      },
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

// GET /api/analytics/developer/:userId - Developer metrics
router.get('/developer/:userId', async (req: Request, res: Response) => {
  try {
    const { userId } = req.params;
    const { repositoryId } = req.query;

    const metrics = await trendService.calculateDeveloperMetrics(
      userId,
      repositoryId as string
    );

    res.json({
      success: true,
      data: metrics,
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

// GET /api/analytics/team - Team metrics
router.get('/team', async (req: Request, res: Response) => {
  try {
    const { organizationId } = req.query;

    const metrics = await analyticsService.getTeamMetrics(organizationId as string);

    res.json({
      success: true,
      data: metrics,
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

// GET /api/analytics/compare - Compare repositories
router.get('/compare', async (req: Request, res: Response) => {
  try {
    const { repos } = req.query;

    if (!repos || typeof repos !== 'string') {
      return res.status(400).json({
        success: false,
        error: 'repos parameter required (comma-separated IDs)',
      });
    }

    const repoIds = repos.split(',');
    const data = await analyticsService.getRepositoryComparison(repoIds);

    res.json({
      success: true,
      data,
      count: data.length,
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

export default router;
