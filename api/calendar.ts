import fs from 'fs';
import os from 'os';
import path from 'path';

type EventCode =
  | 'CPI'
  | 'NFP'
  | 'FOMC'
  | 'BOJ'
  | 'PPI'
  | 'RETAIL_SALES'
  | 'GDP'
  | 'PMI'
  | 'PCE'
  | 'JOBLESS_CLAIMS'
  | 'GENERAL';

interface CalendarEvent {
  id: string;
  code: EventCode;
  title: string;
  country: string;
  currency: string;
  flag: string;
  datetime: string;
  dateUtc: string;
  timestamp: number;
  period: string;
  importance: 'HIGH' | 'MEDIUM' | 'LOW';
  status: 'UPCOMING' | 'IMMINENT' | 'RELEASED';
  actual: number | null;
  forecast: number | null;
  previous: number | null;
  unit: string;
  metrics?: Record<string, any>;
  description: string;
}

interface DiskCalendarCache {
  weekKey: string;
  provider: string;
  fetchedAt: number;
  events: CalendarEvent[];
}

const CACHE_FILE_PATH = path.join(os.tmpdir(), 'otivo_vercel_ff_calendar_cache.json');
const SYNC_INTERVAL_MS = 15 * 60 * 1000;
const COOLDOWN_429_MS = 10 * 60 * 1000;

const globalState = globalThis as typeof globalThis & {
  __otivoVercelCalendarCache?: DiskCalendarCache | null;
  __otivoLast429At?: number;
};

function getCurrencyFlag(currency: string): { flag: string; country: string } {
  switch (currency.toUpperCase()) {
    case 'USD':
      return { flag: '🇺🇸', country: 'United States' };
    case 'CAD':
      return { flag: '🇨🇦', country: 'Canada' };
    case 'GBP':
      return { flag: '🇬🇧', country: 'United Kingdom' };
    case 'EUR':
      return { flag: '🇪🇺', country: 'Eurozone' };
    case 'JPY':
      return { flag: '🇯🇵', country: 'Japan' };
    case 'AUD':
      return { flag: '🇦🇺', country: 'Australia' };
    case 'NZD':
      return { flag: '🇳🇿', country: 'New Zealand' };
    case 'CHF':
      return { flag: '🇨🇭', country: 'Switzerland' };
    case 'CNY':
      return { flag: '🇨🇳', country: 'China' };
    default:
      return { flag: '🌐', country: 'Global' };
  }
}

function getCurrentTradingWeekMondayKey(nowMs: number = Date.now()): string {
  const d = new Date(nowMs);
  const dow = d.getUTCDay();
  const diff = dow === 0 ? 1 : dow === 6 ? -5 : 1 - dow;
  const mon = new Date(d);
  mon.setUTCDate(d.getUTCDate() + diff);
  return mon.toISOString().split('T')[0];
}

function mapEventCode(title: string): EventCode {
  const name = (title || '').toLowerCase();
  if (name.includes('bank of japan') || name.includes('boj')) return 'BOJ';
  if (name.includes('cpi') || name.includes('consumer price') || name.includes('inflation')) return 'CPI';
  if (name.includes('pce')) return 'PCE';
  if (name.includes('ppi') || name.includes('producer price')) return 'PPI';
  if (name.includes('claims')) return 'JOBLESS_CLAIMS';
  if (
    name.includes('non-farm') ||
    name.includes('payroll') ||
    name.includes('unemployment') ||
    name.includes('nfp') ||
    name.includes('employment change') ||
    name.includes('claimant count') ||
    name.includes('jolts')
  ) {
    return 'NFP';
  }
  if (name.includes('retail sales')) return 'RETAIL_SALES';
  if (name.includes('gdp')) return 'GDP';
  if (name.includes('pmi') || name.includes('ism')) return 'PMI';
  if (
    name.includes('interest rate') ||
    name.includes('rate decision') ||
    name.includes('cash rate') ||
    name.includes('overnight rate') ||
    name.includes('policy rate') ||
    name.includes('bank rate') ||
    name.includes('refinancing rate') ||
    name.includes('rate statement') ||
    name.includes('monetary policy') ||
    name.includes('fomc') ||
    name.includes('federal funds') ||
    name.includes('fed ') ||
    name.includes('ecb') ||
    name.includes('boe') ||
    name.includes('rba') ||
    name.includes('rbnz') ||
    name.includes('boc') ||
    name.includes('snb')
  ) {
    return 'FOMC';
  }
  return 'GENERAL';
}

