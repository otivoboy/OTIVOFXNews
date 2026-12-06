import React, { useState } from 'react';
import { MacroConfirmationPillars, EconomicEvent } from '../types';

interface MacroPillarsConfirmationLabProps {
  pillars?: MacroConfirmationPillars | null;
  event: EconomicEvent;
}

export const MacroPillarsConfirmationLab: React.FC<MacroPillarsConfirmationLabProps> = ({
  pillars,
}) => {
  const [activePillarTab, setActivePillarTab] = useState<
    'ALL' | 'PILLAR1' | 'PILLAR2' | 'PILLAR3' | 'PILLAR4' | 'PILLAR5' | 'WORKFLOW'
  >('ALL');
  const [activeWorkflowTab, setActiveWorkflowTab] = useState<'PRE' | 'RELEASE' | 'POST'>('RELEASE');

  if (!pillars) {
    return null;
  }

  const {
    pillar1Data,
    pillar2Market,
    pillar3Textual,
    pillar4Fiscal,
    pillar5Intermarket,
    workflowPhases,
    overallConfirmationScore = 85,
    institutionalConsensus = 'Multi-pillar alignment in progress.',
  } = pillars;

  const tabs: { id: typeof activePillarTab; label: string }[] = [
    { id: 'ALL', label: 'All pillars' },
    { id: 'PILLAR1', label: '1. Data triggers' },
    { id: 'PILLAR2', label: '2. Market OIS' },
    { id: 'PILLAR3', label: '3. Statement text' },
    { id: 'PILLAR4', label: '4. Fiscal & housing' },
    { id: 'PILLAR5', label: '5. Intermarket' },
    { id: 'WORKFLOW', label: '3-phase workflow' },
  ];

  return (
    <div className="bg-[var(--surface)] border border-[var(--line)] rounded-[6px] overflow-hidden">
      {/* Header */}
      <div className="p-4 border-b border-[var(--line)] flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-[16px] font-semibold text-[var(--ink)] leading-snug">
            5-pillar macro confirmation
          </h3>
          <p className="text-[13px] text-[var(--muted)] mt-0.5 max-w-[70ch]">
            Data triggers, OIS rate pricing, statement language, fiscal context, and intermarket checks.
          </p>
        </div>

        <div className="text-right tabular-nums">
          <div className="text-[12px] text-[var(--muted)]">Confirmation score</div>
          <div className="text-[20px] font-semibold text-[var(--ink)] leading-tight">
            {overallConfirmationScore}
            <span className="text-[13px] font-normal text-[var(--muted)]">/100</span>
          </div>
        </div>
      </div>

      {/* Executive Consensus */}
      {institutionalConsensus && (
        <div className="px-4 py-3 border-b border-[var(--line)] bg-[var(--paper)] text-[13px] text-[var(--ink)]">
          <span className="font-medium text-[var(--muted)] mr-2">Consensus:</span>
          <span className="max-w-[70ch]">{institutionalConsensus}</span>
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="px-4 py-2 border-b border-[var(--line)] bg-[var(--surface)] flex items-center gap-1.5 overflow-x-auto text-[13px]">
        {tabs.map((tab) => {
          const active = activePillarTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActivePillarTab(tab.id)}
              className={`px-3 py-1.5 rounded-[6px] border whitespace-nowrap transition-colors duration-150 cursor-pointer ${
                active
                  ? 'bg-[var(--accent-tint)] text-[var(--accent)] border-[var(--accent)] font-medium'
                  : 'border-transparent text-[var(--muted)] hover:text-[var(--ink)] hover:bg-[var(--paper)]'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Main Content Area */}
      <div className="divide-y divide-[var(--line)]">
        {/* WORKFLOW PHASES */}
        {workflowPhases && (activePillarTab === 'WORKFLOW' || activePillarTab === 'ALL') && (
          <div className="p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h4 className="text-[14px] font-semibold text-[var(--ink)]">
                3-phase execution workflow
              </h4>
              <div className="flex items-center gap-1.5">
                {[
                  { id: 'PRE', label: 'Pre-meeting (T-7D)' },
                  { id: 'RELEASE', label: 'Release (H-Hour)' },
                  { id: 'POST', label: 'Post-meeting' },
                ].map((wTab) => (
                  <button
                    key={wTab.id}
                    onClick={() => setActiveWorkflowTab(wTab.id as 'PRE' | 'RELEASE' | 'POST')}
                    className={`px-2.5 py-1 text-[12px] rounded-[6px] border transition-colors duration-150 cursor-pointer ${
                      activeWorkflowTab === wTab.id
                        ? 'bg-[var(--accent-tint)] text-[var(--accent)] border-[var(--accent)] font-medium'
                        : 'text-[var(--muted)] bg-[var(--paper)] border-[var(--line)] hover:text-[var(--ink)]'
                    }`}
                  >
                    {wTab.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-[var(--line)] border border-[var(--line)] rounded-[6px] bg-[var(--paper)]">
              {workflowPhases.preMeetingTMinus7D && (
                <div
                  className={`p-3 space-y-2 ${
                    activeWorkflowTab === 'PRE' ? 'bg-[var(--surface)]' : ''
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[13px] font-semibold text-[var(--ink)]">
                      {workflowPhases.preMeetingTMinus7D.phaseName || '1. Pre-meeting (T-7D)'}
                    </span>
                    <span className="text-[12px] font-medium text-[var(--status-pos)]">
                      {workflowPhases.preMeetingTMinus7D.status}
                    </span>
                  </div>
                  <ul className="space-y-1.5 list-disc pl-4 text-[12px] text-[var(--muted)] leading-normal">
                    {workflowPhases.preMeetingTMinus7D.focusItems?.map((item, idx) => (
                      <li key={idx} className="text-[var(--ink)]">
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {workflowPhases.releaseHHour && (
                <div
                  className={`p-3 space-y-2 ${
                    activeWorkflowTab === 'RELEASE' ? 'bg-[var(--surface)]' : ''
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[13px] font-semibold text-[var(--ink)]">
                      {workflowPhases.releaseHHour.phaseName || '2. Release (H-Hour)'}
                    </span>
                    <span className="text-[12px] font-medium text-[var(--accent)]">
                      {workflowPhases.releaseHHour.status}
                    </span>
                  </div>
                  <ul className="space-y-1.5 list-disc pl-4 text-[12px] text-[var(--muted)] leading-normal">
                    {workflowPhases.releaseHHour.focusItems?.map((item, idx) => (
                      <li key={idx} className="text-[var(--ink)]">
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {workflowPhases.postMeetingPressConf && (
                <div
                  className={`p-3 space-y-2 ${
                    activeWorkflowTab === 'POST' ? 'bg-[var(--surface)]' : ''
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[13px] font-semibold text-[var(--ink)]">
                      {workflowPhases.postMeetingPressConf.phaseName || '3. Post-meeting'}
                    </span>
                    <span className="text-[12px] font-medium text-[var(--status-warn)]">
                      {workflowPhases.postMeetingPressConf.status}
                    </span>
                  </div>
                  {workflowPhases.postMeetingPressConf.governorName && (
                    <div className="text-[12px] text-[var(--muted)]">
                      Speaker:{' '}
                      <span className="text-[var(--ink)] font-medium">
                        {workflowPhases.postMeetingPressConf.governorName}
                      </span>
                    </div>
                  )}
                  <ul className="space-y-1.5 list-disc pl-4 text-[12px] text-[var(--muted)] leading-normal">
                    {workflowPhases.postMeetingPressConf.focusItems?.map((item, idx) => (
                      <li key={idx} className="text-[var(--ink)]">
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>
        )}

        {/* PILLAR 1: DATA TRIGGERS */}
        {pillar1Data && (activePillarTab === 'PILLAR1' || activePillarTab === 'ALL') && (
          <div className="p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h4 className="text-[14px] font-semibold text-[var(--ink)]">
                  Pillar 1: Macroeconomic data triggers
                </h4>
                <p className="text-[12px] text-[var(--muted)]">{pillar1Data.mandateTarget}</p>
              </div>
              <span className="text-[13px] font-semibold text-[var(--ink)] tabular-nums">
                Score: {pillar1Data.statusScore ?? 90}/100
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-[var(--line)] border border-[var(--line)] rounded-[6px] bg-[var(--paper)]">
              {pillar1Data.primaryInflationMetric && (
                <div className="p-3 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[13px] font-semibold text-[var(--ink)]">
                      {pillar1Data.primaryInflationMetric.name || 'Primary metric'}
                    </span>
                    <span
                      className={`text-[12px] font-medium ${
                        pillar1Data.primaryInflationMetric.bias === 'HAWKISH'
                          ? 'text-[var(--status-neg)]'
                          : 'text-[var(--status-pos)]'
                      }`}
                    >
                      {pillar1Data.primaryInflationMetric.bias}
                    </span>
                  </div>
                  <div className="space-y-1 text-[13px] tabular-nums">
                    <div className="flex justify-between text-[var(--muted)]">
                      <span>Value</span>
                      <strong className="text-[var(--ink)] font-semibold">
                        {pillar1Data.primaryInflationMetric.value}
                      </strong>
                    </div>
                    {pillar1Data.primaryInflationMetric.forecast && (
                      <div className="flex justify-between text-[var(--muted)]">
                        <span>Forecast</span>
                        <strong className="text-[var(--ink)] font-semibold">
                          {pillar1Data.primaryInflationMetric.forecast}
                        </strong>
                      </div>
                    )}
                  </div>
                  {pillar1Data.primaryInflationMetric.note && (
                    <p className="text-[12px] text-[var(--muted)] pt-2 border-t border-[var(--line)] leading-normal">
                      {pillar1Data.primaryInflationMetric.note}
                    </p>
                  )}
                </div>
              )}

              {pillar1Data.wageGrowth ? (
                <div className="p-3 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[13px] font-semibold text-[var(--ink)]">
                      {pillar1Data.wageGrowth.name || 'Wage growth'}
                    </span>
                    <span className="text-[12px] text-[var(--muted)] tabular-nums">
                      Threshold: {pillar1Data.wageGrowth.threshold}
                    </span>
                  </div>
                  <div className="flex justify-between text-[13px] tabular-nums text-[var(--muted)]">
                    <span>Observed</span>
                    <strong className="text-[var(--ink)] font-semibold">{pillar1Data.wageGrowth.value}</strong>
                  </div>
                  <p className="text-[12px] text-[var(--muted)] pt-2 border-t border-[var(--line)] leading-normal">
                    {pillar1Data.wageGrowth.impact}
                  </p>
                </div>
              ) : pillar1Data.secondaryInflationMetric ? (
                <div className="p-3 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[13px] font-semibold text-[var(--ink)]">
                      {pillar1Data.secondaryInflationMetric.name}
                    </span>
                    <span className="text-[12px] text-[var(--muted)]">
                      {pillar1Data.secondaryInflationMetric.bias}
                    </span>
                  </div>
                  <div className="flex justify-between text-[13px] tabular-nums text-[var(--muted)]">
                    <span>Value</span>
                    <strong className="text-[var(--ink)] font-semibold">
                      {pillar1Data.secondaryInflationMetric.value}
                    </strong>
                  </div>
                  <p className="text-[12px] text-[var(--muted)] pt-2 border-t border-[var(--line)] leading-normal">
                    {pillar1Data.secondaryInflationMetric.note}
                  </p>
                </div>
              ) : (
                <div className="p-3 space-y-2">
                  <span className="text-[13px] font-semibold text-[var(--ink)] block">Labor & wages</span>
                  <p className="text-[12px] text-[var(--muted)] leading-normal">
                    Continuous tracking of labor participation and compensation pressure.
                  </p>
                </div>
              )}

              {pillar1Data.gdpAndOutputGap ? (
                <div className="p-3 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[13px] font-semibold text-[var(--ink)]">Growth & output gap</span>
                    <span className="text-[12px] text-[var(--muted)]">
                      Risk: {pillar1Data.gdpAndOutputGap.overheatingRisk}
                    </span>
                  </div>
                  <div className="space-y-1 text-[13px] tabular-nums">
                    <div className="flex justify-between text-[var(--muted)]">
                      <span>GDP growth</span>
                      <strong className="text-[var(--ink)] font-semibold">
                        {pillar1Data.gdpAndOutputGap.gdpGrowth}
                      </strong>
                    </div>
                    <div className="flex justify-between text-[var(--muted)]">
                      <span>Output gap</span>
                      <strong className="text-[var(--ink)] font-semibold">
                        {pillar1Data.gdpAndOutputGap.outputGap}
                      </strong>
                    </div>
                  </div>
                  <p className="text-[12px] text-[var(--muted)] pt-2 border-t border-[var(--line)] leading-normal">
                    Velocity: {pillar1Data.gdpAndOutputGap.velocity}
                  </p>
                </div>
              ) : pillar1Data.pmiSubcomponents ? (
                <div className="p-3 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[13px] font-semibold text-[var(--ink)]">PMI activity</span>
                    <span className="text-[12px] text-[var(--muted)]">
                      {pillar1Data.pmiSubcomponents.threshold50Velocity}
                    </span>
                  </div>
                  <div className="space-y-1 text-[13px] tabular-nums">
                    <div className="flex justify-between text-[var(--muted)]">
                      <span>New orders</span>
                      <strong className="text-[var(--ink)] font-semibold">
                        {pillar1Data.pmiSubcomponents.newOrders?.value}
                      </strong>
                    </div>
                    <div className="flex justify-between text-[var(--muted)]">
                      <span>Prices paid</span>
                      <strong className="text-[var(--ink)] font-semibold">
                        {pillar1Data.pmiSubcomponents.pricesPaid?.value}
                      </strong>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="p-3 space-y-2">
                  <span className="text-[13px] font-semibold text-[var(--ink)] block">Macroeconomic baseline</span>
                  <p className="text-[12px] text-[var(--muted)] leading-normal">
                    Synchronized tracking of business cycle, production, and order flows.
                  </p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* PILLAR 2: MARKET-BASED EXPECTATIONS (OIS) */}
        {pillar2Market && (activePillarTab === 'PILLAR2' || activePillarTab === 'ALL') && (
          <div className="p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h4 className="text-[14px] font-semibold text-[var(--ink)]">
                  Pillar 2: Market-based rate expectations (OIS)
                </h4>
                <p className="text-[12px] text-[var(--muted)]">
                  {pillar2Market.instrumentTracked || 'Implied rate probabilities and OIS curve'}
                </p>
              </div>
              <span className="text-[13px] font-semibold text-[var(--ink)] tabular-nums">
                Policy rate: {pillar2Market.currentPolicyRate}
              </span>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-[var(--line)] border border-[var(--line)] rounded-[6px] bg-[var(--paper)]">
              <div className="p-3">
                <div className="text-[12px] text-[var(--muted)]">Hold probability</div>
                <div className="text-[20px] font-semibold text-[var(--ink)] tabular-nums mt-0.5 leading-tight">
                  {pillar2Market.impliedHoldProbability}%
                </div>
                <p className="text-[12px] text-[var(--muted)] mt-1">Consensus baseline</p>
              </div>
              <div className="p-3">
                <div className="text-[12px] text-[var(--muted)]">Hike probability</div>
                <div className="text-[20px] font-semibold text-[var(--status-neg)] tabular-nums mt-0.5 leading-tight">
                  {pillar2Market.impliedHikeProbability}%
                </div>
                <p className="text-[12px] text-[var(--muted)] mt-1">Interbank OIS pricing</p>
              </div>
              <div className="p-3">
                <div className="text-[12px] text-[var(--muted)]">Cut probability</div>
                <div className="text-[20px] font-semibold text-[var(--status-pos)] tabular-nums mt-0.5 leading-tight">
                  {pillar2Market.impliedCutProbability}%
                </div>
                <p className="text-[12px] text-[var(--muted)] mt-1">Forward curve discount</p>
              </div>
              <div className="p-3">
                <div className="text-[12px] text-[var(--muted)]">Neutral rate estimate</div>
                <div className="text-[14px] font-semibold text-[var(--ink)] tabular-nums mt-1">
                  {pillar2Market.estimatedNeutralRate}
                </div>
                <p className="text-[12px] text-[var(--muted)] mt-1">{pillar2Market.surpriseGapThreshold}</p>
              </div>
            </div>

            {pillar2Market.marketPricingRisk && (
              <p className="text-[13px] text-[var(--muted)] max-w-[70ch] leading-normal">
                <strong className="text-[var(--ink)] font-medium">Pricing trap risk: </strong>
                {pillar2Market.marketPricingRisk}
              </p>
            )}
          </div>
        )}

        {/* PILLAR 3: TEXTUAL ANALYSIS */}
        {pillar3Textual && (activePillarTab === 'PILLAR3' || activePillarTab === 'ALL') && (
          <div className="p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h4 className="text-[14px] font-semibold text-[var(--ink)]">
                  Pillar 3: Statement language & committee decoder
                </h4>
                <p className="text-[12px] text-[var(--muted)]">
                  Forward guidance shifts, hawkish/dovish phrasing, and projection path.
                </p>
              </div>
              <span
                className={`text-[13px] font-semibold tabular-nums ${
                  pillar3Textual.textualSkewScore > 0
                    ? 'text-[var(--status-neg)]'
                    : 'text-[var(--status-pos)]'
                }`}
              >
                Skew score: {pillar3Textual.textualSkewScore > 0 ? `+${pillar3Textual.textualSkewScore}` : pillar3Textual.textualSkewScore}
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-[var(--line)] border border-[var(--line)] rounded-[6px] bg-[var(--paper)]">
              <div className="p-3 space-y-2">
                <div className="text-[13px] font-semibold text-[var(--ink)]">Key policy phrasing</div>
                <div className="space-y-2">
                  {pillar3Textual.hawkishKeywordsDetected?.map((item, i) => (
                    <div
                      key={`h-${i}`}
                      className="pl-2.5 border-l-2 border-[var(--status-neg)] text-[12px]"
                    >
                      <div className="font-medium text-[var(--ink)]">"{item.phrase}"</div>
                      <div className="text-[var(--muted)] mt-0.5">{item.implication}</div>
                    </div>
                  ))}
                  {pillar3Textual.dovishKeywordsDetected?.map((item, i) => (
                    <div
                      key={`d-${i}`}
                      className="pl-2.5 border-l-2 border-[var(--status-pos)] text-[12px]"
                    >
                      <div className="font-medium text-[var(--ink)]">"{item.phrase}"</div>
                      <div className="text-[var(--muted)] mt-0.5">{item.implication}</div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="p-3 space-y-3">
                {pillar3Textual.votingAlignment && (
                  <div className="space-y-1">
                    <div className="flex items-center justify-between gap-2 text-[13px]">
                      <span className="font-semibold text-[var(--ink)]">Committee vote</span>
                      <span className="text-[12px] font-medium text-[var(--muted)]">
                        {pillar3Textual.votingAlignment.frictionLevel}
                      </span>
                    </div>
                    <p className="text-[12px] text-[var(--muted)] leading-normal">
                      {pillar3Textual.votingAlignment.summary}
                    </p>
                  </div>
                )}

                {pillar3Textual.outlookReportOrDotPlot && (
                  <div className="pt-2 border-t border-[var(--line)] space-y-1">
                    <div className="flex items-center justify-between gap-2 text-[13px]">
                      <span className="font-semibold text-[var(--ink)]">
                        {pillar3Textual.outlookReportOrDotPlot.title}
                      </span>
                      <span className="text-[12px] font-medium text-[var(--ink)] tabular-nums">
                        {pillar3Textual.outlookReportOrDotPlot.inflationRevision}
                      </span>
                    </div>
                    <div className="text-[13px] font-medium text-[var(--ink)] tabular-nums">
                      {pillar3Textual.outlookReportOrDotPlot.medianPathTrajectory}
                    </div>
                    <p className="text-[12px] text-[var(--muted)] leading-normal">
                      {pillar3Textual.outlookReportOrDotPlot.details}
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* PILLAR 4: FISCAL / POLITICAL / HOUSING */}
        {pillar4Fiscal && (activePillarTab === 'PILLAR4' || activePillarTab === 'ALL') && (
          <div className="p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h4 className="text-[14px] font-semibold text-[var(--ink)]">
                  Pillar 4: Fiscal posture & consumer leverage
                </h4>
                <p className="text-[12px] text-[var(--muted)]">
                  Ministry of Finance intervention risk, political stance, and domestic housing sensitivity.
                </p>
              </div>
              <span className="text-[13px] font-medium text-[var(--status-warn)]">
                Intervention: {pillar4Fiscal.verbalInterventionLevel?.replace(/_/g, ' ') || 'Standard'}
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-[var(--line)] border border-[var(--line)] rounded-[6px] bg-[var(--paper)]">
              <div className="p-3 space-y-2">
                <div className="text-[13px] font-semibold text-[var(--ink)]">Official commentary</div>
                <div className="space-y-1.5">
                  {pillar4Fiscal.interventionPhrases?.map((phrase, i) => (
                    <div
                      key={i}
                      className="pl-2.5 border-l-2 border-[var(--status-warn)] text-[12px] text-[var(--ink)]"
                    >
                      "{phrase}"
                    </div>
                  ))}
                </div>
                {pillar4Fiscal.politicalPressureSummary && (
                  <p className="text-[12px] text-[var(--muted)] pt-2 border-t border-[var(--line)] leading-normal">
                    {pillar4Fiscal.politicalPressureSummary}
                  </p>
                )}
              </div>

              {pillar4Fiscal.housingAndConsumerLeverage && (
                <div className="p-3 space-y-2">
                  <div className="flex items-center justify-between gap-2 text-[13px]">
                    <span className="font-semibold text-[var(--ink)]">Housing & household leverage</span>
                    <span className="text-[12px] font-medium text-[var(--status-neg)]">
                      Stress: {pillar4Fiscal.housingAndConsumerLeverage.householdCashFlowStress}
                    </span>
                  </div>
                  <div className="flex justify-between text-[13px] tabular-nums text-[var(--muted)]">
                    <span>Variable-rate mortgage share</span>
                    <strong className="text-[var(--ink)] font-semibold">
                      {pillar4Fiscal.housingAndConsumerLeverage.variableRateMortgageRatio}
                    </strong>
                  </div>
                  <p className="text-[12px] text-[var(--muted)] pt-2 border-t border-[var(--line)] leading-normal">
                    {pillar4Fiscal.housingAndConsumerLeverage.debtVulnerabilityNote}
                  </p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* PILLAR 5: INTERMARKET CORRELATION */}
        {pillar5Intermarket && (activePillarTab === 'PILLAR5' || activePillarTab === 'ALL') && (
          <div className="p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h4 className="text-[14px] font-semibold text-[var(--ink)]">
                  Pillar 5: Intermarket cross-asset check
                </h4>
                <p className="text-[12px] text-[var(--muted)]">
                  Sovereign yields, rate differentials, equity transmission, and commodity reaction.
                </p>
              </div>
              <span className="text-[13px] font-medium text-[var(--ink)]">
                Regime: {pillar5Intermarket.macroRegimeDetected?.replace(/_/g, ' ') || 'Active'}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[var(--line)] border border-[var(--line)] rounded-[6px] bg-[var(--paper)]">
              {pillar5Intermarket.benchmarkYield && (
                <div className="p-3 space-y-1">
                  <div className="text-[12px] text-[var(--muted)]">Sovereign yield</div>
                  <div className="text-[13px] font-semibold text-[var(--ink)] truncate">
                    {pillar5Intermarket.benchmarkYield.symbol}
                  </div>
                  <div className="text-[16px] font-semibold text-[var(--ink)] tabular-nums">
                    {pillar5Intermarket.benchmarkYield.currentYield}{' '}
                    <span className="text-[12px] font-normal text-[var(--muted)]">
                      ({pillar5Intermarket.benchmarkYield.move1d})
                    </span>
                  </div>
                  <p className="text-[12px] text-[var(--muted)] leading-normal">
                    {pillar5Intermarket.benchmarkYield.implication}
                  </p>
                </div>
              )}

              {pillar5Intermarket.yieldSpreadDifferential && (
                <div className="p-3 space-y-1">
                  <div className="text-[12px] text-[var(--muted)]">Yield spread</div>
                  <div className="text-[13px] font-semibold text-[var(--ink)] truncate">
                    {pillar5Intermarket.yieldSpreadDifferential.pair}
                  </div>
                  <div className="text-[16px] font-semibold text-[var(--ink)] tabular-nums">
                    {pillar5Intermarket.yieldSpreadDifferential.spreadBps}
                  </div>
                  <p className="text-[12px] text-[var(--muted)] leading-normal">
                    {pillar5Intermarket.yieldSpreadDifferential.fxImpact}
                  </p>
                </div>
              )}

              {pillar5Intermarket.equityIndexTransmission && (
                <div className="p-3 space-y-1">
                  <div className="text-[12px] text-[var(--muted)]">Equity index</div>
                  <div className="text-[13px] font-semibold text-[var(--ink)] truncate">
                    {pillar5Intermarket.equityIndexTransmission.symbol}
                  </div>
                  <div className="text-[13px] font-semibold text-[var(--ink)]">
                    {pillar5Intermarket.equityIndexTransmission.expectedDirection}
                  </div>
                  <p className="text-[12px] text-[var(--muted)] leading-normal">
                    {pillar5Intermarket.equityIndexTransmission.currentPosture}
                  </p>
                </div>
              )}

              {pillar5Intermarket.goldOrDollarConfirmation && (
                <div className="p-3 space-y-1">
                  <div className="text-[12px] text-[var(--muted)]">FX & commodity</div>
                  <div className="text-[13px] font-semibold text-[var(--ink)] truncate">
                    {pillar5Intermarket.goldOrDollarConfirmation.symbol}
                  </div>
                  <div className="text-[13px] font-semibold text-[var(--ink)]">
                    {pillar5Intermarket.goldOrDollarConfirmation.reactionVector}
                  </div>
                  <p className="text-[12px] text-[var(--muted)] leading-normal">
                    {pillar5Intermarket.goldOrDollarConfirmation.institutionalImplication}
                  </p>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
