import type {
  Sequence,
  SequenceQualityReport,
  QualityCheckResult,
  InvalidChar,
  LowComplexityRegion
} from '../types';

const VALID_BASES = ['A', 'C', 'G', 'T'];

export function detectInvalidChars(seq: string): InvalidChar[] {
  const invalid: InvalidChar[] = [];
  const upperSeq = seq.toUpperCase();
  for (let i = 0; i < upperSeq.length; i++) {
    const char = upperSeq[i];
    if (!VALID_BASES.includes(char) && char !== '-') {
      invalid.push({ char, position: i });
    }
  }
  return invalid;
}

export function calculateGC(seq: string): number {
  if (seq.length === 0) return 0;
  const upperSeq = seq.toUpperCase();
  let gcCount = 0;
  for (const base of upperSeq) {
    if (base === 'G' || base === 'C') gcCount++;
  }
  return Math.round((gcCount / seq.length) * 10000) / 100;
}

export function detectLowComplexityRegions(
  seq: string,
  windowSize = 20,
  threshold = 0.6
): LowComplexityRegion[] {
  const regions: LowComplexityRegion[] = [];
  const upperSeq = seq.toUpperCase();
  const n = upperSeq.length;

  if (n < windowSize) return regions;

  let i = 0;
  while (i <= n - windowSize) {
    const window = upperSeq.substring(i, i + windowSize);
    const baseCounts: Record<string, number> = { A: 0, C: 0, G: 0, T: 0 };

    for (const base of window) {
      if (baseCounts.hasOwnProperty(base)) {
        baseCounts[base]++;
      }
    }

    const maxCount = Math.max(...Object.values(baseCounts));
    const dominanceRatio = maxCount / windowSize;

    if (dominanceRatio >= threshold) {
      const dominantBase = Object.keys(baseCounts).find(
        k => baseCounts[k] === maxCount
      ) || 'A';

      let end = i + windowSize;
      while (end < n) {
        const nextBase = upperSeq[end];
        const extendedWindow = upperSeq.substring(i, end + 1);
        const extCounts: Record<string, number> = { A: 0, C: 0, G: 0, T: 0 };
        for (const b of extendedWindow) {
          if (extCounts.hasOwnProperty(b)) extCounts[b]++;
        }
        const extMax = Math.max(...Object.values(extCounts));
        const extRatio = extMax / extendedWindow.length;
        if (extRatio >= threshold * 0.9) {
          end++;
        } else {
          break;
        }
      }

      const regionWindow = upperSeq.substring(i, end);
      const regionCounts: Record<string, number> = { A: 0, C: 0, G: 0, T: 0 };
      for (const b of regionWindow) {
        if (regionCounts.hasOwnProperty(b)) regionCounts[b]++;
      }
      const regionMax = Math.max(...Object.values(regionCounts));
      const complexity = 1 - regionMax / regionWindow.length;

      regions.push({
        start: i,
        end: end - 1,
        pattern: dominantBase.repeat(5) + '...',
        complexity: Math.round(complexity * 10000) / 100
      });

      i = end;
    } else {
      i++;
    }
  }

  return mergeOverlappingRegions(regions);
}

function mergeOverlappingRegions(regions: LowComplexityRegion[]): LowComplexityRegion[] {
  if (regions.length <= 1) return regions;

  const sorted = [...regions].sort((a, b) => a.start - b.start);
  const merged: LowComplexityRegion[] = [sorted[0]];

  for (let i = 1; i < sorted.length; i++) {
    const last = merged[merged.length - 1];
    const current = sorted[i];

    if (current.start <= last.end + 5) {
      last.end = Math.max(last.end, current.end);
      last.complexity = Math.min(last.complexity, current.complexity);
    } else {
      merged.push(current);
    }
  }

  return merged;
}

export function analyzeSingleSequence(seq: Sequence): SequenceQualityReport {
  const invalidChars = detectInvalidChars(seq.data);
  const lowComplexityRegions = detectLowComplexityRegions(seq.data);
  const gcContent = calculateGC(seq.data);

  const warnings: string[] = [];
  let hasErrors = false;

  if (invalidChars.length > 0) {
    warnings.push(`发现 ${invalidChars.length} 个无效碱基字符`);
    hasErrors = true;
  }

  if (lowComplexityRegions.length > 0) {
    warnings.push(`发现 ${lowComplexityRegions.length} 个低复杂度区域`);
  }

  if (seq.data.length < 50) {
    warnings.push('序列长度较短（<50bp），可能影响分析准确性');
  }

  if (gcContent < 20 || gcContent > 80) {
    warnings.push(`GC 含量异常 (${gcContent}%)`);
  }

  return {
    seqId: seq.id,
    seqName: seq.name,
    length: seq.data.length,
    gcContent,
    invalidChars,
    lowComplexityRegions,
    warnings,
    hasErrors
  };
}

export function runQualityCheck(sequences: Sequence[]): QualityCheckResult {
  const reports = sequences.map(seq => analyzeSingleSequence(seq));

  const totalInvalidChars = reports.reduce((sum, r) => sum + r.invalidChars.length, 0);
  const totalLowComplexityRegions = reports.reduce((sum, r) => sum + r.lowComplexityRegions.length, 0);

  const lengths = sequences.map(s => s.data.length);
  const avgLength = lengths.length > 0
    ? Math.round(lengths.reduce((a, b) => a + b, 0) / lengths.length)
    : 0;

  const lengthDeviation = lengths.length > 1
    ? Math.round(Math.sqrt(
        lengths.reduce((sum, len) => sum + Math.pow(len - avgLength, 2), 0) / lengths.length
      ))
    : 0;

  const lengthOutliers: string[] = [];
  if (lengths.length > 1 && avgLength > 0) {
    const threshold = avgLength * 0.5;
    reports.forEach(r => {
      if (Math.abs(r.length - avgLength) > threshold) {
        lengthOutliers.push(r.seqName);
      }
    });
  }

  let overallStatus: 'pass' | 'warning' | 'error' = 'pass';
  if (totalInvalidChars > 0) {
    overallStatus = 'error';
  } else if (totalLowComplexityRegions > 0 || lengthOutliers.length > 0) {
    overallStatus = 'warning';
  }

  return {
    reports,
    overallStatus,
    totalInvalidChars,
    totalLowComplexityRegions,
    avgLength,
    lengthDeviation,
    lengthOutliers
  };
}
