import { Router, Request, Response } from 'express';
import { GitHubService } from '../services/github.service';
import { DatabaseService } from '../services/database.service';

const router = Router();

let githubService: GitHubService;
let dbService: DatabaseService;

export function setPullRequestsServices(github: GitHubService, db: DatabaseService) {
  githubService = github;
  dbService = db;
}

// GET /api/pull-requests - List pull requests
router.get('/', async (req: Request, res: Response) => {
  try {
    const { repositoryId, state, limit = 50, offset = 0 } = req.query;

    let query = 'SELECT pr.*, u.github_login as author_login FROM pull_requests pr JOIN users u ON pr.author_id = u.id WHERE 1=1';
    const params: any[] = [];

    if (repositoryId) {
      query += ` AND pr.repository_id = $${params.length + 1}`;
      params.push(repositoryId);
    }

    if (state) {
      query += ` AND pr.state = $${params.length + 1}`;
      params.push(state);
    }

    query += ` ORDER BY pr.created_at DESC LIMIT $${params.length + 1} OFFSET $${params.length + 2}`;
    params.push(limit, offset);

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

// GET /api/pull-requests/:id - Get PR details with reviews and commits
router.get('/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    const prResult = await dbService.query(
      `SELECT pr.*, u.github_login as author_login, r.name as repository_name, r.full_name as repository_full_name
       FROM pull_requests pr
       LEFT JOIN users u ON pr.author_id = u.id
       LEFT JOIN repositories r ON pr.repository_id = r.id
       WHERE pr.id = $1`,
      [id]
    );

    if (prResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Pull request not found',
      });
    }

    const pr = prResult.rows[0];

    // Get reviews
    const reviewsResult = await dbService.query(
      `SELECT rev.*, u.github_login as reviewer_login
       FROM reviews rev
       LEFT JOIN users u ON rev.reviewer_id = u.id
       WHERE rev.pull_request_id = $1
       ORDER BY rev.created_at DESC`,
      [id]
    );

    // Get commits
    const commitsResult = await dbService.query(
      `SELECT * FROM commits WHERE pull_request_id = $1 ORDER BY author_date DESC`,
      [id]
    );

    // Get quality score
    const scoreResult = await dbService.query(
      `SELECT * FROM quality_scores WHERE pull_request_id = $1 ORDER BY calculated_at DESC LIMIT 1`,
      [id]
    );

    res.json({
      success: true,
      data: {
        ...pr,
        reviews: reviewsResult.rows,
        commits: commitsResult.rows,
        qualityScore: scoreResult.rows[0] || null,
      },
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

// POST /api/pull-requests/:id/sync-details - Sync reviews and commits
router.post('/:id/sync-details', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    const prResult = await dbService.query(
      `SELECT pr.*, r.full_name FROM pull_requests pr
       JOIN repositories r ON pr.repository_id = r.id
       WHERE pr.id = $1`,
      [id]
    );

    if (prResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Pull request not found',
      });
    }

    const pr = prResult.rows[0];
    const [owner, repo] = pr.full_name.split('/');

    // Fetch reviews
    const reviews = await githubService.getReviews(owner, repo, pr.number);
    for (const review of reviews) {
      const userResult = await dbService.query(
        `INSERT INTO users (github_id, github_login, name, avatar_url, created_at, updated_at)
         VALUES ($1, $2, $3, $4, NOW(), NOW())
         ON CONFLICT (github_id) DO UPDATE SET updated_at = NOW()
         RETURNING id`,
        [review.author.id, review.author.login, review.author.login, review.author.avatarUrl]
      );

      await dbService.query(
        `INSERT INTO reviews (github_id, pull_request_id, reviewer_id, state, body, created_at, submitted_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7)
         ON CONFLICT (github_id) DO UPDATE SET state = $4, submitted_at = $7`,
        [
          review.id,
          id,
          userResult.rows[0].id,
          review.state,
          review.body,
          review.createdAt,
          review.submittedAt,
        ]
      );
    }

    // Fetch commits
    const commits = await githubService.getCommits(owner, repo, pr.number);
    for (const commit of commits) {
      await dbService.query(
        `INSERT INTO commits (github_id, pull_request_id, repository_id, message, author_name, author_email, author_date, additions, deletions, changed_files)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
         ON CONFLICT (github_id) DO UPDATE SET author_date = $7`,
        [
          commit.sha,
          id,
          pr.repository_id,
          commit.message,
          commit.author.name,
          commit.author.email,
          commit.author.date,
          commit.additions,
          commit.deletions,
          commit.changedFiles,
        ]
      );
    }

    res.json({
      success: true,
      message: `Synced ${reviews.length} reviews and ${commits.length} commits`,
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

export default router;