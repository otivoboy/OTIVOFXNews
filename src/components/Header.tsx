import React, { useState, useRef, useEffect } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Check,
  User,
  LogOut,
  LogIn,
  LineChart,
  Gauge,
  Newspaper,
  Compass,
  BookOpen,
  ExternalLink,
} from 'lucide-react';
import { ApiConfig, NavigationPage } from '../types';
import { useUserTimeZone } from '../context/TimeZoneContext';
import { useAuth } from '../context/AuthContext';
import { COMMON_TIMEZONES } from '../utils/timeZone';

interface HeaderProps {
  apiConfig: ApiConfig;
  onUpdateConfig: (config: ApiConfig) => void;
  onOpenSettings: () => void;
  onOpenHistoricModal: () => void;
  isConnected: boolean;
  activeProvider: string;
  isSimulating: boolean;
  onResetSimulation: () => void;
  quotes?: any[];
  activePage?: NavigationPage;
  onSelectPage?: (page: NavigationPage) => void;
}

export const Header: React.FC<HeaderProps> = ({
  isSimulating,
  onResetSimulation,
  activePage = 'macro',
  onSelectPage,
}) => {
  const {
    geoTimeInfo,
    activeTimeZone,
    is12Hour,
    isAuto,
    liveClock,
    setTimeZone,
    toggleTimeFormat,
    resetToAuto,
  } = useUserTimeZone();

  const {
    user,
    isAuthenticated,
    logout,
    setAuthModalOpen,
    setProfileModalOpen,
  } = useAuth();

  const [mobileMenuOpen, setMobileMenuOpen] = useState<boolean>(false);
  const [tzDropdownOpen, setTzDropdownOpen] = useState<boolean>(false);
  const [userDropdownOpen, setUserDropdownOpen] = useState<boolean>(false);

  const dropdownRef = useRef<HTMLDivElement>(null);
  const userMenuRef = useRef<HTMLDivElement>(null);

  const NAV_ITEMS: Array<{
    id: NavigationPage;
    label: string;
    shortLabel: string;
    fullTitle: string;
    icon: React.ComponentType<{ className?: string }>;
    externalUrl?: string;
  }> = [
    { id: 'macro', label: 'Calendar', shortLabel: 'Calendar', fullTitle: 'Macroeconomic Calendar and Impact Matrix', icon: Compass },
    { id: 'playbook', label: 'Playbooks', shortLabel: 'Playbooks', fullTitle: 'Central Bank Transmission Playbooks', icon: BookOpen },
    { id: 'technical', label: 'Charts', shortLabel: 'Charts', fullTitle: 'Open OTIVO TV charting workspace', icon: LineChart, externalUrl: 'https://otivotv.netlify.app' },
    { id: 'sentiment', label: 'Sentiment', shortLabel: 'Sentiment', fullTitle: 'Market Positioning and Sentiment', icon: Gauge },
    { id: 'news', label: 'Wire', shortLabel: 'Wire', fullTitle: 'Market Data and News Wire', icon: Newspaper },
  ];

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setTzDropdownOpen(false);
      }
      if (userMenuRef.current && !userMenuRef.current.contains(event.target as Node)) {
        setUserDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const userInitials = user?.name
    ? user.name
        .split(' ')
        .map((part) => part[0])
        .slice(0, 2)
        .join('')
        .toUpperCase()
    : 'TR';

  return (
    <header className="border-b border-[var(--line)] bg-[var(--surface)] sticky top-0 z-40 w-full">
      <div className="max-w-[1360px] mx-auto px-4 sm:px-6 flex items-center justify-between h-14 gap-4">
        {/* Brand */}
        <div className="flex items-center gap-3 flex-shrink-0">
          <img
            src="/logo2.png"
            alt="OTIVO FX News"
            className="w-7 h-7 rounded-[6px] object-contain border border-[var(--line)] bg-[var(--paper)]"
            referrerPolicy="no-referrer"
          />
          <h1 className="text-[16px] font-semibold text-[var(--ink)] leading-tight flex items-center gap-1">
            <span>OTIVO FX News</span>
          </h1>
          {isSimulating && (
            <span className="text-[12px] bg-[var(--status-warn-bg)] text-[var(--status-warn)] px-2 py-0.5 rounded-[6px] border border-[var(--line)] font-medium">
              Replay
            </span>
          )}
        </div>

        {/* Center Navigation */}
        <nav className="hidden md:flex items-center gap-1" aria-label="Primary navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activePage === item.id;

            if (item.externalUrl) {
              return (
                <a
                  key={item.id}
                  href={item.externalUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 px-3 py-1.5 rounded-[6px] text-[13px] font-medium transition-colors duration-150 text-[var(--muted)] hover:text-[var(--ink)] hover:bg-[var(--surface-alt)]"
                  title={item.fullTitle}
                >
                  <Icon className="w-4 h-4" />
                  <span>{item.label}</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              );
            }

            return (
              <button
                key={item.id}
                onClick={() => onSelectPage?.(item.id)}
                className={`flex items-center gap-2 px-3 py-1.5 rounded-[6px] text-[13px] font-medium transition-colors duration-150 cursor-pointer ${
                  isActive
                    ? 'bg-[var(--accent-tint)] text-[var(--accent)] border border-[var(--line)]'
                    : 'text-[var(--muted)] hover:text-[var(--ink)] hover:bg-[var(--surface-alt)] border border-transparent'
                }`}
                title={item.fullTitle}
              >
                <Icon className="w-4 h-4" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Right Controls */}
        <div className="flex items-center gap-2">
          {/* Clock & Timezone */}
          <div className="hidden lg:flex items-center relative" ref={dropdownRef}>
            <button
              onClick={() => setTzDropdownOpen(!tzDropdownOpen)}
              className="flex items-center gap-2 bg-[var(--paper)] hover:bg-[var(--surface-alt)] border border-[var(--line)] px-3 py-1.5 rounded-[6px] text-[13px] transition-colors duration-150 cursor-pointer tabular-nums"
              title="Timezone settings"
            >
              <span className="font-medium text-[var(--ink)]">
                {liveClock || '--:--:--'}
              </span>
              <span className="text-[var(--line)]">|</span>
              <span className="text-[12px] text-[var(--muted)]">
                {geoTimeInfo.gmtOffset}
              </span>
              <ChevronDown className="w-4 h-4 text-[var(--muted)]" />
            </button>

            {tzDropdownOpen && (
              <div className="absolute right-0 top-full mt-2 w-72 bg-[var(--surface)] border border-[var(--line)] rounded-[6px] shadow-[var(--shadow-menu)] z-50 p-3 text-[13px] text-[var(--ink)]">
                <div className="flex items-center justify-between pb-2 mb-2 border-b border-[var(--line)]">
                  <span className="font-semibold text-[var(--ink)]">Session clock</span>
                  <button
                    onClick={toggleTimeFormat}
                    className="px-2 py-1 bg-[var(--paper)] hover:bg-[var(--surface-alt)] text-[var(--ink)] border border-[var(--line)] rounded-[6px] text-[12px] font-medium cursor-pointer transition-colors duration-150"
                  >
                    {is12Hour ? '12h' : '24h'}
                  </button>
                </div>

                <button
                  onClick={() => {
                    resetToAuto();
                    setTzDropdownOpen(false);
                  }}
                  className={`w-full text-left p-2 rounded-[6px] border mb-2 cursor-pointer transition-colors duration-150 flex items-start justify-between gap-2 ${
                    isAuto
                      ? 'bg-[var(--accent-tint)] border-[var(--accent)] text-[var(--ink)]'
                      : 'bg-[var(--paper)] border-[var(--line)] text-[var(--muted)] hover:bg-[var(--surface-alt)]'
                  }`}
                >
                  <div>
                    <div className="font-medium text-[var(--ink)] text-[13px]">
                      Automatic (browser timezone)
                    </div>
                    <div className="text-[12px] text-[var(--muted)] tabular-nums">
                      {geoTimeInfo.timeZone} ({geoTimeInfo.gmtOffset})
                    </div>
                  </div>
                  {isAuto && <Check className="w-4 h-4 text-[var(--accent)] shrink-0 mt-0.5" />}
                </button>

                <div className="text-[12px] font-medium text-[var(--muted)] mb-1 px-1">
                  Market timezones
                </div>
                <div className="max-h-48 overflow-y-auto space-y-1 pr-1">
                  {COMMON_TIMEZONES.filter((tz) => tz.id !== 'AUTO').map((tz) => {
                    const isSelected = !isAuto && activeTimeZone === tz.timeZone;
                    return (
                      <button
                        key={tz.id}
                        onClick={() => {
                          setTimeZone(tz.timeZone);
                          setTzDropdownOpen(false);
                        }}
                        className={`w-full text-left px-2 py-1.5 rounded-[6px] flex items-center justify-between transition-colors duration-150 cursor-pointer text-[12px] ${
                          isSelected
                            ? 'bg-[var(--accent-tint)] text-[var(--accent)] font-medium'
                            : 'text-[var(--ink)] hover:bg-[var(--paper)]'
                        }`}
                      >
                        <span className="truncate">{tz.label}</span>
                        {isSelected && <Check className="w-4 h-4 text-[var(--accent)] shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {isSimulating && (
            <button
              onClick={onResetSimulation}
              className="text-[13px] px-3 py-1.5 rounded-[6px] bg-[var(--surface-alt)] hover:bg-[var(--paper)] text-[var(--ink)] border border-[var(--line)] font-medium transition-colors duration-150 cursor-pointer"
            >
              Exit replay
            </button>
          )}

          {/* User Profile / Auth Control */}
          <div className="relative" ref={userMenuRef}>
            {isAuthenticated && user ? (
              <button
                onClick={() => setUserDropdownOpen(!userDropdownOpen)}
                className="flex items-center gap-2 bg-[var(--paper)] hover:bg-[var(--surface-alt)] border border-[var(--line)] px-2.5 py-1 rounded-[6px] transition-colors duration-150 cursor-pointer"
                title="Account menu"
              >
                {user.avatarUrl ? (
                  <img
                    src={user.avatarUrl}
                    alt={user.name}
                    className="w-6 h-6 rounded-[6px] object-cover border border-[var(--line)]"
                  />
                ) : (
                  <span className="w-6 h-6 rounded-[6px] bg-[var(--accent-tint)] text-[var(--accent)] border border-[var(--line)] flex items-center justify-center text-[12px] font-semibold">
                    {userInitials}
                  </span>
                )}
                <span className="hidden sm:inline text-[13px] font-medium text-[var(--ink)] truncate max-w-[100px]">
                  {user.name.split(' ')[0]}
                </span>
                <ChevronDown className="w-4 h-4 text-[var(--muted)]" />
              </button>
            ) : (
              <button
                onClick={() => setAuthModalOpen(true)}
                className="flex items-center gap-2 bg-[var(--accent-solid)] hover:bg-[var(--accent-hover)] text-white px-3 py-1.5 rounded-[6px] text-[13px] font-medium transition-colors duration-150 cursor-pointer"
              >
                <LogIn className="w-4 h-4" />
                <span>Sign in</span>
              </button>
            )}

            {userDropdownOpen && isAuthenticated && user && (
              <div className="absolute right-0 mt-2 w-64 bg-[var(--surface)] border border-[var(--line)] rounded-[6px] shadow-[var(--shadow-menu)] z-50 p-2 text-[13px] text-[var(--ink)]">
                <div className="p-2 bg-[var(--paper)] rounded-[6px] border border-[var(--line)] mb-2">
                  <div className="font-semibold text-[var(--ink)] truncate">{user.name}</div>
                  <div className="text-[12px] text-[var(--muted)] truncate">{user.email}</div>
                  <div className="text-[12px] text-[var(--muted)] mt-1 pt-1 border-t border-[var(--line)]">
                    Style: {user.tradingStyle}
                  </div>
                </div>

                <div className="space-y-1">
                  <button
                    onClick={() => {
                      setUserDropdownOpen(false);
                      setProfileModalOpen(true);
                    }}
                    className="w-full text-left px-3 py-2 rounded-[6px] hover:bg-[var(--paper)] text-[var(--ink)] font-medium flex items-center gap-2 transition-colors duration-150 cursor-pointer"
                  >
                    <User className="w-4 h-4 text-[var(--muted)]" />
                    <span>Profile and risk</span>
                  </button>

                  <div className="border-t border-[var(--line)] my-1" />

                  <button
                    onClick={() => {
                      setUserDropdownOpen(false);
                      logout();
                    }}
                    className="w-full text-left px-3 py-2 rounded-[6px] hover:bg-[var(--status-neg-bg)] text-[var(--status-neg)] font-medium flex items-center gap-2 transition-colors duration-150 cursor-pointer"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>Sign out</span>
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Mobile Menu Toggle */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="lg:hidden p-1.5 rounded-[6px] bg-[var(--paper)] border border-[var(--line)] text-[var(--muted)] hover:text-[var(--ink)] transition-colors duration-150 cursor-pointer"
            title="Toggle navigation and clock"
            aria-label="Toggle mobile navigation"
          >
            {mobileMenuOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden py-3 px-4 border-t border-[var(--line)] flex flex-col gap-3 bg-[var(--paper)]">
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activePage === item.id;

              if (item.externalUrl) {
                return (
                  <a
                    key={item.id}
                    href={item.externalUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex items-center justify-between gap-2 px-3 py-2 rounded-[6px] text-[13px] font-medium text-[var(--muted)] hover:text-[var(--ink)] bg-[var(--surface)] border border-[var(--line)]"
                  >
                    <span className="flex items-center gap-2 truncate">
                      <Icon className="w-4 h-4 shrink-0" />
                      <span className="truncate">{item.shortLabel}</span>
                    </span>
                    <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                  </a>
                );
              }

              return (
                <button
                  key={item.id}
                  onClick={() => {
                    onSelectPage?.(item.id);
                    setMobileMenuOpen(false);
                  }}
                  className={`flex items-center gap-2 px-3 py-2 rounded-[6px] text-[13px] font-medium border cursor-pointer transition-colors duration-150 ${
                    isActive
                      ? 'bg-[var(--accent-tint)] text-[var(--accent)] border-[var(--accent)]'
                      : 'bg-[var(--surface)] text-[var(--muted)] border-[var(--line)] hover:text-[var(--ink)]'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{item.shortLabel}</span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-[var(--line)] text-[12px] tabular-nums">
            <div className="flex items-center gap-2 text-[var(--ink)]">
              <span className="font-semibold">{liveClock}</span>
              <span className="text-[var(--muted)]">({geoTimeInfo.gmtOffset})</span>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={resetToAuto}
                className={`px-2 py-1 rounded-[6px] text-[12px] font-medium border cursor-pointer ${
                  isAuto
                    ? 'bg-[var(--accent-tint)] text-[var(--accent)] border-[var(--accent)]'
                    : 'bg-[var(--surface)] text-[var(--muted)] border-[var(--line)]'
                }`}
              >
                Auto
              </button>
              <button
                onClick={toggleTimeFormat}
                className="px-2 py-1 rounded-[6px] bg-[var(--surface)] text-[var(--ink)] border border-[var(--line)] text-[12px] cursor-pointer"
              >
                {is12Hour ? '12h' : '24h'}
              </button>
            </div>
          </div>
        </div>
      )}
    </header>
  );
};
