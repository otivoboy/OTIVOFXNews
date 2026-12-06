import React, { useEffect, useState } from 'react';
import { Info, Minus } from 'lucide-react';
import { EconomicEvent } from '../types';
import { ForexFactoryIcon } from './ForexFactoryIcon';

export type ImpactFilterKey = 'HIGH' | 'MEDIUM' | 'LOW' | 'NONE';

export type CalendarEventType =
  | 'Growth'
  | 'Inflation'
  | 'Employment'
  | 'Central Bank'
  | 'Bonds'
  | 'Housing'
  | 'Consumer Surveys'
  | 'Business Surveys'
  | 'Speeches'
  | 'Misc';

export type CalendarCurrency = 'AUD' | 'CAD' | 'CHF' | 'CNY' | 'EUR' | 'GBP' | 'JPY' | 'NZD' | 'USD';

export type CalendarDefaultView = 'Today' | 'Tomorrow' | 'This Week' | 'Next Week' | 'Past Week';

export interface CalendarFilterSettings {
  impacts: ImpactFilterKey[];
  eventTypes: CalendarEventType[];
  currencies: CalendarCurrency[];
  defaultView: CalendarDefaultView;
}

export const ALL_IMPACTS: ImpactFilterKey[] = ['HIGH', 'MEDIUM', 'LOW', 'NONE'];

export const EVENT_TYPE_LEFT_COL: CalendarEventType[] = [
  'Growth',
  'Inflation',
  'Employment',
  'Central Bank',
  'Bonds',
];

export const EVENT_TYPE_RIGHT_COL: CalendarEventType[] = [
  'Housing',
  'Consumer Surveys',
  'Business Surveys',
  'Speeches',
  'Misc',
];

export const ALL_EVENT_TYPES: CalendarEventType[] = [
  ...EVENT_TYPE_LEFT_COL,
  ...EVENT_TYPE_RIGHT_COL,
];

export const ALL_CURRENCIES: CalendarCurrency[] = [
  'AUD',
  'CAD',
  'CHF',
  'CNY',
  'EUR',
  'GBP',
  'JPY',
  'NZD',
  'USD',
];

export const DEFAULT_CALENDAR_FILTER: CalendarFilterSettings = {
  impacts: [...ALL_IMPACTS],
  eventTypes: [...ALL_EVENT_TYPES],
  currencies: [...ALL_CURRENCIES],
  defaultView: 'This Week',
};

export function isCustomCalendarFilterActive(settings: CalendarFilterSettings): boolean {
  return (
    settings.impacts.length < ALL_IMPACTS.length ||
    settings.eventTypes.length < ALL_EVENT_TYPES.length ||
    settings.currencies.length < ALL_CURRENCIES.length
  );
}

export function getEventImpactKey(event: EconomicEvent): ImpactFilterKey {
  const imp = String(event.importance || '').toUpperCase();
  const titleLower = (event.title || '').toLowerCase();
  if (titleLower.includes('bank holiday') || titleLower.includes('daylight saving')) {
    return 'NONE';
  }
  if (imp === 'HIGH') return 'HIGH';
  if (imp === 'MEDIUM') return 'MEDIUM';
  if (imp === 'LOW') return 'LOW';
  return 'NONE';
}

