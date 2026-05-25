import { DatabaseService } from './database.service';
import axios from 'axios';

export class AuthService {
  constructor(
    private dbService: DatabaseService,
    private clientId: string,
    private clientSecret: string
  ) {}

  async getAuthorizationUrl(redirectUri: string): Promise<string> {
    const params = new URLSearchParams({
      client_id: this.clientId,
      redirect_uri: redirectUri,
      scope: 'repo read:user user:email',
      state: Math.random().toString(36).substring(7),
    });

    return `https://github.com/login/oauth/authorize?${params.toString()}`;
  }

  async exchangeCodeForToken(code: string): Promise<string> {
    try {
      const response = await axios.post(
        'https://github.com/login/oauth/access_token',
        {
          client_id: this.clientId,
          client_secret: this.clientSecret,
          code,
        },
        {
          headers: {
            Accept: 'application/json',
          },
        }
      );

      return response.data.access_token;
    } catch (error: any) {
      throw new Error(`Failed to exchange code for token: ${error.message}`);
    }
  }

  async getUserFromGitHub(accessToken: string): Promise<any> {
    try {
      const response = await axios.get('https://api.github.com/user', {
        headers: {
          Authorization: `Bearer ${accessToken}`,
          Accept: 'application/vnd.github.v3+json',
        },
      });

      return response.data;
    } catch (error: any) {
      throw new Error(`Failed to get user from GitHub: ${error.message}`);
    }
  }

  async createOrUpdateUser(githubUser: any): Promise<any> {
    const result = await this.dbService.query(
      `INSERT INTO users (github_id, github_login, name, avatar_url, created_at, updated_at)
       VALUES ($1, $2, $3, $4, NOW(), NOW())
       ON CONFLICT (github_id) DO UPDATE SET name = $3, avatar_url = $4, updated_at = NOW()
       RETURNING *`,
      [
        githubUser.id,
        githubUser.login,
        githubUser.name || githubUser.login,
        githubUser.avatar_url,
      ]
    );

    return result.rows[0];
  }

  async getUserById(userId: string): Promise<any> {
    const result = await this.dbService.query(
      'SELECT * FROM users WHERE id = $1',
      [userId]
    );

    if (result.rows.length === 0) {
      throw new Error('User not found');
    }

    return result.rows[0];
  }
}