import React, { useState } from 'react';
import { MathematicalExpectation } from '../types';

interface EconometricExpectationCardProps {
  mathExp: MathematicalExpectation;
  forecastVal: number | null;
}

export const EconometricExpectationCard: React.FC<EconometricExpectationCardProps> = ({
  mathExp,
  forecastVal,
}) => {
  const [showFactorMath, setShowFactorMath] = useState(true);

  if (!mathExp) {
    return null;
  }

  const {
    calculatedModelValue,
    consensusValue,
    unit = '%',
    statisticalZScore = 0,
    netExpectedSurpriseDelta = 0,
    skewMagnitude = 'BALANCED',
    confidenceInterval = [0, 0],
    dispersionStdDev = 0.05,
    probabilities = { upsideBeatPercent: 33.3, inLineBaselinePercent: 33.4, downsideMissPercent: 33.3 },
    factors = [],
    modelMethodology,
    leadingIndicatorScore = 0,
  } = mathExp;

  const isUpside = netExpectedSurpriseDelta > 0;
  const isDownside = netExpectedSurpriseDelta < 0;

  return (
    <div className="bg-[var(--surface)] border border-[var(--line)] rounded-[6px] p-4 space-y-4">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-[var(--line)]">
        <div>
          <div className="text-[12px] text-[var(--muted)]">
            Econometric expectation · Bayesian nowcast
          </div>
          <h3 className="text-[16px] font-semibold text-[var(--ink)] mt-0.5 leading-snug">
            Model estimate & probability distribution
          </h3>
        </div>

        <button
          onClick={() => setShowFactorMath(!showFactorMath)}
          className="text-[12px] px-3 py-1.5 rounded-[6px] bg-[var(--paper)] hover:bg-[var(--surface-alt)] text-[var(--ink)] border border-[var(--line)] font-medium transition-colors duration-150 cursor-pointer"
        >
          {showFactorMath ? 'Hide factor math' : 'Show factor math'}
        </button>
      </div>

      {/* Top 3 Metrics Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-[var(--line)] border border-[var(--line)] rounded-[6px] bg-[var(--paper)]">
        <div className="p-3">
          <div className="flex items-center justify-between text-[12px] text-[var(--muted)]">
            <span>Model estimate</span>
            <span className="tabular-nums">
              {statisticalZScore > 0 ? '+' : ''}
              {statisticalZScore}σ
            </span>
          </div>
          <div className="flex items-baseline gap-2 mt-1 tabular-nums">
            <span className="text-[20px] font-semibold text-[var(--ink)] leading-tight">
              {calculatedModelValue > 0 && unit === '%' ? '+' : ''}
              {calculatedModelValue}
              {unit}
            </span>
            <span className="text-[12px] text-[var(--muted)]">
              vs{' '}
              {forecastVal !== null
                ? `${forecastVal > 0 && unit === '%' ? '+' : ''}${forecastVal}${unit}`
                : `${consensusValue}${unit}`}
            </span>
          </div>
          <div className="text-[12px] text-[var(--muted)] mt-1 tabular-nums">
            Net delta:{' '}
            <strong
              className={`font-semibold ${
                isUpside
                  ? 'text-[var(--status-neg)]'
                  : isDownside
                  ? 'text-[var(--status-pos)]'
                  : 'text-[var(--ink)]'
              }`}
            >
              {netExpectedSurpriseDelta > 0 ? `+${netExpectedSurpriseDelta}` : netExpectedSurpriseDelta}
              {unit}
            </strong>
          </div>
        </div>

        <div className="p-3">
          <div className="flex items-center justify-between text-[12px] text-[var(--muted)]">
            <span>Skew</span>
            <span
              className={`font-medium ${
                skewMagnitude?.includes('UPSIDE')
                  ? 'text-[var(--status-neg)]'
                  : skewMagnitude?.includes('DOWNSIDE')
                  ? 'text-[var(--status-pos)]'
                  : 'text-[var(--ink)]'
              }`}
            >
              {skewMagnitude?.replace(/_/g, ' ').toLowerCase() || 'balanced'}
            </span>
          </div>
          <div className="text-[14px] font-semibold text-[var(--ink)] tabular-nums mt-1.5">
            Lead score: {leadingIndicatorScore > 0 ? `+${leadingIndicatorScore}` : leadingIndicatorScore}
          </div>
          <div className="text-[12px] text-[var(--muted)] mt-1">
            {modelMethodology || 'Bayesian factor nowcast'}
          </div>
        </div>

        <div className="p-3">
          <div className="flex items-center justify-between text-[12px] text-[var(--muted)]">
            <span>95% interval (2σ)</span>
            <span>Normal</span>
          </div>
          <div className="text-[14px] font-semibold text-[var(--ink)] tabular-nums mt-1.5">
            [{confidenceInterval[0]}
            {unit}, {confidenceInterval[1]}
            {unit}]
          </div>
          <div className="text-[12px] text-[var(--muted)] mt-1 tabular-nums">
            Std dev: ±{dispersionStdDev}
            {unit}
          </div>
        </div>
      </div>

      {/* Directly Labelled Distribution Bar */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-[13px]">
          <span className="font-semibold text-[var(--ink)]">Outcome probabilities</span>
          <span className="text-[12px] text-[var(--muted)] tabular-nums">Total 100%</span>
        </div>

        <div className="h-2.5 rounded-[4px] overflow-hidden flex border border-[var(--line)] bg-[var(--surface-alt)]">
          <div
            style={{ width: `${probabilities.upsideBeatPercent}%` }}
            className="bg-[var(--status-neg)]"
            title={`Upside beat: ${probabilities.upsideBeatPercent}%`}
          />
          <div
            style={{ width: `${probabilities.inLineBaselinePercent}%` }}
            className="bg-[var(--muted)]"
            title={`In line: ${probabilities.inLineBaselinePercent}%`}
          />
          <div
            style={{ width: `${probabilities.downsideMissPercent}%` }}
            className="bg-[var(--status-pos)]"
            title={`Downside miss: ${probabilities.downsideMissPercent}%`}
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 text-[12px] tabular-nums">
          <span className="text-[var(--status-neg)] font-medium">
            Upside beat {probabilities.upsideBeatPercent}%
          </span>
          <span className="text-[var(--muted)] font-medium">
            In line {probabilities.inLineBaselinePercent}%
          </span>
          <span className="text-[var(--status-pos)] font-medium">
            Downside miss {probabilities.downsideMissPercent}%
          </span>
        </div>
      </div>

      {/* Factor Decomposition Table */}
      {showFactorMath && factors.length > 0 && (
        <div className="border border-[var(--line)] rounded-[6px] overflow-hidden">
          <div className="px-3 py-2 bg-[var(--paper)] border-b border-[var(--line)] text-[13px] font-semibold text-[var(--ink)]">
            Factor decomposition
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-[12px]">
              <thead>
                <tr className="border-b border-[var(--line)] text-[var(--muted)] bg-[var(--surface)]">
                  <th className="py-2 pl-3 pr-2 font-medium">Factor</th>
                  <th className="py-2 px-2 font-medium">Value</th>
                  <th className="py-2 px-2 font-medium text-right">Weight</th>
                  <th className="py-2 pl-2 pr-3 font-medium text-right">Contribution</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--line)] tabular-nums">
                {factors.map((factor, idx) => (
                  <tr key={idx}>
                    <td className="py-2 pl-3 pr-2">
                      <span className="font-medium text-[var(--ink)]">{factor.name}</span>
                      <span className="text-[var(--muted)] ml-1.5">({factor.category})</span>
                    </td>
                    <td className="py-2 px-2 text-[var(--muted)]">{factor.value}</td>
                    <td className="py-2 px-2 text-right text-[var(--muted)]">
                      {(factor.weight * 100).toFixed(0)}%
                    </td>
                    <td
                      className={`py-2 pl-2 pr-3 text-right font-semibold ${
                        factor.contributionBps > 0
                          ? 'text-[var(--status-neg)]'
                          : factor.contributionBps < 0
                          ? 'text-[var(--status-pos)]'
                          : 'text-[var(--muted)]'
                      }`}
                    >
                      {factor.contributionBps > 0 ? `+${factor.contributionBps} bps` : `${factor.contributionBps} bps`}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
