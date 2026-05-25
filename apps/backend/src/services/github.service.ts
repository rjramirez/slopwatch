import { Octokit } from 'octokit';
import { Repository, PullRequest, Review, Commit } from '@slopwatch/types';

export class GitHubService {
  private octokit: Octokit;

  constructor(accessToken: string) {
    this.octokit = new Octokit({
      auth: accessToken,
    });
  }

  async getRepository(owner: string, repo: string): Promise<Repository> {
    const { data } = await this.octokit.rest.repos.get({
      owner,
      repo,
    });

    return {
      id: data.id,
      name: data.name,
      fullName: data.full_name,
      description: data.description,
      url: data.html_url,
      owner: {
        login: data.owner.login,
        id: data.owner.id,
        avatarUrl: data.owner.avatar_url,
      },
      isPrivate: data.private,
      createdAt: new Date(data.created_at),
      updatedAt: new Date(data.updated_at),
    };
  }

  async getPullRequests(
    owner: string,
    repo: string,
    state: 'open' | 'closed' | 'all' = 'all'
  ): Promise<PullRequest[]> {
    const { data } = await this.octokit.rest.pulls.list({
      owner,
      repo,
      state,
      per_page: 100,
    });

    return data.map((pr) => ({
      id: pr.id,
      number: pr.number,
      title: pr.title,
      description: pr.body,
      state: pr.merged_at ? 'merged' : (pr.state as 'open' | 'closed'),
      author: {
        login: pr.user.login,
        id: pr.user.id,
        avatarUrl: pr.user.avatar_url,
      },
      createdAt: new Date(pr.created_at),
      updatedAt: new Date(pr.updated_at),
      mergedAt: pr.merged_at ? new Date(pr.merged_at) : null,
      additions: pr.additions,
      deletions: pr.deletions,
      changedFiles: pr.changed_files,
    }));
  }

  async getReviews(
    owner: string,
    repo: string,
    pullNumber: number
  ): Promise<Review[]> {
    const { data } = await this.octokit.rest.pulls.listReviews({
      owner,
      repo,
      pull_number: pullNumber,
      per_page: 100,
    });

    return data.map((review) => ({
      id: review.id,
      pullRequestId: pullNumber,
      author: {
        login: review.user.login,
        id: review.user.id,
        avatarUrl: review.user.avatar_url,
      },
      state: review.state as 'approved' | 'changes_requested' | 'commented' | 'pending',
      body: review.body,
      createdAt: new Date(review.submitted_at || review.created_at),
      submittedAt: review.submitted_at ? new Date(review.submitted_at) : null,
    }));
  }

  async getCommits(
    owner: string,
    repo: string,
    pullNumber: number
  ): Promise<Commit[]> {
    const { data } = await this.octokit.rest.pulls.listCommits({
      owner,
      repo,
      pull_number: pullNumber,
      per_page: 100,
    });

    return data.map((commit) => ({
      sha: commit.sha,
      message: commit.commit.message,
      author: {
        name: commit.commit.author.name,
        email: commit.commit.author.email,
        date: new Date(commit.commit.author.date),
      },
      additions: commit.stats?.additions || 0,
      deletions: commit.stats?.deletions || 0,
      changedFiles: commit.files?.length || 0,
    }));
  }
}