function normalizeDateIso(rawDate: unknown): string {
  if (typeof rawDate === 'number') {
    return new Date(rawDate).toISOString();
  }
  if (typeof rawDate === 'string') {
    const trimmed = rawDate.trim();
    const hasExplicitTz = /(?:[zZ]|[+-]\d{2}:?\d{2})$/.test(trimmed);
    const candidate = hasExplicitTz ? trimmed : `${trimmed.replace(' ', 'T')}Z`;
    const ms = Date.parse(candidate);
    if (!Number.isNaN(ms)) {
      return new Date(ms).toISOString();
    }
  }
  return '';
}

function parseRawFeedItems(rawItems: any[], idPrefix: string): CalendarEvent[] {
  const now = Date.now();
  const events: CalendarEvent[] = [];

  for (let idx = 0; idx < rawItems.length; idx++) {
    const rawItem = rawItems[idx];
    const dateUtc = normalizeDateIso(rawItem.dateUtc || rawItem.datetime || rawItem.date || rawItem.timestamp);
    if (!dateUtc) continue;
    const eventTime = Date.parse(dateUtc);
    if (Number.isNaN(eventTime)) continue;

    const currency = String(rawItem.currency || rawItem.country || 'USD').toUpperCase();
    const { flag, country: countryName } = getCurrencyFlag(currency);

    const parseNum = (v: any): number | null => {
      if (v === null || v === undefined || v === '' || v === '--' || v === '-') return null;
      const cleaned = String(v).replace(/[^\d.-]/g, '');
      if (cleaned === '' || cleaned === '-' || cleaned === '.') return null;
      const n = parseFloat(cleaned);
      return Number.isNaN(n) ? null : n;
    };

    const actualRaw = rawItem.actual !== undefined && rawItem.actual !== null && rawItem.actual !== '' ? rawItem.actual : null;
    const forecastRaw = rawItem.forecast !== undefined && rawItem.forecast !== null && rawItem.forecast !== '' ? rawItem.forecast : '--';
    const previousRaw = rawItem.previous !== undefined && rawItem.previous !== null && rawItem.previous !== '' ? rawItem.previous : '--';

    const actualNum = parseNum(actualRaw);
    const forecastNum = parseNum(forecastRaw);
    const previousNum = parseNum(previousRaw);

    const impact = String(rawItem.impact || rawItem.importance || 'Low').toUpperCase();
    const importance: CalendarEvent['importance'] =
      impact.includes('HIGH') || impact === 'RED'
        ? 'HIGH'
        : impact.includes('MED') || impact === 'ORANGE'
        ? 'MEDIUM'
        : 'LOW';

    const title = String(rawItem.title || rawItem.name || 'Economic Event');
    const name = title.toLowerCase();
    const code = mapEventCode(title);

    const isPast = actualNum !== null || eventTime <= now;
    const isImminent = !isPast && eventTime - now < 30 * 60 * 1000;
    const status: CalendarEvent['status'] = isPast ? 'RELEASED' : isImminent ? 'IMMINENT' : 'UPCOMING';

    const rawUnitStr = `${forecastRaw} ${previousRaw} ${actualRaw || ''}`.toLowerCase();
    let unit = '';
    if (
      rawUnitStr.includes('%') ||
      name.includes('cpi') ||
      name.includes('inflation') ||
      name.includes('rate') ||
      name.includes('earnings') ||
      name.includes('gdp') ||
      name.includes('spending') ||
      name.includes('orders')
    ) {
      unit = '%';
    } else if (
      rawUnitStr.includes('k') ||
      name.includes('claims') ||
      name.includes('payroll') ||
      name.includes('employment') ||
      name.includes('unemployment change')
    ) {
      unit = 'K';
    } else if (rawUnitStr.includes('m') || name.includes('jolts') || name.includes('inventories')) {
      unit = 'M';
    } else if (rawUnitStr.includes('b') || name.includes('trade balance')) {
      unit = 'B';
    } else if (
      name.includes('pmi') ||
      name.includes('index') ||
      name.includes('sentiment') ||
      name.includes('confidence') ||
      name.includes('prices')
    ) {
      unit = '';
    }

    events.push({
      id: `${idPrefix}-${currency.toLowerCase()}-${code.toLowerCase()}-${idx}-${eventTime}`,
      code,
      title,
      country: countryName,
      currency,
      flag,
      datetime: dateUtc,
      dateUtc,
      timestamp: eventTime,
      period: rawItem.period || 'Current',
      importance,
      status,
      actual: actualNum,
      forecast: forecastNum,
      previous: previousNum,
      unit,
      metrics: {
        headlineForecast: forecastNum ?? 0,
        headlinePrevious: previousNum ?? 0,
        headlineActual: actualNum,
      },
      description: `Live Forex Factory release: ${title} (${currency}).`,
    });
  }

  return events.sort((a, b) => a.timestamp - b.timestamp);
}

