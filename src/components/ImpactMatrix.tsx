import React, { useState } from 'react';
import {
  ArrowUpRight,
  ArrowDownRight,
  ArrowLeftRight,
} from 'lucide-react';
import { EngineEvaluationResult, AssetQuote, EconomicEvent } from '../types';
import { resolveAssetTransmissionVector } from '../engines/Evaluator';
import { getMatchingMacroPlaybookTopic } from '../engines/macroPlaybookDecisionEngine';

interface ImpactMatrixProps {
  evaluationResult: EngineEvaluationResult;
  selectedAssetSymbol?: string;
  onSelectAsset?: (symbol: string) => void;
  quotes?: Record<string, AssetQuote> | AssetQuote[];
  event?: EconomicEvent | null;
}

export const ImpactMatrix: React.FC<ImpactMatrixProps> = ({
  evaluationResult,
  selectedAssetSymbol,
  onSelectAsset,
  event,
}) => {
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [activeScenarioView, setActiveScenarioView] = useState<'BASELINE' | 'UPSIDE' | 'DOWNSIDE'>('BASELINE');

  const isReleased =
    (event?.status === 'RELEASED' && event?.actual !== null) ||
    (evaluationResult.verdict !== 'MIXED_NO_ACTION' &&
      !evaluationResult.verdictLabel.includes('PRE-RELEASE') &&
      !evaluationResult.verdictLabel.includes('EXPECTATION'));

  const eventCurrency = (event?.currency || 'USD').toUpperCase();
  const playbookTopic = event ? getMatchingMacroPlaybookTopic(event) : undefined;
  const directionDecision = evaluationResult.aiSynthesis?.directionSpikeDecision;

  const baseAssets = evaluationResult.assetImpacts.filter((asset) => {
    if (categoryFilter === 'ALL') return true;
    if (categoryFilter === 'FX_BASE') {
      const parts = asset.symbol.toUpperCase().split('/');
      return parts.length === 2 && parts[0].trim() === eventCurrency;
    }
    if (categoryFilter === 'FX_QUOTE') {
      const parts = asset.symbol.toUpperCase().split('/');
      return parts.length === 2 && parts[1].trim() === eventCurrency;
    }
    return asset.category === categoryFilter;
  });

  const displayedAssets = baseAssets.map((asset) => {
    const sym = asset.symbol.toUpperCase();
    const parts = sym.split('/');
    const isBasePair = parts.length === 2 && parts[0].trim() === eventCurrency;
    const isQuotePair = parts.length === 2 && parts[1].trim() === eventCurrency;

    if (activeScenarioView === 'UPSIDE') {
      const upsideResolved = event ? resolveAssetTransmissionVector(asset, event, true, true) : null;
      const isBuy = upsideResolved?.directive.includes('BUY') ?? (isBasePair ? true : isQuotePair ? false : true);

      return {
        ...asset,
        displayDirective: isBuy ? 'Buy' : 'Sell',
        displayAction: asset.upsideScenario?.action || (isBuy ? 'Long' : 'Short'),
        displayExpectedMove:
          asset.structuredMove?.formatted || asset.upsideScenario?.expectedMove || asset.expectedMove || '+50 to +85 pips',
        displayTarget: asset.upsideScenario?.targetPrice || (isBuy ? 'Upside breakout' : 'Downside breakdown'),
        displayRationale: asset.upsideScenario?.rationale || upsideResolved?.rationale || asset.transmissionRationale,
        isBasePair,
        isQuotePair,
      };
    }

    if (activeScenarioView === 'DOWNSIDE') {
      const downsideResolved = event ? resolveAssetTransmissionVector(asset, event, false, true) : null;
      const isBuy = downsideResolved?.directive.includes('BUY') ?? (isBasePair ? false : isQuotePair ? true : false);

      return {
        ...asset,
        displayDirective: isBuy ? 'Buy' : 'Sell',
        displayAction: asset.downsideScenario?.action || (isBuy ? 'Long' : 'Short'),
        displayExpectedMove:
          asset.structuredMove?.formatted || asset.downsideScenario?.expectedMove || asset.expectedMove || '-50 to -85 pips',
        displayTarget: asset.downsideScenario?.targetPrice || (isBuy ? 'Upside squeeze' : 'Downside flush'),
        displayRationale: asset.downsideScenario?.rationale || downsideResolved?.rationale || asset.transmissionRationale,
        isBasePair,
        isQuotePair,
      };
    }

    const matchingDecisionItem = directionDecision?.affectedPairs.find((p) => p.symbol.toUpperCase() === sym);
    const isBuy = matchingDecisionItem
      ? matchingDecisionItem.directive.includes('BUY')
      : asset.actionDirective?.includes('BUY') ||
        asset.action.includes('BUY') ||
        asset.action.includes('LONG') ||
        asset.bias.includes('BUY');

    return {
      ...asset,
      displayDirective: matchingDecisionItem
        ? matchingDecisionItem.directive
        : isBuy
        ? asset.actionDirective || 'Buy'
        : asset.actionDirective || 'Sell',
      displayAction: matchingDecisionItem ? matchingDecisionItem.action : asset.action,
      displayExpectedMove:
        matchingDecisionItem?.structuredMove?.formatted ||
        matchingDecisionItem?.expectedMove ||
        asset.structuredMove?.formatted ||
        asset.expectedMove,
      displayTarget:
        matchingDecisionItem?.targetZone ||
        asset.triggerCondition ||
        (isBuy ? 'Breakout target' : 'Support breakdown'),
      displayRationale: matchingDecisionItem?.playbookRule || asset.tacticalNote || asset.transmissionRationale,
      isBasePair,
      isQuotePair,
    };
  });

  const buyCount = displayedAssets.filter((a) => {
    const d = a.displayDirective.toUpperCase();
    const act = a.displayAction.toUpperCase();
    return d.includes('BUY') || act.includes('BUY') || act.includes('LONG');
  }).length;

  const sellCount = displayedAssets.length - buyCount;

  const categories = [
    { id: 'ALL', label: `All (${evaluationResult.assetImpacts.length})` },
    { id: 'FX_BASE', label: `Direct (${eventCurrency}/XXX)` },
    { id: 'FX_QUOTE', label: `Inverse (XXX/${eventCurrency})` },
    { id: 'YIELDS', label: 'Yields' },
    { id: 'COMMODITIES', label: 'Commodities' },
    { id: 'EQUITIES', label: 'Equities' },
  ];

  const scenarios: { id: 'BASELINE' | 'UPSIDE' | 'DOWNSIDE'; label: string }[] = [
    { id: 'BASELINE', label: 'Baseline expectation' },
    { id: 'UPSIDE', label: 'Hawkish beat (+70–115 pips)' },
    { id: 'DOWNSIDE', label: 'Dovish miss (-70–115 pips)' },
  ];

  return (
    <div className="bg-[var(--surface)] border border-[var(--line)] rounded-[6px] overflow-hidden">
      {/* Header */}
      <div className="p-4 border-b border-[var(--line)] flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="flex items-center gap-2 flex-wrap text-[12px] text-[var(--muted)]">
            <span>Cross-asset impact</span>
            <span>·</span>
            <span className={isReleased ? 'text-[var(--status-pos)] font-medium' : 'text-[var(--status-warn)] font-medium'}>
              {isReleased ? 'Released' : 'Pre-release'}
            </span>
            {playbookTopic && (
              <>
                <span>·</span>
                <span>{playbookTopic.shortTitle || playbookTopic.title}</span>
              </>
            )}
          </div>
          <h2 className="text-[16px] font-semibold text-[var(--ink)] leading-snug">
            {evaluationResult.verdictLabel}
          </h2>
        </div>

        <div className="flex items-center gap-4 text-[13px] tabular-nums">
          <span className="inline-flex items-center gap-1 font-medium text-[var(--status-pos)]">
            <ArrowUpRight className="w-4 h-4" />
            {buyCount} {isReleased ? 'buy' : 'exp buy'}
          </span>
          <span className="inline-flex items-center gap-1 font-medium text-[var(--status-neg)]">
            <ArrowDownRight className="w-4 h-4" />
            {sellCount} {isReleased ? 'sell' : 'exp sell'}
          </span>
          <span className="text-[var(--muted)]">
            Confidence <strong className="text-[var(--ink)] font-semibold">{evaluationResult.confidenceScore}%</strong>
          </span>
        </div>
      </div>

      {/* Playbook Synthesis Summary (if present) */}
      {directionDecision && (
        <div className="px-4 py-3 border-b border-[var(--line)] bg-[var(--paper)] space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[13px] font-semibold text-[var(--ink)]">Playbook synthesis</span>
            <span
              className={`text-[12px] font-medium px-2 py-0.5 rounded-[6px] border tabular-nums ${
                directionDecision.bias === 'BULLISH'
                  ? 'bg-[var(--status-pos-bg)] text-[var(--status-pos)] border-[var(--status-pos)]/30'
                  : directionDecision.bias === 'BEARISH'
                  ? 'bg-[var(--status-neg-bg)] text-[var(--status-neg)] border-[var(--status-neg)]/30'
                  : 'bg-[var(--status-warn-bg)] text-[var(--status-warn)] border-[var(--status-warn)]/30'
              }`}
            >
              {directionDecision.verdict} ({directionDecision.confidencePercent}%)
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-[13px]">
            <div>
              <span className="text-[12px] text-[var(--muted)] block">Transmission vector</span>
              <span className="text-[var(--ink)] max-w-[70ch] block leading-normal">
                {directionDecision.primaryTransmissionVector}
              </span>
            </div>
            <div>
              <span className="text-[12px] text-[var(--muted)] block">Volatility window</span>
              <span className="text-[var(--ink)] tabular-nums">{directionDecision.horizon}</span>
            </div>
          </div>
        </div>
      )}

      {/* Base vs Quote Inversion Note */}
      <div className="px-4 py-2 border-b border-[var(--line)] bg-[var(--surface)] flex flex-wrap items-center justify-between gap-2 text-[12px] text-[var(--muted)]">
        <div className="flex items-center gap-2 max-w-[70ch]">
          <ArrowLeftRight className="w-3.5 h-3.5 text-[var(--muted)] flex-shrink-0" />
          <span>
            <strong className="text-[var(--ink)] font-medium">Inversion rule:</strong>{' '}
            Direct pairs ({eventCurrency}/USD) and inverse quote pairs (EUR/{eventCurrency}) move in opposite directions on {eventCurrency} surprises.
          </span>
        </div>
        <span className="tabular-nums text-[var(--ink)] font-medium">
          {eventCurrency}/USD buy vs EUR/{eventCurrency} sell
        </span>
      </div>

      {/* Filter & Scenario Controls */}
      <div className="px-4 py-3 border-b border-[var(--line)] flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 flex-wrap">
          {categories.map((cat) => {
            const active = categoryFilter === cat.id;
            return (
              <button
                key={cat.id}
                onClick={() => setCategoryFilter(cat.id)}
                className={`px-2.5 py-1 text-[12px] rounded-[6px] border transition-colors duration-150 cursor-pointer ${
                  active
                    ? 'bg-[var(--accent-solid)] text-white border-[var(--accent-solid)] font-medium'
                    : 'bg-[var(--paper)] text-[var(--muted)] hover:text-[var(--ink)] border-[var(--line)]'
                }`}
              >
                {cat.label}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          {scenarios.map((sc) => {
            const active = activeScenarioView === sc.id;
            return (
              <button
                key={sc.id}
                onClick={() => setActiveScenarioView(sc.id)}
                className={`px-2.5 py-1 text-[12px] rounded-[6px] border transition-colors duration-150 cursor-pointer ${
                  active
                    ? 'bg-[var(--accent-tint)] text-[var(--accent)] border-[var(--accent)] font-medium'
                    : 'bg-[var(--paper)] text-[var(--muted)] hover:text-[var(--ink)] border-[var(--line)]'
                }`}
              >
                {sc.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Cross-Asset Impact Table */}
      {displayedAssets.length === 0 ? (
        <div className="p-6 text-[13px] text-[var(--muted)] flex items-center justify-between gap-3">
          <span>No assets match this category filter. Reset to All to view every pair.</span>
          <button
            onClick={() => setCategoryFilter('ALL')}
            className="px-3 py-1.5 rounded-[6px] border border-[var(--line)] bg-[var(--paper)] hover:bg-[var(--surface-alt)] text-[var(--ink)] text-[12px] font-medium cursor-pointer transition-colors duration-150"
          >
            Show all assets
          </button>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[var(--line)] bg-[var(--paper)] text-[12px] font-medium text-[var(--muted)]">
                <th className="py-2.5 pl-4 pr-3">Asset</th>
                <th className="py-2.5 px-3">Direction</th>
                <th className="py-2.5 px-3">Expected move</th>
                <th className="py-2.5 px-3">Target</th>
                <th className="py-2.5 px-3 text-right">Conf.</th>
                <th className="py-2.5 pl-3 pr-4">Rule & invalidation</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--line)] text-[13px]">
              {displayedAssets.map((asset) => {
                const isSelected = selectedAssetSymbol === asset.symbol;
                const dUpper = asset.displayDirective.toUpperCase();
                const actUpper = asset.displayAction.toUpperCase();
                const isBuy = dUpper.includes('BUY') || actUpper.includes('BUY') || actUpper.includes('LONG');

                return (
                  <tr
                    key={asset.symbol}
                    onClick={() => onSelectAsset?.(asset.symbol)}
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        onSelectAsset?.(asset.symbol);
                      }
                    }}
                    className={`cursor-pointer transition-colors duration-150 align-top ${
                      isSelected
                        ? 'bg-[var(--accent-tint)] border-l-[3px] border-l-[var(--accent)]'
                        : 'border-l-[3px] border-l-transparent hover:bg-[var(--paper)]'
                    }`}
                  >
                    <td className="py-3 pl-3.5 pr-3 whitespace-nowrap">
                      <div className="font-semibold text-[var(--ink)] tabular-nums">{asset.symbol}</div>
                      <div className="text-[12px] text-[var(--muted)]">{asset.name}</div>
                      <div className="text-[12px] text-[var(--muted)] mt-0.5">
                        {asset.executionRank || 'Rank 1'}
                        {asset.isBasePair ? ' · Direct' : asset.isQuotePair ? ' · Inverse' : ''}
                      </div>
                    </td>

                    <td className="py-3 px-3 whitespace-nowrap">
                      <div
                        className={`inline-flex items-center gap-1 font-semibold ${
                          isBuy ? 'text-[var(--status-pos)]' : 'text-[var(--status-neg)]'
                        }`}
                      >
                        {isBuy ? (
                          <ArrowUpRight className="w-3.5 h-3.5" />
                        ) : (
                          <ArrowDownRight className="w-3.5 h-3.5" />
                        )}
                        <span>{asset.displayDirective}</span>
                      </div>
                      <div className="text-[12px] text-[var(--muted)]">{asset.displayAction}</div>
                    </td>

                    <td className="py-3 px-3 whitespace-nowrap font-medium text-[var(--ink)] tabular-nums">
                      {asset.displayExpectedMove}
                    </td>

                    <td className="py-3 px-3 text-[var(--ink)] min-w-[140px]">
                      {asset.displayTarget}
                    </td>

                    <td className="py-3 px-3 text-right whitespace-nowrap font-semibold text-[var(--ink)] tabular-nums">
                      {asset.confidence}%
                    </td>

                    <td className="py-3 pl-3 pr-4 text-[12px] text-[var(--muted)] min-w-[240px] max-w-[46ch] leading-normal">
                      {asset.displayRationale && <p className="text-[var(--ink)]">{asset.displayRationale}</p>}
                      {asset.invalidationTrigger && (
                        <p className="mt-1 text-[var(--status-warn)]">
                          Invalidation: {asset.invalidationTrigger}
                        </p>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
