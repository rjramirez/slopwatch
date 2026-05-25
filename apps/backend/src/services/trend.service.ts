import { DatabaseService } from './database.service';

export class TrendService {
  constructor(private dbService: DatabaseService) {}

  async calculateRepositoryTrends(repositoryId: string): Promise<any> {
    // Get last 10 scores for trend
    const scoresResult = await this.dbService.query(
      `SELECT overall_score, calculated_at FROM quality_scores 
       WHERE repository_id = $1 
       ORDER BY calculated_at DESC LIMIT 10`,
      [repositoryId]
    );

    const scores = scoresResult.rows.map(r => r.overall_score);
    if (scores.length < 2) return { direction: 'stable', change: 0 };

    const latest = scores[0];
    const previous = scores[1];
    const change = latest - previous;
    const direction = change > 2 ? 'up' : change < -2 ? 'down' : 'stable';

    return { direction, change, latest, previous };
  }

  async calculateDeveloperMetrics(userId: string, repositoryId?: string): Promise<any> {
    let query = `SELECT 
      COUNT(DISTINCT pr.id) as total_prs,
      AVG(qs.overall_score) as avg_score,
      AVG(qs.review_quality_score) as avg_review_quality,
      AVG(qs.maintainability_score) as avg_maintainability,
      COUNT(DISTINCT r.id) as total_reviews
    FROM pull_requests pr
    LEFT JOIN quality_scores qs ON pr.id = qs.pull_request_id
    LEFT JOIN reviews r ON pr.id = r.pull_request_id
    WHERE pr.author_id = $1`;
    
    const params: any[] = [userId];

    if (repositoryId) {
      query += ` AND pr.repository_id = $2`;
      params.push(repositoryId);
    }

    const result = await this.dbService.query(query, params);
    const metrics = result.rows[0];

    // Get slop count
    const slopResult = await this.dbService.query(
      `SELECT COUNT(*) as count FROM slop_detections 
       WHERE pull_request_id IN (
         SELECT id FROM pull_requests WHERE author_id = $1
       )`,
      [userId]
    );

    return {
      totalPRs: parseInt(metrics.total_prs) || 0,
      avgScore: metrics.avg_score ? parseFloat(metrics.avg_score) : 0,
      avgReviewQuality: metrics.avg_review_quality ? parseFloat(metrics.avg_review_quality) : 0,
      avgMaintainability: metrics.avg_maintainability ? parseFloat(metrics.avg_maintainability) : 0,
      totalReviews: parseInt(metrics.total_reviews) || 0,
      slopCount: parseInt(slopResult.rows[0].count) || 0,
    };
  }

  async calculateRepositoryHealth(repositoryId: string): Promise<any> {
    const metricsResult = await this.dbService.query(
      `SELECT 
        COUNT(DISTINCT pr.id) as total_prs,
        AVG(qs.overall_score) as avg_score,
        COUNT(DISTINCT sd.id) as slop_count
      FROM pull_requests pr
      LEFT JOIN quality_scores qs ON pr.id = qs.pull_request_id
      LEFT JOIN slop_detections sd ON pr.id = sd.pull_request_id
      WHERE pr.repository_id = $1`,
      [repositoryId]
    );

    const metrics = metricsResult.rows[0];
    const avgScore = metrics.avg_score ? parseFloat(metrics.avg_score) : 0;
    const slopCount = parseInt(metrics.slop_count) || 0;

    let health = 'excellent';
    if (avgScore < 60 || slopCount > 5) health = 'poor';
    else if (avgScore < 70 || slopCount > 2) health = 'fair';
    else if (avgScore < 80) health = 'good';

    return {
      totalPRs: parseInt(metrics.total_prs) || 0,
      avgScore,
      slopCount,
      health,
    };
  }

