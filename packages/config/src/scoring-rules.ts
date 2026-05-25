// Scoring rules and weights

export const SCORING_WEIGHTS = {
  maintainability: 0.35,
  reviewQuality: 0.25,
  consistency: 0.2,
  testCoverage: 0.2,
};

export const MAINTAINABILITY_FACTORS = {
  codeComplexity: 0.3,
  fileSize: 0.2,
  duplicateLogic: 0.25,
  documentation: 0.15,
  architectureAlignment: 0.1,
};

export const REVIEW_QUALITY_FACTORS = {
  commentQuality: 0.4,
  timelinessOfReview: 0.2,
  thoroughness: 0.25,
  constructiveness: 0.15,
};

export const SLOP_DETECTION_RULES = {
  aiGeneratedCodeThreshold: 0.7,
  unsafeChangeThreshold: 0.6,
  duplicateLogicThreshold: 0.5,
  architectureDriftThreshold: 0.65,
  testCoverageMinimum: 0.7,
};

export const SCORE_RANGES = {
  excellent: { min: 85, max: 100 },
  good: { min: 70, max: 84 },
  acceptable: { min: 55, max: 69 },
  needsImprovement: { min: 40, max: 54 },
  poor: { min: 0, max: 39 },
};