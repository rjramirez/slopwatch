import { Router, Request, Response } from 'express';
import { GitHubService } from '../services/github.service';
import { DatabaseService } from '../services/database.service';

const router = Router();

// Initialize services (will be injected in real app)
let githubService: GitHubService;
let dbService: DatabaseService;

export function setRepositoriesServices(github: GitHubService, db: DatabaseService) {
  githubService = github;
  dbService = db;
}

// GET /api/repositories - List all repositories
router.get('/', async (req: Request, res: Response) => {
  try {
    const result = await dbService.query(
      'SELECT * FROM repositories ORDER BY created_at DESC'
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

// GET /api/repositories/:id - Get repository details
router.get('/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const result = await dbService.query(
      'SELECT * FROM repositories WHERE id = $1',
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Repository not found',
      });
    }

    res.json({
      success: true,
      data: result.rows[0],
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

// POST /api/repositories/sync - Sync repository from GitHub
router.post('/sync', async (req: Request, res: Response) => {
  try {
    const { owner, repo, organizationId } = req.body;

    if (!owner || !repo) {
      return res.status(400).json({
        success: false,
        error: 'owner and repo are required',
      });
    }

    // Fetch from GitHub
    const repoData = await githubService.getRepository(owner, repo);

    // Store in database
    const result = await dbService.query(
      `INSERT INTO repositories (github_id, organization_id, name, full_name, description, url, is_private, created_at, updated_at, last_synced_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, NOW())
       ON CONFLICT (github_id) DO UPDATE SET updated_at = NOW(), last_synced_at = NOW()
       RETURNING *`,
      [
        repoData.id,
        organizationId,
        repoData.name,
        repoData.fullName,
        repoData.description,
        repoData.url,
        repoData.isPrivate,
        repoData.createdAt,
        repoData.updatedAt,
      ]
    );

    res.json({
      success: true,
      data: result.rows[0],
      message: 'Repository synced successfully',
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

// POST /api/repositories/:id/sync-prs - Sync pull requests for repository
router.post('/:id/sync-prs', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    // Get repository details
    const repoResult = await dbService.query(
      'SELECT * FROM repositories WHERE id = $1',
      [id]
    );

    if (repoResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Repository not found',
      });
    }

    const repo = repoResult.rows[0];
    const [owner, name] = repo.full_name.split('/');

    // Fetch PRs from GitHub
    const prs = await githubService.getPullRequests(owner, name, 'all');

    // Store PRs in database
    let syncedCount = 0;
    for (const pr of prs) {
      // Get or create author
      const userResult = await dbService.query(
        `INSERT INTO users (github_id, github_login, name, avatar_url, created_at, updated_at)
         VALUES ($1, $2, $3, $4, NOW(), NOW())
         ON CONFLICT (github_id) DO UPDATE SET updated_at = NOW()
         RETURNING id`,
        [pr.author.id, pr.author.login, pr.author.login, pr.author.avatarUrl]
      );

      const userId = userResult.rows[0].id;

      // Insert PR
      await dbService.query(
        `INSERT INTO pull_requests (github_id, repository_id, number, title, description, state, author_id, created_at, updated_at, merged_at, additions, deletions, changed_files)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
         ON CONFLICT (github_id) DO UPDATE SET state = $6, updated_at = $9, merged_at = $10
         RETURNING id`,
        [
          pr.id,
          id,
          pr.number,
          pr.title,
          pr.description,
          pr.state,
          userId,
          pr.createdAt,
          pr.updatedAt,
          pr.mergedAt,
          pr.additions,
          pr.deletions,
          pr.changedFiles,
        ]
      );

      syncedCount++;
    }

    res.json({
      success: true,
      message: `Synced ${syncedCount} pull requests`,
      count: syncedCount,
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

export default router;