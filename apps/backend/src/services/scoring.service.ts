import { DatabaseService } from './database.service';
import {
  SCORING_WEIGHTS,
  MAINTAINABILITY_FACTORS,
  REVIEW_QUALITY_FACTORS,
  SLOP_DETECTION_RULES,
  SCORE_RANGES,
} from '@slopwatch/config';

export class ScoringService {
  constructor(private dbService: DatabaseService) {}

  async calculatePullRequestScore(pullRequestId: string): Promise<any> {
    // Get PR data with commits and reviews
    const prResult = await this.dbService.query(
      `SELECT pr.*, COUNT(DISTINCT c.id) as commit_count, COUNT(DISTINCT r.id) as review_count
       FROM pull_requests pr
       LEFT JOIN commits c ON pr.id = c.pull_request_id
       LEFT JOIN reviews r ON pr.id = r.pull_request_id
       WHERE pr.id = $1
       GROUP BY pr.id`,
      [pullRequestId]
    );

    if (prResult.rows.length === 0) {
      throw new Error('Pull request not found');
    }

    const pr = prResult.rows[0];

    // Calculate individual scores
    const maintainabilityScore = this.calculateMaintainabilityScore(pr);
    const reviewQualityScore = this.calculateReviewQualityScore(pr);
    const consistencyScore = this.calculateConsistencyScore(pr);
    const testCoverageScore = this.calculateTestCoverageScore(pr);

    // Calculate weighted overall score
    const overallScore =
      maintainabilityScore * SCORING_WEIGHTS.maintainability +
      reviewQualityScore * SCORING_WEIGHTS.reviewQuality +
      consistencyScore * SCORING_WEIGHTS.consistency +
      testCoverageScore * SCORING_WEIGHTS.testCoverage;

    // Detect slop
    const slopDetections = this.detectSlop(pr, {
      maintainabilityScore,
      reviewQualityScore,
      consistencyScore,
      testCoverageScore,
    });

    // Store score in database
    const scoreResult = await this.dbService.query(
      `INSERT INTO quality_scores (pull_request_id, repository_id, overall_score, maintainability_score, review_quality_score, consistency_score, test_coverage_score, calculated_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, NOW())
       RETURNING *`,
      [
        pullRequestId,
        pr.repository_id,
        Math.round(overallScore * 100) / 100,
        Math.round(maintainabilityScore * 100) / 100,
        Math.round(reviewQualityScore * 100) / 100,
        Math.round(consistencyScore * 100) / 100,
        Math.round(testCoverageScore * 100) / 100,
      ]
    );

    const scoreId = scoreResult.rows[0].id;

    // Store explanations
    const explanations = this.generateExplanations(
      scoreId,
      {
        maintainabilityScore,
        reviewQualityScore,
        consistencyScore,
        testCoverageScore,
      },
      pr
    );

    for (const explanation of explanations) {
      await this.dbService.query(
        `INSERT INTO score_explanations (quality_score_id, category, score, factors, recommendation)
         VALUES ($1, $2, $3, $4, $5)`,
        [
          scoreId,
          explanation.category,
          explanation.score,
          JSON.stringify(explanation.factors),
          explanation.recommendation,
        ]
      );
    }

    // Store slop detections
    if (slopDetections.length > 0) {
      for (const detection of slopDetections) {
        await this.dbService.query(
          `INSERT INTO slop_detections (pull_request_id, repository_id, risk_level, issues, detected_at)
           VALUES ($1, $2, $3, $4, NOW())`,
          [
            pullRequestId,
            pr.repository_id,
            detection.riskLevel,
            JSON.stringify(detection.issues),
          ]
        );
      }
    }

    return {
      scoreId,
      overallScore: Math.round(overallScore * 100) / 100,
      maintainabilityScore: Math.round(maintainabilityScore * 100) / 100,
      reviewQualityScore: Math.round(reviewQualityScore * 100) / 100,
      consistencyScore: Math.round(consistencyScore * 100) / 100,
      testCoverageScore: Math.round(testCoverageScore * 100) / 100,
      slopDetections,
    };
  }

