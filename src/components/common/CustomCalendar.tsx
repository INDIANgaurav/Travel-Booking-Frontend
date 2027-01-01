import React, { useState, useEffect, useMemo } from 'react';
import { ChevronLeft, ChevronRight, X, ArrowRight } from 'lucide-react';
import {
  format,
  addDays,
  addMonths,
  subMonths,
  startOfMonth,
  endOfMonth,
  eachDayOfInterval,
  isSameDay,
  isWithinInterval,
  isBefore,
  startOfDay,
  getDay,
  nextSaturday,
} from 'date-fns';
import api from '../../services/api';

interface CustomCalendarProps {
  startDate: Date | null;
  endDate: Date | null;
  minDate?: Date | null;
  isOneWay?: boolean;
  onChange: (start: Date | null, end: Date | null) => void;
  onClose: () => void;
  origin?: string;
  destination?: string;
}

const priceCache: Record<string, Record<string, any>> = {};

const HOLIDAYS: Record<string, { name: string; color: string }> = {
  '15-08': { name: 'Independence Day', color: '#38BDF8' },
  '02-10': { name: 'Gandhi Jayanti', color: '#34D399' },
  '25-12': { name: 'Christmas', color: '#F87171' },
};

function formatCompactFare(amount: number): string {
  if (amount >= 1000) {
    const k = amount / 1000;
    return `₹${k % 1 === 0 ? k.toFixed(0) : k.toFixed(1)}k`;
  }
  return `₹${Math.round(amount)}`;
}

