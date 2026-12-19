import React, { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Clock, ChevronDown } from 'lucide-react';

interface TimePickerProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}

const HOURS = Array.from({ length: 24 }, (_, i) => String(i).padStart(2, '0'));
const MINUTES = Array.from({ length: 60 }, (_, i) => String(i).padStart(2, '0'));

/**
 * 2-column Hours (00-23) and Minutes (00-59) time picker rendered via Portal
 * so it never clips inside overflow-hidden cards and centers cleanly on mobile.
 */
export default function TimePicker({ value, onChange, placeholder = 'Select Time' }: TimePickerProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [pickedHour, setPickedHour] = useState<string | null>(null);
  const [pickedMinute, setPickedMinute] = useState<string | null>(null);
  const [coords, setCoords] = useState<{ top: number; left: number; width: number; isMobile: boolean }>({
    top: 0,
    left: 0,
    width: 170,
    isMobile: false,
  });
  const buttonRef = useRef<HTMLButtonElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);

  const [currentHour, currentMinute] = value && value.includes(':') ? value.split(':') : ['', ''];

  const updatePosition = () => {
    if (!buttonRef.current) return;
    const rect = buttonRef.current.getBoundingClientRect();
    const isMobile = window.innerWidth < 640;
    const popWidth = Math.max(rect.width, 150);
    const popHeight = 236;
    const spaceBelow = window.innerHeight - rect.bottom;
    const openUpwards = spaceBelow < 170 && rect.top > popHeight + 8;
    setCoords({
      top: openUpwards ? rect.top - popHeight - 4 : rect.bottom + 4,
      left: Math.min(rect.left, window.innerWidth - popWidth - 12),
      width: popWidth,
      isMobile,
    });
  };

  useEffect(() => {
    if (!isOpen) return;
    updatePosition();
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        buttonRef.current &&
        !buttonRef.current.contains(target) &&
        popoverRef.current &&
        !popoverRef.current.contains(target)
      ) {
        setIsOpen(false);
      }
    };
    const handleReposition = () => updatePosition();
    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('resize', handleReposition);
    window.addEventListener('scroll', handleReposition, true);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('resize', handleReposition);
      window.removeEventListener('scroll', handleReposition, true);
    };
  }, [isOpen]);

  const handleOpen = () => {
    setPickedHour(currentHour || null);
    setPickedMinute(currentMinute || null);
    updatePosition();
    setIsOpen((prev) => !prev);
  };

  const selectHour = (h: string) => {
    const m = pickedMinute ?? (currentMinute || '00');
    setPickedHour(h);
    onChange(`${h}:${m}`);
    if (pickedMinute !== null) {
      setIsOpen(false);
    }
  };

  const selectMinute = (m: string) => {
    const h = pickedHour ?? (currentHour || '00');
    setPickedMinute(m);
    onChange(`${h}:${m}`);
    if (pickedHour !== null) {
      setIsOpen(false);
    }
  };

  const popoverContent = isOpen
    ? createPortal(
        coords.isMobile ? (
          <div className="fixed inset-0 z-[200] bg-black/50 backdrop-blur-[1px] flex items-center justify-center p-4">
            <div
              ref={popoverRef}
              className="bg-white border border-gray-200 rounded-2xl shadow-2xl w-full max-w-[260px] overflow-hidden"
            >
              <div className="grid grid-cols-2 bg-slate-50 border-b border-gray-200 text-[11px] font-black text-slate-600 uppercase tracking-wider text-center py-2.5">
                <div>Hrs (00–23)</div>
                <div className="border-l border-gray-200">Min (00–59)</div>
              </div>
              <div className="grid grid-cols-2 h-[240px]">
                <div className="overflow-y-auto p-1.5 space-y-0.5 custom-scrollbar">
                  {HOURS.map((h) => {
                    const active = (pickedHour ?? currentHour) === h;
                    return (
                      <button
                        key={h}
                        type="button"
                        onClick={() => selectHour(h)}
                        className={`w-full py-2 text-xs rounded-lg font-bold transition-colors cursor-pointer ${
                          active ? 'bg-[#0b1031] text-white' : 'text-gray-700 hover:bg-blue-50 hover:text-blue-700'
                        }`}
                      >
                        {h}
                      </button>
                    );
                  })}
                </div>
                <div className="overflow-y-auto p-1.5 space-y-0.5 border-l border-gray-100 custom-scrollbar">
                  {MINUTES.map((m) => {
                    const active = (pickedMinute ?? currentMinute) === m;
                    return (
                      <button
                        key={m}
                        type="button"
                        onClick={() => selectMinute(m)}
                        className={`w-full py-2 text-xs rounded-lg font-bold transition-colors cursor-pointer ${
                          active ? 'bg-[#0b1031] text-white' : 'text-gray-700 hover:bg-blue-50 hover:text-blue-700'
                        }`}
                      >
                        {m}
                      </button>
                    );
                  })}
                </div>
              </div>
              <div className="border-t border-gray-100 px-3 py-2 bg-gray-50 flex justify-between items-center">
                <span className="text-[11px] font-bold text-gray-500">{value || '--:--'}</span>
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 px-4 py-1.5 rounded-lg cursor-pointer"
                >
                  OK
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div
            ref={popoverRef}
            style={{ position: 'fixed', top: coords.top, left: coords.left, width: coords.width }}
            className="z-[200] bg-white border border-gray-200 rounded-xl shadow-2xl overflow-hidden"
          >
            <div className="grid grid-cols-2 bg-slate-50 border-b border-gray-200 text-[10px] font-black text-slate-600 uppercase tracking-wider text-center py-1.5">
              <div>Hrs</div>
              <div className="border-l border-gray-200">Min</div>
            </div>
            <div className="grid grid-cols-2 h-[168px]">
              <div className="overflow-y-auto p-1 space-y-0.5 custom-scrollbar">
                {HOURS.map((h) => {
                  const active = (pickedHour ?? currentHour) === h;
                  return (
                    <button
                      key={h}
                      type="button"
                      onClick={() => selectHour(h)}
                      className={`w-full py-1.5 text-xs rounded-md font-bold transition-colors cursor-pointer ${
                        active ? 'bg-[#0b1031] text-white' : 'text-gray-700 hover:bg-blue-50 hover:text-blue-700'
                      }`}
                    >
                      {h}
                    </button>
                  );
                })}
              </div>
              <div className="overflow-y-auto p-1 space-y-0.5 border-l border-gray-100 custom-scrollbar">
                {MINUTES.map((m) => {
                  const active = (pickedMinute ?? currentMinute) === m;
                  return (
                    <button
                      key={m}
                      type="button"
                      onClick={() => selectMinute(m)}
                      className={`w-full py-1.5 text-xs rounded-md font-bold transition-colors cursor-pointer ${
                        active ? 'bg-[#0b1031] text-white' : 'text-gray-700 hover:bg-blue-50 hover:text-blue-700'
                      }`}
                    >
                      {m}
                    </button>
                  );
                })}
              </div>
            </div>
            <div className="border-t border-gray-100 px-2 py-1.5 bg-gray-50 flex justify-between items-center">
              <span className="text-[11px] font-bold text-gray-500">{value || '--:--'}</span>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="text-[11px] font-bold text-white bg-blue-600 hover:bg-blue-700 px-3 py-1 rounded-md cursor-pointer"
              >
                OK
              </button>
            </div>
          </div>
        ),
        document.body
      )
    : null;

  return (
    <div className="relative w-full h-[34px]">
      <button
        ref={buttonRef}
        type="button"
        onClick={handleOpen}
        className="w-full h-full px-3 border border-gray-300 rounded bg-white flex items-center justify-between text-xs font-semibold text-gray-800 hover:border-blue-500 transition-colors cursor-pointer"
      >
        <span className={`flex items-center gap-1.5 ${value ? 'text-gray-900 font-bold' : 'text-gray-400 font-normal'}`}>
          <Clock size={13} className="text-gray-400 shrink-0" />
          {value || placeholder}
        </span>
        <ChevronDown size={14} className={`text-gray-400 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
      </button>
      {popoverContent}
    </div>
  );
}
