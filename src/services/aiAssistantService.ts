import { AiChatMessage, AiQuizQuestion, AiAppContextSummary, AiChatAttachment } from '../types';

/**
 * Send chat message to Gemini AI Assistant via server-side endpoint with full real-time app context & multimodal attachments
 */
export async function sendAiAssistantMessage(
  message: string,
  history: AiChatMessage[],
  appContext: AiAppContextSummary,
  customApiKey?: string,
  attachments?: AiChatAttachment[]
): Promise<{ reply: string; model: string }> {
  const res = await fetch('/api/ai-assistant/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      message,
      conversationHistory: history.slice(-24).map((h) => ({
        role: h.role,
        text: h.text,
        attachments: h.attachments?.map((a) => ({
          name: a.name,
          type: a.type,
          extractedText: a.extractedText,
        })),
      })),
      appContext,
      customApiKey,
      attachments: attachments && attachments.length > 0 ? attachments.map(a => ({
        name: a.name,
        type: a.type,
        mimeType: a.mimeType,
        data: a.data,
        extractedText: a.extractedText,
      })) : [],
    }),
  });

  const data = await res.json().catch(() => ({}));
  if (res.ok && data && data.reply) {
    return { reply: data.reply, model: data.model || 'OTIVO AI' };
  }

  throw new Error(
    data?.error ||
      'AI Assistant is currently unavailable. Please configure GEMINI_API_KEY on the server (or enter a key in Settings) and retry.'
  );
}

/**
 * Utility to strip markdown asterisks and format cleanly with spaces, numbers, dots, and roman numerals
 */
export function cleanAssistantText(text: string): string {
  if (!text) return '';
  return text
    .replace(/\*\*\*(.*?)\*\*\*/g, '$1')
    .replace(/\*\*(.*?)\*\*/g, '$1')
    .replace(/\*(.*?)\*/g, '$1')
    .replace(/_{2,}(.*?)_{2,}/g, '$1')
    .replace(/_(.*?)_/g, '$1')
    .replace(/`{3}[\w]*\n?/g, '')
    .replace(/`{3}/g, '')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/^###\s+(.*)$/gm, '$1')
    .replace(/^##\s+(.*)$/gm, '$1')
    .replace(/^#\s+(.*)$/gm, '$1')
    .replace(/^\s*[-*]\s+/gm, '   • ')
    .trim();
}

/**
 * Generate interactive macro quiz questions via server-side endpoint with local fallback bank
 */
export async function generateAiQuizQuestions(
  topic: string,
  count: number = 3,
  difficulty: 'Beginner' | 'Intermediate' | 'Pro Macro' = 'Intermediate',
  appContext: AiAppContextSummary,
  customApiKey?: string
): Promise<{ questions: AiQuizQuestion[]; source: string }> {
  try {
    const res = await fetch('/api/ai-assistant/quiz', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        topic,
        count,
        difficulty,
        appContext,
        customApiKey,
      }),
    });

    if (res.ok) {
      const data = await res.json();
      if (data && Array.isArray(data.questions) && data.questions.length > 0) {
        return { questions: data.questions, source: data.source || 'backend-ai' };
      }
    }
  } catch {
    // Continue to fallback bank
  }

  const fallbackQuestions: AiQuizQuestion[] = [
    {
      id: `fb_q1_${Date.now()}`,
      question: appContext.selectedEvent
        ? `In the context of ${appContext.selectedEvent.title} (${appContext.selectedEvent.country}), what is the primary transmission mechanism from headline surprises into currency valuations?`
        : 'When US Core PCE prints +0.3% above consensus, how does the bond market transmit this into spot FX pairs?',
      options: [
        'Front-end sovereign yields surge, widening interest rate differentials and attracting cross-border capital flow into the domestic currency',
        'Long-term yields fall immediately as inflation signals impending economic contraction',
        'Currency depreciates because higher inflation reduces purchasing power immediately regardless of rates',
        'FX volatility collapses to zero as central banks provide unlimited swap lines',
      ],
      correctAnswerIndex: 0,
      explanation: 'In modern institutional FX trading, short-term rate differentials (e.g. US 2Y vs German 2Y Bunds) dominate currency momentum. An upside inflation surprise leads to higher expected policy rates, widening the yield spread in favor of the higher-yielding currency.',
      topic: 'Inflation & Rate Differentials',
      difficulty: 'Intermediate',
      relatedEventCode: appContext.selectedEvent?.code,
    },
    {
      id: `fb_q2_${Date.now()}`,
      question: 'Why does Spot Gold (XAU/USD) typically experience strong selling pressure when US 10-Year Real Yields (TIPS) spike higher?',
      options: [
        'Gold is a non-yielding asset; as inflation-adjusted real bond yields rise, holding risk-free government debt becomes more attractive than holding zero-yield gold',
        'Gold automatically converts into physical US Dollars inside central bank reserves',
        'Real yields only affect corporate credit spreads and have zero impact on precious metals',
        'Gold only drops when global equity indices rally by more than 5%',
      ],
      correctAnswerIndex: 0,
      explanation: 'Gold provides no dividend or interest coupon. When real risk-free yields increase, the opportunity cost of holding non-yielding Gold increases, resulting in institutional capital reallocation from precious metals into sovereign debt.',
      topic: 'Intermarket Mechanics',
      difficulty: 'Pro Macro',
      relatedAsset: 'XAU/USD',
    },
    {
      id: `fb_q3_${Date.now()}`,
      question: 'What is a "Hawkish Pause" by a Central Bank (e.g., Federal Reserve or ECB)?',
      options: [
        'The central bank leaves policy rates unchanged at the current meeting, but strongly signals readiness to hike further or maintain peak rates for longer via forward guidance and dot plot revisions',
        'The central bank cuts interest rates by 50bps while warning of hyperinflation',
        'The central bank buys sovereign bonds aggressively to lower 10-year borrowing costs',
        'The central bank pauses all monetary policy discussions until the next fiscal year',
      ],
      correctAnswerIndex: 0,
      explanation: 'A hawkish pause allows policy makers to assess incoming economic prints while preventing premature market easing by emphasizing that interest rates will stay higher for longer.',
      topic: 'Central Banking Policy',
      difficulty: 'Intermediate',
    },
    {
      id: `fb_q4_${Date.now()}`,
      question: 'If a trader has a $50,000 account and wants to risk exactly 1.0% ($500) on a EUR/USD trade with a 25-pip stop loss, what position size (in standard lots, $10/pip per standard lot) should they execute?',
      options: [
        '2.0 Standard Lots ($20/pip * 25 pips = $500 risk)',
        '0.5 Standard Lots ($5/pip * 25 pips = $125 risk)',
        '5.0 Standard Lots ($50/pip * 25 pips = $1,250 risk)',
        '1.0 Standard Lot ($10/pip * 25 pips = $250 risk)',
      ],
      correctAnswerIndex: 0,
      explanation: 'Risk Capital = $50,000 * 1% = $500. With a 25-pip stop loss, maximum dollar risk per pip is $500 / 25 pips = $20/pip. Since 1 standard lot = $10/pip on EUR/USD, the exact sizing is 2.0 standard lots.',
      topic: 'Risk Management & Position Sizing',
      difficulty: 'Beginner',
    },
  ];

  return { questions: fallbackQuestions.slice(0, count), source: 'macro-engine-question-bank' };
}
