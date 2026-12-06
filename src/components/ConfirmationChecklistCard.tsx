import React, { useState, useMemo, useEffect } from 'react';
import {
  Target,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Copy,
  Check,
  RefreshCw,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { ChecklistStep, ChecklistStatus, EconomicEvent } from '../types';

interface ConfirmationChecklistCardProps {
  checklist: ChecklistStep[];
  isUpcoming: boolean;
  event?: EconomicEvent | null;
  onSimulateScenario?: (skew: 'HAWKISH' | 'DOVISH' | 'IN_LINE') => void;
}

export const ConfirmationChecklistCard: React.FC<ConfirmationChecklistCardProps> = ({
  checklist: initialChecklist,
  isUpcoming,
  event,
  onSimulateScenario,
}) => {
  const [localChecklist, setLocalChecklist] = useState<ChecklistStep[]>(initialChecklist);
  const [activeFilter, setActiveFilter] = useState<'ALL' | 'PASS' | 'FAIL' | 'PENDING' | 'TIER1'>('ALL');
  const [expandedStepId, setExpandedStepId] = useState<string | null>(null);
  const [copiedNotification, setCopiedNotification] = useState(false);

  useEffect(() => {
    setLocalChecklist(initialChecklist);
    if (initialChecklist.length > 0 && !expandedStepId) {
      setExpandedStepId(initialChecklist[0].id);
    }
  }, [initialChecklist]);

  const handleToggleStatus = (id: string, currentStatus: ChecklistStatus) => {
    const statusCycle: ChecklistStatus[] = ['PASS', 'FAIL', 'MIXED', 'PENDING'];
    const nextIdx = (statusCycle.indexOf(currentStatus) + 1) % statusCycle.length;
    const nextStatus = statusCycle[nextIdx];

    setLocalChecklist((prev) =>
      prev.map((item) => (item.id === id ? { ...item, status: nextStatus } : item))
    );
  };

  const handleSimulatePreset = (preset: 'HAWKISH' | 'DOVISH' | 'IN_LINE' | 'RESET') => {
    if (preset === 'RESET') {
      setLocalChecklist(initialChecklist);
      return;
    }

    if (onSimulateScenario) {
      onSimulateScenario(preset);
    }

    setLocalChecklist((prev) =>
      prev.map((item) => {
        if (preset === 'HAWKISH') {
          return {
            ...item,
            status: 'PASS',
            skew: 'HAWKISH',
            actualValue: item.scenarioThresholds?.hawkishThreshold || 'Beat target (+2.1σ)',
            deltaStr: '+0.25% upside surprise (Hawkish beat)',
            reasoning:
              item.scenarioThresholds?.hawkishOutcome ||
              'Print exceeded consensus; triggers hawkish rate repricing and currency strength.',
          };
        } else if (preset === 'DOVISH') {
          return {
            ...item,
            status: 'PASS',
            skew: 'DOVISH',
            actualValue: item.scenarioThresholds?.dovishThreshold || 'Missed target (-1.9σ)',
            deltaStr: '-0.20% downside surprise (Dovish miss)',
            reasoning:
              item.scenarioThresholds?.dovishOutcome ||
              'Print undershot consensus; triggers dovish repricing and currency weakness.',
          };
        } else {
          return {
            ...item,
            status: 'MIXED',
            skew: 'NEUTRAL',
            actualValue: item.scenarioThresholds?.inLineRange || 'In line with consensus',
            deltaStr: '0.00% variance (In line)',
            reasoning:
              item.scenarioThresholds?.inLineOutcome ||
              'Print matched consensus; consolidation without directional follow-through.',
          };
        }
      })
    );
  };

  const stats = useMemo(() => {
    const total = localChecklist.length;
    if (total === 0) {
      return { pass: 0, fail: 0, mixed: 0, pending: 0, score: 0, tier1Count: 0, hawkishCount: 0, dovishCount: 0 };
    }

    let weightedScoreSum = 0;
    let totalWeight = 0;
    let passCount = 0;
    let failCount = 0;
    let mixedCount = 0;
    let pendingCount = 0;
    let tier1Count = 0;
    let hawkishCount = 0;
    let dovishCount = 0;

    localChecklist.forEach((step) => {
      const weight = step.weight || 1;
      totalWeight += weight;

      if (step.weight >= 3) tier1Count++;
      if (step.skew === 'HAWKISH') hawkishCount++;
      if (step.skew === 'DOVISH') dovishCount++;

      if (step.status === 'PASS') {
        passCount++;
        weightedScoreSum += 1.0 * weight;
      } else if (step.status === 'MIXED') {
        mixedCount++;
        weightedScoreSum += 0.5 * weight;
      } else if (step.status === 'FAIL') {
        failCount++;
      } else {
        pendingCount++;
        weightedScoreSum += 0.25 * weight;
      }
    });

    const score = totalWeight > 0 ? Math.round((weightedScoreSum / totalWeight) * 100) : 0;
    return {
      pass: passCount,
      fail: failCount,
      mixed: mixedCount,
      pending: pendingCount,
      score,
      tier1Count,
      hawkishCount,
      dovishCount,
    };
  }, [localChecklist]);

  const isPreReleaseArmed = isUpcoming && stats.pass === 0 && stats.fail === 0;

  const decisionSignal = useMemo(() => {
    if (isPreReleaseArmed) {
      return {
        label: 'Pre-release triggers armed',
        statusColor: 'text-[var(--accent)]',
        barColor: 'bg-[var(--accent)]',
        icon: Target,
        action: 'Thresholds are set. Awaiting live release data or a simulated scenario.',
        directive: 'Pre-release',
      };
    }

    if (stats.score >= 80) {
      const isHawkish = stats.hawkishCount >= stats.dovishCount;
      return {
        label: isHawkish ? 'Strong hawkish confluence' : 'Strong dovish confluence',
        statusColor: 'text-[var(--status-pos)]',
        barColor: 'bg-[var(--status-pos)]',
        icon: CheckCircle2,
        action: isHawkish
          ? 'Tier-1 criteria confirmed: favor long domestic currency setups.'
          : 'Tier-1 criteria confirmed: favor short domestic currency setups.',
        directive: isHawkish ? 'Long bias' : 'Short bias',
      };
    }

    if (stats.score >= 50) {
      return {
        label: 'Conditional confirmation',
        statusColor: 'text-[var(--status-warn)]',
        barColor: 'bg-[var(--status-warn)]',
        icon: AlertCircle,
        action: 'Mixed signals detected. Reduce risk or wait for 5-minute candle confirmation.',
        directive: 'Reduced risk',
      };
    }

    return {
      label: 'Trigger invalidation',
      statusColor: 'text-[var(--status-neg)]',
      barColor: 'bg-[var(--status-neg)]',
      icon: XCircle,
      action: 'Criteria failed to confirm thesis. Stand aside to avoid whipsaw.',
      directive: 'Stand aside',
    };
  }, [stats, isPreReleaseArmed]);

  const filteredList = useMemo(() => {
    return localChecklist.filter((step) => {
      if (activeFilter === 'PASS') return step.status === 'PASS';
      if (activeFilter === 'FAIL') return step.status === 'FAIL';
      if (activeFilter === 'PENDING') return step.status === 'PENDING';
      if (activeFilter === 'TIER1') return (step.weight || 1) >= 3;
      return true;
    });
  }, [localChecklist, activeFilter]);

  const handleCopyPlan = () => {
    const text = [
      `CONFIRMATION CHECKLIST & DECISION TRIGGERS`,
      `Event: ${event?.title || 'Macro Economic Release'} (${event?.currency || 'USD'})`,
      `Status: ${isUpcoming ? 'Pre-release' : 'Released'}`,
      `Confluence Score: ${stats.score}% (${decisionSignal.directive})`,
      `--------------------------------------------------`,
      ...localChecklist.map(
        (c, i) =>
          `[Phase ${i + 1}] ${c.label} (${c.status}) - Weight: ${c.weight || 1}x\n` +
          `  Actual: ${c.actualValue} | Expected: ${c.expectedValue} | Delta: ${c.deltaStr}\n` +
          `  Rule: ${c.preReleaseGuidance || c.reasoning}\n` +
          (c.scenarioThresholds
            ? `  Hawkish: ${c.scenarioThresholds.hawkishThreshold} -> ${c.scenarioThresholds.hawkishOutcome}\n  Dovish: ${c.scenarioThresholds.dovishThreshold} -> ${c.scenarioThresholds.dovishOutcome}\n`
            : '')
      ),
      `--------------------------------------------------`,
      `Directive: ${decisionSignal.action}`,
    ].join('\n');

    navigator.clipboard.writeText(text);
    setCopiedNotification(true);
    setTimeout(() => setCopiedNotification(false), 2500);
  };

  const formatStatusLabel = (status: ChecklistStatus) => {
    if (status === 'PASS') return 'Pass';
    if (status === 'FAIL') return 'Fail';
    if (status === 'MIXED') return 'Mixed';
    return 'Pending';
  };

  return (
    <div className="bg-[var(--surface)] border border-[var(--line)] rounded-[6px] p-4 space-y-4">
      {/* Top Header */}
      <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-[var(--line)]">
        <div>
          <div className="text-[12px] text-[var(--muted)] tabular-nums">
            Decision triggers · {localChecklist.length} criteria
          </div>
          <h3 className="text-[16px] font-semibold text-[var(--ink)] mt-0.5 leading-snug">
            Confirmation checklist
          </h3>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleCopyPlan}
            className="px-2.5 py-1.5 text-[12px] font-medium rounded-[6px] bg-[var(--paper)] hover:bg-[var(--surface-alt)] text-[var(--ink)] border border-[var(--line)] transition-colors duration-150 flex items-center gap-1.5 cursor-pointer"
            title="Copy trigger checklist to clipboard"
          >
            {copiedNotification ? (
              <>
                <Check className="w-3.5 h-3.5 text-[var(--status-pos)]" />
                <span className="text-[var(--status-pos)]">Copied</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5 text-[var(--muted)]" />
                <span>Copy plan</span>
              </>
            )}
          </button>

          <button
            onClick={() => handleSimulatePreset('RESET')}
            className="px-2.5 py-1.5 text-[12px] font-medium rounded-[6px] bg-[var(--paper)] hover:bg-[var(--surface-alt)] text-[var(--ink)] border border-[var(--line)] transition-colors duration-150 flex items-center gap-1.5 cursor-pointer"
            title="Reset checklist to engine defaults"
          >
            <RefreshCw className="w-3.5 h-3.5 text-[var(--muted)]" />
            <span>Reset</span>
          </button>
        </div>
      </div>

      {/* Confluence Summary */}
      <div className="p-3 rounded-[6px] border border-[var(--line)] bg-[var(--paper)] flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <decisionSignal.icon className={`w-4 h-4 shrink-0 mt-0.5 ${decisionSignal.statusColor}`} />
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-[13px] font-semibold text-[var(--ink)]">
                {decisionSignal.label}
              </span>
              <span className={`text-[12px] font-medium ${decisionSignal.statusColor}`}>
                · {decisionSignal.directive}
              </span>
            </div>
            <p className="text-[12px] text-[var(--muted)] mt-0.5 max-w-[70ch] leading-normal">
              {decisionSignal.action}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 self-end md:self-auto shrink-0 tabular-nums">
          <div className="text-right">
            <div className="text-[12px] text-[var(--muted)]">
              {isPreReleaseArmed ? 'Status' : 'Confluence'}
            </div>
            <div className="text-[14px] font-semibold text-[var(--ink)]">
              {isPreReleaseArmed ? 'Pre-release' : `${stats.score}%`}
            </div>
          </div>
          <div className="w-20 bg-[var(--surface-alt)] rounded-[4px] h-2 overflow-hidden border border-[var(--line)]">
            <div
              className={`h-full transition-[width] duration-150 ${decisionSignal.barColor}`}
              style={{ width: `${isPreReleaseArmed ? 100 : stats.score}%` }}
            />
          </div>
        </div>
      </div>

      {/* Simulation & Filter Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-1">
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="text-[12px] text-[var(--muted)] mr-1">Simulate:</span>
          <button
            onClick={() => handleSimulatePreset('HAWKISH')}
            className="px-2.5 py-1 text-[12px] font-medium rounded-[6px] bg-[var(--paper)] hover:bg-[var(--surface-alt)] text-[var(--ink)] border border-[var(--line)] transition-colors duration-150 cursor-pointer"
          >
            Hawkish (+2σ)
          </button>
          <button
            onClick={() => handleSimulatePreset('DOVISH')}
            className="px-2.5 py-1 text-[12px] font-medium rounded-[6px] bg-[var(--paper)] hover:bg-[var(--surface-alt)] text-[var(--ink)] border border-[var(--line)] transition-colors duration-150 cursor-pointer"
          >
            Dovish (-2σ)
          </button>
          <button
            onClick={() => handleSimulatePreset('IN_LINE')}
            className="px-2.5 py-1 text-[12px] font-medium rounded-[6px] bg-[var(--paper)] hover:bg-[var(--surface-alt)] text-[var(--ink)] border border-[var(--line)] transition-colors duration-150 cursor-pointer"
          >
            In line
          </button>
        </div>

        <div className="flex items-center gap-1 bg-[var(--paper)] p-0.5 rounded-[6px] border border-[var(--line)] text-[12px]">
          {[
            { id: 'ALL', label: `All (${localChecklist.length})` },
            { id: 'PASS', label: `Pass (${stats.pass})` },
            { id: 'FAIL', label: `Fail (${stats.fail})` },
            { id: 'PENDING', label: `Pending (${stats.pending})` },
            { id: 'TIER1', label: `Tier 1 (${stats.tier1Count})` },
          ].map((f) => (
            <button
              key={f.id}
              onClick={() => setActiveFilter(f.id as typeof activeFilter)}
              className={`px-2 py-0.5 rounded-[4px] transition-colors duration-150 cursor-pointer ${
                activeFilter === f.id
                  ? 'bg-[var(--surface)] text-[var(--ink)] font-medium border border-[var(--line)]'
                  : 'text-[var(--muted)] hover:text-[var(--ink)] border border-transparent'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Checklist Items (Hairline-Divided List) */}
      <div className="border border-[var(--line)] rounded-[6px] divide-y divide-[var(--line)] max-h-[520px] overflow-y-auto custom-scrollbar">
        {filteredList.length === 0 ? (
          <div className="p-6 text-[13px] text-[var(--muted)] flex items-center justify-between gap-3">
            <span>No criteria match this filter. Select All to display every trigger.</span>
            <button
              onClick={() => setActiveFilter('ALL')}
              className="px-2.5 py-1 rounded-[6px] border border-[var(--line)] bg-[var(--paper)] text-[var(--ink)] text-[12px] font-medium cursor-pointer"
            >
              Show all
            </button>
          </div>
        ) : (
          filteredList.map((step, index) => {
            const isPass = step.status === 'PASS';
            const isFail = step.status === 'FAIL';
            const isMixed = step.status === 'MIXED';
            const isExpanded = expandedStepId === step.id;
            const isTier1 = (step.weight || 1) >= 3;

            const leftStripe = isPass
              ? 'border-l-[3px] border-l-[var(--status-pos)]'
              : isFail
              ? 'border-l-[3px] border-l-[var(--status-neg)]'
              : isMixed
              ? 'border-l-[3px] border-l-[var(--status-warn)]'
              : 'border-l-[3px] border-l-transparent';

            return (
              <div key={step.id || index} className={leftStripe}>
                <div className="p-3 space-y-2">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-2.5">
                      <button
                        onClick={() => handleToggleStatus(step.id, step.status)}
                        className="mt-0.5 cursor-pointer text-[var(--muted)] hover:text-[var(--ink)] transition-colors duration-150"
                        title="Toggle criterion status"
                        aria-label={`Toggle status for ${step.label}`}
                      >
                        {isPass ? (
                          <CheckCircle2 className="w-4 h-4 text-[var(--status-pos)]" />
                        ) : isFail ? (
                          <XCircle className="w-4 h-4 text-[var(--status-neg)]" />
                        ) : isMixed ? (
                          <AlertCircle className="w-4 h-4 text-[var(--status-warn)]" />
                        ) : (
                          <Target className="w-4 h-4 text-[var(--muted)]" />
                        )}
                      </button>

                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-[13px] font-semibold text-[var(--ink)]">
                            {step.label || 'Decision trigger criterion'}
                          </span>
                          <span className="text-[12px] text-[var(--muted)] tabular-nums">
                            Phase {index + 1}
                            {isTier1 ? ' · Tier 1' : ''}
                            {step.weight ? ` · ${step.weight}x` : ''}
                          </span>
                        </div>
                        <p className="text-[12px] text-[var(--muted)] mt-0.5 max-w-[70ch] leading-normal">
                          {step.description || 'Monitors consensus variance against execution thresholds.'}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        onClick={() => handleToggleStatus(step.id, step.status)}
                        className={`px-2 py-0.5 rounded-[6px] text-[12px] font-medium border transition-colors duration-150 cursor-pointer ${
                          isPass
                            ? 'bg-[var(--status-pos-bg)] text-[var(--status-pos)] border-[var(--status-pos)]/30'
                            : isFail
                            ? 'bg-[var(--status-neg-bg)] text-[var(--status-neg)] border-[var(--status-neg)]/30'
                            : isMixed
                            ? 'bg-[var(--status-warn-bg)] text-[var(--status-warn)] border-[var(--status-warn)]/30'
                            : 'bg-[var(--paper)] text-[var(--muted)] border-[var(--line)]'
                        }`}
                        title="Click to cycle status"
                      >
                        {formatStatusLabel(step.status)}
                      </button>

                      <button
                        onClick={() => setExpandedStepId(isExpanded ? null : step.id)}
                        className="p-1 text-[var(--muted)] hover:text-[var(--ink)] transition-colors duration-150 rounded-[6px] cursor-pointer"
                        title={isExpanded ? 'Collapse details' : 'Expand details'}
                        aria-label={isExpanded ? 'Collapse details' : 'Expand details'}
                      >
                        {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  {/* Inline Metrics */}
                  <div className="grid grid-cols-3 gap-3 text-[12px] tabular-nums pl-6">
                    <div>
                      <span className="text-[var(--muted)] block">Actual</span>
                      <strong className="font-medium text-[var(--ink)]">
                        {step.actualValue ?? 'Pending'}
                      </strong>
                    </div>
                    <div>
                      <span className="text-[var(--muted)] block">Expected</span>
                      <strong className="font-medium text-[var(--ink)]">
                        {step.expectedValue ?? 'Consensus'}
                      </strong>
                    </div>
                    <div>
                      <span className="text-[var(--muted)] block">Delta</span>
                      <strong
                        className={`font-medium ${
                          isPass
                            ? 'text-[var(--status-pos)]'
                            : isFail
                            ? 'text-[var(--status-neg)]'
                            : 'text-[var(--ink)]'
                        }`}
                      >
                        {step.deltaStr || '0.00σ'}
                      </strong>
                    </div>
                  </div>

                  {step.reasoning && (
                    <p className="text-[12px] text-[var(--muted)] pl-6 max-w-[70ch] leading-normal">
                      <strong className="font-medium text-[var(--ink)]">Rationale: </strong>
                      {step.reasoning}
                    </p>
                  )}
                </div>

                {/* Expandable Details */}
                {isExpanded && (
                  <div className="bg-[var(--paper)] px-4 py-3 border-t border-[var(--line)] space-y-2.5 text-[12px]">
                    {step.scenarioThresholds && (
                      <div className="space-y-1.5">
                        <div className="font-medium text-[var(--ink)]">Decision thresholds</div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-[var(--line)] border border-[var(--line)] rounded-[6px] bg-[var(--surface)]">
                          <div className="p-2.5">
                            <div className="flex items-center justify-between gap-2 font-medium text-[var(--status-pos)] tabular-nums">
                              <span>Hawkish trigger</span>
                              <span>{step.scenarioThresholds.hawkishThreshold}</span>
                            </div>
                            <p className="text-[var(--muted)] mt-1 leading-normal">
                              {step.scenarioThresholds.hawkishOutcome}
                            </p>
                          </div>

                          <div className="p-2.5">
                            <div className="flex items-center justify-between gap-2 font-medium text-[var(--status-neg)] tabular-nums">
                              <span>Dovish trigger</span>
                              <span>{step.scenarioThresholds.dovishThreshold}</span>
                            </div>
                            <p className="text-[var(--muted)] mt-1 leading-normal">
                              {step.scenarioThresholds.dovishOutcome}
                            </p>
                          </div>
                        </div>

                        {step.scenarioThresholds.inLineRange && (
                          <div className="text-[var(--muted)] tabular-nums">
                            In-line range:{' '}
                            <strong className="font-medium text-[var(--ink)]">
                              {step.scenarioThresholds.inLineRange}
                            </strong>{' '}
                            — {step.scenarioThresholds.inLineOutcome || 'Consolidation without trend.'}
                          </div>
                        )}
                      </div>
                    )}

                    {step.keyDrivers && step.keyDrivers.length > 0 && (
                      <div className="space-y-1">
                        <div className="font-medium text-[var(--ink)]">Key drivers</div>
                        <div className="flex flex-wrap gap-1.5">
                          {step.keyDrivers.map((driver, dIdx) => (
                            <span
                              key={dIdx}
                              className="px-2 py-0.5 rounded-[6px] bg-[var(--surface)] text-[var(--muted)] border border-[var(--line)]"
                            >
                              {driver}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                    <div className="pt-2 border-t border-[var(--line)] flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[var(--muted)]">
                      <div>
                        {step.institutionalFocus && (
                          <span>
                            <strong className="font-medium text-[var(--ink)]">Policy focus: </strong>
                            {step.institutionalFocus}
                          </span>
                        )}
                      </div>
                      <div className="font-medium text-[var(--accent)] shrink-0">
                        Rule: {step.preReleaseGuidance || 'Wait for 15m candle close'}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Footer */}
      <div className="pt-2 border-t border-[var(--line)] flex flex-wrap items-center justify-between gap-2 text-[12px] text-[var(--muted)] tabular-nums">
        <div className="flex items-center gap-3">
          <span className="text-[var(--status-pos)] font-medium">{stats.pass} confirmed</span>
          <span className="text-[var(--status-neg)] font-medium">{stats.fail} failed</span>
          <span>{stats.pending} pending</span>
        </div>
        <span>Click any status badge to cycle state</span>
      </div>
    </div>
  );
};