export default function CustomCalendar({
  startDate,
  endDate,
  minDate,
  isOneWay,
  onChange,
  onClose,
  origin,
  destination,
}: CustomCalendarProps) {
  const [currentMonth, setCurrentMonth] = useState(
    startDate ? startOfMonth(startDate) : startOfMonth(new Date())
  );

  const cacheKey = `${origin}-${destination}`;
  const [prices, setPrices] = useState<Record<string, any>>(priceCache[cacheKey] || {});
  const [loadingPrices, setLoadingPrices] = useState(!priceCache[cacheKey]);

  useEffect(() => {
    if (origin && destination) {
      const key = `${origin}-${destination}`;
      if (!priceCache[key]) {
        setLoadingPrices(true);
      }

      api
        .get(`/api/searches/calendar-prices?origin=${origin}&destination=${destination}`)
        .then((res) => {
          priceCache[key] = res.data;
          setPrices(res.data || {});
        })
        .catch((err) => console.error('[CustomCalendar] Error fetching calendar prices:', err))
        .finally(() => setLoadingPrices(false));
    }
  }, [origin, destination]);

  const lowestFare = useMemo(() => {
    const vals: number[] = [];
    Object.values(prices).forEach((d) => {
      const p = typeof d === 'object' && d !== null ? Number(d.price) : Number(d);
      if (p > 0) vals.push(p);
    });
    return vals.length > 0 ? Math.min(...vals) : null;
  }, [prices]);

  const minAllowedMonth = startOfMonth(minDate ? minDate : new Date());
  const canGoPrev = isBefore(minAllowedMonth, startOfMonth(currentMonth));

  const handlePrevMonth = () => {
    if (!canGoPrev) return;
    setCurrentMonth(subMonths(currentMonth, 1));
  };
  const handleNextMonth = () => setCurrentMonth(addMonths(currentMonth, 1));

  const onDateClick = (day: Date) => {
    const minD = minDate ? startOfDay(minDate) : startOfDay(new Date());
    if (isBefore(startOfDay(day), minD)) return;

    if (isOneWay) {
      onChange(day, null);
      return;
    }

    if (startDate && endDate) {
      onChange(day, null);
    } else if (startDate && !endDate) {
      if (isBefore(day, startDate)) {
        onChange(day, null);
      } else {
        onChange(startDate, day);
      }
    } else {
      onChange(day, null);
    }
  };

  const quickChips = useMemo(() => {
    const today = startOfDay(new Date());
    const minD = minDate ? startOfDay(minDate) : today;
    const tomorrow = addDays(today, 1);
    const weekend = nextSaturday(today);
    const nextWeek = addDays(today, 7);

    return [
      { label: 'Today', date: today },
      { label: 'Tomorrow', date: tomorrow },
      { label: 'This Weekend', date: weekend },
      { label: 'Next Week', date: nextWeek },
    ].filter((c) => !isBefore(c.date, minD));
  }, [minDate]);

  const renderMonth = (monthToRender: Date, isSecondMonth: boolean = false) => {
    const monthStart = startOfMonth(monthToRender);
    const monthEnd = endOfMonth(monthStart);
    const days = eachDayOfInterval({ start: monthStart, end: monthEnd });

    const startDayOfWeek = getDay(monthStart);
    const blanks = Array.from({ length: startDayOfWeek }).map((_, i) => (
      <div key={`blank-${i}`} className="w-full h-11" />
    ));
    const totalCells = startDayOfWeek + days.length;
    const rowsNeeded = Math.ceil(totalCells / 7);
    const cellsNeeded = rowsNeeded * 7;
    const trailingBlanks = Array.from({ length: cellsNeeded - totalCells }).map((_, i) => (
      <div key={`trailing-blank-${i}`} className="w-full h-11" />
    ));

    const allCells = [
      ...blanks,
      ...days.map((day) => {
        const dateNum = day.getDate();
        const dateStr = format(day, 'yyyy-MM-dd');
        const holidayKey = format(day, 'dd-MM');
        const holiday = HOLIDAYS[holidayKey];

        const dayData = prices[dateStr];
        const dynamicPrice = typeof dayData === 'object' && dayData !== null ? dayData.price : dayData;
        const availableSeats = typeof dayData === 'object' && dayData !== null ? dayData.seats : null;
        const airlineInfo =
          typeof dayData === 'object' && dayData !== null
            ? `${dayData.airline || ''} ${dayData.flightNo || ''}`.trim()
            : '';

        const minD = minDate ? startOfDay(minDate) : startOfDay(new Date());
        const isPast = isBefore(startOfDay(day), minD);
        const dayOfWeek = getDay(day);
        const isRightEdge = dayOfWeek >= 5;
        const isLeftEdge = dayOfWeek <= 1;

        const isSelectedStart = startDate && isSameDay(day, startDate);
        const isSelectedEnd = endDate && isSameDay(day, endDate);
        const isSelected = Boolean(isSelectedStart || isSelectedEnd);
        const isBetween = Boolean(
          startDate && endDate && isWithinInterval(day, { start: startDate, end: endDate }) && !isSelected
        );

        const hasKnownPrice = dynamicPrice !== undefined && Number(dynamicPrice) > 0;
        const isLowFare =
          hasKnownPrice && lowestFare !== null && Number(dynamicPrice) <= lowestFare * 1.12;

        let cellClass = 'hover:bg-white/10 rounded-xl';
        let numClass = 'text-white font-semibold';
        let priceClass = 'text-slate-400';

        if (isPast) {
          cellClass = 'cursor-not-allowed opacity-30';
          numClass = 'text-slate-500';
        } else if (isSelected) {
          cellClass =
            'bg-[#162D5E] border-[1.5px] border-[#38BDF8] shadow-[0_0_14px_rgba(56,189,248,0.35)] rounded-xl';
          numClass = 'text-white font-bold';
          priceClass = 'text-[#FCD34D] font-bold';
        } else if (isBetween) {
          cellClass = 'bg-[#1D4ED8]/30 rounded-lg';
          numClass = 'text-white font-semibold';
          priceClass = 'text-sky-200';
        } else if (hasKnownPrice) {
          priceClass = isLowFare ? 'text-[#34D399] font-bold' : 'text-[#FBBF24] font-semibold';
        }

        return (
          <div
            key={day.toString()}
            onClick={() => !isPast && onDateClick(day)}
            className={`flex flex-col items-center justify-center h-11 w-full cursor-pointer transition-all group/day relative ${cellClass}`}
          >
            {/* Hover Tooltip */}
            {!isPast && (holiday || (hasKnownPrice && !isSelected)) && (
              <div
                className={`opacity-0 invisible group-hover/day:opacity-100 group-hover/day:visible transition-all duration-150 absolute -top-12 ${
                  isRightEdge
                    ? 'right-0'
                    : isLeftEdge
                      ? 'left-0'
                      : 'left-1/2 -translate-x-1/2'
                } bg-[#060D21] text-white rounded-lg px-2.5 py-1.5 shadow-2xl z-50 pointer-events-none flex flex-col items-center gap-0.5 border border-white/15 min-w-max`}
              >
                {hasKnownPrice && (
                  <span className="text-[10px] font-bold text-[#34D399]">
                    ₹{Math.round(Number(dynamicPrice)).toLocaleString('en-IN')}
                    {airlineInfo ? ` • ${airlineInfo}` : ''}
                  </span>
                )}
                {availableSeats != null && availableSeats > 0 && (
                  <span className="text-[9px] text-slate-300">{availableSeats} Seats Left</span>
                )}
                {holiday && (
                  <span className="text-[9px] font-semibold text-amber-300">{holiday.name}</span>
                )}
              </div>
            )}

            {holiday && !isPast && (
              <span
                className="absolute top-1 right-1.5 w-1.5 h-1.5 rounded-full"
                style={{ backgroundColor: holiday.color }}
              />
            )}

            <span className={`text-xs sm:text-[13px] leading-none tabular-nums ${numClass}`}>
              {dateNum}
            </span>

            {!isPast && (
              <span className={`text-[9px] leading-none mt-1 tabular-nums ${priceClass}`}>
                {hasKnownPrice
                  ? formatCompactFare(Number(dynamicPrice))
                  : loadingPrices
                    ? '·'
                    : ''}
              </span>
            )}
          </div>
        );
      }),
      ...trailingBlanks,
    ];

    return (
      <div className={`flex-1 w-full sm:w-1/2 px-2 sm:px-3 ${isSecondMonth ? 'hidden sm:block' : ''}`}>
        <h3 className="text-center font-bold text-sm sm:text-base mb-3">
          <span className="text-white">{format(monthToRender, 'MMMM')} </span>
          <span className="text-[#38BDF8]">{format(monthToRender, 'yyyy')}</span>
        </h3>
        <div
          style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)' }}
          className="text-center text-[10px] font-semibold text-slate-400 tracking-wider uppercase mb-2"
        >
          {['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'].map((d) => (
            <div key={d}>{d}</div>
          ))}
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: '3px' }}>
          {allCells}
        </div>
      </div>
    );
  };

  return (
    <div
      className="bg-[#0A1633]/95 backdrop-blur-2xl border border-white/15 rounded-[24px] w-[calc(100vw-24px)] max-w-[380px] sm:max-w-none sm:w-[680px] shadow-[0_24px_80px_rgba(0,0,0,0.65)] text-white overflow-hidden relative"
      onClick={(e) => e.stopPropagation()}
    >
      {/* Top Bar */}
      <div className="px-4 sm:px-5 pt-4 pb-3 flex items-center justify-between gap-2 border-b border-white/10">
        <div className="flex items-center gap-2 flex-wrap">
          {origin && destination && (
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-xs font-bold text-white">
              <span>{origin}</span>
              <ArrowRight className="w-3 h-3 text-[#38BDF8]" />
              <span>{destination}</span>
            </div>
          )}
          <span className="px-3 py-1 rounded-full bg-[#2563EB] text-white text-xs font-semibold">
            {isOneWay ? 'One Way' : 'Round Trip'}
          </span>
        </div>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onClose?.();
          }}
          aria-label="Close calendar"
          className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/15 border border-white/15 text-white/80 hover:text-white flex items-center justify-center transition cursor-pointer shrink-0"
        >
          <X size={15} />
        </button>
      </div>

      {/* Quick Chips */}
      <div className="px-4 sm:px-5 py-3 flex items-center gap-2 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden border-b border-white/10">
        {quickChips.map((chip) => {
          const isActive = startDate && isSameDay(chip.date, startDate);
          return (
            <button
              key={chip.label}
              type="button"
              onClick={() => {
                onDateClick(chip.date);
                setCurrentMonth(startOfMonth(chip.date));
              }}
              className={`px-3 py-1 rounded-full text-xs font-medium shrink-0 transition cursor-pointer border ${
                isActive
                  ? 'bg-[#2563EB] border-[#38BDF8]/60 text-white font-semibold'
                  : 'bg-white/5 border-white/15 text-slate-200 hover:bg-white/10'
              }`}
            >
              {chip.label}
            </button>
          );
        })}
      </div>

      {/* Dual Month Grid */}
      <div className="relative flex flex-col sm:flex-row px-2 sm:px-3 py-4 gap-2">
        <button
          type="button"
          onClick={handlePrevMonth}
          disabled={!canGoPrev}
          aria-label="Previous month"
          className={`absolute left-4 top-3.5 w-7 h-7 flex items-center justify-center rounded-full border border-white/15 transition z-10 ${
            canGoPrev
              ? 'bg-white/10 text-white hover:bg-white/20 cursor-pointer'
              : 'bg-white/5 text-slate-600 cursor-not-allowed'
          }`}
        >
          <ChevronLeft size={15} />
        </button>
        <button
          type="button"
          onClick={handleNextMonth}
          aria-label="Next month"
          className="absolute right-4 top-3.5 w-7 h-7 flex items-center justify-center rounded-full bg-white/10 hover:bg-white/20 border border-white/15 text-white transition z-10 cursor-pointer"
        >
          <ChevronRight size={15} />
        </button>

        {renderMonth(currentMonth, false)}
        {renderMonth(addMonths(currentMonth, 1), true)}
      </div>

      {/* Footer */}
      <div className="px-4 sm:px-5 py-3 bg-[#060D21]/60 border-t border-white/10 flex items-center justify-between gap-3">
        <div className="text-xs text-slate-300 truncate">
          {startDate ? (
            <>
              <span className="font-semibold text-white">{format(startDate, 'd MMM yy')}</span>
              {!isOneWay && (
                <>
                  <span className="mx-1.5 text-slate-500">→</span>
                  <span className="font-semibold text-white">
                    {endDate ? format(endDate, 'd MMM yy') : 'Select Return'}
                  </span>
                </>
              )}
            </>
          ) : (
            <span>Select your travel date</span>
          )}
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onChange(null, null);
            }}
            className="text-xs font-semibold text-slate-300 hover:text-white transition cursor-pointer"
          >
            Clear
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onClose?.();
            }}
            className="px-4 py-2 rounded-xl bg-gradient-to-r from-[#0EA5E9] via-[#2563EB] to-[#1D4ED8] hover:brightness-110 text-white text-xs font-bold shadow-[0_6px_20px_rgba(37,99,235,0.45)] transition cursor-pointer"
          >
            Apply Date
          </button>
        </div>
      </div>
    </div>
  );
}
