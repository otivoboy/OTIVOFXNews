import React, { useState, useMemo } from 'react';
import { 
  BookOpen, 
  Search, 
  TrendingUp, 
  TrendingDown, 
  Compass, 
  Layers, 
  Globe, 
  ShieldAlert, 
  Zap, 
  Activity, 
  Flame, 
  CheckCircle2, 
  Scale, 
  ArrowRight, 
  ExternalLink, 
  Sliders, 
  DollarSign, 
  Percent, 
  Building2, 
  HelpCircle,
  Clock,
  Sparkles,
  ChevronRight
} from 'lucide-react';
import { MACRO_KNOWLEDGE_TOPICS, MACRO_KNOWLEDGE_QUIZ_QUESTIONS, MacroKnowledgeTopic } from '../data/macroKnowledgeBase';

interface MacroKnowledgePlaybookSectionProps {
  onSelectEventTopic?: (code: string) => void;
  onLaunchQuizTopic?: (topicId: string) => void;
}

export const MacroKnowledgePlaybookSection: React.FC<MacroKnowledgePlaybookSectionProps> = ({
  onSelectEventTopic,
  onLaunchQuizTopic,
}) => {
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedCategory, setSelectedCategory] = useState<'ALL' | 'INFLATION_LABOR' | 'CENTRAL_BANKS_RATES' | 'INTERBANK_LIQUIDITY'>('ALL');
  const [selectedTopicId, setSelectedTopicId] = useState<string>('cpi-inflation');
  
  // Interactive Simulator state for the selected topic
  const [activeScenarioIndex, setActiveScenarioIndex] = useState<number>(0);

  // Filter topics
  const filteredTopics = useMemo(() => {
    return MACRO_KNOWLEDGE_TOPICS.filter((t) => {
      const matchCategory = selectedCategory === 'ALL' || t.category === selectedCategory;
      const matchSearch = 
        t.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        t.tagline.toLowerCase().includes(searchQuery.toLowerCase()) ||
        t.code.toLowerCase().includes(searchQuery.toLowerCase()) ||
        t.overview.toLowerCase().includes(searchQuery.toLowerCase());
      return matchCategory && matchSearch;
    });
  }, [searchQuery, selectedCategory]);

  const activeTopic = useMemo(() => {
    const found = MACRO_KNOWLEDGE_TOPICS.find((t) => t.id === selectedTopicId);
    return found || MACRO_KNOWLEDGE_TOPICS[0];
  }, [selectedTopicId]);

  // When switching topic, reset scenario index if out of bounds
  const currentScenario = useMemo(() => {
    if (!activeTopic.scenarios || activeTopic.scenarios.length === 0) return null;
    return activeTopic.scenarios[Math.min(activeScenarioIndex, activeTopic.scenarios.length - 1)];
  }, [activeTopic, activeScenarioIndex]);

  return (
    <div className="space-y-6 w-full animate-in fade-in duration-200 text-[var(--ink)]">
      {/* 1. Header Banner */}
      <div className="bg-[var(--surface)] border border-[var(--line)] rounded-lg p-5 sm:p-6 relative overflow-hidden">
        <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
          <div className="space-y-1.5 max-w-3xl">
            <div className="flex items-center gap-2">
              <span className="p-1.5 rounded-lg bg-[var(--accent-tint)] text-[var(--accent)] border border-[var(--accent)]/30">
                <BookOpen className="w-5 h-5" />
              </span>
              <span className="text-xs font-mono font-bold uppercase tracking-wider text-[var(--accent)] bg-[var(--accent-tint)] px-2 py-0.5 rounded border border-[var(--accent)]/30">
                Macroeconomic Knowledge Base & Transmission Playbooks
              </span>
            </div>
            <h2 className="text-xl sm:text-2xl font-bold text-[var(--ink)] tracking-tight font-sans">
              Central Bank & Macroeconomic Transmission Playbook
            </h2>
            <p className="text-xs sm:text-sm text-[var(--muted)] leading-relaxed font-sans">
              Comprehensive institutional guide to Consumer Price Index (CPI), Non-Farm Payrolls (NFP), FOMC policy, Producer Price Index (PPI), Official Cash Rate (OCR), Overnight Money Markets, ECB 3-rate tiering, Swiss National Bank interventions, and BoJ Yen Carry Trade mechanics.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 self-start lg:self-center">
            <div className="bg-[var(--paper)] border border-[var(--line)] rounded-lg px-3 py-2 text-right">
              <div className="text-[10px] font-mono text-[var(--muted)] uppercase">Core Playbooks</div>
              <div className="text-base font-bold font-mono text-[var(--ink)]">10 Topics Active</div>
            </div>
            <div className="bg-[var(--paper)] border border-[var(--line)] rounded-lg px-3 py-2 text-right">
              <div className="text-[10px] font-mono text-[var(--muted)] uppercase">Market Coverage</div>
              <div className="text-base font-bold font-mono text-[var(--accent)]">100% Macro Synchronized</div>
            </div>
          </div>
        </div>

        {/* Search & Category Filter Bar */}
        <div className="mt-5 pt-4 border-t border-[var(--line)] flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
          {/* Category Tabs */}
          <div className="flex flex-wrap items-center gap-1.5">
            {[
              { id: 'ALL', label: 'All Playbooks (10)' },
              { id: 'INFLATION_LABOR', label: 'Inflation & Labor (CPI, NFP, PPI)' },
              { id: 'CENTRAL_BANKS_RATES', label: 'Central Banks & Rates (FOMC, Rates, OCR, ECB, SNB, BoJ)' },
              { id: 'INTERBANK_LIQUIDITY', label: 'Interbank Liquidity (Overnight Rate)' },
            ].map((cat) => (
              <button
                key={cat.id}
                onClick={() => setSelectedCategory(cat.id as any)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  selectedCategory === cat.id
                    ? 'bg-[var(--accent-solid)] text-white'
                    : 'bg-[var(--paper)] hover:bg-[var(--surface-alt)] text-[var(--muted)] hover:text-[var(--ink)] border border-[var(--line)]'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>

          {/* Search Input */}
          <div className="relative min-w-[240px]">
            <Search className="w-4 h-4 text-[var(--muted)] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search playbooks (e.g. CPI, NFP, OCR, BoJ, Carry Trade)..."
              className="w-full pl-9 pr-3 py-1.5 text-xs bg-[var(--paper)] border border-[var(--line)] rounded-lg text-[var(--ink)] placeholder:text-[var(--muted)] focus:outline-none focus:ring-1 focus:ring-[var(--accent)] focus:border-[var(--accent)]"
            />
          </div>
        </div>
      </div>

      {/* 2. Main 2-Column Knowledge Explorer Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Column: Topic Navigator List (4 Cols) */}
        <div className="lg:col-span-4 space-y-2">
          <div className="text-xs font-mono font-bold text-[var(--muted)] uppercase px-1 flex items-center justify-between">
            <span>Select Macro Playbook</span>
            <span>{filteredTopics.length} Topics</span>
          </div>

          <div className="space-y-2">
            {filteredTopics.map((topic) => {
              const isSelected = topic.id === activeTopic.id;
              return (
                <button
                  key={topic.id}
                  onClick={() => {
                    setSelectedTopicId(topic.id);
                    setActiveScenarioIndex(0);
                  }}
                  className={`w-full text-left p-3.5 rounded-lg border transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-[var(--surface-alt)] border-[var(--accent)] ring-1 ring-[var(--accent)]/30'
                      : 'bg-[var(--surface)] hover:bg-[var(--surface-alt)] border-[var(--line)]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-bold text-[var(--ink)] flex items-center gap-1.5 font-sans">
                      {topic.shortTitle}
                    </span>
                    <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded border ${topic.badgeColor}`}>
                      {topic.code}
                    </span>
                  </div>
                  <p className="text-[11px] text-[var(--muted)] line-clamp-2 mt-1 font-sans">
                    {topic.tagline}
                  </p>
                  <div className="flex items-center justify-between mt-2 pt-2 border-t border-[var(--line)] text-[10px] text-[var(--muted)] font-mono">
                    <span>{topic.centralBankOrAgency.split('/')[0]}</span>
                    <span className="flex items-center gap-1 text-[var(--accent)] font-bold">
                      View Playbook <ChevronRight className="w-3 h-3" />
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right Column: Selected Topic Deep Dive (8 Cols) */}
        <div className="lg:col-span-8 space-y-5">
          {/* Card Header & Overview */}
          <div className="bg-[var(--surface)] border border-[var(--line)] rounded-lg p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className={`text-xs font-mono font-bold px-2.5 py-0.5 rounded border ${activeTopic.badgeColor}`}>
                    {activeTopic.badge}
                  </span>
                  <span className="text-xs font-mono text-[var(--muted)]">
                    {activeTopic.releaseTiming}
                  </span>
                </div>
                <h3 className="text-lg sm:text-xl font-bold text-[var(--ink)] font-sans">
                  {activeTopic.title}
                </h3>
              </div>

              {onSelectEventTopic && (
                <button
                  onClick={() => onSelectEventTopic(activeTopic.code)}
                  className="px-3 py-1.5 bg-[var(--accent-tint)] hover:bg-[var(--accent)]/20 text-[var(--accent)] border border-[var(--accent)]/40 rounded-lg text-xs font-bold font-mono flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Zap className="w-3.5 h-3.5" />
                  Filter Calendar for {activeTopic.code}
                </button>
              )}
            </div>

            <p className="text-xs sm:text-sm text-[var(--ink)]/90 leading-relaxed font-sans bg-[var(--paper)] p-3.5 rounded-lg border border-[var(--line)]">
              {activeTopic.overview}
            </p>

            {/* Key Data Variants / Components (if present) */}
            {activeTopic.components && activeTopic.components.length > 0 && (
              <div className="space-y-2 pt-2">
                <div className="text-xs font-mono font-bold text-[var(--ink)] uppercase flex items-center gap-1.5">
                  <Layers className="w-3.5 h-3.5 text-[var(--muted)]" />
                  Key Data Variants & Sub-Components
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                  {activeTopic.components.map((comp, idx) => (
                    <div key={idx} className="bg-[var(--paper)] border border-[var(--line)] rounded-lg p-3 space-y-1">
                      <div className="text-xs font-bold text-[var(--ink)] font-sans">{comp.name}</div>
                      <div className="text-[11px] text-[var(--muted)] font-sans">{comp.role}</div>
                      <div className="text-[10px] text-[var(--muted)] font-mono pt-1 border-t border-[var(--line)]">
                        {comp.importance}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Regional Terminology / Equivalents (if present) */}
            {activeTopic.regionalEquivalents && activeTopic.regionalEquivalents.length > 0 && (
              <div className="space-y-2 pt-2">
                <div className="text-xs font-mono font-bold text-[var(--ink)] uppercase flex items-center gap-1.5">
                  <Globe className="w-3.5 h-3.5 text-[var(--muted)]" />
                  Global Regional Terminology & Equivalents
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="bg-[var(--paper)] border-b border-[var(--line)] text-[var(--muted)] font-mono uppercase text-[10px]">
                        <th className="py-2 px-3">Country / Region</th>
                        <th className="py-2 px-3">Central Bank</th>
                        <th className="py-2 px-3">Official Rate Name</th>
                        <th className="py-2 px-3">Operational Target</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--line)]">
                      {activeTopic.regionalEquivalents.map((reg, idx) => (
                        <tr key={idx} className="hover:bg-[var(--surface-alt)] transition-colors">
                          <td className="py-2 px-3 font-bold text-[var(--ink)] font-sans">{reg.country}</td>
                          <td className="py-2 px-3 text-[var(--muted)] font-sans">{reg.centralBank}</td>
                          <td className="py-2 px-3 font-mono font-bold text-[var(--accent)]">{reg.rateName}</td>
                          <td className="py-2 px-3 text-[var(--muted)] font-mono text-[11px]">{reg.benchmarkTarget}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Unique Policy Features (e.g. SNB Direct Interventions, BoJ Carry Trade, ECB 3-rate) */}
            {activeTopic.uniqueFeatures && activeTopic.uniqueFeatures.length > 0 && (
              <div className="space-y-2.5 pt-2">
                <div className="text-xs font-mono font-bold text-[var(--ink)] uppercase flex items-center gap-1.5">
                  <ShieldAlert className="w-3.5 h-3.5 text-[var(--status-warn)]" />
                  Unique Institutional Policy Features & Mechanics
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {activeTopic.uniqueFeatures.map((feat, idx) => (
                    <div key={idx} className="bg-[var(--status-warn-bg)] border border-[var(--status-warn)]/30 rounded-lg p-3.5 space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-[var(--ink)] font-sans">{feat.title}</span>
                        <span className="text-[10px] font-mono uppercase text-[var(--status-warn)] font-bold bg-[var(--paper)] px-1.5 py-0.5 rounded border border-[var(--status-warn)]/30">
                          {feat.subtitle}
                        </span>
                      </div>
                      <p className="text-xs text-[var(--ink)]/85 leading-relaxed font-sans">
                        {feat.description}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* 3. Interactive Scenario Matrix & Simulator */}
          <div className="bg-[var(--surface)] border border-[var(--line)] rounded-lg p-5 sm:p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[var(--line)]">
              <div className="space-y-0.5">
                <div className="flex items-center gap-1.5">
                  <Sliders className="w-4 h-4 text-[var(--accent)]" />
                  <h4 className="text-sm font-bold text-[var(--ink)] font-sans">
                    Scenario Matrix & Cross-Asset Reactions
                  </h4>
                </div>
                <p className="text-xs text-[var(--muted)] font-sans">
                  Toggle market scenarios to evaluate instant transmission vectors across US Dollar, Gold, Stocks, and Yields.
                </p>
              </div>

              {/* Scenario Toggle Pills */}
              <div className="flex items-center gap-1.5 p-1 bg-[var(--paper)] border border-[var(--line)] rounded-lg">
                {activeTopic.scenarios.map((sc, idx) => (
                  <button
                    key={idx}
                    onClick={() => setActiveScenarioIndex(idx)}
                    className={`px-2.5 py-1 rounded text-xs font-bold font-mono transition-all cursor-pointer ${
                      activeScenarioIndex === idx
                        ? 'bg-[var(--accent-solid)] text-white'
                        : 'text-[var(--muted)] hover:text-[var(--ink)] hover:bg-[var(--surface-alt)]'
                    }`}
                  >
                    Scenario {idx + 1}: {sc.scenarioName.split('(')[0].trim()}
                  </button>
                ))}
              </div>
            </div>

            {/* Active Scenario Quick Summary Banner */}
            {currentScenario && (
              <div className="bg-[var(--paper)] border border-[var(--line)] rounded-lg p-4 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-sm font-bold text-[var(--ink)] font-sans">
                    {currentScenario.scenarioName}
                  </span>
                  <span className="text-xs font-mono text-[var(--muted)]">
                    Condition: {currentScenario.condition}
                  </span>
                </div>

                {/* Scenario Asset Metric Badges */}
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 pt-1">
                  <div className="bg-[var(--surface)] border border-[var(--line)] rounded p-2 text-center">
                    <div className="text-[10px] font-mono text-[var(--muted)] uppercase">Inflation/Data</div>
                    <div className="text-xs font-bold font-mono mt-0.5 flex items-center justify-center gap-1">
                      {currentScenario.inflationOrMetricDirection === 'UP' ? (
                        <span className="text-[var(--status-pos)]">Up</span>
                      ) : (
                        <span className="text-[var(--status-neg)]">Down</span>
                      )}
                    </div>
                  </div>

                  <div className="bg-[var(--surface)] border border-[var(--line)] rounded p-2 text-center">
                    <div className="text-[10px] font-mono text-[var(--muted)] uppercase">Interest Rates</div>
                    <div className="text-xs font-bold font-mono mt-0.5 flex items-center justify-center gap-1">
                      {currentScenario.rateOutlook === 'UP' ? (
                        <span className="text-[var(--status-pos)]">Up</span>
                      ) : (
                        <span className="text-[var(--status-neg)]">Down</span>
                      )}
                    </div>
                  </div>

                  <div className="bg-[var(--surface)] border border-[var(--line)] rounded p-2 text-center">
                    <div className="text-[10px] font-mono text-[var(--muted)] uppercase">US Dollar (USD)</div>
                    <div className="text-xs font-bold font-mono mt-0.5 flex items-center justify-center gap-1">
                      {currentScenario.usdDirection === 'UP' ? (
                        <span className="text-[var(--status-pos)]">Up</span>
                      ) : (
                        <span className="text-[var(--status-neg)]">Down</span>
                      )}
                    </div>
                  </div>

                  <div className="bg-[var(--surface)] border border-[var(--line)] rounded p-2 text-center">
                    <div className="text-[10px] font-mono text-[var(--muted)] uppercase">Gold (XAU/USD)</div>
                    <div className="text-xs font-bold font-mono mt-0.5 flex items-center justify-center gap-1">
                      {currentScenario.goldDirection === 'UP' ? (
                        <span className="text-[var(--status-pos)]">Up</span>
                      ) : (
                        <span className="text-[var(--status-neg)]">Down</span>
                      )}
                    </div>
                  </div>

                  <div className="bg-[var(--surface)] border border-[var(--line)] rounded p-2 text-center col-span-2 sm:col-span-1">
                    <div className="text-[10px] font-mono text-[var(--muted)] uppercase">Stocks (Nasdaq/SPX)</div>
                    <div className="text-xs font-bold font-mono mt-0.5 flex items-center justify-center gap-1">
                      {currentScenario.stocksDirection === 'UP' ? (
                        <span className="text-[var(--status-pos)]">Up</span>
                      ) : (
                        <span className="text-[var(--status-neg)]">Down</span>
                      )}
                    </div>
                  </div>
                </div>

                <p className="text-xs text-[var(--muted)] font-sans pt-1">
                  <strong className="text-[var(--ink)]">Transmission Verdict:</strong> {currentScenario.details}
                </p>
              </div>
            )}

            {/* Asset Impact Breakdown Table */}
            <div className="space-y-2 pt-2">
              <div className="text-xs font-mono font-bold text-[var(--ink)] uppercase flex items-center gap-1.5">
                <Scale className="w-3.5 h-3.5 text-[var(--muted)]" />
                Detailed Asset Breakdown & Transmission Mechanics
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-[var(--paper)] border-b border-[var(--line)] text-[var(--muted)] font-mono uppercase text-[10px]">
                      <th className="py-2 px-3">Asset / Symbol</th>
                      <th className="py-2 px-3">Hawkish Move (Rates Up)</th>
                      <th className="py-2 px-3">Dovish Move (Rates Down)</th>
                      <th className="py-2 px-3">Core Transmission Dynamics</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--line)]">
                    {activeTopic.assetImpacts.map((asset, idx) => (
                      <tr key={idx} className="hover:bg-[var(--surface-alt)] transition-colors">
                        <td className="py-2.5 px-3 font-bold text-[var(--ink)] font-sans">
                          {asset.assetName}
                          <div className="text-[10px] font-mono text-[var(--muted)]">{asset.symbol}</div>
                        </td>
                        <td className="py-2.5 px-3 font-mono font-bold">
                          {asset.hawkishMove === 'UP' ? (
                            <span className="text-[var(--status-pos)] bg-[var(--status-pos-bg)] px-2 py-0.5 rounded border border-[var(--status-pos)]/30">
                              {asset.hawkishLabel}
                            </span>
                          ) : (
                            <span className="text-[var(--status-neg)] bg-[var(--status-neg-bg)] px-2 py-0.5 rounded border border-[var(--status-neg)]/30">
                              {asset.hawkishLabel}
                            </span>
                          )}
                        </td>
                        <td className="py-2.5 px-3 font-mono font-bold">
                          {asset.dovishMove === 'UP' ? (
                            <span className="text-[var(--status-pos)] bg-[var(--status-pos-bg)] px-2 py-0.5 rounded border border-[var(--status-pos)]/30">
                              {asset.dovishLabel}
                            </span>
                          ) : (
                            <span className="text-[var(--status-neg)] bg-[var(--status-neg-bg)] px-2 py-0.5 rounded border border-[var(--status-neg)]/30">
                              {asset.dovishLabel}
                            </span>
                          )}
                        </td>
                        <td className="py-2.5 px-3 text-[var(--muted)] font-sans text-xs max-w-xs">
                          {asset.mechanism}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* 4. Why Markets Move This Way (Core Principles) */}
          <div className="bg-[var(--surface)] border border-[var(--line)] rounded-lg p-5 sm:p-6 space-y-3">
            <div className="flex items-center gap-2">
              <Zap className="w-4 h-4 text-[var(--status-warn)]" />
              <h4 className="text-sm font-bold text-[var(--ink)] font-sans">
                Why Markets Move This Way: Core Mathematical & Financial Principles
              </h4>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
              {activeTopic.principles.map((pr, idx) => (
                <div key={idx} className="bg-[var(--paper)] border border-[var(--line)] rounded-lg p-3.5 space-y-1.5">
                  <div className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-[var(--accent)]" />
                    <span className="text-xs font-bold text-[var(--ink)] font-sans">{pr.title}</span>
                  </div>
                  <p className="text-xs text-[var(--muted)] leading-relaxed font-sans pl-4">
                    {pr.description}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* 5. Macro Quiz & Interactive Practice Hub */}
          <div className="bg-[var(--surface-alt)] border border-[var(--accent)]/30 text-[var(--ink)] rounded-lg p-5 sm:p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="space-y-1 max-w-xl">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[var(--accent)]" />
                <span className="text-xs font-mono font-bold uppercase tracking-wider text-[var(--accent)]">
                  Institutional Macro Knowledge Test
                </span>
              </div>
              <h4 className="text-base font-bold font-sans text-[var(--ink)]">
                Mastered this {activeTopic.shortTitle} Playbook?
              </h4>
              <p className="text-xs text-[var(--muted)] leading-relaxed font-sans">
                Test your institutional macro intuition with scenario-based quiz questions covering CPI surprise vectors, FOMC Dot Plots, real yields, and BoJ Carry Trade dynamics.
              </p>
            </div>

            {onLaunchQuizTopic && (
              <button
                onClick={() => onLaunchQuizTopic(activeTopic.id)}
                className="px-4 py-2 bg-[var(--accent-solid)] hover:bg-[var(--accent-hover)] text-white font-bold rounded-lg text-xs font-mono transition-colors flex items-center gap-2 flex-shrink-0 cursor-pointer"
              >
                <span>Launch Macro Quiz</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