function decodeXmlEntities(str: string): string {
  return str
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;|&apos;/g, "'");
}

function parseForexFactoryXml(xmlText: string): any[] {
  const events: any[] = [];
  const eventRegex = /<event>([\s\S]*?)<\/event>/g;
  const extractTag = (block: string, tag: string): string => {
    const regex = new RegExp(`<${tag}>(?:<!\\[CDATA\\[)?([\\s\\S]*?)(?:\\]\\]>)?<\\/${tag}>`, 'i');
    const match = block.match(regex);
    return match ? decodeXmlEntities(match[1].trim()) : '';
  };

  let match: RegExpExecArray | null;
  while ((match = eventRegex.exec(xmlText)) !== null) {
    const block = match[1];
    const title = extractTag(block, 'title');
    const country = extractTag(block, 'country');
    const dateStr = extractTag(block, 'date');
    const timeStr = extractTag(block, 'time');
    const impact = extractTag(block, 'impact');
    const forecast = extractTag(block, 'forecast');
    const previous = extractTag(block, 'previous');
    const actual = extractTag(block, 'actual');

    const dateParts = dateStr.match(/^(\d{2})-(\d{2})-(\d{4})$/);
    if (!dateParts || !title) continue;
    const [, mm, dd, yyyy] = dateParts;

    let hours = 12;
    let mins = 0;
    const timeMatch = timeStr.match(/^(\d{1,2}):(\d{2})\s*(am|pm)$/i);
    if (timeMatch) {
      hours = parseInt(timeMatch[1], 10);
      mins = parseInt(timeMatch[2], 10);
      const meridiem = timeMatch[3].toLowerCase();
      if (meridiem === 'pm' && hours < 12) hours += 12;
      if (meridiem === 'am' && hours === 12) hours = 0;
    }

    const pad = (n: number) => String(n).padStart(2, '0');
    const isoUtc = `${yyyy}-${mm}-${dd}T${pad(hours)}:${pad(mins)}:00.000Z`;
    events.push({
      title,
      country,
      date: isoUtc,
      impact,
      forecast,
      previous,
      actual: actual || null,
    });
  }
  return events;
}

function readCache(weekKey: string): DiskCalendarCache | null {
  if (
    globalState.__otivoVercelCalendarCache &&
    globalState.__otivoVercelCalendarCache.weekKey === weekKey &&
    globalState.__otivoVercelCalendarCache.events.length > 0
  ) {
    return globalState.__otivoVercelCalendarCache;
  }
  try {
    if (fs.existsSync(CACHE_FILE_PATH)) {
      const parsed = JSON.parse(fs.readFileSync(CACHE_FILE_PATH, 'utf8')) as DiskCalendarCache;
      if (parsed && parsed.weekKey === weekKey && Array.isArray(parsed.events) && parsed.events.length > 0) {
        globalState.__otivoVercelCalendarCache = parsed;
        return parsed;
      }
    }
  } catch {}
  return null;
}

function writeCache(cache: DiskCalendarCache): void {
  globalState.__otivoVercelCalendarCache = cache;
  try {
    fs.writeFileSync(CACHE_FILE_PATH, JSON.stringify(cache), 'utf8');
  } catch {}
}