export function getEventCategories(event: EconomicEvent): CalendarEventType[] {
  const title = (event.title || '').toLowerCase();
  const code = event.code;
  const matched = new Set<CalendarEventType>();

  // Speeches
  if (
    title.includes('speaks') ||
    title.includes('speech') ||
    title.includes('remarks') ||
    title.includes('testimony') ||
    title.includes('press conference') ||
    title.includes('address')
  ) {
    matched.add('Speeches');
  }

  // Central Bank
  if (
    ['FOMC', 'BOJ'].includes(code) ||
    title.includes('interest rate') ||
    title.includes('rate decision') ||
    title.includes('cash rate') ||
    title.includes('overnight rate') ||
    title.includes('policy rate') ||
    title.includes('bank rate') ||
    title.includes('refinancing rate') ||
    title.includes('rate statement') ||
    title.includes('monetary policy') ||
    title.includes('fomc') ||
    title.includes('federal funds') ||
    title.includes('rba') ||
    title.includes('rbnz') ||
    title.includes('boc') ||
    title.includes('snb') ||
    title.includes('ecb') ||
    title.includes('boe') ||
    title.includes('boj') ||
    title.includes('minutes') ||
    title.includes('projections') ||
    title.includes('reserve balances') ||
    title.includes('press conference')
  ) {
    matched.add('Central Bank');
  }

  // Inflation
  if (
    ['CPI', 'PPI', 'PCE'].includes(code) ||
    title.includes('cpi') ||
    title.includes('ppi') ||
    title.includes('pce') ||
    title.includes('inflation') ||
    title.includes('consumer price') ||
    title.includes('producer price') ||
    title.includes('price index') ||
    title.includes('import prices') ||
    title.includes('export prices') ||
    title.includes('hicp') ||
    title.includes('wage') ||
    title.includes('hourly earnings')
  ) {
    matched.add('Inflation');
  }

  // Employment
  if (
    ['NFP', 'JOBLESS_CLAIMS'].includes(code) ||
    title.includes('employment') ||
    title.includes('unemployment') ||
    title.includes('payroll') ||
    title.includes('non-farm') ||
    title.includes('non farm') ||
    title.includes('jobless') ||
    title.includes('claims') ||
    title.includes('claimant') ||
    title.includes('jolts') ||
    title.includes('labor') ||
    title.includes('labour') ||
    title.includes('job advertisements') ||
    title.includes('earnings')
  ) {
    matched.add('Employment');
  }

  // Growth
  if (
    ['GDP', 'RETAIL_SALES'].includes(code) ||
    title.includes('gdp') ||
    title.includes('gross domestic') ||
    title.includes('retail sales') ||
    title.includes('industrial production') ||
    title.includes('manufacturing production') ||
    title.includes('factory orders') ||
    title.includes('durable goods') ||
    title.includes('trade balance') ||
    title.includes('balance of trade') ||
    title.includes('exports') ||
    title.includes('imports') ||
    title.includes('current account') ||
    title.includes('personal spending') ||
    title.includes('household spending') ||
    title.includes('construction output')
  ) {
    matched.add('Growth');
  }

  // Bonds
  if (
    title.includes('bond') ||
    title.includes('auction') ||
    title.includes('treasury') ||
    title.includes('yield') ||
    title.includes('gilt') ||
    title.includes('bund') ||
    title.includes('10-y') ||
    title.includes('30-y') ||
    title.includes('2-y') ||
    title.includes('5-y') ||
    title.includes('note')
  ) {
    matched.add('Bonds');
  }

  // Housing
  if (
    title.includes('housing') ||
    title.includes('home sales') ||
    title.includes('building permits') ||
    title.includes('house price') ||
    title.includes('mortgage') ||
    title.includes('construction pmi') ||
    title.includes('hpi')
  ) {
    matched.add('Housing');
  }

  // Consumer Surveys
  if (
    title.includes('consumer confidence') ||
    title.includes('consumer sentiment') ||
    title.includes('uom') ||
    title.includes('michigan') ||
    title.includes('gfk') ||
    title.includes('household confidence') ||
    title.includes('consumer climate')
  ) {
    matched.add('Consumer Surveys');
  }

  // Business Surveys
  if (
    code === 'PMI' ||
    title.includes('pmi') ||
    title.includes('ism') ||
    title.includes('zew') ||
    title.includes('ifo') ||
    title.includes('tankan') ||
    title.includes('business confidence') ||
    title.includes('business nz') ||
    title.includes('nab ') ||
    title.includes('anz ') ||
    title.includes('sentix') ||
    title.includes('leading index') ||
    title.includes('manufacturing index') ||
    title.includes('nfib')
  ) {
    matched.add('Business Surveys');
  }

  if (matched.size === 0) {
    matched.add('Misc');
  }

  return Array.from(matched);
}

interface CalendarFilterModalProps {
  isOpen: boolean;
  settings: CalendarFilterSettings;
  onApply: (next: CalendarFilterSettings) => void;
  onRemoveFilter: () => void;
  onClose: () => void;
}

