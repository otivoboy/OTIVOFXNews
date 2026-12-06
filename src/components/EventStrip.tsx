import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import {
  ChevronRight,
  ChevronLeft,
  RotateCw,
  Calendar,
  LayoutGrid,
  StretchHorizontal,
  ChevronDown,
  ChevronUp,
  Search,
  Filter,
} from 'lucide-react';
import { EconomicEvent } from '../types';
import { useUserTimeZone } from '../context/TimeZoneContext';
import { getEventLocalDate, getCountdown } from '../utils/timeZone';
import { ForexFactoryIcon } from './ForexFactoryIcon';
import {
  ALL_CURRENCIES,
  CalendarDefaultView,
  CalendarFilterModal,
  CalendarFilterSettings,
  DEFAULT_CALENDAR_FILTER,
  getEventCategories,
  getEventImpactKey,
  isCustomCalendarFilterActive,
} from './CalendarFilterModal';

interface EventStripProps {
  events: EconomicEvent[];
  selectedEventId: string | null;
  onSelectEvent: (event: EconomicEvent) => void;
  activeProvider?: string;
  onRefresh?: () => void;
  isRefreshing?: boolean;
  recentlyReleasedId?: string | null;
}

type ViewMode = 'CALENDAR' | 'STRIP';
type CategoryFilter = 'ALL' | 'UPCOMING' | 'PAST' | 'HIGH_IMPACT' | 'INFLATION' | 'LABOR' | 'CENTRAL_BANKS';

const CALENDAR_FILTER_STORAGE_KEY = 'otivo_calendar_filter_v1';

function loadSavedCalendarFilter(): CalendarFilterSettings {
  try {
    const raw = localStorage.getItem(CALENDAR_FILTER_STORAGE_KEY);
    if (!raw) return DEFAULT_CALENDAR_FILTER;
    const parsed = JSON.parse(raw);
    return {
      impacts: Array.isArray(parsed.impacts) ? parsed.impacts : [...DEFAULT_CALENDAR_FILTER.impacts],
      eventTypes: Array.isArray(parsed.eventTypes) ? parsed.eventTypes : [...DEFAULT_CALENDAR_FILTER.eventTypes],
      currencies: Array.isArray(parsed.currencies) ? parsed.currencies : [...DEFAULT_CALENDAR_FILTER.currencies],
      defaultView: parsed.defaultView || 'This Week',
    };
  } catch {
    return DEFAULT_CALENDAR_FILTER;
  }
}

