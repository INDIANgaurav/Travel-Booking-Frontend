import React, { useState, useEffect } from 'react';
import { ChevronLeft, ChevronRight, Loader2, X } from 'lucide-react';
import { 
  format, 
  addMonths, 
  subMonths, 
  startOfMonth, 
  endOfMonth, 
  startOfWeek, 
  endOfWeek, 
  isSameMonth, 
  isSameDay, 
  addDays, 
  isBefore, 
  isAfter, 
  startOfDay,
  getDay 
} from 'date-fns';
import api from '../../services/api';

interface DualMonthCalendarProps {
  checkIn: Date | null;
  checkOut: Date | null;
  onDateChange: (type: 'checkIn' | 'checkOut', date: Date) => void;
  onClose?: () => void;
  origin?: string;
  destination?: string;
  isOneWay?: boolean;
}

const HOLIDAYS: Record<string, { name: string; color: string }> = {
  '15-08': { name: 'Independence Day', color: '#008cff' },
  '02-10': { name: 'Gandhi Jayanti', color: '#46c491' },
  '25-12': { name: 'Christmas', color: '#ff4f4f' },
};

export default function DualMonthCalendar({ checkIn, checkOut, onDateChange, onClose, origin, destination, isOneWay }: DualMonthCalendarProps) {
  const today = startOfDay(new Date());
  const [currentMonth, setCurrentMonth] = useState(() => {
    const validSelected = checkIn && !isNaN(checkIn.getTime()) && !isBefore(startOfMonth(checkIn), startOfMonth(today));
    return startOfMonth(validSelected ? checkIn : today);
  });
  const [prices, setPrices] = useState<Record<string, any>>({});
  const [loadingPrices, setLoadingPrices] = useState(false);

  useEffect(() => {
    if (origin && destination) {
      setLoadingPrices(true);
      api.get(`/api/searches/calendar-prices?origin=${origin}&destination=${destination}`)
        .then(res => {
          setPrices(res.data);
        })
        .catch(err => console.error("[DualMonthCalendar] Error fetching calendar prices:", err))
        .finally(() => setLoadingPrices(false));
    }
  }, [origin, destination]);

  const handleNextMonth = () => setCurrentMonth(addMonths(currentMonth, 1));
  const handlePrevMonth = () => setCurrentMonth(subMonths(currentMonth, 1));

  const onDateClick = (day: Date) => {
    if (isBefore(day, today)) return; // Disable past dates

    if (isOneWay) {
      onDateChange('checkIn', day);
      onDateChange('checkOut', null as any);
      if (onClose) setTimeout(onClose, 300);
      return;
    }

    if (!checkIn) {
      onDateChange('checkIn', day);
    } else if (checkIn && !checkOut) {
      if (isBefore(day, checkIn)) {
        onDateChange('checkIn', day);
      } else {
        onDateChange('checkOut', day);
        if (onClose) setTimeout(onClose, 300); // Auto close after range selected
      }
    } else if (checkIn && checkOut) {
      onDateChange('checkIn', day);
      onDateChange('checkOut', null as any);
    }
  };

  const renderMonth = (monthDate: Date) => {
    const monthStart = startOfMonth(monthDate);
    const monthEnd = endOfMonth(monthStart);
    const startDate = startOfWeek(monthStart);
    const endDate = endOfWeek(monthEnd);

    const dateFormat = "d";
    const rows = [];
    let days = [];
    let day = startDate;
    let formattedDate = "";

    const weekDays = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

    while (day <= endDate) {
      for (let i = 0; i < 7; i++) {
        formattedDate = format(day, dateFormat);
        const cloneDay = day;
        
        const isPast = isBefore(day, today);
        const isSelectedCheckIn = checkIn && isSameDay(day, checkIn);
        const isSelectedCheckOut = checkOut && isSameDay(day, checkOut);
        const isSelectedRange = checkIn && checkOut && isAfter(day, checkIn) && isBefore(day, checkOut);
        
        const holidayKey = format(day, 'dd-MM');
        const holiday = HOLIDAYS[holidayKey];

        const dateStr = format(day, 'yyyy-MM-dd');
        const dayData = prices[dateStr];
        const priceForDay = typeof dayData === 'object' && dayData !== null ? dayData.price : dayData;
        const isFDForDay = typeof dayData === 'object' && dayData !== null ? dayData.isFD : false;
        const isAvailableUnknownPrice = priceForDay !== undefined && Number(priceForDay) === -1;
        const hasKnownPrice = priceForDay !== undefined && Number(priceForDay) > 0;
        const isAvailable = isAvailableUnknownPrice || hasKnownPrice || isFDForDay;

        days.push(
          <div
            key={day.toString()}
            className={`
              relative flex flex-col items-center justify-center w-10 h-10 md:w-12 md:h-12 cursor-pointer transition-colors group/day
              ${!isSameMonth(day, monthStart) ? 'invisible' : ''}
              ${isPast ? 'text-gray-300 cursor-not-allowed' : 'text-gray-700 font-bold hover:bg-gray-100'}
              ${isSelectedCheckIn || isSelectedCheckOut ? '!bg-blue-600 !text-white rounded-md z-10' : ''}
              ${isSelectedRange ? '!bg-blue-50' : ''}
              ${isSelectedCheckIn && checkOut ? 'rounded-r-none' : ''}
              ${isSelectedCheckOut && checkIn ? 'rounded-l-none' : ''}
              ${isAvailable && !isSelectedCheckIn && !isSelectedCheckOut ? 'bg-green-50 hover:bg-green-100 border border-green-200 rounded-md text-green-700' : ''}
            `}
            onClick={() => !isPast && onDateClick(cloneDay)}
          >
            <span className="z-10">{formattedDate}</span>
            {/* Holiday indicator dot */}
            {holiday && !isPast && (
              <span 
                className="absolute top-1 right-1 w-1.5 h-1.5 rounded-full ring-1 ring-white" 
                style={{ backgroundColor: holiday.color || '#ef4444' }}
                title={holiday.name}
              />
            )}
            {/* Holiday Tooltip with edge-aware alignment */}
            {holiday && !isPast && (
              <div className={`opacity-0 invisible group-hover/day:opacity-100 group-hover/day:visible transition-all duration-150 ease-out absolute -top-12 ${
                getDay(day) >= 5 
                  ? 'right-0 translate-x-0' 
                  : getDay(day) <= 1 
                    ? 'left-0 translate-x-0' 
                    : 'left-1/2 -translate-x-1/2'
              } bg-slate-900 text-white rounded-lg px-2.5 py-1.5 shadow-2xl z-50 pointer-events-none flex flex-col items-center gap-0.5 border border-slate-700/80 min-w-max`}>
                <div className="flex items-center gap-1.5 text-[10px] leading-tight font-bold text-amber-300">
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-400 shrink-0"></span>
                  <span>{holiday.name}</span>
                  <span className="text-[9px] font-normal text-slate-400">({format(day, 'dd MMM')})</span>
                </div>
                {/* Pointer Arrow */}
                <div className={`w-2 h-2 bg-slate-900 border-r border-b border-slate-700/80 rotate-45 absolute -bottom-1 ${
                  getDay(day) >= 5 
                    ? 'right-3' 
                    : getDay(day) <= 1 
                      ? 'left-3' 
                      : 'left-1/2 -translate-x-1/2'
                }`}></div>
              </div>
            )}
            
            {/* Holiday Text and Price */}
            {!isPast && isSameMonth(day, monthStart) && !isSelectedCheckIn && !isSelectedCheckOut && (
              <div className="absolute bottom-0.5 w-[90%] flex flex-col items-center justify-end leading-none">
                {hasKnownPrice ? (
                  <span className="text-[8px] font-medium text-gray-700">
                    {Math.round(Number(priceForDay)).toLocaleString('en-IN')}
                  </span>
                ) : loadingPrices ? (
                  <span className="text-[8px] font-medium text-gray-400">...</span>
                ) : null}
                
                {holiday && (
                  <span className="text-[7px] font-bold truncate text-center w-full mt-[1px]" style={{ color: holiday.color }}>
                    {holiday.name}
                  </span>
                )}
              </div>
            )}
          </div>
        );
        day = addDays(day, 1);
      }
      rows.push(
        <div className="flex justify-between w-full" key={day.toString()}>
          {days}
        </div>
      );
      days = [];
    }

    return (
      <div className="flex-1 w-full max-w-[320px]">
        <div className="text-center font-black text-gray-900 mb-4 text-lg">
          {format(monthDate, 'MMMM yyyy')}
        </div>
        <div className="flex justify-between mb-2">
          {weekDays.map((wd, i) => (
            <div key={i} className="w-10 md:w-12 text-center text-xs font-bold text-gray-400">{wd}</div>
          ))}
        </div>
        <div className="flex flex-col gap-1">
          {rows}
        </div>
      </div>
    );
  };

  return (
    <div
      onClick={(e) => e.stopPropagation()}
      className="relative bg-white rounded-2xl lg:rounded-lg shadow-[0_8px_30px_rgb(0,0,0,0.18)] border border-gray-100 p-4 md:p-6 lg:absolute lg:top-full lg:mt-2 lg:left-0 lg:z-50 w-[calc(100vw-2rem)] max-w-[350px] md:max-w-none md:w-[700px] flex flex-col gap-3 max-h-[82vh] overflow-y-auto overflow-x-hidden scrollbar-hide"
    >
      {onClose && (
        <div className="flex items-center justify-between border-b border-gray-100 pb-2 md:hidden">
          <span className="text-xs font-bold text-gray-700 uppercase tracking-wider">Select Date</span>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onClose();
            }}
            aria-label="Close calendar"
            className="w-7 h-7 flex items-center justify-center rounded-full bg-gray-100 hover:bg-gray-200 text-gray-700 transition cursor-pointer"
          >
            <X size={15} />
          </button>
        </div>
      )}
      <div className="relative flex flex-col md:flex-row gap-4 md:gap-8">
      
      <button 
        type="button"
        onClick={handlePrevMonth} 
        disabled={isBefore(currentMonth, startOfMonth(today))}
        className={`absolute left-0 md:left-0 top-0 md:top-1 z-20 p-1.5 rounded-full border border-gray-100 bg-white shadow-xs ${isBefore(currentMonth, startOfMonth(today)) ? 'text-gray-300 cursor-not-allowed' : 'text-blue-600 hover:bg-blue-50 cursor-pointer'}`}
        aria-label="Previous Month"
      >
        <ChevronLeft size={20} />
      </button>

      {renderMonth(currentMonth)}
      <div className="hidden md:flex flex-1 justify-center">
        {renderMonth(addMonths(currentMonth, 1))}
      </div>

      <button 
        type="button"
        onClick={handleNextMonth} 
        className="absolute right-0 md:right-0 top-0 md:top-1 z-20 p-1.5 rounded-full border border-gray-100 bg-white shadow-xs text-blue-600 hover:bg-blue-50 cursor-pointer"
        aria-label="Next Month"
      >
        <ChevronRight size={20} />
      </button>
      </div>
    </div>
  );
}
