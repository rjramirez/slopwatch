// Scoring and quality-related types

export interface QualityScore {
  id: string;
  pullRequestId: number;
  repositoryId: number;
  overallScore: number; // 0-100
  maintainabilityScore: number;
  reviewQualityScore: number;
  consistencyScore: number;
  testCoverageScore: number;
  explanations: ScoreExplanation[];
  calculatedAt: Date;
}

export interface ScoreExplanation {
  category: string;
  score: number;
  factors: ScoreFactor[];
  recommendation: string;
}

export interface ScoreFactor {
  name: string;
  weight: number;
  value: number;
  impact: 'positive' | 'negative' | 'neutral';
}

export interface SlopDetection {
  id: string;
  pullRequestId: number;
  repositoryId: number;
  riskLevel: 'low' | 'medium' | 'high' | 'critical';
  issues: SlopIssue[];
  detectedAt: Date;
}

export interface SlopIssue {
  type: 'ai_generated' | 'unsafe_changes' | 'duplicate_logic' | 'architecture_drift' | 'low_test_coverage';
  severity: 'low' | 'medium' | 'high';
  description: string;
  location?: string;
  suggestion: string;
}

export interface TrendData {
  date: Date;
  averageScore: number;
  medianScore: number;
  minScore: number;
  maxScore: number;
  pullRequestCount: number;
}