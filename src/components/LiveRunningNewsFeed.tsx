import React, { useState, useMemo } from 'react';
import {
  Search,
  Check,
  Copy,
  RefreshCw,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { EconomicEvent, NormalizedNewsItem } from '../types';
import { soundManager } from '../utils/audio';
import { useLiveNews } from '../hooks/useLiveNews';
import { formatConfidence } from '../utils/directionHelper';

interface LiveRunningNewsFeedProps {
  event: EconomicEvent;
}

const generateDeskReferenceNotes = (event: EconomicEvent): NormalizedNewsItem[] => {
  const ccy = event.currency || 'USD';
  const code = event.code || 'MACRO';
  const refTime = event.timestamp;

  if (ccy === 'GBP' || code.includes('JOBLESS') || code.includes('CLAIMANT') || code.includes('BOE')) {
    return [
      {
        id: 'ref-gbp-1',
        headline: 'UK labor focus: private-sector regular wage growth remains the primary BoE policy constraint.',
        source: 'Desk reference',
        sourceType: 'REUTERS',
        timestamp: refTime,
        category: 'BREAKING',
        impactSentiment: 'HAWKISH',
        impactScore: 84,
        tickers: ['GBP/USD', 'EUR/GBP'],
        summary: 'Stubborn wage persistence limits near-term easing expectations and keeps front-end Sterling spreads supported.',
        isFlash: false,
        analysis: {
          expectedMove: 'GBP/USD bid above intraday support',
          horizon: 'intraday',
          confidence: 0.85,
          rationale: 'Wage persistence limits BoE easing room, keeping Sterling rate differentials supported.',
          expectedDirection: { USD: 'NEUTRAL', EUR: 'BEARISH' },
        },
      },
    ];
  }

  if (ccy === 'JPY' || code.includes('BOJ')) {
    return [
      {
        id: 'ref-jpy-1',
        headline: 'JPY desk watch: MoF verbal intervention risk increases around rapid one-sided USD/JPY moves.',
        source: 'Desk reference',
        sourceType: 'CENTRAL_BANK',
        timestamp: refTime,
        category: 'CENTRAL_BANK',
        impactSentiment: 'HAWKISH',
        impactScore: 88,
        tickers: ['USD/JPY', 'EUR/JPY'],
        summary: 'Rate-check warnings and BoJ wage-price normalization keep carry positioning sensitive to upside surprises.',
        isFlash: false,
        analysis: {
          expectedMove: 'USD/JPY reversal risk on official commentary',
          horizon: 'intraday',
          confidence: 0.86,
          rationale: 'Intervention threats trigger swift short-covering and speculative carry unwind.',
          expectedDirection: { JPY: 'BULLISH', USD: 'BEARISH' },
        },
      },
    ];
  }

  return [
    {
      id: 'ref-usd-1',
      headline: `Catalyst watch: ${event.title} focus centers on front-end yield repricing and core services trends.`,
      source: 'Desk reference',
      sourceType: 'BLOOMBERG',
      timestamp: refTime,
      category: 'MACRO_DATA',
      impactSentiment: 'HIGH_VOLATILITY',
      impactScore: 82,
      tickers: ['EUR/USD', 'USD/JPY', 'US10Y'],
      summary: 'Watch the 2-year Treasury reaction in the first five minutes after release to confirm whether the initial FX move holds.',
      isFlash: false,
      analysis: {
        expectedMove: 'Two-way volatility on release',
        horizon: 'intraday',
        confidence: 0.82,
        rationale: 'Front-end rate repricing dictates whether initial headline spikes extend into session trends.',
        expectedDirection: { USD: 'NEUTRAL' },
      },
    },
  ];
};

export const LiveRunningNewsFeed: React.FC<LiveRunningNewsFeedProps> = ({ event }) => {
  const [activeCategory, setActiveCategory] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [expandedAnalysisId, setExpandedAnalysisId] = useState<string | null>(null);

  const query = useMemo(() => {
    const ccy = event.currency || 'USD';
    const cleanTitle = (event.title || 'interest rate').replace(/[^a-zA-Z0-9 ]/g, '');
    return `${ccy} ${cleanTitle} macro news fx market`;
  }, [event.currency, event.title]);

  const { news: liveNews, isLoading, isLiveStreamConnected, refresh, lastFetched } = useLiveNews({
    query,
    category: activeCategory,
    pollIntervalMs: 20000,
  });

  const isUsingLiveWire = Boolean(liveNews && liveNews.length > 0);
  const effectiveNews: NormalizedNewsItem[] = useMemo(() => {
    if (liveNews && liveNews.length > 0) return liveNews;
    return generateDeskReferenceNotes(event);
  }, [liveNews, event]);

  const getTimeAgo = (timestamp: number) => {
    const diffSec = Math.max(1, Math.floor(Math.abs(Date.now() - timestamp) / 1000));
    if (diffSec < 60) return `${diffSec}s ago`;
    const diffMin = Math.floor(diffSec / 60);
    if (diffMin < 60) return `${diffMin}m ago`;
    return `${Math.floor(diffMin / 60)}h ago`;
  };

  const filteredNews = useMemo(() => {
    return effectiveNews.filter((item) => {
      if (activeCategory !== 'ALL' && item.category !== activeCategory) return false;
      if (searchQuery.trim() !== '') {
        const q = searchQuery.toLowerCase();
        const inHeadline = item.headline.toLowerCase().includes(q);
        const inSource = item.source.toLowerCase().includes(q);
        const inSummary = (item.summary || '').toLowerCase().includes(q);
        const inTickers = item.tickers.some((t) => t.toLowerCase().includes(q));
        if (!inHeadline && !inSource && !inSummary && !inTickers) return false;
      }
      return true;
    });
  }, [effectiveNews, activeCategory, searchQuery]);

  const handleCopyHeadline = (item: NormalizedNewsItem) => {
    const parts = [
      `${item.source}: ${item.headline}`,
      item.summary ? `Summary: ${item.summary}` : '',
      item.analysis ? `Expected move: ${item.analysis.expectedMove}` : '',
    ]
      .filter(Boolean)
      .join('\n');

    navigator.clipboard.writeText(parts);
    setCopiedId(item.id);
    soundManager.playStepTick();
    setTimeout(() => setCopiedId(null), 1800);
  };

  const toggleAnalysis = (id: string) => {
    soundManager.playStepTick();
    setExpandedAnalysisId((prev) => (prev === id ? null : id));
  };

  return (
    <div className="space-y-3">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <h3 className="text-[14px] font-semibold text-[var(--ink)]">
            Headline wire
          </h3>
          <span className="text-[12px] text-[var(--muted)]">
            {isUsingLiveWire ? (isLiveStreamConnected ? 'Live RSS' : 'Polling') : 'Desk reference'}
          </span>
        </div>

        <button
          onClick={() => {
            soundManager.playStepTick();
            refresh();
          }}
          disabled={isLoading}
          className="flex items-center gap-1 px-2 py-1 text-[12px] font-medium text-[var(--ink)] bg-[var(--paper)] border border-[var(--line)] rounded-[6px] hover:bg-[var(--surface-alt)] transition-colors duration-150 cursor-pointer disabled:opacity-50"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
          <span>{isLoading ? 'Syncing' : 'Sync'}</span>
        </button>
      </div>

      {/* Filters & Search */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1 flex-wrap">
          {[
            { id: 'ALL', label: 'All' },
            { id: 'BREAKING', label: 'Breaking' },
            { id: 'CENTRAL_BANK', label: 'Central bank' },
            { id: 'MACRO_DATA', label: 'Data' },
          ].map((cat) => (
            <button
              key={cat.id}
              onClick={() => {
                setActiveCategory(cat.id);
                soundManager.playStepTick();
              }}
              className={`text-[12px] px-2 py-1 rounded-[6px] transition-colors duration-150 cursor-pointer border ${
                activeCategory === cat.id
                  ? 'bg-[var(--accent-tint)] text-[var(--accent)] border-[var(--accent)] font-medium'
                  : 'bg-[var(--paper)] text-[var(--muted)] border-[var(--line)] hover:text-[var(--ink)]'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        <div className="relative min-w-[160px] flex-1 max-w-[220px]">
          <Search className="w-3.5 h-3.5 text-[var(--muted)] absolute left-2.5 top-2 pointer-events-none" />
          <input
            type="text"
            placeholder="Filter headlines"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-[var(--paper)] border border-[var(--line)] rounded-[6px] pl-8 pr-2 py-1 text-[12px] text-[var(--ink)] placeholder:text-[var(--muted)] focus:outline-none focus:border-[var(--accent)]"
          />
        </div>
      </div>

      {/* Wire List */}
      <div className="border border-[var(--line)] rounded-[6px] divide-y divide-[var(--line)] max-h-[320px] overflow-y-auto bg-[var(--surface)]">
        {filteredNews.length > 0 ? (
          filteredNews.map((item) => {
            const isHawkish = item.impactSentiment === 'HAWKISH';
            const isDovish = item.impactSentiment === 'DOVISH';
            const isExpanded = expandedAnalysisId === item.id;
            const hasAnalysis = Boolean(item.analysis);

            return (
              <div key={item.id} className="p-3 space-y-2">
                <div className="flex items-center justify-between gap-2 text-[12px] text-[var(--muted)]">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-medium text-[var(--ink)]">{item.source}</span>
                    {isHawkish && (
                      <span className="text-[var(--status-neg)] font-medium">Hawkish</span>
                    )}
                    {isDovish && (
                      <span className="text-[var(--status-pos)] font-medium">Dovish</span>
                    )}
                    {item.analysis?.horizon && <span>· {item.analysis.horizon}</span>}
                  </div>

                  <div className="flex items-center gap-2 tabular-nums">
                    <span>
                      {new Date(item.timestamp).toLocaleTimeString('en-US', {
                        timeZone: 'UTC',
                        hour: '2-digit',
                        minute: '2-digit',
                        hour12: false,
                      })}{' '}
                      UTC
                    </span>
                    <button
                      onClick={() => handleCopyHeadline(item)}
                      title="Copy headline"
                      className="text-[var(--muted)] hover:text-[var(--ink)] transition-colors duration-150 cursor-pointer"
                    >
                      {copiedId === item.id ? (
                        <Check className="w-3.5 h-3.5 text-[var(--status-pos)]" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>
                </div>

                <h4 className="text-[13px] font-medium text-[var(--ink)] leading-snug">
                  {item.url ? (
                    <a
                      href={item.url}
                      target="_blank"
                      rel="noreferrer noopener"
                      className="hover:underline underline-offset-2"
                    >
                      {item.headline}
                    </a>
                  ) : (
                    item.headline
                  )}
                </h4>

                {item.summary && (
                  <p className="text-[12px] text-[var(--muted)] max-w-[70ch] leading-normal">
                    {item.summary}
                  </p>
                )}

                {hasAnalysis && (
                  <div className="pt-1">
                    <button
                      type="button"
                      onClick={() => toggleAnalysis(item.id)}
                      className="flex items-center justify-between w-full text-left text-[12px] text-[var(--muted)] hover:text-[var(--ink)] py-1 cursor-pointer transition-colors duration-150"
                    >
                      <span>
                        Impact: <strong className="font-medium text-[var(--ink)]">{item.analysis?.structuredMove?.formatted || item.analysis?.expectedMove}</strong> ({formatConfidence(item.analysis?.confidence).formatted})
                      </span>
                      {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                    </button>

                    {isExpanded && (
                      <div className="mt-2 p-2 bg-[var(--paper)] border border-[var(--line)] rounded-[6px] space-y-2 text-[12px]">
                        <p className="text-[var(--ink)] max-w-[70ch] leading-normal">
                          {item.analysis?.rationale}
                        </p>
                        {item.analysis?.expectedDirection && (
                          <div className="flex flex-wrap gap-2 text-[var(--muted)]">
                            {Object.entries(item.analysis.expectedDirection).map(([asset, dir]) => (
                              <span key={asset} className="tabular-nums">
                                {asset}: <strong className="font-medium text-[var(--ink)]">{dir}</strong>
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })
        ) : (
          <div className="p-4 text-[13px] text-[var(--muted)]">
            No headlines match &ldquo;{searchQuery}&rdquo;. Clear the search filter to view all wire updates.
          </div>
        )}
      </div>

      {lastFetched && (
        <div className="text-[12px] text-[var(--muted)] tabular-nums">
          {filteredNews.length} items · Updated {getTimeAgo(lastFetched)}
        </div>
      )}
    </div>
  );
};
