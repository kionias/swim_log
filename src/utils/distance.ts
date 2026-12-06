import { WorkoutSet } from '../types/database';

/**
 * Format meters with commas and unit: 1750 -> "1,750m"
 */
export function formatDistance(meters: number): string {
  if (meters === undefined || meters === null || isNaN(meters)) return '0m';
  return `${meters.toLocaleString()}m`;
}

/**
 * Format meters into km with 1 or 2 decimals if large: 18500 -> "18.5km"
 */
export function formatKm(meters: number): string {
  if (!meters) return '0km';
  const km = meters / 1000;
  return `${km.toFixed(1)}km`;
}

/**
 * Format minutes into readable Korean string: 60 -> "60분", 90 -> "1시간 30분"
 */
export function formatDuration(minutes: number): string {
  if (!minutes) return '0분';
  if (minutes < 60) return `${minutes}분`;
  const hrs = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return mins > 0 ? `${hrs}시간 ${mins}분` : `${hrs}시간`;
}

/**
 * Calculate total distance by summing all workout sets
 */
export function calculateTotalDistance(sets: Pick<WorkoutSet, 'distance'>[]): number {
  return sets.reduce((sum, set) => sum + (Number(set.distance) || 0), 0);
}

/**
 * Determine stroke type from workout set description
 */
export function getStrokeTypeFromDescription(description: string): string {
  if (!description) return 'freestyle';
  const descLower = description.toLowerCase();
  const strokeMap: Record<string, string> = {
    '자유형': 'freestyle',
    '영형': 'freestyle',
    '배영': 'backstroke',
    '평영': 'breaststroke',
    '접영': 'butterfly',
    'im': 'im',
    '잠영': 'underwater',
  };
  for (const [key, value] of Object.entries(strokeMap)) {
    if (descLower.includes(key)) return value;
  }
  return 'freestyle';
}

/** Get stroke label for display */
export const STROKE_LABELS: Record<string, string> = {
  freestyle: '자유형',
  backstroke: '배영',
  breaststroke: '평영',
  butterfly: '접영',
  im: 'IM',
  underwater: '잠영',
};

/** Get stroke color for display */
export const STROKE_COLORS: Record<string, string> = {
  freestyle: '#0e7490',
  backstroke: '#06b6d4',
  breaststroke: '#f6e05e',
  butterfly: '#f687b3',
  im: '#8b5cf6',
  underwater: '#64748b',
};