  async recordScoreHistory(pullRequestId: string, score: any): Promise<void> {
    const prResult = await this.dbService.query(
      `SELECT repository_id FROM pull_requests WHERE id = $1`,
      [pullRequestId]
    );

    if (prResult.rows.length === 0) return;

    const repositoryId = prResult.rows[0].repository_id;

    // Get previous score
    const prevResult = await this.dbService.query(
      `SELECT overall_score FROM quality_scores 
       WHERE pull_request_id = $1 
       ORDER BY calculated_at DESC LIMIT 1 OFFSET 1`,
      [pullRequestId]
    );

    const previousScore = prevResult.rows[0]?.overall_score || null;
    const scoreChange = previousScore ? score.overallScore - previousScore : null;
    const trendDirection = scoreChange === null ? 'stable' : 
      scoreChange > 2 ? 'up' : scoreChange < -2 ? 'down' : 'stable';

    // Record in history
    await this.dbService.query(
      `INSERT INTO score_history 
       (pull_request_id, repository_id, overall_score, maintainability_score, 
        review_quality_score, consistency_score, test_coverage_score, trend_direction)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
      [
        pullRequestId,
        repositoryId,
        score.overallScore,
        score.maintainabilityScore,
        score.reviewQualityScore,
        score.consistencyScore,
        score.testCoverageScore,
        trendDirection,
      ]
    );

    // Update quality_scores with trend info
    await this.dbService.query(
      `UPDATE quality_scores 
       SET trend_direction = $1, previous_score = $2, score_change = $3
       WHERE pull_request_id = $4 
       ORDER BY calculated_at DESC LIMIT 1`,
      [trendDirection, previousScore, scoreChange, pullRequestId]
    );
  }

  async updateDeveloperMetrics(userId: string, repositoryId: string): Promise<void> {
    const metrics = await this.calculateDeveloperMetrics(userId, repositoryId);

    await this.dbService.query(
      `INSERT INTO developer_metrics 
       (user_id, repository_id, total_prs, avg_score, avg_review_quality, 
        avg_maintainability, total_reviews, slop_count, last_updated)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, NOW())
       ON CONFLICT (user_id, repository_id) 
       DO UPDATE SET 
         total_prs = $3, avg_score = $4, avg_review_quality = $5,
         avg_maintainability = $6, total_reviews = $7, slop_count = $8,
         last_updated = NOW()`,
      [
        userId,
        repositoryId,
        metrics.totalPRs,
        metrics.avgScore,
        metrics.avgReviewQuality,
        metrics.avgMaintainability,
        metrics.totalReviews,
        metrics.slopCount,
      ]
    );
  }

  async updateRepositoryMetrics(repositoryId: string): Promise<void> {
    const health = await this.calculateRepositoryHealth(repositoryId);
    const trends = await this.calculateRepositoryTrends(repositoryId);

    await this.dbService.query(
      `INSERT INTO repository_metrics 
       (repository_id, total_prs, avg_score, health_status, trend_direction, slop_count, last_updated)
       VALUES ($1, $2, $3, $4, $5, $6, NOW())
       ON CONFLICT (repository_id) 
       DO UPDATE SET 
         total_prs = $2, avg_score = $3, health_status = $4,
         trend_direction = $5, slop_count = $6, last_updated = NOW()`,
      [
        repositoryId,
        health.totalPRs,
        health.avgScore,
        health.health,
        trends.direction,
        health.slopCount,
      ]
    );
  }

  async recordTrendData(repositoryId: string, metricType: string, value: number): Promise<void> {
    const today = new Date().toISOString().split('T')[0];

    await this.dbService.query(
      `INSERT INTO trend_data (repository_id, metric_type, metric_value, recorded_date)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (repository_id, metric_type, recorded_date) 
       DO UPDATE SET metric_value = $3`,
      [repositoryId, metricType, value, today]
    );
  }

  async getRepositoryTrendData(repositoryId: string, days: number = 30): Promise<any[]> {
    const result = await this.dbService.query(
      `SELECT metric_type, metric_value, recorded_date 
       FROM trend_data 
       WHERE repository_id = $1 
       AND recorded_date >= CURRENT_DATE - INTERVAL '${days} days'
       ORDER BY recorded_date ASC`,
      [repositoryId]
    );

    return result.rows;
  }
}
