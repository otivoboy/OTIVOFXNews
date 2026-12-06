import React from 'react';
import { Loader2, CheckCircle2, TrendingUp, TrendingDown, AlertTriangle } from 'lucide-react';
import { EconomicEvent, EngineEvaluationResult } from '../types';
import { useUserTimeZone } from '../context/TimeZoneContext';
import { ForexFactoryIcon } from './ForexFactoryIcon';
import { LiveRunningNewsFeed } from './LiveRunningNewsFeed';
import { evaluatePredictionAccuracy } from '../utils/predictionEvaluator';

interface EventDetailsProps {
  event: EconomicEvent;
  evaluationResult: EngineEvaluationResult;
  onUpdateParams?: (newMetrics: Record<string, any>) => void;
  onRequestAiSynthesis: () => void;
  isAiLoading: boolean;
  recentlyReleasedId?: string | null;
}

export const EventDetails: React.FC<EventDetailsProps> = ({
  event,
  onRequestAiSynthesis,
  isAiLoading,
  recentlyReleasedId,
}) => {
  const { formatEventTime, geoTimeInfo } = useUserTimeZone();

  const isPast = event.status === 'RELEASED' || (event.actual !== null && event.actual !== undefined);
  const isUpcoming = !isPast;
  const actualVal = event.actual ?? null;
  const forecastVal = event.forecast ?? null;
  const prediction = evaluatePredictionAccuracy(actualVal, forecastVal, event.unit);
  const isJustReleased = recentlyReleasedId === event.id;

  const dynamicExpectedRange = React.useMemo(() => {
    if (forecastVal === null) return 'Baseline range';
    const variance = event.unit === '%' ? 0.1 : 15;
    const lower = Number((forecastVal - variance).toFixed(1));
    const upper = Number((forecastVal + variance).toFixed(1));
    const u = event.unit || '';
    return `${lower > 0 && u === '%' ? '+' : ''}${lower}${u} to ${upper > 0 && u === '%' ? '+' : ''}${upper}${u}`;
  }, [forecastVal, event.unit]);

  return (
    <div className="bg-[var(--surface)] border border-[var(--line)] rounded-[6px] p-4 space-y-4">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-[var(--line)]">
        <div className="space-y-2">
          <div className="flex items-center gap-2 flex-wrap text-[12px] text-[var(--muted)] tabular-nums">
            <ForexFactoryIcon
              impact={event.importance === 'MEDIUM' ? 'MEDIUM' : event.importance === 'LOW' ? 'LOW' : 'HIGH'}
              className="w-3.5 h-3.5"
            />
            <span className="font-semibold text-[var(--ink)]">{event.currency}</span>
            <span>·</span>
            <span>{event.country}</span>
            {event.period && (
              <>
                <span>·</span>
                <span>{event.period}</span>
              </>
            )}
            <span>·</span>
            <span>
              {formatEventTime(event.timestamp, true)} ({geoTimeInfo.gmtOffset})
            </span>
            <span>·</span>
            <span
              className={`font-medium ${
                isPast ? 'text-[var(--ink)]' : 'text-[var(--status-warn)]'
              }`}
            >
              {isPast ? prediction.badgeLabel : 'Upcoming'}
            </span>
          </div>

          <h2 className="text-[20px] font-semibold text-[var(--ink)] leading-tight">
            {event.title}
          </h2>

          {event.description && (
            <p className="text-[13px] text-[var(--muted)] max-w-[70ch] leading-normal">
              {event.description}
            </p>
          )}
        </div>

        <button
          onClick={onRequestAiSynthesis}
          disabled={isAiLoading}
          className="flex items-center gap-2 text-[13px] px-3 py-2 rounded-[6px] bg-[var(--accent-solid)] hover:bg-[var(--accent-hover)] text-white font-medium transition-colors duration-150 disabled:opacity-60 cursor-pointer flex-shrink-0"
        >
          {isAiLoading && <Loader2 className="w-4 h-4 animate-spin" />}
          <span>{isAiLoading ? 'Analyzing' : 'Analyze release'}</span>
        </button>
      </div>

      {/* Key Figures Strip (hairline-divided, not 4 nested cards) */}
      <div className="grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[var(--line)] border border-[var(--line)] rounded-[6px] bg-[var(--paper)]">
        <div className="p-3">
          <div className="flex items-center justify-between">
            <span className="text-[12px] text-[var(--muted)]">Actual</span>
            {isJustReleased && (
              <span className="text-[12px] font-medium text-[var(--status-pos)]">Just released</span>
            )}
          </div>
          <div
            className={`text-[20px] font-semibold tabular-nums mt-1 leading-tight ${
              actualVal !== null && forecastVal !== null
                ? actualVal > forecastVal
                  ? 'text-[var(--status-pos)]'
                  : actualVal < forecastVal
                  ? 'text-[var(--status-neg)]'
                  : 'text-[var(--ink)]'
                : 'text-[var(--ink)]'
            }`}
          >
            {actualVal !== null
              ? `${actualVal}${event.unit || ''}`
              : isUpcoming
              ? 'Pending'
              : '--'}
          </div>
        </div>

        <div className="p-3">
          <span className="text-[12px] text-[var(--muted)] block">Consensus</span>
          <div className="text-[20px] font-semibold text-[var(--ink)] tabular-nums mt-1 leading-tight">
            {forecastVal !== null ? `${forecastVal}${event.unit || ''}` : '--'}
          </div>
        </div>

        <div className="p-3">
          <span className="text-[12px] text-[var(--muted)] block">
            {isPast ? 'Surprise' : 'Expected range'}
          </span>
          <div
            className={`text-[14px] font-semibold tabular-nums mt-2 leading-tight ${
              isPast && prediction.delta !== null
                ? prediction.isCorrect === true
                  ? 'text-[var(--status-pos)]'
                  : prediction.delta > 0
                  ? 'text-[var(--ink)]'
                  : 'text-[var(--status-neg)]'
                : 'text-[var(--ink)]'
            }`}
          >
            {isPast && prediction.deltaStr ? prediction.deltaStr : dynamicExpectedRange}
          </div>
        </div>

        <div className="p-3">
          <span className="text-[12px] text-[var(--muted)] block">Prior</span>
          <div className="text-[20px] font-semibold text-[var(--muted)] tabular-nums mt-1 leading-tight">
            {event.previous !== null &&
            event.previous !== undefined &&
            (event.previous as any) !== '--'
              ? `${event.previous}${event.unit || ''}`
              : '--'}
          </div>
        </div>
      </div>

      {/* Post-Release Confirmation Note */}
      {isPast && prediction.status !== 'PENDING' && (
        <div className="p-3 rounded-[6px] border border-[var(--line)] bg-[var(--paper)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-2">
            {prediction.isCorrect === true ? (
              <CheckCircle2 className="w-4 h-4 text-[var(--status-pos)] flex-shrink-0 mt-0.5" />
            ) : prediction.isCorrect === false && prediction.delta && prediction.delta > 0 ? (
              <TrendingUp className="w-4 h-4 text-[var(--status-pos)] flex-shrink-0 mt-0.5" />
            ) : prediction.isCorrect === false ? (
              <TrendingDown className="w-4 h-4 text-[var(--status-neg)] flex-shrink-0 mt-0.5" />
            ) : (
              <AlertTriangle className="w-4 h-4 text-[var(--muted)] flex-shrink-0 mt-0.5" />
            )}
            <div>
              <div className="text-[13px] font-semibold text-[var(--ink)]">{prediction.verdictText}</div>
              <p className="text-[13px] text-[var(--muted)] max-w-[70ch] leading-normal">
                {prediction.details}
              </p>
            </div>
          </div>

          <div className="text-[12px] text-[var(--muted)] tabular-nums flex-shrink-0">
            Actual {actualVal !== null ? `${actualVal}${event.unit || ''}` : '--'} vs forecast{' '}
            {forecastVal !== null ? `${forecastVal}${event.unit || ''}` : '--'}
          </div>
        </div>
      )}

      {/* Live Wire */}
      <div className="pt-2 border-t border-[var(--line)]">
        <LiveRunningNewsFeed event={event} />
      </div>
    </div>
  );
};
