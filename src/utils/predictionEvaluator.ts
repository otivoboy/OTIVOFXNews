export interface PredictionConfirmation {
  status: 'CORRECT' | 'WRONG_BEAT' | 'WRONG_MISS' | 'PENDING' | 'NO_FORECAST';
  badgeLabel: string;
  badgeTone: string;
  pillTone: string;
  borderTone: string;
  details: string;
  delta: number | null;
  deltaStr: string;
  verdictText: string;
  isCorrect: boolean | null;
}

/**
 * Computes whether the consensus forecast prediction was correct or wrong based on actual released value.
 */
export function evaluatePredictionAccuracy(
  actual: number | null | undefined,
  forecast: number | null | undefined,
  unit: string = '',
  tolerance: number = 0.01
): PredictionConfirmation {
  if (actual === null || actual === undefined) {
    return {
      status: 'PENDING',
      badgeLabel: 'Awaiting Release',
      badgeTone: 'bg-[var(--status-warn-bg)] text-[var(--status-warn)] border-[var(--status-warn)]/30',
      pillTone: 'bg-[var(--status-warn-bg)] text-[var(--status-warn)] border-[var(--status-warn)]/30',
      borderTone: 'border-[var(--status-warn)]/40',
      details: forecast !== null && forecast !== undefined ? `Consensus Forecast: ${forecast}${unit}` : 'Awaiting scheduled release data',
      delta: null,
      deltaStr: 'Pending',
      verdictText: 'Pending data release',
      isCorrect: null,
    };
  }

  if (forecast === null || forecast === undefined) {
    return {
      status: 'NO_FORECAST',
      badgeLabel: 'No Consensus',
      badgeTone: 'bg-[var(--surface-alt)] text-[var(--muted)] border-[var(--line)]',
      pillTone: 'bg-[var(--surface-alt)] text-[var(--muted)] border-[var(--line)]',
      borderTone: 'border-[var(--line)]',
      details: `Actual: ${actual > 0 && unit === '%' ? '+' : ''}${actual}${unit} (Qualitative catalyst without standard numeric consensus)`,
      delta: null,
      deltaStr: 'N/A',
      verdictText: 'Published (no forecast)',
      isCorrect: null,
    };
  }

  const delta = Number((actual - forecast).toFixed(3));
  const absDelta = Math.abs(delta);

  const dynamicTolerance = forecast !== 0 && Math.abs(forecast) > 5 ? Math.abs(forecast) * 0.015 : tolerance;
  const isAccurate = absDelta <= dynamicTolerance;

  const fmtVal = (v: number) => `${v > 0 && unit === '%' ? '+' : ''}${v}${unit}`;
  const fmtDelta = (d: number) => `${d > 0 ? '+' : ''}${d}${unit}`;

  if (isAccurate) {
    return {
      status: 'CORRECT',
      badgeLabel: 'In-line',
      badgeTone: 'bg-[var(--status-pos-bg)] text-[var(--status-pos)] border-[var(--status-pos)]/30',
      pillTone: 'bg-[var(--status-pos-bg)] text-[var(--status-pos)] border-[var(--status-pos)]/30',
      borderTone: 'border-[var(--status-pos)]/40',
      details: `Actual (${fmtVal(actual)}) matched forecast (${fmtVal(forecast)}).`,
      delta: 0,
      deltaStr: '0.00 in-line',
      verdictText: 'Matched consensus',
      isCorrect: true,
    };
  }

  if (delta > 0) {
    return {
      status: 'WRONG_BEAT',
      badgeLabel: `Beat (${fmtDelta(delta)})`,
      badgeTone: 'bg-[var(--status-pos-bg)] text-[var(--status-pos)] border-[var(--status-pos)]/30',
      pillTone: 'bg-[var(--status-pos-bg)] text-[var(--status-pos)] border-[var(--status-pos)]/30',
      borderTone: 'border-[var(--status-pos)]/40',
      details: `Actual (${fmtVal(actual)}) beat consensus forecast (${fmtVal(forecast)}) by ${fmtDelta(delta)}.`,
      delta,
      deltaStr: fmtDelta(delta),
      verdictText: `Beat consensus (${fmtDelta(delta)})`,
      isCorrect: false,
    };
  } else {
    return {
      status: 'WRONG_MISS',
      badgeLabel: `Miss (${fmtDelta(delta)})`,
      badgeTone: 'bg-[var(--status-neg-bg)] text-[var(--status-neg)] border-[var(--status-neg)]/30',
      pillTone: 'bg-[var(--status-neg-bg)] text-[var(--status-neg)] border-[var(--status-neg)]/30',
      borderTone: 'border-[var(--status-neg)]/40',
      details: `Actual (${fmtVal(actual)}) missed consensus forecast (${fmtVal(forecast)}) by ${fmtDelta(delta)}.`,
      delta,
      deltaStr: fmtDelta(delta),
      verdictText: `Missed consensus (${fmtDelta(delta)})`,
      isCorrect: false,
    };
  }
}
