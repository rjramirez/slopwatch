import { Router, Request, Response } from 'express';
import { ScoringService } from '../services/scoring.service';
import { DatabaseService } from '../services/database.service';

const router = Router();

let scoringService: ScoringService;
let dbService: DatabaseService;

export function setScoringServices(db: DatabaseService) {
  dbService = db;
  scoringService = new ScoringService(db);
}

// POST /api/scoring/calculate/:prId - Calculate score for PR
router.post('/calculate/:prId', async (req: Request, res: Response) => {
  try {
    const { prId } = req.params;

    const result = await scoringService.calculatePullRequestScore(prId);

    res.json({
      success: true,
      data: result,
      message: 'Score calculated successfully',
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

// POST /api/scoring/score - Calculate score for PR
router.post('/score', async (req: Request, res: Response) => {
  try {
    const { pullRequestId } = req.body;

    if (!pullRequestId) {
      return res.status(400).json({
        success: false,
        error: 'pullRequestId is required',
      });
    }

    const result = await scoringService.calculatePullRequestScore(pullRequestId);

    res.json({
      success: true,
      data: result,
      message: 'Score calculated successfully',
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

// GET /api/scoring/dashboard - Get dashboard stats
router.get('/dashboard', async (req: Request, res: Response) => {
  try {
    const reposResult = await dbService.query('SELECT COUNT(*) as count FROM repositories');
    const totalRepositories = parseInt(reposResult.rows[0].count);

    const prsResult = await dbService.query('SELECT COUNT(*) as count FROM pull_requests');
    const totalPRs = parseInt(prsResult.rows[0].count);

    const avgScoreResult = await dbService.query(
      'SELECT AVG(overall_score) as avg_score FROM quality_scores'
    );
    const avgScore = avgScoreResult.rows[0].avg_score ? parseFloat(avgScoreResult.rows[0].avg_score) : null;

    const slopResult = await dbService.query('SELECT COUNT(*) as count FROM slop_detections');
    const slopDetections = parseInt(slopResult.rows[0].count);

    res.json({
      success: true,
      data: {
        totalRepositories,
        totalPRs,
        avgScore,
        slopDetections,
      },
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

// GET /api/scoring/repository/:repoId - Get scores for repository
router.get('/repository/:repoId', async (req: Request, res: Response) => {
  try {
    const { repoId } = req.params;
    const { limit = 50, offset = 0 } = req.query;

    const result = await dbService.query(
      `SELECT qs.*, pr.number as pr_number, pr.title as pr_title
       FROM quality_scores qs
       JOIN pull_requests pr ON qs.pull_request_id = pr.id
       WHERE qs.repository_id = $1
       ORDER BY qs.calculated_at DESC
       LIMIT $2 OFFSET $3`,
      [repoId, limit, offset]
    );

    res.json({
      success: true,
      data: result.rows,
      count: result.rows.length,
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

// GET /api/scoring/slop/:repoId - Get slop detections for repository
router.get('/slop/:repoId', async (req: Request, res: Response) => {
  try {
    const { repoId } = req.params;
    const { riskLevel } = req.query;

    let query = `SELECT sd.*, pr.number as pr_number, pr.title as pr_title
                 FROM slop_detections sd
                 JOIN pull_requests pr ON sd.pull_request_id = pr.id
                 WHERE sd.repository_id = $1`;
    const params: any[] = [repoId];

    if (riskLevel) {
      query += ` AND sd.risk_level = $${params.length + 1}`;
      params.push(riskLevel);
    }

    query += ` ORDER BY sd.detected_at DESC`;

    const result = await dbService.query(query, params);

    res.json({
      success: true,
      data: result.rows,
      count: result.rows.length,
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

// GET /api/scoring/scores/:prId - Get score for PR
router.get('/scores/:prId', async (req: Request, res: Response) => {
  try {
    const { prId } = req.params;

    const scoreResult = await dbService.query(
      `SELECT * FROM quality_scores WHERE pull_request_id = $1 ORDER BY calculated_at DESC LIMIT 1`,
      [prId]
    );

    if (scoreResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Score not found',
      });
    }

    const score = scoreResult.rows[0];

    const explanationsResult = await dbService.query(
      `SELECT * FROM score_explanations WHERE quality_score_id = $1`,
      [score.id]
    );

    res.json({
      success: true,
      data: {
        ...score,
        explanations: explanationsResult.rows,
      },
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

// GET /api/scoring/:prId - Get score for PR (catch-all)
router.get('/:prId', async (req: Request, res: Response) => {
  try {
    const { prId } = req.params;

    const scoreResult = await dbService.query(
      `SELECT * FROM quality_scores WHERE pull_request_id = $1 ORDER BY calculated_at DESC LIMIT 1`,
      [prId]
    );

    if (scoreResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Score not found',
      });
    }

    const score = scoreResult.rows[0];

    const explanationsResult = await dbService.query(
      `SELECT * FROM score_explanations WHERE quality_score_id = $1`,
      [score.id]
    );

    res.json({
      success: true,
      data: {
        ...score,
        explanations: explanationsResult.rows,
      },
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

export default router;