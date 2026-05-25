import { Router, Request, Response } from 'express';
import { SlopDetectionService } from '../services/slop-detection.service';
import { DatabaseService } from '../services/database.service';

const router = Router();

let slopService: SlopDetectionService;
let dbService: DatabaseService;

export function setSlopDetectionServices(db: DatabaseService) {
  dbService = db;
  slopService = new SlopDetectionService(db);
}

// POST /api/slop/analyze/:prId - Analyze PR for slop
router.post('/analyze/:prId', async (req: Request, res: Response) => {
  try {
    const { prId } = req.params;

    const prResult = await dbService.query(
      `SELECT pr.*, c.id as commit_id FROM pull_requests pr
       LEFT JOIN commits c ON pr.id = c.pull_request_id
       WHERE pr.id = $1`,
      [prId]
    );

    if (prResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Pull request not found',
      });
    }

    const pr = prResult.rows[0];
    const commits = prResult.rows;

    // Run analyses
    const aiScore = await slopService.analyzeForAIGenerated(prId, commits);
    const unsafePatterns = await slopService.detectUnsafePatterns(prId, pr);
    const duplicateLogic = await slopService.detectDuplicateLogic(prId, pr.repository_id);
    const architectureDrift = await slopService.detectArchitectureDrift(prId, pr.repository_id);

    const analysis = {
      aiScore,
      unsafePatterns,
      hasDuplicateLogic: duplicateLogic.length > 0,
      duplicateLogicScore: duplicateLogic.length > 0 ? 50 : 0,
      hasArchitectureDrift: architectureDrift.length > 0,
      architectureDriftScore: architectureDrift.length > 0 ? 60 : 0,
    };

    // Record analysis
    await slopService.recordAIAnalysis(prId, analysis);

    // Record patterns
    const patterns = unsafePatterns.map(p => ({
      type: p,
      severity: 'medium',
      description: `Detected ${p} pattern`,
      recommendation: `Review and fix ${p} issue`,
    }));

    if (patterns.length > 0) {
      await slopService.recordSlopPatterns(prId, patterns);
    }

    // Record violations
    if (architectureDrift.length > 0) {
      await slopService.recordArchitectureViolations(prId, pr.repository_id, architectureDrift);
    }

    res.json({
      success: true,
      data: {
        analysis,
        duplicateLogic,
        architectureDrift,
      },
      message: 'Slop analysis completed',
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

// GET /api/slop/:prId - Get slop analysis for PR
router.get('/:prId', async (req: Request, res: Response) => {
  try {
    const { prId } = req.params;

    const analysis = await slopService.getSlopAnalysis(prId);

    res.json({
      success: true,
      data: analysis,
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

// GET /api/slop/repository/:repoId/summary - Get slop summary for repository
router.get('/repository/:repoId/summary', async (req: Request, res: Response) => {
  try {
    const { repoId } = req.params;

    const summary = await slopService.getRepositorySlopSummary(repoId);

    res.json({
      success: true,
      data: summary,
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

// GET /api/slop/repository/:repoId/ai-patterns - Get AI-generated code patterns
router.get('/repository/:repoId/ai-patterns', async (req: Request, res: Response) => {
  try {
    const { repoId } = req.params;
    const { limit = 50 } = req.query;

    const result = await dbService.query(
      `SELECT aa.*, pr.number, pr.title
       FROM ai_analysis aa
       JOIN pull_requests pr ON aa.pull_request_id = pr.id
       WHERE aa.repository_id = $1
       ORDER BY aa.analyzed_at DESC
       LIMIT $2`,
      [repoId, limit]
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

// GET /api/slop/repository/:repoId/issues - Get maintainability issues
router.get('/repository/:repoId/issues', async (req: Request, res: Response) => {
  try {
    const { repoId } = req.params;
    const { severity, limit = 50 } = req.query;

    let query = `SELECT mi.*, pr.number, pr.title
                 FROM maintainability_issues mi
                 JOIN pull_requests pr ON mi.pull_request_id = pr.id
                 WHERE mi.repository_id = $1`;
    const params: any[] = [repoId];

    if (severity) {
      query += ` AND mi.severity = $${params.length + 1}`;
      params.push(severity);
    }

    query += ` ORDER BY mi.created_at DESC LIMIT $${params.length + 1}`;
    params.push(limit);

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

// GET /api/slop/repository/:repoId/violations - Get architecture violations
router.get('/repository/:repoId/violations', async (req: Request, res: Response) => {
  try {
    const { repoId } = req.params;
    const { limit = 50 } = req.query;

    const result = await dbService.query(
      `SELECT av.*, pr.number, pr.title
       FROM architecture_violations av
       JOIN pull_requests pr ON av.pull_request_id = pr.id
       WHERE av.repository_id = $1
       ORDER BY av.created_at DESC
       LIMIT $2`,
      [repoId, limit]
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

// GET /api/slop/repository/:repoId/duplication - Get code duplication
router.get('/repository/:repoId/duplication', async (req: Request, res: Response) => {
  try {
    const { repoId } = req.params;
    const { limit = 50 } = req.query;

    const result = await dbService.query(
      `SELECT cd.*, pr.number, pr.title
       FROM code_duplication cd
       JOIN pull_requests pr ON cd.pull_request_id = pr.id
       WHERE cd.repository_id = $1
       ORDER BY cd.similarity_score DESC
       LIMIT $2`,
      [repoId, limit]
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

export default router;
