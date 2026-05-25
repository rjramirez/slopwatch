import { DatabaseService } from './database.service';

export class SlopDetectionService {
  constructor(private dbService: DatabaseService) {}

  async analyzeForAIGenerated(pullRequestId: string, commits: any[]): Promise<number> {
    let aiScore = 0;

    // Heuristics for AI-generated code detection
    if (commits.length === 0) aiScore += 10;
    
    // Check for perfect commit messages (AI tendency)
    const perfectMessages = commits.filter(c => 
      c.message && c.message.length > 50 && !c.message.includes('fix') && !c.message.includes('WIP')
    ).length;
    
    if (perfectMessages / commits.length > 0.7) aiScore += 15;

    // Check for large changes in single commit (AI tendency)
    const largeCommits = commits.filter(c => 
      (c.additions || 0) + (c.deletions || 0) > 500
    ).length;
    
    if (largeCommits > 0) aiScore += 10;

    return Math.min(100, aiScore);
  }

  async detectUnsafePatterns(pullRequestId: string, prData: any): Promise<string[]> {
    const patterns: string[] = [];

    // Check for missing error handling
    if (prData.additions > 100 && prData.review_count === 0) {
      patterns.push('missing_error_handling');
    }

    // Check for large untested changes
    if (prData.additions > 500 && !prData.test_coverage) {
      patterns.push('untested_large_changes');
    }

    // Check for direct database access
    if (prData.description && prData.description.includes('SELECT') && prData.description.includes('DELETE')) {
      patterns.push('direct_db_access');
    }

    // Check for hardcoded values
    if (prData.description && /\b\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}\b/.test(prData.description)) {
      patterns.push('hardcoded_values');
    }

