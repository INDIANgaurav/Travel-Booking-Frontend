import React, { useState, useRef, useEffect } from 'react';
import { Clock, ChevronDown } from 'lucide-react';

interface TimePickerProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}

const HOURS = Array.from({ length: 24 }, (_, i) => String(i).padStart(2, '0'));
const MINUTES = Array.from({ length: 60 }, (_, i) => String(i).padStart(2, '0'));

/**
 * 2-column Hours (00-23) and Minutes (00-59) time picker popover.
 */
export default function TimePicker({ value, onChange, placeholder = 'Select Time' }: TimePickerProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [pickedHour, setPickedHour] = useState<string | null>(null);
  const [pickedMinute, setPickedMinute] = useState<string | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const [currentHour, currentMinute] = value && value.includes(':') ? value.split(':') : ['', ''];

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleOpen = () => {
    setPickedHour(currentHour || null);
    setPickedMinute(currentMinute || null);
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

  return (
    <div className="relative w-full h-[34px]" ref={containerRef}>
      <button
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

      {isOpen && (
        <div className="fixed inset-0 z-[160] bg-black/40 flex items-center justify-center p-4 sm:p-0 sm:bg-transparent sm:static sm:block">
          <div className="sm:absolute sm:top-[calc(100%+4px)] sm:left-0 z-[160] bg-white border border-gray-200 rounded-xl shadow-2xl w-[220px] overflow-hidden">
            <div className="grid grid-cols-2 bg-slate-50 border-b border-gray-200 text-[10px] font-black text-slate-600 uppercase tracking-wider text-center py-2">
              <div>Hrs</div>
              <div className="border-l border-gray-200">Min</div>
            </div>
            <div className="grid grid-cols-2 h-[220px]">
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
            <div className="border-t border-gray-100 px-2 py-1.5 bg-gray-50 flex justify-end">
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="text-[11px] font-bold text-white bg-blue-600 hover:bg-blue-700 px-3 py-1 rounded-md cursor-pointer"
              >
                OK
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
