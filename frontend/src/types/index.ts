export interface Sequence {
  id: string;
  name: string;
  data: string;  // ACGT nucleotides
  length: number;
}

export interface AlignmentResult {
  seq1: string;
  seq2: string;
  aligned1: string;  // with gaps '-'
  aligned2: string;
  score: number;
  identity: number;  // percentage
  gaps: number;
  algorithm: string;
}

export interface PhyloNode {
  name: string;
  branchLength: number;
  children: PhyloNode[];
  x?: number;
  y?: number;
}

export interface GCContent {
  window: number;
  position: number;
  gc: number;
}

export interface InvalidChar {
  char: string;
  position: number;
}

export interface LowComplexityRegion {
  start: number;
  end: number;
  pattern: string;
  complexity: number;
}

export interface SequenceQualityReport {
  seqId: string;
  seqName: string;
  length: number;
  gcContent: number;
  invalidChars: InvalidChar[];
  lowComplexityRegions: LowComplexityRegion[];
  warnings: string[];
  hasErrors: boolean;
}

export interface QualityCheckResult {
  reports: SequenceQualityReport[];
  overallStatus: 'pass' | 'warning' | 'error';
  totalInvalidChars: number;
  totalLowComplexityRegions: number;
  avgLength: number;
  lengthDeviation: number;
  lengthOutliers: string[];
}