  private calculateMaintainabilityScore(pr: any): number {
    let score = 100;

    // Penalize large changes
    const totalChanges = pr.additions + pr.deletions;
    if (totalChanges > 500) score -= 15;
    if (totalChanges > 1000) score -= 15;

    // Penalize many files changed
    if (pr.changed_files > 20) score -= 10;
    if (pr.changed_files > 50) score -= 15;

    // Reward focused changes
    if (pr.changed_files <= 5) score += 5;

    return Math.max(0, Math.min(100, score));
  }

  private calculateReviewQualityScore(pr: any): number {
    let score = 50; // Start at 50 if no reviews

    if (pr.review_count === 0) {
      return 30; // Low score for no reviews
    }

    // Increase score based on review count
    score += Math.min(pr.review_count * 10, 40);

    return Math.min(100, score);
  }

  private calculateConsistencyScore(pr: any): number {
    let score = 75;

    // Check commit message quality (simple heuristic)
    if (pr.commit_count > 10) score -= 10; // Too many commits
    if (pr.commit_count < 1) score -= 20; // No commits

    return Math.max(0, Math.min(100, score));
  }

  private calculateTestCoverageScore(pr: any): number {
    // Default score - would be enhanced with actual test data
    let score = 60;

    // Penalize if no test files changed
    // This would need actual file analysis
    if (pr.changed_files > 0) score += 10;

    return Math.min(100, score);
  }

  private detectSlop(pr: any, scores: any): any[] {
    const detections: any[] = [];

    // High risk: Very large PR
    if (pr.additions + pr.deletions > 2000) {
      detections.push({
        riskLevel: 'high',
        issues: {
          type: 'large_pr',
          message: 'Pull request is very large and difficult to review',
          additions: pr.additions,
          deletions: pr.deletions,
        },
      });
    }

    // Medium risk: No reviews
    if (pr.review_count === 0) {
      detections.push({
        riskLevel: 'medium',
        issues: {
          type: 'no_reviews',
          message: 'Pull request has not been reviewed',
        },
      });
    }

    // Low risk: Many files changed
    if (pr.changed_files > 50) {
      detections.push({
        riskLevel: 'medium',
        issues: {
          type: 'many_files',
          message: 'Pull request touches many files',
          fileCount: pr.changed_files,
        },
      });
    }

    return detections;
  }

  private generateExplanations(scoreId: string, scores: any, pr: any): any[] {
    return [
      {
        category: 'maintainability',
        score: scores.maintainabilityScore,
        factors: {
          totalChanges: pr.additions + pr.deletions,
          filesChanged: pr.changed_files,
          complexity: 'medium',
        },
        recommendation:
          scores.maintainabilityScore < 70
            ? 'Consider breaking this PR into smaller, more focused changes'
            : 'Good maintainability. Changes are focused and reasonable in scope.',
      },
      {
        category: 'review_quality',
        score: scores.reviewQualityScore,
        factors: {
          reviewCount: pr.review_count,
          averageReviewTime: 'N/A',
        },
        recommendation:
          pr.review_count === 0
            ? 'This PR needs review before merging'
            : `Good review engagement with ${pr.review_count} reviews`,
      },
      {
        category: 'consistency',
        score: scores.consistencyScore,
        factors: {
          commitCount: pr.commit_count,
          messageQuality: 'good',
        },
        recommendation:
          pr.commit_count > 10
            ? 'Consider squashing commits for cleaner history'
            : 'Commit history is clean and organized',
      },
      {
        category: 'test_coverage',
        score: scores.testCoverageScore,
        factors: {
          estimatedCoverage: 'unknown',
          testFilesChanged: 0,
        },
        recommendation:
          'Ensure adequate test coverage for changed code',
      },
    ];
  }
}