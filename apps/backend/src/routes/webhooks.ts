import { Router, Request, Response } from 'express';
import crypto from 'crypto';
import { GitHubService } from '../services/github.service';
import { DatabaseService } from '../services/database.service';

const router = Router();

let githubService: GitHubService;
let dbService: DatabaseService;

export function setWebhookServices(github: GitHubService, db: DatabaseService) {
  githubService = github;
  dbService = db;
}

function verifyWebhookSignature(payload: string, signature: string, secret: string): boolean {
  const expected = `sha256=${crypto.createHmac('sha256', secret).update(payload).digest('hex')}`;
  return crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expected));
}

// POST /api/webhooks/github - GitHub webhook handler
router.post('/github', async (req: Request, res: Response) => {
  try {
    const secret = process.env.GITHUB_WEBHOOK_SECRET || '';
    const signature = req.headers['x-hub-signature-256'] as string;
    const event = req.headers['x-github-event'] as string;

    // Verify signature if secret configured
    if (secret && signature) {
      const rawBody = JSON.stringify(req.body);
      if (!verifyWebhookSignature(rawBody, signature, secret)) {
        return res.status(401).json({ success: false, error: 'Invalid webhook signature' });
      }
    }

    const payload = req.body;

    switch (event) {
      case 'pull_request':
        await handlePullRequestEvent(payload);
        break;

      case 'pull_request_review':
        await handleReviewEvent(payload);
        break;

      case 'push':
        await handlePushEvent(payload);
        break;

      default:
        // Acknowledge unhandled events
        break;
    }

    res.json({ success: true, event, processed: true });
  } catch (error: any) {
    console.error('Webhook error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

async function handlePullRequestEvent(payload: any) {
  const { action, pull_request: pr, repository } = payload;

  if (!['opened', 'closed', 'synchronize', 'reopened'].includes(action)) return;

  // Ensure repo exists in DB
  const repoResult = await dbService.query(
    'SELECT id FROM repositories WHERE github_id = $1',
    [repository.id]
  );

  if (repoResult.rows.length === 0) return; // Repo not tracked

  const repoId = repoResult.rows[0].id;

  // Upsert author
  const userResult = await dbService.query(
    `INSERT INTO users (github_id, github_login, name, avatar_url, created_at, updated_at)
     VALUES ($1, $2, $3, $4, NOW(), NOW())
     ON CONFLICT (github_id) DO UPDATE SET updated_at = NOW()
     RETURNING id`,
    [pr.user.id, pr.user.login, pr.user.login, pr.user.avatar_url]
  );

  const authorId = userResult.rows[0].id;

  await dbService.query(
    `INSERT INTO pull_requests (github_id, repository_id, number, title, description, state, author_id, created_at, updated_at, merged_at, additions, deletions, changed_files)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
     ON CONFLICT (github_id) DO UPDATE SET
       state = $6, updated_at = $9, merged_at = $10,
       additions = $11, deletions = $12, changed_files = $13`,
    [
      pr.id,
      repoId,
      pr.number,
      pr.title,
      pr.body,
      pr.state,
      authorId,
      pr.created_at,
      pr.updated_at,
      pr.merged_at,
      pr.additions || 0,
      pr.deletions || 0,
      pr.changed_files || 0,
    ]
  );
}

async function handleReviewEvent(payload: any) {
  const { review, pull_request: pr } = payload;

  // Find PR in DB
  const prResult = await dbService.query(
    'SELECT id FROM pull_requests WHERE github_id = $1',
    [pr.id]
  );

  if (prResult.rows.length === 0) return;

  const prId = prResult.rows[0].id;

  // Upsert reviewer
  const userResult = await dbService.query(
    `INSERT INTO users (github_id, github_login, name, avatar_url, created_at, updated_at)
     VALUES ($1, $2, $3, $4, NOW(), NOW())
     ON CONFLICT (github_id) DO UPDATE SET updated_at = NOW()
     RETURNING id`,
    [review.user.id, review.user.login, review.user.login, review.user.avatar_url]
  );

  const reviewerId = userResult.rows[0].id;

  await dbService.query(
    `INSERT INTO reviews (github_id, pull_request_id, reviewer_id, state, body, submitted_at, created_at)
     VALUES ($1, $2, $3, $4, $5, $6, NOW())
     ON CONFLICT (github_id) DO UPDATE SET state = $4, body = $5`,
    [review.id, prId, reviewerId, review.state, review.body, review.submitted_at]
  );
}

async function handlePushEvent(payload: any) {
  const { commits, repository } = payload;

  const repoResult = await dbService.query(
    'SELECT id FROM repositories WHERE github_id = $1',
    [repository.id]
  );

  if (repoResult.rows.length === 0) return;

  const repoId = repoResult.rows[0].id;

  for (const commit of commits || []) {
    await dbService.query(
      `INSERT INTO commits (github_id, repository_id, message, author_name, author_email, author_date, created_at)
       VALUES ($1, $2, $3, $4, $5, $6, NOW())
       ON CONFLICT (github_id) DO NOTHING`,
      [
        commit.id,
        repoId,
        commit.message,
        commit.author.name,
        commit.author.email,
        commit.timestamp,
      ]
    );
  }
}

export default router;