async function fetchTradingViewLive(weekMondayKey: string): Promise<CalendarEvent[] | null> {
  try {
    const [y, m, d] = weekMondayKey.split('-').map(Number);
    const monStart = new Date(Date.UTC(y, m - 1, d, 0, 0, 0));
    const sunStart = new Date(monStart.getTime() - 24 * 60 * 60 * 1000);
    const satEnd = new Date(monStart.getTime() + 6 * 24 * 60 * 60 * 1000 - 1000);

    const url = `https://economic-calendar.tradingview.com/events?from=${encodeURIComponent(
      sunStart.toISOString()
    )}&to=${encodeURIComponent(satEnd.toISOString())}&countries=US,EU,GB,JP,CA,AU,NZ,CH,CN`;

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 5000);
    const response = await fetch(url, {
      headers: {
        Origin: 'https://www.tradingview.com',
        Referer: 'https://www.tradingview.com/',
        Accept: 'application/json',
      },
      signal: controller.signal,
    });
    clearTimeout(timeoutId);

    if (!response.ok) return null;
    const json = await response.json();
    const rows = Array.isArray(json?.result) ? json.result : [];
    if (rows.length === 0) return null;

    const rawNormalized = rows.map((r: any) => {
      const title = String(r.title || '');
      const lower = title.toLowerCase();
      const isTier1Macro =
        lower.includes('interest rate decision') ||
        lower.includes('interest rate') ||
        lower.includes('cash rate') ||
        lower.includes('monetary policy') ||
        lower.includes('fomc') ||
        lower.includes('core inflation rate') ||
        lower === 'inflation rate mom' ||
        lower === 'inflation rate yoy' ||
        lower === 'gdp mom' ||
        lower === 'gdp qoq' ||
        lower.includes('non farm payrolls') ||
        lower.includes('non-farm');

      const impact = r.importance >= 1 || isTier1Macro ? 'High' : r.importance === 0 ? 'Medium' : 'Low';
      return {
        title,
        country: r.currency || 'USD',
        currency: r.currency || 'USD',
        date: r.date,
        impact,
        actual: r.actual ?? null,
        forecast: r.forecast ?? '',
        previous: r.previous ?? '',
        period: r.period || 'Current',
      };
    });

    const parsed = parseRawFeedItems(rawNormalized, 'tv-live');
    return parsed.length > 0 ? parsed : null;
  } catch {
    return null;
  }
}

