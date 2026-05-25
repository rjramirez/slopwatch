import { Router, Request, Response } from 'express';
import { AuthService } from '../services/auth.service';
import { DatabaseService } from '../services/database.service';
import { generateToken, requireAuth, AuthenticatedRequest } from '../middleware/auth';

const router = Router();

let authService: AuthService;
let dbService: DatabaseService;

export function setAuthServices(auth: AuthService, db: DatabaseService) {
  authService = auth;
  dbService = db;
}

// GET /api/auth/login - Get GitHub OAuth URL
router.get('/login', async (req: Request, res: Response) => {
  try {
    const redirectUri = `${process.env.API_URL || 'http://localhost:3001'}/api/auth/callback`;
    const authUrl = await authService.getAuthorizationUrl(redirectUri);

    res.json({
      success: true,
      authUrl,
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

// GET /api/auth/callback - GitHub OAuth callback
router.get('/callback', async (req: Request, res: Response) => {
  try {
    const { code } = req.query;

    if (!code) {
      return res.status(400).json({
        success: false,
        error: 'Authorization code not provided',
      });
    }

    // Exchange code for token
    const accessToken = await authService.exchangeCodeForToken(code as string);

    // Get user from GitHub
    const githubUser = await authService.getUserFromGitHub(accessToken);

    // Create or update user in database
    const user = await authService.createOrUpdateUser(githubUser);

    const jwtToken = generateToken(user.id, user.github_login);

    res.json({
      success: true,
      user,
      token: jwtToken,
      message: 'Authentication successful',
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

// GET /api/auth/user - Get current user (requires JWT)
router.get('/user', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const user = await authService.getUserById(req.userId!);

    res.json({
      success: true,
      data: user,
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

export default router;