import { MetricUnit } from '../types/domain';

export function mmToUnit(mm: number, unit: MetricUnit): number {
  if (!Number.isFinite(mm)) return 0;
  if (unit === 'cm') return Number((mm / 10).toFixed(3));
  if (unit === 'm') return Number((mm / 1000).toFixed(4));
  return Number(mm.toFixed(2));
}

export function unitToMm(value: number, unit: MetricUnit): number {
  if (!Number.isFinite(value)) return 0;
  if (unit === 'cm') return Number((value * 10).toFixed(2));
  if (unit === 'm') return Number((value * 1000).toFixed(2));
  return Number(value.toFixed(2));
}

export function cmToUnit(cm: number, unit: MetricUnit): number {
  return mmToUnit(cm * 10, unit);
}

export function unitToCm(value: number, unit: MetricUnit): number {
  return Number((unitToMm(value, unit) / 10).toFixed(3));
}

export function formatMetricValue(mm: number, unit: MetricUnit): string {
  const val = mmToUnit(mm, unit);
  return `${val} ${unit}`;
}

export function formatMetricPair(widthMm: number, heightMm: number, unit: MetricUnit): string {
  return `${mmToUnit(widthMm, unit)}×${mmToUnit(heightMm, unit)} ${unit}`;
}

export function getMetricStep(unit: MetricUnit, fine = false): number {
  if (unit === 'm') return fine ? 0.005 : 0.01;
  if (unit === 'cm') return fine ? 0.05 : 0.1;
  return fine ? 0.5 : 1;
}
