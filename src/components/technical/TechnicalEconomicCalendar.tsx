import React, { useState, useMemo } from 'react';
import { Star, Clock, Filter, AlertCircle, Calendar, CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react';
import { useUserTimeZone } from '../../context/TimeZoneContext';
import { EconomicEvent } from '../../types';
import { generateClientMacroCalendar } from '../../services/macroCalendarService';

interface TechnicalEconomicCalendarProps {
  assetSymbol?: string;
  events?: EconomicEvent[];
}

export const TechnicalEconomicCalendar: React.FC<TechnicalEconomicCalendarProps> = ({
  assetSymbol,
  events: propEvents,
}) => {
  const { liveClock, geoTimeInfo, formatEventTime, formatEventDate } = useUserTimeZone();
  const [impactFilter, setImpactFilter] = useState<'HIGH' | 'MEDIUM_PLUS' | 'ALL'>('HIGH');
  const [currencyFilter, setCurrencyFilter] = useState<string>('ALL');
  const currentWeekMondayKey = useMemo(() => {
    const d = new Date();
    const dow = d.getUTCDay();
    const diff = dow === 0 ? 1 : 1 - dow;
    const mon = new Date(d);
    mon.setUTCDate(d.getUTCDate() + diff);
    return mon.toISOString().split('T')[0];
  }, []);

  const [selectedWeekKey, setSelectedWeekKey] = useState<string>(() => {
    const d = new Date();
    const dow = d.getUTCDay();
    const diff = dow === 0 ? 1 : 1 - dow;
    const mon = new Date(d);
    mon.setUTCDate(d.getUTCDate() + diff);
    return mon.toISOString().split('T')[0];
  });

  const [fetchedEvents, setFetchedEvents] = useState<EconomicEvent[]>([]);

  React.useEffect(() => {
    if (propEvents && propEvents.length > 0) return;
    let active = true;
    fetch('/api/calendar')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data && Array.isArray(data.events) && data.events.length > 0) {
          setFetchedEvents(data.events);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [propEvents]);

  // Fallback to client macro calendar only if neither propEvents nor live API events are available
  const rawEvents = useMemo(() => {
    if (propEvents && propEvents.length > 0) return propEvents;
    if (fetchedEvents.length > 0) return fetchedEvents;
    return generateClientMacroCalendar();
  }, [propEvents, fetchedEvents]);

  // Helper to compute trading week bounds (Monday - Friday)
  const getEventWeekMonday = (ts: number): string => {
    const date = new Date(ts);
    const dow = date.getUTCDay(); // 0 = Sun, 1 = Mon ...
    const diffToMon = dow === 0 ? 1 : 1 - dow;
    const mon = new Date(date);
    mon.setUTCDate(date.getUTCDate() + diffToMon);
    return mon.toISOString().split('T')[0];
  };

  // Available trading weeks derived from real events and current week
  const availableWeeks = useMemo(() => {
    const weekMondaysSet = new Set<string>();
    if (currentWeekMondayKey) {
      weekMondaysSet.add(currentWeekMondayKey);
    }
    for (const evt of rawEvents) {
      const monKey = getEventWeekMonday(evt.timestamp);
      weekMondaysSet.add(monKey);
    }

    const sortedMondays = Array.from(weekMondaysSet).sort();
    return sortedMondays.map((mondayKey) => {
      const [y, m, d] = mondayKey.split('-').map(Number);
      const mon = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
      const fri = new Date(mon);
      fri.setUTCDate(mon.getUTCDate() + 4);
      const monMonth = new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', month: 'short' }).format(mon);
      const monDay = mon.getUTCDate();
      const friMonth = new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', month: 'short' }).format(fri);
      const friDay = fri.getUTCDate();
      const year = mon.getUTCFullYear();

      return {
        weekKey: mondayKey,
        label: `${monMonth} ${monDay} – ${monMonth === friMonth ? '' : friMonth + ' '}${friDay}, ${year}`,
        shortLabel: `${monMonth} ${monDay}–${friDay}`,
        isCurrent: mondayKey === currentWeekMondayKey,
      };
    });
  }, [rawEvents, currentWeekMondayKey]);

  React.useEffect(() => {
    if (availableWeeks.length > 0 && !availableWeeks.some((w) => w.weekKey === selectedWeekKey)) {
      const current = availableWeeks.find((w) => w.isCurrent);
      if (current) {
        setSelectedWeekKey(current.weekKey);
      } else if (availableWeeks[0]) {
        setSelectedWeekKey(availableWeeks[0].weekKey);
      }
    }
  }, [availableWeeks, selectedWeekKey]);

  const currentWeekIdx = availableWeeks.findIndex((w) => w.weekKey === selectedWeekKey);
  const canGoPrev = currentWeekIdx > 0;
  const canGoNext = currentWeekIdx >= 0 && currentWeekIdx < availableWeeks.length - 1;

  // Extract base/quote currencies from asset symbol if available (e.g. "EUR/USD" -> ["EUR", "USD"])
  const relevantCurrencies = useMemo(() => {
    if (!assetSymbol) return [];
    const clean = assetSymbol.replace('/', '').toUpperCase();
    if (clean.length === 6) {
      return [clean.slice(0, 3), clean.slice(3, 6)];
    }
    return [];
  }, [assetSymbol]);

  // Filter events based on Week, Impact, and Currency
  const filteredEvents = useMemo(() => {
    return rawEvents.filter((event) => {
      // Week filtering (Monday to Friday)
      const evtWeek = getEventWeekMonday(event.timestamp);
      if (selectedWeekKey && evtWeek !== selectedWeekKey) {
        return false;
      }

      // Impact filtering
      if (impactFilter === 'HIGH' && event.importance !== 'HIGH') {
        return false;
      }
      if (impactFilter === 'MEDIUM_PLUS' && event.importance === 'LOW') {
        return false;
      }

      // Currency filtering
      if (currencyFilter === 'PAIR_ONLY' && relevantCurrencies.length > 0) {
        if (!relevantCurrencies.includes(event.currency)) return false;
      } else if (currencyFilter !== 'ALL' && currencyFilter !== 'PAIR_ONLY') {
        if (event.currency !== currencyFilter) return false;
      }

      return true;
    });
  }, [rawEvents, selectedWeekKey, impactFilter, currencyFilter, relevantCurrencies]);

  // Group events by localized date; STRICTLY omit any day that has 0 matching events
  const groupedByDate = useMemo(() => {
    // Sort chronologically
    const sorted = [...filteredEvents].sort((a, b) => a.timestamp - b.timestamp);

    const groupsMap = new Map<string, EconomicEvent[]>();

    sorted.forEach((event) => {
      // Format human-friendly date header using client timezone (e.g. "Wednesday, Sep 9, 2026")
      const dateHeader = formatEventDate(event.timestamp);
      if (!groupsMap.has(dateHeader)) {
        groupsMap.set(dateHeader, []);
      }
      groupsMap.get(dateHeader)!.push(event);
    });

    // Only return groups that contain at least one matching event
    return Array.from(groupsMap.entries())
      .map(([dateHeader, eventsList]) => ({
        dateHeader,
        events: eventsList,
      }))
      .filter((group) => group.events.length > 0);
  }, [filteredEvents, formatEventDate]);

  return (
    <div className="bg-[var(--surface)] border border-[var(--line)] rounded-xl overflow-hidden">
      {/* Calendar Header with Live Clock & Filter Controls */}
      <div className="px-4 py-3 bg-[var(--surface-alt)] border-b border-[var(--line)] flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-lg bg-[var(--status-pos-bg)] text-[var(--status-pos)] border border-emerald-500/30">
            <Calendar className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm sm:text-base font-bold text-[var(--ink)] font-sans flex items-center gap-1.5">
              <span>Forex Factory Economic Schedule</span>
            </h3>
            <p className="text-[11px] text-[var(--muted)] font-sans">
              Verified High & Medium Impact Macroeconomic Releases ({groupedByDate.length} Active Days)
            </p>
          </div>
        </div>

        {/* Live Clock Badge */}
        <div className="flex items-center gap-1.5 text-xs font-mono text-[var(--muted)] bg-[var(--paper)] px-2.5 py-1 rounded-lg border border-[var(--line)]">
          <Clock className="w-3.5 h-3.5 text-[var(--status-pos)]" />
          <span>
            Current: <strong className="text-[var(--ink)]">{liveClock}</strong> ({geoTimeInfo.gmtOffset})
          </span>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="px-4 py-2 bg-[var(--paper)] border-b border-[var(--line)] flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="text-[11px] font-bold text-[var(--muted)] uppercase tracking-wider flex items-center gap-1 mr-1">
            <Filter className="w-3 h-3" /> Impact:
          </span>
          <button
            onClick={() => setImpactFilter('HIGH')}
            className={`px-2.5 py-1 rounded-md text-[11px] font-mono font-bold transition cursor-pointer ${
              impactFilter === 'HIGH'
                ? 'bg-[var(--status-neg-bg)] text-[var(--status-neg)] border border-rose-500/40'
                : 'text-[var(--muted)] hover:text-[var(--ink)] bg-[var(--surface)] border border-[var(--line)]'
            }`}
          >
            Tier-1 High Impact Only
          </button>
          <button
            onClick={() => setImpactFilter('MEDIUM_PLUS')}
            className={`px-2.5 py-1 rounded-md text-[11px] font-mono transition cursor-pointer ${
              impactFilter === 'MEDIUM_PLUS'
                ? 'bg-[var(--status-warn-bg)] text-[var(--status-warn)] border border-amber-500/40 font-bold'
                : 'text-[var(--muted)] hover:text-[var(--ink)] bg-[var(--surface)] border border-[var(--line)]'
            }`}
          >
            Medium & High
          </button>
          <button
            onClick={() => setImpactFilter('ALL')}
            className={`px-2.5 py-1 rounded-md text-[11px] font-mono transition cursor-pointer ${
              impactFilter === 'ALL'
                ? 'bg-[var(--status-pos-bg)] text-[var(--status-pos)] border border-emerald-500/40 font-bold'
                : 'text-[var(--muted)] hover:text-[var(--ink)] bg-[var(--surface)] border border-[var(--line)]'
            }`}
          >
            All Releases
          </button>
        </div>

        {/* Currency Filter */}
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="text-[11px] font-bold text-[var(--muted)] uppercase tracking-wider">Currency:</span>
          {relevantCurrencies.length > 0 && (
            <button
              onClick={() => setCurrencyFilter(currencyFilter === 'PAIR_ONLY' ? 'ALL' : 'PAIR_ONLY')}
              className={`px-2 py-0.5 rounded text-[11px] font-mono transition cursor-pointer ${
                currencyFilter === 'PAIR_ONLY'
                  ? 'bg-[var(--status-pos-bg)] text-[var(--status-pos)] border border-emerald-500/40 font-bold'
                  : 'text-[var(--muted)] hover:text-[var(--ink)] bg-[var(--surface)] border border-[var(--line)]'
              }`}
            >
              {relevantCurrencies.join('/')} Only
            </button>
          )}
          <select
            value={currencyFilter === 'PAIR_ONLY' ? 'ALL' : currencyFilter}
            onChange={(e) => setCurrencyFilter(e.target.value)}
            className="px-2 py-1 rounded bg-[var(--surface)] border border-[var(--line)] text-[11px] font-mono text-[var(--ink)] cursor-pointer focus:outline-hidden"
          >
            <option value="ALL">All Currencies</option>
            <option value="USD">USD</option>
            <option value="EUR">EUR</option>
            <option value="GBP">GBP</option>
            <option value="JPY">JPY</option>
            <option value="CAD">CAD</option>
            <option value="AUD">AUD</option>
            <option value="NZD">NZD</option>
            <option value="CHF">CHF</option>
            <option value="CNY">CNY</option>
          </select>
        </div>
      </div>

      {/* Trading Week Selector (Mon - Fri) */}
      <div className="px-4 py-2 bg-[var(--surface-alt)] border-b border-[var(--line)] flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2 flex-wrap">
          <div className="flex items-center bg-[var(--paper)] rounded-md border border-[var(--line)] p-0.5">
            <button
              onClick={() => canGoPrev && setSelectedWeekKey(availableWeeks[currentWeekIdx - 1].weekKey)}
              disabled={!canGoPrev}
              className="flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-mono font-semibold text-[var(--muted)] hover:text-[var(--ink)] disabled:opacity-35 disabled:cursor-not-allowed hover:bg-[var(--surface-alt)] transition cursor-pointer"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              <span>Prev Week</span>
            </button>
            <div className="h-3 w-[1px] bg-[var(--line)] mx-0.5" />
            <button
              onClick={() => canGoNext && setSelectedWeekKey(availableWeeks[currentWeekIdx + 1].weekKey)}
              disabled={!canGoNext}
              className="flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-mono font-semibold text-[var(--muted)] hover:text-[var(--ink)] disabled:opacity-35 disabled:cursor-not-allowed hover:bg-[var(--surface-alt)] transition cursor-pointer"
            >
              <span>Next Week</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="flex items-center gap-1.5 font-mono text-xs text-[var(--ink)] font-bold flex-wrap">
            <CalendarDays className="w-3.5 h-3.5 text-[var(--status-pos)]" />
            <span>Week: <strong>{availableWeeks[currentWeekIdx]?.label || selectedWeekKey}</strong></span>
            {selectedWeekKey === currentWeekMondayKey ? (
              <span className="text-[10px] font-mono font-bold uppercase px-1.5 py-0.2 rounded bg-[var(--accent-solid)] text-white">
                CURRENT WEEK
              </span>
            ) : (
              <span className="text-[10px] font-mono font-semibold px-1.5 py-0.2 rounded bg-[var(--surface)] border border-[var(--line)] text-[var(--muted)]">
                {selectedWeekKey < currentWeekMondayKey ? 'Past Week' : 'Next Week'}
              </span>
            )}
            <span className="text-[var(--muted)] font-normal text-[11px]">
              (Monday – Friday)
            </span>
          </div>
        </div>

        {/* Quick Week Tabs */}
        <div className="flex items-center gap-1 flex-wrap">
          {availableWeeks.map((wk) => {
            const isSelected = selectedWeekKey === wk.weekKey;
            return (
              <button
                key={wk.weekKey}
                onClick={() => setSelectedWeekKey(wk.weekKey)}
                className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold transition cursor-pointer border ${
                  isSelected
                    ? 'bg-[var(--accent-solid)] text-white border-emerald-500/40'
                    : wk.isCurrent
                    ? 'bg-[var(--status-pos-bg)] text-[var(--status-pos)] border-emerald-500/30 hover:bg-emerald-500/20'
                    : 'bg-[var(--paper)] text-[var(--muted)] hover:text-[var(--ink)] border-[var(--line)]'
                }`}
              >
                {wk.shortLabel} {wk.isCurrent ? '(Current)' : ''}
              </button>
            );
          })}
        </div>
      </div>

      {/* Grouped Tables by Active Day */}
      {groupedByDate.length === 0 ? (
        <div className="p-8 text-center bg-[var(--surface-alt)]">
          <AlertCircle className="w-8 h-8 text-[var(--muted)] mx-auto mb-2" />
          <p className="text-sm font-bold text-[var(--ink)] font-sans">No matching releases found</p>
          <p className="text-xs text-[var(--muted)] font-sans mt-1">
            There are no {impactFilter === 'HIGH' ? 'high-impact' : ''} economic releases matching the active filter criteria for this period. Days without qualifying releases are hidden.
          </p>
          <button
            onClick={() => {
              setImpactFilter('ALL');
              setCurrencyFilter('ALL');
            }}
            className="mt-3 px-3 py-1.5 rounded-lg bg-[var(--status-pos-bg)] text-[var(--status-pos)] border border-emerald-500/30 text-xs font-mono font-bold hover:bg-emerald-500/20 transition cursor-pointer"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="divide-y divide-[var(--line)]">
          {groupedByDate.map((group, gIdx) => (
            <div key={gIdx} className="overflow-x-auto">
              {/* Day Header */}
              <div className="px-4 py-2.5 bg-[var(--surface-alt)] text-xs font-bold text-[var(--ink)] font-sans border-b border-[var(--line)] flex items-center justify-between">
                <span className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-[var(--status-pos)]"></span>
                  <span>{group.dateHeader}</span>
                </span>
                <span className="text-[10px] text-[var(--muted)] font-mono font-normal">
                  {group.events.length} {group.events.length === 1 ? 'Release' : 'Releases'}
                </span>
              </div>

              <table className="w-full text-left text-xs font-sans">
                <thead>
                  <tr className="bg-[var(--paper)] text-[var(--muted)] font-medium border-b border-[var(--line)] text-[11px]">
                    <th className="py-2 px-3 w-20">Time</th>
                    <th className="py-2 px-3 w-16">Cur.</th>
                    <th className="py-2 px-3">Event</th>
                    <th className="py-2 px-3 w-20 text-center">Impact</th>
                    <th className="py-2 px-3 w-20 text-right">Actual</th>
                    <th className="py-2 px-3 w-20 text-right">Forecast</th>
                    <th className="py-2 px-3 w-20 text-right">Previous</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--line)] text-[var(--ink)] font-mono">
                  {[...group.events]
                    .sort((a, b) => {
                      const timeA = a.dateUtc ? new Date(a.dateUtc).getTime() : a.datetime ? new Date(a.datetime).getTime() : a.timestamp;
                      const timeB = b.dateUtc ? new Date(b.dateUtc).getTime() : b.datetime ? new Date(b.datetime).getTime() : b.timestamp;
                      return timeA - timeB;
                    })
                    .map((event, eIdx) => {
                    const localTime = formatEventTime(event.timestamp);
                    const isHigh = event.importance === 'HIGH';
                    const isMedium = event.importance === 'MEDIUM';

                    const hasActual = event.actual !== null && event.actual !== undefined && event.actual !== '' && (event.actual as any) !== '--';
                    const hasForecast = event.forecast !== null && event.forecast !== undefined && event.forecast !== '' && (event.forecast as any) !== '--';
                    const hasPrevious = event.previous !== null && event.previous !== undefined && event.previous !== '' && (event.previous as any) !== '--';

                    const formatMetricValue = (val: number | string | null | undefined, unit?: string | null): string => {
                      if (val === null || val === undefined || val === '' || val === '--' || (val as any) === 'null') {
                        return '--';
                      }
                      const str = String(val).trim();
                      if (str === '' || str === '--') return '--';
                      const u = unit || '';
                      if (u && !str.endsWith(u) && !str.includes(u)) {
                        return `${str}${u}`;
                      }
                      return str;
                    };

                    const formatActual = formatMetricValue(event.actual, event.unit);
                    const formatForecast = formatMetricValue(event.forecast, event.unit);
                    const formatPrevious = formatMetricValue(event.previous, event.unit);

                    return (
                      <tr
                        key={event.id || eIdx}
                        className={`transition-colors hover:bg-[var(--surface-alt)] ${
                          isHigh ? 'bg-[var(--surface)]' : ''
                        }`}
                      >
                        {/* Time */}
                        <td className="py-2.5 px-3 font-mono text-[var(--muted)] font-bold text-[11px] whitespace-nowrap">
                          {localTime}
                        </td>

                        {/* Currency & Flag */}
                        <td className="py-2.5 px-3 font-mono font-bold text-[var(--ink)] flex items-center gap-1.5 whitespace-nowrap">
                          <span className="text-sm">{event.flag}</span>
                          <span className="text-[11px]">{event.currency}</span>
                        </td>

                        {/* Event Title & Speech Badge */}
                        <td className="py-2.5 px-3 font-sans font-medium text-[var(--ink)]">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className={isHigh ? 'font-bold text-[var(--ink)]' : 'text-[var(--ink)]'}>
                              {event.title}
                            </span>
                            {event.period && (
                              <span className="text-[10px] text-[var(--muted)] bg-[var(--surface-alt)] px-1.5 py-0.5 rounded font-mono border border-[var(--line)]">
                                {event.period}
                              </span>
                            )}
                            {event.title.toLowerCase().includes('speaks') && (
                              <span className="text-[10px] text-[var(--status-warn)] bg-[var(--status-warn-bg)] border border-amber-500/30 px-1.5 py-0.2 rounded font-bold">
                                Speech
                              </span>
                            )}
                          </div>
                        </td>

                        {/* Importance Badge */}
                        <td className="py-2.5 px-3 text-center whitespace-nowrap">
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase ${
                              isHigh
                                ? 'bg-[var(--status-neg-bg)] text-[var(--status-neg)] border border-rose-500/30'
                                : isMedium
                                ? 'bg-[var(--status-warn-bg)] text-[var(--status-warn)] border border-amber-500/30'
                                : 'bg-[var(--surface-alt)] text-[var(--muted)] border border-[var(--line)]'
                            }`}
                          >
                            <span
                              className={`w-1.5 h-1.5 rounded-full ${
                                isHigh ? 'bg-[var(--status-neg)]' : isMedium ? 'bg-[var(--status-warn)]' : 'bg-[var(--muted)]'
                              }`}
                            />
                            {event.importance}
                          </span>
                        </td>

                        {/* Actual */}
                        <td className={`py-2.5 px-3 text-right font-bold whitespace-nowrap column-actual actual-val ${hasActual ? 'active highlight' : ''}`}>
                          {hasActual ? (
                            <span className={`inline-block px-1.5 py-0.5 rounded border ${
                              hasForecast && Number(event.actual) > Number(event.forecast)
                                ? 'bg-[var(--status-pos-bg)] text-[var(--status-pos)] border-emerald-500/40 font-extrabold'
                                : hasForecast && Number(event.actual) < Number(event.forecast)
                                ? 'bg-[var(--status-neg-bg)] text-[var(--status-neg)] border-rose-500/40 font-extrabold'
                                : 'bg-[var(--surface-alt)] text-[var(--ink)] border-[var(--line)] font-bold'
                            }`}>
                              {formatActual}
                            </span>
                          ) : (
                            <span className="text-[var(--muted)]">--</span>
                          )}
                        </td>

                        {/* Forecast */}
                        <td className="py-2.5 px-3 text-right text-[var(--muted)] whitespace-nowrap column-forecast forecast-val font-medium">
                          {hasForecast ? formatForecast : '--'}
                        </td>

                        {/* Previous */}
                        <td className="py-2.5 px-3 text-right text-[var(--muted)] whitespace-nowrap column-previous previous-val">
                          {hasPrevious ? formatPrevious : '--'}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