export default async function handler(req: any, res: any) {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');

  let finnhubKey = '';
  let forceRefresh = false;

  try {
    if (req.query) {
      finnhubKey = String(req.query.finnhubKey || '');
      forceRefresh = req.query.refresh === 'true';
    } else if (req.url) {
      const parsedUrl = new URL(req.url, 'http://localhost');
      finnhubKey = parsedUrl.searchParams.get('finnhubKey') || '';
      forceRefresh = parsedUrl.searchParams.get('refresh') === 'true';
    }
  } catch {}

  const apiKey = finnhubKey || process.env.FINNHUB_API_KEY || '';

  // 1. Finnhub if explicitly configured
  if (apiKey) {
    try {
      const today = new Date();
      const from = new Date(today.getTime() - 2 * 86400000).toISOString().split('T')[0];
      const to = new Date(today.getTime() + 7 * 86400000).toISOString().split('T')[0];
      const response = await fetch(
        `https://finnhub.io/api/v1/calendar/economic?from=${from}&to=${to}&token=${encodeURIComponent(apiKey)}`
      );
      if (response.ok) {
        const json = await response.json();
        const rawEvents = json.economicCalendar || [];
        if (rawEvents.length > 0) {
          const mapped: CalendarEvent[] = rawEvents
            .filter((e: any) => e.importance && e.importance >= 1)
            .map((e: any, idx: number) => {
              const title = String(e.event || 'Economic Event');
              const code = mapEventCode(title);
              const eventTime = new Date(e.time || e.date).getTime();
              const isPast = eventTime < Date.now();
              const importance: CalendarEvent['importance'] =
                e.importance >= 3 ? 'HIGH' : e.importance === 2 ? 'MEDIUM' : 'LOW';
              const currency = String(e.currency || 'USD').toUpperCase();
              const { flag, country } = getCurrencyFlag(currency);

              return {
                id: `fh-${idx}-${eventTime}`,
                code,
                title,
                country: e.country || country,
                currency,
                flag,
                datetime: new Date(eventTime).toISOString(),
                dateUtc: new Date(eventTime).toISOString(),
                timestamp: eventTime,
                period: e.period || 'M',
                importance,
                status: isPast ? 'RELEASED' : eventTime - Date.now() < 15 * 60 * 1000 ? 'IMMINENT' : 'UPCOMING',
                actual: e.actual !== undefined && e.actual !== null ? Number(e.actual) : null,
                forecast: e.estimate !== undefined && e.estimate !== null ? Number(e.estimate) : null,
                previous: e.prev !== undefined && e.prev !== null ? Number(e.prev) : null,
                unit: e.unit || '%',
                description: `Finnhub live economic release: ${title}`,
              };
            });

          if (!forceRefresh) {
            res.setHeader('Cache-Control', 'public, s-maxage=300, stale-while-revalidate=900');
          }
          return res.status(200).json({ events: mapped, cached: false, provider: 'finnhub' });
        }
      }
    } catch {}
  }

  const now = Date.now();
  const weekKey = getCurrentTradingWeekMondayKey(now);
  const existingCache = readCache(weekKey);
  const last429 = globalState.__otivoLast429At || 0;
  const in429Cooldown = now - last429 < COOLDOWN_429_MS;

  if (existingCache && existingCache.provider === 'forex_factory_live') {
    const age = now - existingCache.fetchedAt;
    if ((!forceRefresh && age < SYNC_INTERVAL_MS) || in429Cooldown || age < 60 * 1000) {
      if (!forceRefresh) {
        res.setHeader('Cache-Control', 'public, s-maxage=300, stale-while-revalidate=900');
      }
      return res.status(200).json({
        events: existingCache.events,
        cached: true,
        provider: existingCache.provider,
      });
    }
  }

  // 2. Primary Live Forex Factory Feed (JSON -> XML)
  if (!in429Cooldown) {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 6000);
      const response = await fetch('https://nfs.faireconomy.media/ff_calendar_thisweek.json', {
        headers: {
          'User-Agent':
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
          Accept: 'application/json, text/plain, */*',
        },
        signal: controller.signal,
      });
      clearTimeout(timeoutId);

      if (response.status === 429) {
        globalState.__otivoLast429At = Date.now();
      } else if (response.ok) {
        const text = await response.text();
        if (text.trim().startsWith('[')) {
          const data = JSON.parse(text);
          if (Array.isArray(data) && data.length > 0) {
            const parsedEvents = parseRawFeedItems(data, 'ff-live');
            if (parsedEvents.length > 0) {
              writeCache({
                weekKey,
                provider: 'forex_factory_live',
                fetchedAt: Date.now(),
                events: parsedEvents,
              });
              if (!forceRefresh) {
                res.setHeader('Cache-Control', 'public, s-maxage=300, stale-while-revalidate=900');
              }
              return res.status(200).json({
                events: parsedEvents,
                cached: false,
                provider: 'forex_factory_live',
              });
            }
          }
        }
      }
    } catch {}

    if (Date.now() - (globalState.__otivoLast429At || 0) >= COOLDOWN_429_MS) {
      try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 6000);
        const response = await fetch('https://nfs.faireconomy.media/ff_calendar_thisweek.xml', {
          headers: {
            'User-Agent':
              'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
            Accept: 'application/xml, text/xml, */*',
          },
          signal: controller.signal,
        });
        clearTimeout(timeoutId);

        if (response.status === 429) {
          globalState.__otivoLast429At = Date.now();
        } else if (response.ok) {
          const xmlText = await response.text();
          if (xmlText.includes('<weeklyevents>') || xmlText.includes('<event>')) {
            const rawItems = parseForexFactoryXml(xmlText);
            const parsedEvents = parseRawFeedItems(rawItems, 'ff-xml');
            if (parsedEvents.length > 0) {
              writeCache({
                weekKey,
                provider: 'forex_factory_live',
                fetchedAt: Date.now(),
                events: parsedEvents,
              });
              if (!forceRefresh) {
                res.setHeader('Cache-Control', 'public, s-maxage=300, stale-while-revalidate=900');
              }
              return res.status(200).json({
                events: parsedEvents,
                cached: false,
                provider: 'forex_factory_live',
              });
            }
          }
        }
      } catch {}
    }
  }

  // 3. Stale cache if available
  if (existingCache && existingCache.events.length > 0) {
    if (!forceRefresh) {
      res.setHeader('Cache-Control', 'public, s-maxage=120, stale-while-revalidate=600');
    }
    return res.status(200).json({
      events: existingCache.events,
      cached: true,
      provider: existingCache.provider,
    });
  }

  // 4. Live TradingView economic calendar fallback
  const tvEvents = await fetchTradingViewLive(weekKey);
  if (tvEvents && tvEvents.length > 0) {
    writeCache({
      weekKey,
      provider: 'tradingview_live',
      fetchedAt: Date.now(),
      events: tvEvents,
    });
    if (!forceRefresh) {
      res.setHeader('Cache-Control', 'public, s-maxage=300, stale-while-revalidate=900');
    }
    return res.status(200).json({
      events: tvEvents,
      cached: false,
      provider: 'tradingview_live',
    });
  }

  return res.status(503).json({
    events: [],
    error: 'Upstream live calendar temporarily unavailable',
  });
}
