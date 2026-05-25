import { DatabaseService } from './database.service';

export class AnalyticsService {
  constructor(private dbService: DatabaseService) {}

  async getDeveloperLeaderboard(limit: number = 50): Promise<any[]> {
    const result = await this.dbService.query(
      `SELECT 
        u.id, u.github_login, u.avatar_url,
        dm.total_prs, dm.avg_score, dm.avg_review_quality,
        dm.total_reviews, dm.slop_count
      FROM developer_metrics dm
      JOIN users u ON dm.user_id = u.id
      WHERE dm.repository_id IS NULL
      ORDER BY dm.avg_score DESC
      LIMIT $1`,
      [limit]
    );

    return result.rows;
  }

  async getRepositoryLeaderboard(limit: number = 50): Promise<any[]> {
    const result = await this.dbService.query(
      `SELECT 
        r.id, r.name, r.full_name, r.url,
        rm.total_prs, rm.avg_score, rm.health_status,
        rm.trend_direction, rm.slop_count
      FROM repository_metrics rm
      JOIN repositories r ON rm.repository_id = r.id
      ORDER BY rm.avg_score DESC
      LIMIT $1`,
      [limit]
    );

    return result.rows;
  }

  async getOrganizationTrends(): Promise<any> {
    const result = await this.dbService.query(
      `SELECT 
        COUNT(DISTINCT r.id) as total_repos,
        COUNT(DISTINCT pr.id) as total_prs,
        AVG(qs.overall_score) as avg_org_score,
        COUNT(DISTINCT sd.id) as total_slop_detections,
        COUNT(DISTINCT u.id) as total_developers
      FROM repositories r
      LEFT JOIN pull_requests pr ON r.id = pr.repository_id
      LEFT JOIN quality_scores qs ON pr.id = qs.pull_request_id
      LEFT JOIN slop_detections sd ON pr.id = sd.pull_request_id
      LEFT JOIN users u ON pr.author_id = u.id`
    );

    const metrics = result.rows[0];
    return {
      totalRepos: parseInt(metrics.total_repos) || 0,
      totalPRs: parseInt(metrics.total_prs) || 0,
      avgOrgScore: metrics.avg_org_score ? parseFloat(metrics.avg_org_score) : 0,
      totalSlopDetections: parseInt(metrics.total_slop_detections) || 0,
      totalDevelopers: parseInt(metrics.total_developers) || 0,
    };
  }

  async getWeeklyTrends(): Promise<any> {
    const result = await this.dbService.query(
      `SELECT 
        DATE_TRUNC('week', qs.calculated_at) as week,
        AVG(qs.overall_score) as avg_score,
        COUNT(DISTINCT pr.id) as pr_count,
        COUNT(DISTINCT sd.id) as slop_count
      FROM quality_scores qs
      JOIN pull_requests pr ON qs.pull_request_id = pr.id
      LEFT JOIN slop_detections sd ON pr.id = sd.pull_request_id
      WHERE qs.calculated_at >= CURRENT_DATE - INTERVAL '12 weeks'
      GROUP BY DATE_TRUNC('week', qs.calculated_at)
      ORDER BY week DESC`
    );

    return result.rows.map(row => ({
      week: row.week,
      avgScore: row.avg_score ? parseFloat(row.avg_score) : 0,
      prCount: parseInt(row.pr_count) || 0,
      slopCount: parseInt(row.slop_count) || 0,
    }));
  }

  async getHealthDistribution(): Promise<any> {
    const result = await this.dbService.query(
      `SELECT 
        health_status,
        COUNT(*) as count
      FROM repository_metrics
      GROUP BY health_status`
    );

    const distribution: any = {
      excellent: 0,
      good: 0,
      fair: 0,
      poor: 0,
    };

    result.rows.forEach((row: any) => {
      distribution[row.health_status] = parseInt(row.count);
    });

    return distribution;
  }

  async getTopPerformers(limit: number = 10): Promise<any[]> {
    const result = await this.dbService.query(
      `SELECT 
        u.id, u.github_login, u.avatar_url,
        COUNT(DISTINCT pr.id) as pr_count,
        AVG(qs.overall_score) as avg_score,
        COUNT(DISTINCT r.id) as review_count
      FROM users u
      JOIN pull_requests pr ON u.id = pr.author_id
      LEFT JOIN quality_scores qs ON pr.id = qs.pull_request_id
      LEFT JOIN reviews r ON u.id = r.reviewer_id
      GROUP BY u.id, u.github_login, u.avatar_url
      HAVING COUNT(DISTINCT pr.id) >= 5
      ORDER BY AVG(qs.overall_score) DESC
      LIMIT $1`,
      [limit]
    );

    return result.rows.map(row => ({
      userId: row.id,
      login: row.github_login,
      avatarUrl: row.avatar_url,
      prCount: parseInt(row.pr_count),
      avgScore: row.avg_score ? parseFloat(row.avg_score) : 0,
      reviewCount: parseInt(row.review_count),
    }));
  }

  async getRepositoryComparison(repoIds: string[]): Promise<any[]> {
    const placeholders = repoIds.map((_, i) => `$${i + 1}`).join(',');
    
    const result = await this.dbService.query(
      `SELECT 
        r.id, r.name, r.full_name,
        rm.total_prs, rm.avg_score, rm.health_status,
        rm.trend_direction, rm.slop_count
      FROM repository_metrics rm
      JOIN repositories r ON rm.repository_id = r.id
      WHERE r.id IN (${placeholders})`,
      repoIds
    );

    return result.rows;
  }

  async getScoreDistribution(): Promise<any> {
    const result = await this.dbService.query(
      `SELECT 
        CASE 
          WHEN overall_score >= 80 THEN 'excellent'
          WHEN overall_score >= 70 THEN 'good'
          WHEN overall_score >= 60 THEN 'fair'
          ELSE 'poor'
        END as category,
        COUNT(*) as count
      FROM quality_scores
      GROUP BY category`
    );

    const distribution: any = {
      excellent: 0,
      good: 0,
      fair: 0,
      poor: 0,
    };

    result.rows.forEach((row: any) => {
      distribution[row.category] = parseInt(row.count);
    });

    return distribution;
  }

  async getTeamMetrics(organizationId?: string): Promise<any> {
    let query = `SELECT 
      COUNT(DISTINCT u.id) as total_members,
      COUNT(DISTINCT pr.id) as total_prs,
      AVG(qs.overall_score) as avg_score,
      COUNT(DISTINCT r.id) as total_reviews
    FROM users u
    LEFT JOIN pull_requests pr ON u.id = pr.author_id
    LEFT JOIN quality_scores qs ON pr.id = qs.pull_request_id
    LEFT JOIN reviews r ON u.id = r.reviewer_id`;

    const params: any[] = [];

    if (organizationId) {
      query += ` WHERE u.id IN (
        SELECT user_id FROM team_members WHERE organization_id = $1
      )`;
      params.push(organizationId);
    }

    const result = await this.dbService.query(query, params);
    const metrics = result.rows[0];

    return {
      totalMembers: parseInt(metrics.total_members) || 0,
      totalPRs: parseInt(metrics.total_prs) || 0,
      avgScore: metrics.avg_score ? parseFloat(metrics.avg_score) : 0,
      totalReviews: parseInt(metrics.total_reviews) || 0,
    };
  }
}
