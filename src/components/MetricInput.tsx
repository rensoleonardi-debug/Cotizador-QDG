import React, { useEffect, useState } from 'react';
import { MetricUnit } from '../types/domain';
import { cmToUnit, getMetricStep, mmToUnit, unitToCm, unitToMm } from '../engines/metricUnits';

interface MetricInputProps {
  canonicalValue: number;
  canonicalBase?: 'mm' | 'cm';
  unit: MetricUnit;
  minCanonical?: number;
  fineStep?: boolean;
  ariaLabel: string;
  className?: string;
  onChangeCanonical: (nextCanonical: number) => void;
}

export const MetricInput: React.FC<MetricInputProps> = ({
  canonicalValue,
  canonicalBase = 'mm',
  unit,
  minCanonical = 0,
  fineStep = false,
  ariaLabel,
  className = 'fluent-input w-full px-2 py-1.5 font-mono text-xs tabular-nums',
  onChangeCanonical,
}) => {
  const toDisplay = (val: number) =>
    canonicalBase === 'cm' ? cmToUnit(val, unit) : mmToUnit(val, unit);
  const toCanonical = (val: number) =>
    canonicalBase === 'cm' ? unitToCm(val, unit) : unitToMm(val, unit);

  const [focused, setFocused] = useState(false);
  const [draft, setDraft] = useState(() => String(toDisplay(canonicalValue)));

  useEffect(() => {
    if (!focused) {
      setDraft(String(toDisplay(canonicalValue)));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [canonicalValue, unit, canonicalBase, focused]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value;
    setDraft(raw);
    if (raw.trim() === '' || raw === '-' || raw.endsWith('.')) {
      if (raw.trim() === '') {
        onChangeCanonical(Math.max(minCanonical, 0));
      }
      return;
    }
    const parsed = Number(raw);
    if (Number.isFinite(parsed)) {
      const nextCanonical = Math.max(minCanonical, toCanonical(parsed));
      onChangeCanonical(nextCanonical);
    }
  };

  const handleBlur = () => {
    setFocused(false);
    const parsed = Number(draft);
    const nextCanonical = Number.isFinite(parsed)
      ? Math.max(minCanonical, toCanonical(parsed))
      : Math.max(minCanonical, 0);
    onChangeCanonical(nextCanonical);
    setDraft(String(toDisplay(nextCanonical)));
  };

  return (
    <input
      type="number"
      min={toDisplay(minCanonical)}
      step={getMetricStep(unit, fineStep)}
      aria-label={ariaLabel}
      value={draft}
      onFocus={() => setFocused(true)}
      onChange={handleChange}
      onBlur={handleBlur}
      className={className}
    />
  );
};
