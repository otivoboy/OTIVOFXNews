import React, { useRef, useState, useEffect } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { AssetQuote } from '../types';

interface PriceTickerBarProps {
  quotes: AssetQuote[];
  onSelectAsset?: (symbol: string) => void;
  isDerivConnected?: boolean;
}

export const PriceTickerBar: React.FC<PriceTickerBarProps> = ({
  quotes,
  onSelectAsset,
}) => {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState<boolean>(false);
  const [canScrollRight, setCanScrollRight] = useState<boolean>(true);

  const checkScrollState = () => {
    if (scrollRef.current) {
      const { scrollLeft, scrollWidth, clientWidth } = scrollRef.current;
      setCanScrollLeft(scrollLeft > 8);
      setCanScrollRight(scrollLeft < scrollWidth - clientWidth - 8);
    }
  };

  useEffect(() => {
    checkScrollState();
    window.addEventListener('resize', checkScrollState);
    return () => window.removeEventListener('resize', checkScrollState);
  }, [quotes]);

  const handleScroll = (direction: 'left' | 'right') => {
    if (scrollRef.current) {
      const scrollAmount = 300;
      scrollRef.current.scrollBy({
        left: direction === 'left' ? -scrollAmount : scrollAmount,
        behavior: 'smooth',
      });
      setTimeout(checkScrollState, 300);
    }
  };

  const renderSparkline = (points: number[], isPositive: boolean) => {
    if (!points || points.length < 2) return null;
    const min = Math.min(...points);
    const max = Math.max(...points);
    const range = max - min || 0.0001;
    const width = 44;
    const height = 16;

    const coordinates = points
      .map((p, i) => {
        const x = (i / (points.length - 1)) * width;
        const y = height - ((p - min) / range) * (height - 4) - 2;
        return `${x},${y}`;
      })
      .join(' ');

    return (
      <svg width={width} height={height} className="overflow-visible flex-shrink-0" aria-hidden="true">
        <polyline
          fill="none"
          stroke={isPositive ? 'var(--status-pos)' : 'var(--status-neg)'}
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          points={coordinates}
        />
      </svg>
    );
  };

  return (
    <div className="bg-[var(--surface-alt)] border-b border-[var(--line)] w-full">
      <div className="max-w-[1360px] mx-auto px-4 sm:px-6 py-2 flex items-center gap-2 relative">
        <span className="text-[12px] font-semibold text-[var(--muted)] pr-2 border-r border-[var(--line)] flex-shrink-0">
          Quotes
        </span>

        {canScrollLeft && (
          <button
            onClick={() => handleScroll('left')}
            aria-label="Scroll market ticker left"
            className="hidden sm:flex w-6 h-7 items-center justify-center rounded-[6px] bg-[var(--surface)] text-[var(--muted)] hover:text-[var(--ink)] border border-[var(--line)] transition-colors duration-150 cursor-pointer flex-shrink-0"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
        )}

        <div
          ref={scrollRef}
          onScroll={checkScrollState}
          className="flex items-center divide-x divide-[var(--line)] flex-1 overflow-x-auto scrollbar-none"
        >
          {quotes.map((quote) => {
            const isPositive = quote.change24h >= 0;
            return (
              <button
                key={quote.symbol}
                type="button"
                onClick={() => onSelectAsset?.(quote.symbol)}
                className="flex items-center gap-3 px-3 py-1 hover:bg-[var(--surface)] transition-colors duration-150 cursor-pointer flex-shrink-0 text-left"
              >
                <div>
                  <div className="text-[12px] font-semibold text-[var(--ink)] leading-tight">
                    {quote.symbol}
                  </div>
                  <div className="flex items-center gap-2 tabular-nums text-[12px]">
                    <span className="text-[var(--ink)] font-medium">
                      {quote.symbol === 'US10Y'
                        ? `${quote.price.toFixed(3)}%`
                        : quote.price.toLocaleString(undefined, {
                            minimumFractionDigits: quote.precision ?? 4,
                            maximumFractionDigits: quote.precision ?? 4,
                          })}
                    </span>
                    <span
                      className={`font-medium ${
                        isPositive ? 'text-[var(--status-pos)]' : 'text-[var(--status-neg)]'
                      }`}
                    >
                      {isPositive ? '+' : ''}
                      {quote.changePercent.toFixed(2)}%
                    </span>
                  </div>
                </div>

                <div className="hidden md:block">
                  {renderSparkline(quote.sparkline, isPositive)}
                </div>
              </button>
            );
          })}
        </div>

        {canScrollRight && (
          <button
            onClick={() => handleScroll('right')}
            aria-label="Scroll market ticker right"
            className="hidden sm:flex w-6 h-7 items-center justify-center rounded-[6px] bg-[var(--surface)] text-[var(--muted)] hover:text-[var(--ink)] border border-[var(--line)] transition-colors duration-150 cursor-pointer flex-shrink-0"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        )}
      </div>
    </div>
  );
};
