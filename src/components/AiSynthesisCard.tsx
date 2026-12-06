import React from 'react';
import { AiSynthesis } from '../types';

interface AiSynthesisCardProps {
  aiSynthesis: AiSynthesis;
}

export const AiSynthesisCard: React.FC<AiSynthesisCardProps> = ({ aiSynthesis }) => {
  const decision = aiSynthesis.directionSpikeDecision;

  return (
    <div
      id="ai-deep-synthesis-section"
      className="bg-[var(--surface)] border border-[var(--line)] border-l-[3px] border-l-[var(--accent)] rounded-[6px] p-4 sm:p-6 space-y-4 scroll-mt-20"
    >
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-[var(--line)]">
        <div className="space-y-1">
          <div className="flex items-center gap-2 flex-wrap text-[12px] text-[var(--muted)]">
            <span>Macro synthesis</span>
            {decision?.groundedPlaybookTopic && (
              <>
                <span>·</span>
                <span>{decision.groundedPlaybookTopic}</span>
              </>
            )}
            {decision?.horizon && (
              <>
                <span>·</span>
                <span className="tabular-nums">Horizon: {decision.horizon}</span>
              </>
            )}
          </div>
          <h3 className="text-[20px] font-semibold text-[var(--ink)] leading-tight">
            Release synthesis & execution playbook
          </h3>
        </div>

        {decision && (
          <span
            className={`text-[12px] font-medium px-2.5 py-1 rounded-[6px] border tabular-nums ${
              decision.bias === 'BULLISH'
                ? 'bg-[var(--status-pos-bg)] text-[var(--status-pos)] border-[var(--status-pos)]/30'
                : decision.bias === 'BEARISH'
                ? 'bg-[var(--status-neg-bg)] text-[var(--status-neg)] border-[var(--status-neg)]/30'
                : 'bg-[var(--status-warn-bg)] text-[var(--status-warn)] border-[var(--status-warn)]/30'
            }`}
          >
            {decision.verdict} ({decision.confidencePercent}%)
          </span>
        )}
      </div>

      {/* Primary Transmission Vector & Editorial Summary */}
      <div className="space-y-3">
        {decision?.primaryTransmissionVector && (
          <p className="text-[14px] font-medium text-[var(--ink)] max-w-[70ch] leading-normal">
            {decision.primaryTransmissionVector}
          </p>
        )}

        <p className="font-macro-editorial text-[15px] text-[var(--ink)] leading-normal max-w-[70ch]">
          {aiSynthesis.macroSummary}
        </p>
      </div>

      {/* Affected Market Pairs Table */}
      {decision?.affectedPairs && decision.affectedPairs.length > 0 && (
        <div className="border border-[var(--line)] rounded-[6px] overflow-hidden">
          <div className="px-3 py-2 bg-[var(--paper)] border-b border-[var(--line)] text-[13px] font-semibold text-[var(--ink)]">
            Affected pairs
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-[13px]">
              <thead>
                <tr className="border-b border-[var(--line)] text-[12px] font-medium text-[var(--muted)] bg-[var(--surface)]">
                  <th className="py-2 pl-3 pr-2">Pair</th>
                  <th className="py-2 px-2">Action</th>
                  <th className="py-2 px-2">Expected move</th>
                  <th className="py-2 px-2 text-right">Conf.</th>
                  <th className="py-2 pl-2 pr-3">Target zone</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--line)] tabular-nums">
                {decision.affectedPairs.map((pair) => {
                  const isBuy =
                    pair.directive.includes('BUY') ||
                    pair.action.includes('LONG') ||
                    pair.action.includes('BUY');
                  return (
                    <tr key={pair.symbol}>
                      <td className="py-2 pl-3 pr-2 font-semibold text-[var(--ink)]">{pair.symbol}</td>
                      <td
                        className={`py-2 px-2 font-medium ${
                          isBuy ? 'text-[var(--status-pos)]' : 'text-[var(--status-neg)]'
                        }`}
                      >
                        {pair.action}
                      </td>
                      <td className="py-2 px-2 text-[var(--ink)]">
                        {pair.structuredMove?.formatted || pair.expectedMove}
                      </td>
                      <td className="py-2 px-2 text-right text-[var(--muted)]">{pair.confidence}%</td>
                      <td className="py-2 pl-2 pr-3 text-[12px] text-[var(--muted)]" title={pair.playbookRule}>
                        {pair.targetZone}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Key Tactical Risks & Execution Steps */}
      <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-[var(--line)] border border-[var(--line)] rounded-[6px] bg-[var(--paper)]">
        <div className="p-4 space-y-2">
          <div className="text-[13px] font-semibold text-[var(--status-warn)]">
            Key risks & invalidation
          </div>
          <ul className="space-y-1.5 text-[13px] text-[var(--ink)] list-disc pl-4 max-w-[70ch] leading-normal">
            {aiSynthesis.keyRisks.map((risk, idx) => (
              <li key={idx}>{risk}</li>
            ))}
          </ul>
        </div>

        <div className="p-4 space-y-2">
          <div className="text-[13px] font-semibold text-[var(--accent)]">
            Execution steps
          </div>
          <ol className="space-y-1.5 text-[13px] text-[var(--ink)] list-decimal pl-4 max-w-[70ch] leading-normal">
            {aiSynthesis.playbookSteps.map((step, idx) => (
              <li key={idx}>{step}</li>
            ))}
          </ol>
        </div>
      </div>
    </div>
  );
};