export const EventStrip: React.FC<EventStripProps> = ({
  events,
  selectedEventId,
  onSelectEvent,
  activeProvider = 'engine_live',
  onRefresh,
  isRefreshing = false,
  recentlyReleasedId,
}) => {
  const [viewMode, setViewMode] = useState<ViewMode>('CALENDAR');
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('ALL');
  const [calendarFilter, setCalendarFilter] = useState<CalendarFilterSettings>(loadSavedCalendarFilter);
  const [isFilterModalOpen, setIsFilterModalOpen] = useState<boolean>(false);
  const hasAppliedInitialDefaultViewRef = useRef<boolean>(false);
  const [selectedWeekKey, setSelectedWeekKey] = useState<string>(() => {
    const d = new Date();
    const dow = d.getUTCDay();
    const diff = dow === 0 ? 1 : dow === 6 ? -5 : 1 - dow;
    const mon = new Date(d);
    mon.setUTCDate(d.getUTCDate() + diff);
    return mon.toISOString().split('T')[0];
  });
  const [selectedDayKey, setSelectedDayKey] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [isCalendarExpanded, setIsCalendarExpanded] = useState<boolean>(true);
  const [now, setNow] = useState<number>(Date.now());

  const { formatEventTime, geoTimeInfo, activeTimeZone, is12Hour } = useUserTimeZone();
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState<boolean>(false);
  const [canScrollRight, setCanScrollRight] = useState<boolean>(true);

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  const checkScrollState = () => {
    if (scrollContainerRef.current) {
      const { scrollLeft, scrollWidth, clientWidth } = scrollContainerRef.current;
      setCanScrollLeft(scrollLeft > 8);
      setCanScrollRight(scrollLeft < scrollWidth - clientWidth - 8);
    }
  };

  useEffect(() => {
    checkScrollState();
    window.addEventListener('resize', checkScrollState);
    return () => window.removeEventListener('resize', checkScrollState);
  }, [events, categoryFilter, selectedWeekKey, selectedDayKey, viewMode]);

  const handleScroll = (direction: 'left' | 'right') => {
    if (scrollContainerRef.current) {
      const scrollAmount = 340;
      scrollContainerRef.current.scrollBy({
        left: direction === 'left' ? -scrollAmount : scrollAmount,
        behavior: 'smooth',
      });
      setTimeout(checkScrollState, 300);
    }
  };

  const formatCountdown = (timestamp: number) => getCountdown(timestamp, now);

  const getRawDayKey = useCallback(
    (ts: number): string => getEventLocalDate(ts, activeTimeZone, is12Hour).localDateStr,
    [activeTimeZone, is12Hour]
  );

  const getTradingDayKey = useCallback(
    (ts: number): string => {
      const raw = getRawDayKey(ts);
      const [y, m, d] = raw.split('-').map(Number);
      const date = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
      const dow = date.getUTCDay();
      if (dow === 0) {
        const mon = new Date(date);
        mon.setUTCDate(date.getUTCDate() + 1);
        return mon.toISOString().split('T')[0];
      }
      if (dow === 6) {
        const fri = new Date(date);
        fri.setUTCDate(date.getUTCDate() - 1);
        return fri.toISOString().split('T')[0];
      }
      return raw;
    },
    [getRawDayKey]
  );

  const getWeekMondayKey = useCallback((tradingDayKey: string): string => {
    const [y, m, d] = tradingDayKey.split('-').map(Number);
    const date = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
    const dow = date.getUTCDay();
    const diffToMon = dow === 0 ? 1 : 1 - dow;
    const mon = new Date(date);
    mon.setUTCDate(date.getUTCDate() + diffToMon);
    return mon.toISOString().split('T')[0];
  }, []);

  const getDayLabel = useCallback(
    (dayKey: string): { label: string; fullDate: string; isToday: boolean } => {
      const todayTradingKey = getTradingDayKey(now);
      const isToday = dayKey === todayTradingKey;
      const [y, m, d] = dayKey.split('-').map(Number);
      const dateObj = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));

      const weekday = new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', weekday: 'short' }).format(dateObj);
      const month = new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', month: 'short' }).format(dateObj);
      const fullWeekday = new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', weekday: 'long' }).format(dateObj);
      const fullMonth = new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', month: 'long' }).format(dateObj);

      return {
        label: `${weekday}, ${month} ${d}`,
        fullDate: `${fullWeekday}, ${fullMonth} ${d}, ${y}`,
        isToday,
      };
    },
    [now, getTradingDayKey]
  );

  const sortedEvents = useMemo(
    () => [...events].sort((a, b) => a.timestamp - b.timestamp),
    [events]
  );

  const currentWeekMondayKey = useMemo(() => {
    const todayTradingKey = getTradingDayKey(now);
    return getWeekMondayKey(todayTradingKey);
  }, [getTradingDayKey, getWeekMondayKey, now]);

  const matchesCalendarFilter = useCallback(
    (e: EconomicEvent): boolean => {
      const impactKey = getEventImpactKey(e);
      if (!calendarFilter.impacts.includes(impactKey)) return false;

      const categories = getEventCategories(e);
      if (!categories.some((cat) => calendarFilter.eventTypes.includes(cat))) return false;

      const cur = (e.currency || '').toUpperCase();
      if (calendarFilter.currencies.length === 0) return false;
      if (ALL_CURRENCIES.includes(cur as any)) {
        if (!calendarFilter.currencies.includes(cur as any)) return false;
      } else if (calendarFilter.currencies.length < ALL_CURRENCIES.length) {
        return false;
      }

      return true;
    },
    [calendarFilter]
  );

  const eventsByTradingDay = useMemo(() => {
    const map = new Map<string, EconomicEvent[]>();
    for (const evt of sortedEvents) {
      if (!matchesCalendarFilter(evt)) continue;
      const dayKey = getTradingDayKey(evt.timestamp);
      if (!map.has(dayKey)) map.set(dayKey, []);
      map.get(dayKey)!.push(evt);
    }
    return map;
  }, [sortedEvents, matchesCalendarFilter, getTradingDayKey]);

  const availableWeeks = useMemo(() => {
    const weekMondaysSet = new Set<string>();
    if (currentWeekMondayKey) weekMondaysSet.add(currentWeekMondayKey);
    for (const evt of sortedEvents) {
      const dayKey = getTradingDayKey(evt.timestamp);
      weekMondaysSet.add(getWeekMondayKey(dayKey));
    }

    return Array.from(weekMondaysSet)
      .sort()
      .map((mondayKey) => {
        const [y, m, d] = mondayKey.split('-').map(Number);
        const mondayDate = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
        const fridayDate = new Date(mondayDate);
        fridayDate.setUTCDate(mondayDate.getUTCDate() + 4);
        const fridayKey = fridayDate.toISOString().split('T')[0];

        const monMonth = new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', month: 'short' }).format(mondayDate);
        const monDay = mondayDate.getUTCDate();
        const friMonth = new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', month: 'short' }).format(fridayDate);
        const friDay = fridayDate.getUTCDate();
        const year = mondayDate.getUTCFullYear();

        const label = `${monMonth} ${monDay} – ${monMonth === friMonth ? '' : friMonth + ' '}${friDay}, ${year}`;
        const shortLabel = `${monMonth} ${monDay}–${friDay}`;

        const isCurrent = mondayKey === currentWeekMondayKey;
        const relativeTag = isCurrent ? 'This week' : mondayKey < currentWeekMondayKey ? 'Past week' : 'Next week';

        const days = [0, 1, 2, 3, 4].map((offset) => {
          const dayDate = new Date(mondayDate);
          dayDate.setUTCDate(mondayDate.getUTCDate() + offset);
          const dayKey = dayDate.toISOString().split('T')[0];
          const info = getDayLabel(dayKey);
          const dayEvents = eventsByTradingDay.get(dayKey) || [];
          const highImpactCount = dayEvents.filter((e) => e.importance === 'HIGH').length;
          const passedCount = dayEvents.filter((e) => e.timestamp <= now || e.status === 'RELEASED').length;

          return {
            key: dayKey,
            offset,
            ...info,
            total: dayEvents.length,
            highImpactCount,
            passedCount,
            upcomingCount: dayEvents.length - passedCount,
            events: dayEvents,
          };
        });

        return {
          weekKey: mondayKey,
          mondayDateStr: mondayKey,
          fridayDateStr: fridayKey,
          label,
          shortLabel,
          relativeTag,
          isCurrent,
          total: days.reduce((acc, day) => acc + day.total, 0),
          highImpactCount: days.reduce((acc, day) => acc + day.highImpactCount, 0),
          days,
        };
      });
  }, [currentWeekMondayKey, sortedEvents, getTradingDayKey, getWeekMondayKey, eventsByTradingDay, getDayLabel, now]);

  const activeWeek = useMemo(
    () =>
      availableWeeks.find((w) => w.weekKey === selectedWeekKey) ||
      availableWeeks.find((w) => w.isCurrent) ||
      availableWeeks[0],
    [availableWeeks, selectedWeekKey]
  );

  useEffect(() => {
    if (availableWeeks.length > 0 && !availableWeeks.some((w) => w.weekKey === selectedWeekKey)) {
      const current = availableWeeks.find((w) => w.isCurrent);
      if (current) setSelectedWeekKey(current.weekKey);
      else if (availableWeeks[0]) setSelectedWeekKey(availableWeeks[0].weekKey);
    }
  }, [availableWeeks, selectedWeekKey]);

  const currentWeekIdx = availableWeeks.findIndex((w) => w.weekKey === (activeWeek?.weekKey || ''));
  const canGoPrev = currentWeekIdx > 0;
  const canGoNext = currentWeekIdx >= 0 && currentWeekIdx < availableWeeks.length - 1;

  const handlePrevWeek = () => {
    if (canGoPrev) {
      setSelectedWeekKey(availableWeeks[currentWeekIdx - 1].weekKey);
      setSelectedDayKey('ALL');
    }
  };

  const handleNextWeek = () => {
    if (canGoNext) {
      setSelectedWeekKey(availableWeeks[currentWeekIdx + 1].weekKey);
      setSelectedDayKey('ALL');
    }
  };

  const applyDefaultViewSelection = useCallback(
    (view: CalendarDefaultView, weeksList = availableWeeks) => {
      if (view === 'This Week') {
        setSelectedWeekKey(currentWeekMondayKey);
        setSelectedDayKey('ALL');
      } else if (view === 'Today') {
        const todayKey = getTradingDayKey(Date.now());
        setSelectedWeekKey(getWeekMondayKey(todayKey));
        setSelectedDayKey(todayKey);
      } else if (view === 'Tomorrow') {
        const tmKey = getTradingDayKey(Date.now() + 24 * 60 * 60 * 1000);
        setSelectedWeekKey(getWeekMondayKey(tmKey));
        setSelectedDayKey(tmKey);
      } else if (view === 'Next Week') {
        const idx = weeksList.findIndex((w) => w.weekKey === currentWeekMondayKey);
        if (idx >= 0 && weeksList[idx + 1]) {
          setSelectedWeekKey(weeksList[idx + 1].weekKey);
        } else {
          setSelectedWeekKey(currentWeekMondayKey);
        }
        setSelectedDayKey('ALL');
      } else if (view === 'Past Week') {
        const idx = weeksList.findIndex((w) => w.weekKey === currentWeekMondayKey);
        if (idx > 0 && weeksList[idx - 1]) {
          setSelectedWeekKey(weeksList[idx - 1].weekKey);
        } else {
          setSelectedWeekKey(currentWeekMondayKey);
        }
        setSelectedDayKey('ALL');
      }
    },
    [availableWeeks, currentWeekMondayKey, getTradingDayKey, getWeekMondayKey]
  );

  useEffect(() => {
    if (!hasAppliedInitialDefaultViewRef.current && availableWeeks.length > 0) {
      hasAppliedInitialDefaultViewRef.current = true;
      if (calendarFilter.defaultView && calendarFilter.defaultView !== 'This Week') {
        applyDefaultViewSelection(calendarFilter.defaultView, availableWeeks);
      }
    }
  }, [availableWeeks, calendarFilter.defaultView, applyDefaultViewSelection]);

  const handleApplyCalendarFilter = (next: CalendarFilterSettings) => {
    setCalendarFilter(next);
    try {
      localStorage.setItem(CALENDAR_FILTER_STORAGE_KEY, JSON.stringify(next));
    } catch {}

    if (next.defaultView !== calendarFilter.defaultView || next.defaultView !== 'This Week') {
      applyDefaultViewSelection(next.defaultView);
    }

    if (categoryFilter === 'HIGH_IMPACT' || categoryFilter === 'INFLATION' || categoryFilter === 'LABOR' || categoryFilter === 'CENTRAL_BANKS') {
      setCategoryFilter('ALL');
    }
    setIsFilterModalOpen(false);
  };

  const handleRemoveCalendarFilter = () => {
    setCalendarFilter(DEFAULT_CALENDAR_FILTER);
    try {
      localStorage.removeItem(CALENDAR_FILTER_STORAGE_KEY);
    } catch {}
    setCategoryFilter('ALL');
    setSearchQuery('');
    applyDefaultViewSelection('This Week');
    setIsFilterModalOpen(false);
  };

  const hasCustomFilter = isCustomCalendarFilterActive(calendarFilter);

  const filteredEvents = useMemo(() => {
    return sortedEvents.filter((e) => {
      if (!matchesCalendarFilter(e)) return false;

      const isPast = e.timestamp <= now || e.status === 'RELEASED';
      const tradingDay = getTradingDayKey(e.timestamp);
      const weekMonday = getWeekMondayKey(tradingDay);

      if (activeWeek && weekMonday !== activeWeek.weekKey) return false;
      if (selectedDayKey !== 'ALL' && tradingDay !== selectedDayKey) return false;

      if (categoryFilter === 'UPCOMING' && isPast) return false;
      if (categoryFilter === 'PAST' && !isPast) return false;
      if (categoryFilter === 'HIGH_IMPACT' && e.importance !== 'HIGH') return false;
      if (categoryFilter === 'INFLATION') {
        const isInf =
          ['CPI', 'PPI', 'PCE'].includes(e.code) ||
          e.title.toLowerCase().includes('cpi') ||
          e.title.toLowerCase().includes('ppi') ||
          e.title.toLowerCase().includes('pce') ||
          e.title.toLowerCase().includes('inflation');
        if (!isInf) return false;
      }
      if (categoryFilter === 'LABOR') {
        const isLab =
          ['NFP', 'JOBLESS_CLAIMS'].includes(e.code) ||
          e.title.toLowerCase().includes('employment') ||
          e.title.toLowerCase().includes('jobless') ||
          e.title.toLowerCase().includes('claims') ||
          e.title.toLowerCase().includes('payroll') ||
          e.title.toLowerCase().includes('unemployment') ||
          e.title.toLowerCase().includes('earnings');
        if (!isLab) return false;
      }
      if (categoryFilter === 'CENTRAL_BANKS') {
        const isCb =
          ['FOMC', 'BOJ'].includes(e.code) ||
          e.title.toLowerCase().includes('rate') ||
          e.title.toLowerCase().includes('ecb') ||
          e.title.toLowerCase().includes('boe') ||
          e.title.toLowerCase().includes('boc') ||
          e.title.toLowerCase().includes('snb') ||
          e.title.toLowerCase().includes('fed') ||
          e.title.toLowerCase().includes('fomc') ||
          e.title.toLowerCase().includes('rba') ||
          e.title.toLowerCase().includes('speaks') ||
          e.title.toLowerCase().includes('statement');
        if (!isCb) return false;
      }

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        if (
          !e.title.toLowerCase().includes(q) &&
          !e.currency.toLowerCase().includes(q) &&
          !e.country.toLowerCase().includes(q)
        ) {
          return false;
        }
      }

      return true;
    });
  }, [sortedEvents, matchesCalendarFilter, activeWeek, selectedDayKey, getTradingDayKey, getWeekMondayKey, categoryFilter, searchQuery, now]);

  const filteredEventsByDay = useMemo(() => {
    const map = new Map<string, EconomicEvent[]>();
    for (const evt of filteredEvents) {
      const dayKey = getTradingDayKey(evt.timestamp);
      if (!map.has(dayKey)) map.set(dayKey, []);
      map.get(dayKey)!.push(evt);
    }
    return map;
  }, [filteredEvents, getTradingDayKey]);

  const getProviderLabel = () => {
    if (activeProvider === 'forex_factory_live') return 'Forex Factory Live';
    if (activeProvider === 'tradingview_live') return 'Live Macro Feed';
    if (activeProvider === 'gemini_forex_factory_search') return 'Forex Factory (Grounded)';
    if (activeProvider === 'finnhub') return 'Finnhub API';
    return 'Forex Factory Schedule';
  };

  const categoryFilterTabs: { id: CategoryFilter; label: string }[] = [
    { id: 'ALL', label: 'All' },
    { id: 'HIGH_IMPACT', label: 'High impact' },
    { id: 'PAST', label: 'Released' },
    { id: 'UPCOMING', label: 'Upcoming' },
    { id: 'INFLATION', label: 'Inflation' },
    { id: 'LABOR', label: 'Labor' },
    { id: 'CENTRAL_BANKS', label: 'Central banks' },
  ];

  const formatMetricValue = (val: number | string | null | undefined, unit?: string | null): string => {
    if (val === null || val === undefined || val === '' || val === '--' || (val as any) === 'null') {
      return '--';
    }
    const str = String(val).trim();
    if (str === '' || str === '--') return '--';
    const u = unit || '';
    if (u && !str.endsWith(u) && !str.includes(u)) return `${str}${u}`;
    return str;
  };

  return (
    <section className="bg-[var(--surface)] border-b border-[var(--line)] w-full">
      <div className="max-w-[1360px] mx-auto px-4 sm:px-6 py-4 space-y-3">
        {/* Control Bar */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-3 border-b border-[var(--line)]">
          <div className="flex items-center gap-3 flex-wrap">
            <h2 className="text-[16px] font-semibold text-[var(--ink)] leading-tight">
              Economic calendar
            </h2>
            <span className="text-[12px] text-[var(--muted)] tabular-nums">
              {geoTimeInfo.gmtOffset} · {geoTimeInfo.cityName || 'Local time'}
            </span>
            <span className="hidden sm:inline text-[12px] text-[var(--muted)]">
              · {getProviderLabel()}
            </span>

            {onRefresh && (
              <button
                onClick={onRefresh}
                disabled={isRefreshing}
                title="Refresh economic calendar"
                className="flex items-center gap-1 text-[12px] text-[var(--ink)] bg-[var(--paper)] hover:bg-[var(--surface-alt)] px-2 py-1 rounded-[6px] border border-[var(--line)] transition-colors duration-150 cursor-pointer font-medium"
              >
                <RotateCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
                <span>{isRefreshing ? 'Syncing' : 'Refresh'}</span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <div className="relative flex items-center">
              <Search className="w-4 h-4 absolute left-2 text-[var(--muted)]" />
              <input
                type="text"
                placeholder="Filter event or currency"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-8 pr-3 py-1 text-[13px] rounded-[6px] bg-[var(--paper)] border border-[var(--line)] focus:border-[var(--accent)] focus:outline-none w-44 sm:w-52 text-[var(--ink)] placeholder:text-[var(--muted)]"
              />
            </div>

            <button
              type="button"
              onClick={() => setIsFilterModalOpen(true)}
              title="Calendar Filter Settings"
              aria-label="Open calendar filter settings"
              aria-expanded={isFilterModalOpen}
              className={`relative inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[6px] text-[12px] font-medium border transition-colors duration-150 cursor-pointer ${
                hasCustomFilter
                  ? 'bg-[var(--accent-tint)] text-[var(--accent)] border-[var(--accent)]'
                  : 'bg-[var(--paper)] text-[var(--ink)] hover:bg-[var(--surface-alt)] border-[var(--line)]'
              }`}
            >
              <Filter className="w-3.5 h-3.5" />
              <span>Filter</span>
              {hasCustomFilter && (
                <span className="w-1.5 h-1.5 rounded-full bg-[var(--accent)]" aria-hidden="true" />
              )}
            </button>

            <div className="flex items-center bg-[var(--paper)] p-1 rounded-[6px] border border-[var(--line)]">
              <button
                onClick={() => setViewMode('CALENDAR')}
                title="Table view"
                className={`flex items-center gap-1 px-2 py-1 rounded-[4px] text-[12px] font-medium transition-colors duration-150 cursor-pointer ${
                  viewMode === 'CALENDAR'
                    ? 'bg-[var(--surface)] text-[var(--ink)] border border-[var(--line)]'
                    : 'text-[var(--muted)] hover:text-[var(--ink)] border border-transparent'
                }`}
              >
                <LayoutGrid className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Table</span>
              </button>
              <button
                onClick={() => setViewMode('STRIP')}
                title="Strip view"
                className={`flex items-center gap-1 px-2 py-1 rounded-[4px] text-[12px] font-medium transition-colors duration-150 cursor-pointer ${
                  viewMode === 'STRIP'
                    ? 'bg-[var(--surface)] text-[var(--ink)] border border-[var(--line)]'
                    : 'text-[var(--muted)] hover:text-[var(--ink)] border border-transparent'
                }`}
              >
                <StretchHorizontal className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Strip</span>
              </button>
            </div>

            <button
              onClick={() => setIsCalendarExpanded(!isCalendarExpanded)}
              className="p-1.5 rounded-[6px] bg-[var(--paper)] hover:bg-[var(--surface-alt)] text-[var(--muted)] hover:text-[var(--ink)] border border-[var(--line)] transition-colors duration-150 cursor-pointer"
              title={isCalendarExpanded ? 'Collapse calendar' : 'Expand calendar'}
              aria-label={isCalendarExpanded ? 'Collapse calendar' : 'Expand calendar'}
            >
              {isCalendarExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Week Selector Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-3 py-2 px-3 bg-[var(--paper)] rounded-[6px] border border-[var(--line)]">
          <div className="flex items-center gap-3 flex-wrap">
            <div className="flex items-center bg-[var(--surface)] rounded-[6px] border border-[var(--line)] divide-x divide-[var(--line)]">
              <button
                onClick={handlePrevWeek}
                disabled={!canGoPrev}
                className="flex items-center gap-1 px-2 py-1 text-[12px] font-medium text-[var(--ink)] disabled:opacity-40 disabled:cursor-not-allowed hover:bg-[var(--surface-alt)] transition-colors duration-150 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
                <span className="hidden sm:inline">Prev</span>
              </button>
              <button
                onClick={handleNextWeek}
                disabled={!canGoNext}
                className="flex items-center gap-1 px-2 py-1 text-[12px] font-medium text-[var(--ink)] disabled:opacity-40 disabled:cursor-not-allowed hover:bg-[var(--surface-alt)] transition-colors duration-150 cursor-pointer"
              >
                <span className="hidden sm:inline">Next</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            {activeWeek && (
              <div className="flex items-center gap-2 text-[13px] text-[var(--ink)] flex-wrap tabular-nums">
                <span className="font-semibold">{activeWeek.label}</span>
                <span className="text-[12px] px-2 py-0.5 rounded-[6px] border border-[var(--line)] bg-[var(--surface)] text-[var(--muted)]">
                  {activeWeek.relativeTag}
                </span>
                <span className="text-[12px] text-[var(--muted)]">
                  {activeWeek.total} releases · {activeWeek.highImpactCount} high impact
                </span>
              </div>
            )}
          </div>

          <div className="flex items-center gap-1 flex-wrap">
            {availableWeeks.map((wk) => {
              const isSelected = activeWeek?.weekKey === wk.weekKey;
              return (
                <button
                  key={wk.weekKey}
                  onClick={() => {
                    setSelectedWeekKey(wk.weekKey);
                    setSelectedDayKey('ALL');
                  }}
                  className={`px-2 py-1 rounded-[6px] text-[12px] font-medium transition-colors duration-150 cursor-pointer border tabular-nums ${
                    isSelected
                      ? 'bg-[var(--accent-solid)] text-white border-[var(--accent-solid)]'
                      : 'bg-[var(--surface)] text-[var(--muted)] hover:text-[var(--ink)] border-[var(--line)]'
                  }`}
                >
                  {wk.shortLabel}
                </button>
              );
            })}
          </div>
        </div>

        {/* Day Ribbon & Category Filters */}
        <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-2">
          <div className="flex items-center gap-1 overflow-x-auto scrollbar-none pb-1 sm:pb-0">
            <button
              onClick={() => setSelectedDayKey('ALL')}
              className={`px-3 py-1 rounded-[6px] text-[12px] font-medium transition-colors duration-150 whitespace-nowrap cursor-pointer border tabular-nums ${
                selectedDayKey === 'ALL'
                  ? 'bg-[var(--ink)] text-[var(--paper)] border-[var(--ink)]'
                  : 'bg-[var(--paper)] text-[var(--muted)] hover:text-[var(--ink)] border-[var(--line)]'
              }`}
            >
              All week {activeWeek ? `(${activeWeek.total})` : ''}
            </button>

            {activeWeek?.days.map((day) => {
              const isSelected = selectedDayKey === day.key;
              return (
                <button
                  key={day.key}
                  onClick={() => setSelectedDayKey(day.key)}
                  className={`flex items-center gap-2 px-3 py-1 rounded-[6px] text-[12px] transition-colors duration-150 whitespace-nowrap cursor-pointer border tabular-nums ${
                    isSelected
                      ? 'bg-[var(--accent-solid)] text-white border-[var(--accent-solid)] font-medium'
                      : day.isToday
                      ? 'bg-[var(--accent-tint)] text-[var(--accent)] border-[var(--line)] font-medium'
                      : 'bg-[var(--paper)] text-[var(--muted)] hover:text-[var(--ink)] border-[var(--line)]'
                  }`}
                >
                  <span>{day.label}</span>
                  <span className="opacity-80">{day.total}</span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-1 overflow-x-auto scrollbar-none">
            {categoryFilterTabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setCategoryFilter(tab.id)}
                className={`px-2 py-1 rounded-[6px] text-[12px] transition-colors duration-150 whitespace-nowrap cursor-pointer border ${
                  categoryFilter === tab.id
                    ? 'bg-[var(--accent-tint)] text-[var(--accent)] border-[var(--accent)] font-medium'
                    : 'text-[var(--muted)] hover:text-[var(--ink)] bg-transparent border-transparent hover:bg-[var(--paper)]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Calendar Content */}
        {isCalendarExpanded && (
          <div className="pt-1">
            {viewMode === 'CALENDAR' ? (
              <div className="space-y-4">
                {filteredEvents.length === 0 ? (
                  <div className="flex flex-wrap items-center justify-between gap-3 p-4 text-[13px] text-[var(--muted)] bg-[var(--paper)] rounded-[6px] border border-[var(--line)]">
                    <span>No economic releases match the current filters. Reset filters or pick another week.</span>
                    <button
                      onClick={() => {
                        setSelectedDayKey('ALL');
                        setCategoryFilter('ALL');
                        setSearchQuery('');
                        setCalendarFilter(DEFAULT_CALENDAR_FILTER);
                        try {
                          localStorage.removeItem(CALENDAR_FILTER_STORAGE_KEY);
                        } catch {}
                      }}
                      className="px-3 py-1 rounded-[6px] bg-[var(--surface)] hover:bg-[var(--surface-alt)] text-[var(--ink)] border border-[var(--line)] text-[12px] font-medium transition-colors duration-150 cursor-pointer"
                    >
                      Reset filters
                    </button>
                  </div>
                ) : (
                  Array.from(filteredEventsByDay.entries()).map(([dayKey, dayEvents]) => {
                    const dayInfo = getDayLabel(dayKey);
                    return (
                      <div key={dayKey} className="bg-[var(--surface)] rounded-[6px] border border-[var(--line)] overflow-hidden">
                        {/* Day Header */}
                        <div className="px-3 py-2 flex items-center justify-between border-b border-[var(--line)] bg-[var(--surface-alt)]">
                          <div className="flex items-center gap-2">
                            <Calendar className="w-4 h-4 text-[var(--muted)]" />
                            <span className="text-[13px] font-semibold text-[var(--ink)]">
                              {dayInfo.fullDate}
                            </span>
                            {dayInfo.isToday && (
                              <span className="text-[12px] font-medium px-2 py-0.5 rounded-[6px] bg-[var(--accent-solid)] text-white">
                                Today
                              </span>
                            )}
                          </div>
                          <div className="text-[12px] text-[var(--muted)] tabular-nums">
                            {dayEvents.length} releases · {dayEvents.filter((e) => e.importance === 'HIGH').length} high impact
                          </div>
                        </div>

                        {/* Table Header */}
                        <div className="hidden md:grid grid-cols-12 gap-3 px-3 py-2 bg-[var(--paper)] border-b border-[var(--line)] text-[12px] font-medium text-[var(--muted)]">
                          <div className="col-span-2">Time</div>
                          <div className="col-span-1">Ccy</div>
                          <div className="col-span-4">Event</div>
                          <div className="col-span-1 text-right">Actual</div>
                          <div className="col-span-1 text-right">Forecast</div>
                          <div className="col-span-1 text-right">Prior</div>
                          <div className="col-span-2 text-right">Status</div>
                        </div>

                        {/* Event Rows */}
                        <div className="divide-y divide-[var(--line)]">
                          {[...dayEvents]
                            .sort((a, b) => {
                              const timeA = a.dateUtc ? new Date(a.dateUtc).getTime() : a.datetime ? new Date(a.datetime).getTime() : a.timestamp;
                              const timeB = b.dateUtc ? new Date(b.dateUtc).getTime() : b.datetime ? new Date(b.datetime).getTime() : b.timestamp;
                              return timeA - timeB;
                            })
                            .map((event) => {
                              const isSelected = selectedEventId === event.id;
                              const isPast = event.timestamp <= now || event.status === 'RELEASED';
                              const isImminent = !isPast && event.timestamp - now > 0 && event.timestamp - now < 30 * 60 * 1000;
                              const countdownStr = formatCountdown(event.timestamp);
                              const isJustReleased = recentlyReleasedId === event.id;

                              const hasActual = event.actual !== null && event.actual !== undefined && event.actual !== '' && (event.actual as any) !== '--';
                              const hasForecast = event.forecast !== null && event.forecast !== undefined && event.forecast !== '' && (event.forecast as any) !== '--';
                              const hasPrevious = event.previous !== null && event.previous !== undefined && event.previous !== '' && (event.previous as any) !== '--';

                              const formatActual = formatMetricValue(event.actual, event.unit);
                              const formatForecast = formatMetricValue(event.forecast, event.unit);
                              const formatPrevious = formatMetricValue(event.previous, event.unit);

                              const isBeat = hasActual && hasForecast && Number(event.actual) > Number(event.forecast);
                              const isMiss = hasActual && hasForecast && Number(event.actual) < Number(event.forecast);

                              return (
                                <div
                                  key={event.id}
                                  onClick={() => onSelectEvent(event)}
                                  className={`px-3 py-2 grid grid-cols-1 md:grid-cols-12 gap-2 md:gap-3 items-center cursor-pointer transition-colors duration-150 border-l-[3px] ${
                                    isSelected
                                      ? 'bg-[var(--accent-tint)] border-l-[var(--accent)]'
                                      : isJustReleased
                                      ? 'bg-[var(--status-pos-bg)] border-l-[var(--status-pos)]'
                                      : isImminent
                                      ? 'bg-[var(--status-warn-bg)] border-l-[var(--status-warn)]'
                                      : 'bg-[var(--surface)] hover:bg-[var(--paper)] border-l-transparent'
                                  }`}
                                >
                                  <div className="md:col-span-2 flex md:flex-col justify-between md:justify-start tabular-nums text-[12px]">
                                    <span className="font-semibold text-[var(--ink)]">
                                      {formatEventTime(event.timestamp, false)}
                                    </span>
                                    <span
                                      className={
                                        isImminent
                                          ? 'text-[var(--status-warn)] font-medium'
                                          : 'text-[var(--muted)]'
                                      }
                                    >
                                      {isPast ? 'Released' : countdownStr}
                                    </span>
                                  </div>

                                  <div className="md:col-span-1 flex items-center gap-2">
                                    <ForexFactoryIcon
                                      impact={event.importance === 'MEDIUM' ? 'MEDIUM' : event.importance === 'LOW' ? 'LOW' : 'HIGH'}
                                      className="w-3.5 h-3.5 flex-shrink-0"
                                    />
                                    <span className="text-[12px] font-semibold text-[var(--ink)] tabular-nums">
                                      {event.currency}
                                    </span>
                                  </div>

                                  <div className="md:col-span-4 min-w-0">
                                    <div className="flex items-center gap-2">
                                      <span className="text-[13px] font-medium text-[var(--ink)] truncate">
                                        {event.title}
                                      </span>
                                      {event.period && (
                                        <span className="text-[12px] text-[var(--muted)] flex-shrink-0">
                                          {event.period}
                                        </span>
                                      )}
                                    </div>
                                  </div>

                                  <div className="md:col-span-1 text-left md:text-right tabular-nums text-[13px]">
                                    <span className="md:hidden text-[12px] text-[var(--muted)] mr-1">Act:</span>
                                    <span
                                      className={`font-semibold ${
                                        hasActual
                                          ? isBeat
                                            ? 'text-[var(--status-pos)]'
                                            : isMiss
                                            ? 'text-[var(--status-neg)]'
                                            : 'text-[var(--ink)]'
                                          : 'text-[var(--muted)]'
                                      }`}
                                    >
                                      {hasActual ? formatActual : '--'}
                                    </span>
                                  </div>

                                  <div className="md:col-span-1 text-left md:text-right tabular-nums text-[13px] text-[var(--ink)]">
                                    <span className="md:hidden text-[12px] text-[var(--muted)] mr-1">Frc:</span>
                                    {hasForecast ? formatForecast : '--'}
                                  </div>

                                  <div className="md:col-span-1 text-left md:text-right tabular-nums text-[13px] text-[var(--muted)]">
                                    <span className="md:hidden text-[12px] text-[var(--muted)] mr-1">Prior:</span>
                                    {hasPrevious ? formatPrevious : '--'}
                                  </div>

                                  <div className="md:col-span-2 text-left md:text-right tabular-nums text-[12px]">
                                    {isPast && hasActual ? (
                                      <span
                                        className={`font-medium ${
                                          isBeat
                                            ? 'text-[var(--status-pos)]'
                                            : isMiss
                                            ? 'text-[var(--status-neg)]'
                                            : 'text-[var(--muted)]'
                                        }`}
                                      >
                                        {isBeat
                                          ? `Beat +${(Number(event.actual) - Number(event.forecast)).toFixed(1)}`
                                          : isMiss
                                          ? `Miss ${(Number(event.actual) - Number(event.forecast)).toFixed(1)}`
                                          : 'In line'}
                                      </span>
                                    ) : (
                                      <span
                                        className={
                                          isImminent
                                            ? 'text-[var(--status-warn)] font-medium'
                                            : 'text-[var(--muted)]'
                                        }
                                      >
                                        {isImminent ? 'Imminent' : 'Scheduled'}
                                      </span>
                                    )}
                                  </div>
                                </div>
                              );
                            })}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            ) : (
              /* Strip View */
              <div className="relative flex items-center min-w-0 gap-2">
                {canScrollLeft && (
                  <button
                    onClick={() => handleScroll('left')}
                    aria-label="Scroll releases left"
                    className="hidden md:flex w-7 h-8 items-center justify-center rounded-[6px] bg-[var(--surface)] border border-[var(--line)] text-[var(--muted)] hover:text-[var(--ink)] transition-colors duration-150 cursor-pointer flex-shrink-0"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                )}

                <div
                  ref={scrollContainerRef}
                  onScroll={checkScrollState}
                  className="flex gap-3 flex-1 overflow-x-auto scrollbar-none py-1 scroll-smooth items-stretch"
                >
                  {filteredEvents.length === 0 ? (
                    <div className="p-3 w-full text-[13px] text-[var(--muted)] bg-[var(--paper)] rounded-[6px] border border-[var(--line)]">
                      No releases match the active filter.
                    </div>
                  ) : (
                    filteredEvents.map((event) => {
                      const isSelected = selectedEventId === event.id;
                      const isPast = event.timestamp <= now || event.status === 'RELEASED';
                      const isImminent = !isPast && event.timestamp - now > 0 && event.timestamp - now < 30 * 60 * 1000;
                      const countdownStr = formatCountdown(event.timestamp);

                      return (
                        <button
                          key={event.id}
                          type="button"
                          onClick={() => onSelectEvent(event)}
                          className={`min-w-[272px] max-w-[320px] flex-shrink-0 p-3 rounded-[6px] flex justify-between items-center cursor-pointer transition-colors duration-150 border text-left ${
                            isSelected
                              ? 'border-[var(--accent)] bg-[var(--accent-tint)]'
                              : isImminent
                              ? 'border-[var(--status-warn)] bg-[var(--status-warn-bg)]'
                              : 'border-[var(--line)] bg-[var(--paper)] hover:bg-[var(--surface)]'
                          }`}
                        >
                          <div className="pr-3 overflow-hidden flex-1">
                            <div className="flex items-center gap-2 mb-1">
                              <ForexFactoryIcon
                                impact={event.importance === 'MEDIUM' ? 'MEDIUM' : event.importance === 'LOW' ? 'LOW' : 'HIGH'}
                                className="w-3.5 h-3.5 flex-shrink-0"
                              />
                              <span className="text-[12px] font-semibold text-[var(--ink)]">{event.currency}</span>
                              <span className="text-[13px] font-medium text-[var(--ink)] truncate">{event.title}</span>
                            </div>
                            <div className="text-[12px] text-[var(--muted)] tabular-nums flex items-center gap-3">
                              <span>Act: {formatMetricValue(event.actual, event.unit)}</span>
                              <span>Frc: {formatMetricValue(event.forecast, event.unit)}</span>
                            </div>
                          </div>
                          <div className="text-right flex-none pl-3 border-l border-[var(--line)] tabular-nums">
                            <div className="text-[12px] text-[var(--muted)]">
                              {formatEventTime(event.timestamp, true)}
                            </div>
                            <div
                              className={`text-[12px] font-semibold ${
                                isImminent ? 'text-[var(--status-warn)]' : 'text-[var(--ink)]'
                              }`}
                            >
                              {isPast ? 'Released' : countdownStr}
                            </div>
                          </div>
                        </button>
                      );
                    })
                  )}
                </div>

                {canScrollRight && (
                  <button
                    onClick={() => handleScroll('right')}
                    aria-label="Scroll releases right"
                    className="hidden md:flex w-7 h-8 items-center justify-center rounded-[6px] bg-[var(--surface)] border border-[var(--line)] text-[var(--muted)] hover:text-[var(--ink)] transition-colors duration-150 cursor-pointer flex-shrink-0"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      <CalendarFilterModal
        isOpen={isFilterModalOpen}
        settings={calendarFilter}
        onApply={handleApplyCalendarFilter}
        onRemoveFilter={handleRemoveCalendarFilter}
        onClose={() => setIsFilterModalOpen(false)}
      />
    </section>
  );
};
