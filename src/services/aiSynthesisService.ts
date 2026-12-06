import { EconomicEvent, EngineEvaluationResult, AiSynthesis } from '../types';
import {
  getMatchingMacroPlaybookTopic,
  calculateDirectionSpikeDecision,
  generateInstitutionalSynthesisFromPlaybook,
} from '../engines/macroPlaybookDecisionEngine';

/**
 * Generate rich institutional fallback synthesis when remote AI is offline or quota exceeded
 */
export function generateInstitutionalSynthesisFallback(
  event: EconomicEvent,
  evaluationResult: EngineEvaluationResult
): AiSynthesis {
  if (evaluationResult.mathematicalExpectation) {
    return generateInstitutionalSynthesisFromPlaybook(
      event,
      evaluationResult.mathematicalExpectation,
      evaluationResult.confirmationPillars
    );
  }

  const primaryAsset = evaluationResult.assetImpacts[0];
  const dxyAsset = evaluationResult.assetImpacts.find((a) => a.symbol === 'DXY' || a.symbol === 'EUR/USD');
  const actualVal = event.actual !== null ? event.actual : 'Deviation';
  const forecastVal = event.forecast !== null ? event.forecast : 'Prior';

  return {
    macroSummary: `Institutional assessment confirms ${evaluationResult.verdictLabel} on ${event.title} (${event.country}). Actual print (${actualVal}) vs consensus (${forecastVal}) confirms macroeconomic bias with front-end yield transmission.`,
    keyRisks: [
      `Secondary central bank governor speeches or unexpected liquidity repo operations`,
      `Cross-asset margin positioning squeeze across correlated ${primaryAsset?.symbol || 'FX'} pairs`,
      `Upcoming companion tier-1 macro indicators scheduled later in the New York session`,
    ],
    playbookSteps: [
      `Execute ${primaryAsset?.action || 'MONITOR'} order flow on ${primaryAsset?.symbol || 'Primary Pair'} targeting ${primaryAsset?.expectedMove || '1.2%'} impulse move`,
      `Structure cross-asset hedges using ${dxyAsset?.symbol || 'USD Benchmark'} bias (${dxyAsset?.bias || 'NEUTRAL'})`,
      `Enforce strict risk invalidation trigger: ${primaryAsset?.invalidationTrigger || 'Loss of structural pre-news session level'}`,
    ],
    volatilityForecast: 'High implied volatility in the initial 30 minutes post-release; expect secondary trend continuation.',
    intermarketCorrelationSummary: 'High negative correlation between Real Yields and Spot Gold; Positive correlation between USD and front-end rate differentials.',
  };
}

/**
 * Executes AI Deep Synthesis via server-side `/api/ai-synthesis` proxy,
 * falling back to calculated Institutional Synthesis if unavailable.
 */
export async function executeAiSynthesis(
  event: EconomicEvent,
  evaluationResult: EngineEvaluationResult,
  customApiKey?: string
): Promise<{ synthesis: AiSynthesis; source: string }> {
  const playbookTopic = getMatchingMacroPlaybookTopic(event);

  try {
    const res = await fetch('/api/ai-synthesis', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        evaluationResult,
        event,
        customApiKey,
        playbookTopic,
      }),
    });

    const contentType = res.headers.get('content-type') || '';
    if (res.ok && contentType.includes('application/json')) {
      const data = await res.json();
      if (data && data.synthesis && (data.synthesis.macroSummary || data.synthesis.playbookSteps)) {
        if (!data.synthesis.directionSpikeDecision && evaluationResult.mathematicalExpectation) {
          data.synthesis.directionSpikeDecision = calculateDirectionSpikeDecision(
            event,
            evaluationResult.mathematicalExpectation,
            evaluationResult.confirmationPillars,
            data.synthesis
          );
        }
        return { synthesis: data.synthesis, source: 'backend-ai' };
      }
    }
  } catch {
    // Fallback to deterministic institutional synthesis below
  }

  const fallback = generateInstitutionalSynthesisFallback(event, evaluationResult);
  return { synthesis: fallback, source: 'macro-engine-synthesis' };
}