export const CalendarFilterModal: React.FC<CalendarFilterModalProps> = ({
  isOpen,
  settings,
  onApply,
  onRemoveFilter,
  onClose,
}) => {
  const [draft, setDraft] = useState<CalendarFilterSettings>(settings);

  useEffect(() => {
    if (isOpen) {
      setDraft(settings);
    }
  }, [isOpen, settings]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const toggleImpact = (key: ImpactFilterKey) => {
    setDraft((prev) => ({
      ...prev,
      impacts: prev.impacts.includes(key)
        ? prev.impacts.filter((i) => i !== key)
        : [...prev.impacts, key],
    }));
  };

  const toggleEventType = (type: CalendarEventType) => {
    setDraft((prev) => ({
      ...prev,
      eventTypes: prev.eventTypes.includes(type)
        ? prev.eventTypes.filter((t) => t !== type)
        : [...prev.eventTypes, type],
    }));
  };

  const toggleCurrency = (cur: CalendarCurrency) => {
    setDraft((prev) => ({
      ...prev,
      currencies: prev.currencies.includes(cur)
        ? prev.currencies.filter((c) => c !== cur)
        : [...prev.currencies, cur],
    }));
  };

  const renderCheckbox = (checked: boolean, onChange: () => void, ariaLabel: string) => (
    <input
      type="checkbox"
      checked={checked}
      onChange={onChange}
      aria-label={ariaLabel}
      className="w-4 h-4 rounded-[3px] accent-[#2563EB] bg-[var(--paper)] border border-[var(--line)] cursor-pointer flex-shrink-0"
    />
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Calendar Filter Settings"
    >
      <div
        className="w-full max-w-[680px] bg-[var(--surface)] border border-[var(--line)] rounded-[6px] p-4 space-y-3 text-[var(--ink)]"
        style={{ boxShadow: 'var(--shadow-menu)' }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Main Two-Column Grid */}
        <div className="grid grid-cols-1 md:grid-cols-[1fr_220px] gap-3">
          {/* Left Column: Expected Impact + Event Types */}
          <div className="space-y-3">
            {/* Expected Impact */}
            <div className="bg-[var(--paper)] border border-[var(--line)] rounded-[6px] p-4">
              <div className="flex items-center gap-1.5 mb-3 text-[14px]">
                <span className="font-semibold text-[var(--ink)]">Expected Impact</span>
                <span className="text-[var(--muted)]">(</span>
                <button
                  type="button"
                  onClick={() => setDraft((prev) => ({ ...prev, impacts: [...ALL_IMPACTS] }))}
                  className="text-[var(--accent)] hover:underline underline-offset-2 cursor-pointer"
                >
                  all
                </button>
                <span className="text-[var(--muted)]">,</span>
                <button
                  type="button"
                  onClick={() => setDraft((prev) => ({ ...prev, impacts: [] }))}
                  className="text-[var(--accent)] hover:underline underline-offset-2 cursor-pointer"
                >
                  none
                </button>
                <span className="text-[var(--muted)]">)</span>
              </div>

              <div className="flex flex-wrap items-center gap-6">
                {ALL_IMPACTS.map((impactKey) => {
                  const label =
                    impactKey === 'HIGH'
                      ? 'High impact'
                      : impactKey === 'MEDIUM'
                      ? 'Medium impact'
                      : impactKey === 'LOW'
                      ? 'Low impact'
                      : 'Non-economic';
                  return (
                    <label
                      key={impactKey}
                      title={label}
                      className="inline-flex items-center gap-2 cursor-pointer select-none"
                    >
                      {renderCheckbox(
                        draft.impacts.includes(impactKey),
                        () => toggleImpact(impactKey),
                        label
                      )}
                      <ForexFactoryIcon impact={impactKey} title={label} className="w-5 h-4" />
                    </label>
                  );
                })}
              </div>
            </div>

            {/* Event Types */}
            <div className="bg-[var(--paper)] border border-[var(--line)] rounded-[6px] p-4">
              <div className="flex items-center gap-1.5 mb-3 text-[14px]">
                <span className="font-semibold text-[var(--ink)]">Event Types</span>
                <span className="text-[var(--muted)]">(</span>
                <button
                  type="button"
                  onClick={() => setDraft((prev) => ({ ...prev, eventTypes: [...ALL_EVENT_TYPES] }))}
                  className="text-[var(--accent)] hover:underline underline-offset-2 cursor-pointer"
                >
                  all
                </button>
                <span className="text-[var(--muted)]">,</span>
                <button
                  type="button"
                  onClick={() => setDraft((prev) => ({ ...prev, eventTypes: [] }))}
                  className="text-[var(--accent)] hover:underline underline-offset-2 cursor-pointer"
                >
                  none
                </button>
                <span className="text-[var(--muted)]">)</span>
              </div>

              <div className="grid grid-cols-2 gap-x-6 gap-y-2.5 text-[13px]">
                <div className="space-y-2.5">
                  {EVENT_TYPE_LEFT_COL.map((type) => (
                    <label
                      key={type}
                      className="flex items-center gap-2.5 cursor-pointer select-none hover:text-white"
                    >
                      {renderCheckbox(
                        draft.eventTypes.includes(type),
                        () => toggleEventType(type),
                        type
                      )}
                      <span>{type}</span>
                    </label>
                  ))}
                </div>
                <div className="space-y-2.5">
                  {EVENT_TYPE_RIGHT_COL.map((type) => (
                    <label
                      key={type}
                      className="flex items-center gap-2.5 cursor-pointer select-none hover:text-white"
                    >
                      {renderCheckbox(
                        draft.eventTypes.includes(type),
                        () => toggleEventType(type),
                        type
                      )}
                      <span>{type}</span>
                    </label>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Right Column: Currencies */}
          <div className="bg-[var(--paper)] border border-[var(--line)] rounded-[6px] p-4">
            <div className="flex items-center gap-1.5 mb-3 text-[14px]">
              <span className="font-semibold text-[var(--ink)]">Currencies</span>
              <span className="text-[var(--muted)]">(</span>
              <button
                type="button"
                onClick={() => setDraft((prev) => ({ ...prev, currencies: [...ALL_CURRENCIES] }))}
                className="text-[var(--accent)] hover:underline underline-offset-2 cursor-pointer"
              >
                all
              </button>
              <span className="text-[var(--muted)]">,</span>
              <button
                type="button"
                onClick={() => setDraft((prev) => ({ ...prev, currencies: [] }))}
                className="text-[var(--accent)] hover:underline underline-offset-2 cursor-pointer"
              >
                none
              </button>
              <span className="text-[var(--muted)]">)</span>
            </div>

            <div className="grid grid-cols-3 md:grid-cols-1 gap-2.5 text-[13px] tabular-nums">
              {ALL_CURRENCIES.map((cur) => (
                <label
                  key={cur}
                  className="flex items-center gap-2.5 cursor-pointer select-none hover:text-white"
                >
                  {renderCheckbox(
                    draft.currencies.includes(cur),
                    () => toggleCurrency(cur),
                    cur
                  )}
                  <span>{cur}</span>
                </label>
              ))}
            </div>
          </div>
        </div>

        {/* Default View Bar */}
        <div className="bg-[var(--paper)] border border-[var(--line)] rounded-[6px] px-4 py-3 flex items-center gap-3">
          <div className="flex items-center gap-2 text-[13px] font-semibold text-[var(--ink)]">
            <Info
              className="w-4 h-4 text-[var(--muted)]"
              aria-hidden="true"
            />
            <label htmlFor="calendar-default-view-select">Default View</label>
          </div>

          <select
            id="calendar-default-view-select"
            value={draft.defaultView}
            onChange={(e) =>
              setDraft((prev) => ({ ...prev, defaultView: e.target.value as CalendarDefaultView }))
            }
            className="px-3 py-1.5 text-[13px] bg-[var(--surface)] border border-[var(--line)] rounded-[6px] text-[var(--ink)] cursor-pointer focus:border-[var(--accent)] focus:outline-none"
          >
            <option value="Today">Today</option>
            <option value="Tomorrow">Tomorrow</option>
            <option value="This Week">This Week</option>
            <option value="Next Week">Next Week</option>
            <option value="Past Week">Past Week</option>
          </select>
        </div>

        {/* Footer Actions */}
        <div className="relative flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="hidden sm:block w-28" aria-hidden="true" />

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onApply(draft)}
              className="px-4 py-1.5 text-[13px] font-medium rounded-[6px] bg-[var(--accent-solid)] hover:bg-[var(--accent-hover)] text-white border border-[var(--accent-solid)] transition-colors duration-150 cursor-pointer"
            >
              Apply Filter
            </button>
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-1.5 text-[13px] font-medium rounded-[6px] bg-[var(--surface-alt)] hover:bg-[var(--paper)] text-[var(--ink)] border border-[var(--line)] transition-colors duration-150 cursor-pointer"
            >
              Cancel
            </button>
          </div>

          <button
            type="button"
            onClick={onRemoveFilter}
            className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[var(--accent)] hover:underline underline-offset-2 cursor-pointer"
          >
            <span className="inline-flex items-center justify-center w-4 h-3 rounded-[2px] bg-[var(--surface-alt)] border border-[var(--line)] text-[var(--accent)]">
              <Minus className="w-3 h-3 stroke-[3]" />
            </span>
            <span>Remove Filter</span>
          </button>
        </div>
      </div>
    </div>
  );
};