    return patterns;
  }

  async detectDuplicateLogic(pullRequestId: string, repositoryId: string): Promise<any[]> {
    // Query for similar code patterns in same repo
    const result = await this.dbService.query(
      `SELECT 
        pr1.id as pr1_id, pr2.id as pr2_id,
        pr1.title as pr1_title, pr2.title as pr2_title,
        COUNT(*) as similar_patterns
      FROM pull_requests pr1
      JOIN pull_requests pr2 ON pr1.repository_id = pr2.repository_id
      WHERE pr1.repository_id = $1
      AND pr1.id != pr2.id
      AND pr1.state = 'merged'
      AND pr2.state = 'merged'
      AND pr1.created_at > CURRENT_DATE - INTERVAL '90 days'
      AND pr2.created_at > CURRENT_DATE - INTERVAL '90 days'
      GROUP BY pr1.id, pr2.id, pr1.title, pr2.title
      HAVING COUNT(*) > 2
      LIMIT 5`,
      [repositoryId]
    );

    return result.rows.map(row => ({
      prId: row.pr1_id,
      similarPrId: row.pr2_id,
      similarPrTitle: row.pr2_title,
      similarPatterns: parseInt(row.similar_patterns),
    }));
  }

  async detectArchitectureDrift(pullRequestId: string, repositoryId: string): Promise<any[]> {
    // Check for changes to core architecture files
    const violations: any[] = [];

    const result = await this.dbService.query(
      `SELECT pr.id, pr.title, pr.description, pr.changed_files
      FROM pull_requests pr
      WHERE pr.repository_id = $1
      AND pr.id = $2`,
      [repositoryId, pullRequestId]
    );

    if (result.rows.length === 0) return violations;

    const pr = result.rows[0];

    // Check for changes to multiple core components
    const coreFiles = ['package.json', 'tsconfig.json', 'docker-compose.yml', 'kubernetes.yaml'];
    const coreChanges = coreFiles.filter(f => pr.description?.includes(f)).length;

    if (coreChanges > 2) {
      violations.push({
        type: 'multi_core_changes',
        severity: 'high',
        description: 'Multiple core architecture files modified in single PR',
        impact: 'May indicate architectural drift or inconsistent changes',
      });
    }

    // Check for large structural changes
    if (pr.changed_files > 50) {
      violations.push({
        type: 'large_structural_change',
        severity: 'medium',
        description: 'Large number of files changed',
        impact: 'Difficult to review and validate architectural consistency',
      });
    }

    return violations;
  }

  async recordAIAnalysis(pullRequestId: string, analysis: any): Promise<void> {
    const prResult = await this.dbService.query(
      `SELECT repository_id FROM pull_requests WHERE id = $1`,
      [pullRequestId]
    );

    if (prResult.rows.length === 0) return;

    const repositoryId = prResult.rows[0].repository_id;

    await this.dbService.query(
      `INSERT INTO ai_analysis 
       (pull_request_id, repository_id, ai_generated_probability, unsafe_patterns, 
        duplicate_logic_detected, architecture_drift_detected, analysis_details)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [
        pullRequestId,
        repositoryId,
        analysis.aiScore,
        analysis.unsafePatterns,
        analysis.hasDuplicateLogic,
        analysis.hasArchitectureDrift,
        JSON.stringify(analysis),
      ]
    );

    // Update pull_requests with analysis results
    await this.dbService.query(
      `UPDATE pull_requests 
       SET ai_generated_probability = $1, unsafe_patterns_count = $2,
           duplicate_logic_score = $3, architecture_drift_score = $4
       WHERE id = $5`,
      [
        analysis.aiScore,
        analysis.unsafePatterns.length,
        analysis.duplicateLogicScore,
        analysis.architectureDriftScore,
        pullRequestId,
      ]
    );
  }

  async recordSlopPatterns(pullRequestId: string, patterns: any[]): Promise<void> {
    for (const pattern of patterns) {
      await this.dbService.query(
        `INSERT INTO slop_patterns 
         (pull_request_id, pattern_type, severity, description, recommendation)
         VALUES ($1, $2, $3, $4, $5)`,
        [
          pullRequestId,
          pattern.type,
          pattern.severity,
          pattern.description,
          pattern.recommendation,
        ]
      );
    }
  }

  async recordMaintainabilityIssues(pullRequestId: string, repositoryId: string, issues: any[]): Promise<void> {
    for (const issue of issues) {
      await this.dbService.query(
        `INSERT INTO maintainability_issues 
         (pull_request_id, repository_id, issue_type, severity, file_path, description, suggestion)
         VALUES ($1, $2, $3, $4, $5, $6, $7)`,
        [
          pullRequestId,
          repositoryId,
          issue.type,
          issue.severity,
          issue.filePath,
          issue.description,
          issue.suggestion,
        ]
      );
    }
  }

  async recordArchitectureViolations(pullRequestId: string, repositoryId: string, violations: any[]): Promise<void> {
    for (const violation of violations) {
      await this.dbService.query(
        `INSERT INTO architecture_violations 
         (pull_request_id, repository_id, violation_type, severity, affected_components, description, impact)
         VALUES ($1, $2, $3, $4, $5, $6, $7)`,
        [
          pullRequestId,
          repositoryId,
          violation.type,
          violation.severity,
          violation.affectedComponents,
          violation.description,
          violation.impact,
        ]
      );
    }
  }

  async recordCodeDuplication(pullRequestId: string, repositoryId: string, duplications: any[]): Promise<void> {
    for (const dup of duplications) {
      await this.dbService.query(
        `INSERT INTO code_duplication 
         (pull_request_id, repository_id, file_path_1, file_path_2, similarity_score, lines_duplicated, description)
         VALUES ($1, $2, $3, $4, $5, $6, $7)`,
        [
          pullRequestId,
          repositoryId,
          dup.filePath1,
          dup.filePath2,
          dup.similarityScore,
          dup.linesDuplicated,
          dup.description,
        ]
      );
    }
  }

  async getSlopAnalysis(pullRequestId: string): Promise<any> {
    const aiResult = await this.dbService.query(
      `SELECT * FROM ai_analysis WHERE pull_request_id = $1 ORDER BY analyzed_at DESC LIMIT 1`,
      [pullRequestId]
    );

    const patternsResult = await this.dbService.query(
      `SELECT * FROM slop_patterns WHERE pull_request_id = $1`,
      [pullRequestId]
    );

    const issuesResult = await this.dbService.query(
      `SELECT * FROM maintainability_issues WHERE pull_request_id = $1`,
      [pullRequestId]
    );

    const violationsResult = await this.dbService.query(
      `SELECT * FROM architecture_violations WHERE pull_request_id = $1`,
      [pullRequestId]
    );

    const duplicationsResult = await this.dbService.query(
      `SELECT * FROM code_duplication WHERE pull_request_id = $1`,
      [pullRequestId]
    );

    return {
      aiAnalysis: aiResult.rows[0] || null,
      patterns: patternsResult.rows,
      issues: issuesResult.rows,
      violations: violationsResult.rows,
      duplications: duplicationsResult.rows,
    };
  }

  async getRepositorySlopSummary(repositoryId: string): Promise<any> {
    const result = await this.dbService.query(
      `SELECT 
        COUNT(DISTINCT aa.pull_request_id) as prs_with_ai_patterns,
        AVG(aa.ai_generated_probability) as avg_ai_score,
        COUNT(DISTINCT mi.pull_request_id) as prs_with_issues,
        COUNT(DISTINCT av.pull_request_id) as prs_with_violations,
        COUNT(DISTINCT cd.pull_request_id) as prs_with_duplication
      FROM repositories r
      LEFT JOIN ai_analysis aa ON r.id = aa.repository_id
      LEFT JOIN maintainability_issues mi ON r.id = mi.repository_id
      LEFT JOIN architecture_violations av ON r.id = av.repository_id
      LEFT JOIN code_duplication cd ON r.id = cd.repository_id
      WHERE r.id = $1`,
      [repositoryId]
    );

    const summary = result.rows[0];
    return {
      prsWithAIPatterns: parseInt(summary.prs_with_ai_patterns) || 0,
      avgAIScore: summary.avg_ai_score ? parseFloat(summary.avg_ai_score) : 0,
      prsWithIssues: parseInt(summary.prs_with_issues) || 0,
      prsWithViolations: parseInt(summary.prs_with_violations) || 0,
      prsWithDuplication: parseInt(summary.prs_with_duplication) || 0,
    };
  }
}
