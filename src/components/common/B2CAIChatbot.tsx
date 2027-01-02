import React, { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import {
  ArrowRight,
  Plane,
  RotateCcw,
  Send,
  Sparkles,
  X,
  Zap,
} from 'lucide-react';
import api from '../../services/api';
import { selectCurrentUser } from '../../store/authSlice';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  flights?: any[];
}

const QUICK_PROMPTS = [
  'Delhi to Mumbai tomorrow',
  'Cheapest Goa flights',
  'My upcoming trips',
  'Baggage rules',
];

const FOLLOWUP_CHIPS = [
  { label: 'Morning flights', query: 'Show morning flights for this route' },
  { label: 'Non-stop only', query: 'Show only non-stop flights' },
  { label: 'Cheapest dates', query: 'Which date has the cheapest fare?' },
  { label: 'Modify search', action: 'SEARCH_PAGE' as const },
];

const EXCLUDED_PREFIXES = ['/admin', '/b2b', '/supplier', '/sub-admin', '/agent'];
const STORAGE_KEY = 'trippechalo_ai_chat';
const INACTIVITY_TTL_MS = 30 * 60 * 1000;

const WELCOME_MESSAGE: ChatMessage = {
  id: 'welcome',
  role: 'assistant',
  text: "Hi! I'm the TrippeChalo AI Assistant. Ask me about live flights, fares, baggage rules, or your bookings.",
};

interface PersistedChatState {
  sessionId: string;
  messages: ChatMessage[];
  lastActiveAt: number;
  userId: string | null;
}

function createSessionId() {
  return `b2c_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

function savePersistedChat(state: PersistedChatState) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore storage quota/privacy failures
  }
}

function clearPersistedChat() {
  try {
    localStorage.removeItem(STORAGE_KEY);
    sessionStorage.removeItem('tc_ai_session_id');
  } catch {
    // ignore storage failures
  }
}

function loadPersistedChat(currentUserId: string | null): PersistedChatState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedChatState>;
      const isValidShape =
        typeof parsed?.sessionId === 'string' &&
        parsed.sessionId.length > 0 &&
        Array.isArray(parsed?.messages) &&
        parsed.messages.length > 0 &&
        typeof parsed?.lastActiveAt === 'number';

      const isExpired =
        !isValidShape || Date.now() - (parsed.lastActiveAt as number) > INACTIVITY_TTL_MS;
      const isUserMismatch = (parsed?.userId ?? null) !== currentUserId;

      if (!isExpired && !isUserMismatch) {
        return {
          sessionId: parsed.sessionId!,
          messages: parsed.messages!,
          lastActiveAt: parsed.lastActiveAt!,
          userId: currentUserId,
        };
      }
    }
  } catch {
    // corrupted JSON -> fall through and reset
  }

  clearPersistedChat();
  const fresh: PersistedChatState = {
    sessionId: createSessionId(),
    messages: [WELCOME_MESSAGE],
    lastActiveAt: Date.now(),
    userId: currentUserId,
  };
  savePersistedChat(fresh);
  return fresh;
}

function summarizeTextWhenFlightsPresent(text: string): string {
  // Keep intro/outro conversational text and strip redundant numbered list lines when rich Flight Cards are rendered
  const lines = text.split('\n');
  const filtered = lines.filter((line) => {
    const trimmed = line.trim();
    if (/^\d+\.\s+\*\*.*\*\*/.test(trimmed)) return false;
    if (/^[-•]\s+(Departure|Arrival|Price|Duration|Airline|Flight)/i.test(trimmed)) return false;
    return true;
  });
  const cleaned = filtered.join('\n').replace(/\n{3,}/g, '\n\n').trim();
  return cleaned || text;
}

export default function B2CAIChatbot() {
  const location = useLocation();
  const navigate = useNavigate();
  const currentUser = useSelector(selectCurrentUser);
  const currentUserId: string | null = currentUser?._id ?? null;

  const isLandingPage = location.pathname === '/';

  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [pendingBookingFlight, setPendingBookingFlight] = useState<any | null>(null);
  const initialChatRef = useRef<PersistedChatState | null>(null);
  if (!initialChatRef.current) {
    initialChatRef.current = loadPersistedChat(currentUserId);
  }

  const [sessionId, setSessionId] = useState<string>(initialChatRef.current.sessionId);
  const [messages, setMessages] = useState<ChatMessage[]>(initialChatRef.current.messages);
  const prevUserIdRef = useRef<string | null>(currentUserId);

  const scrollRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  // Clear chat history & sessionId on logout or user account switch
  useEffect(() => {
    if (prevUserIdRef.current !== currentUserId) {
      prevUserIdRef.current = currentUserId;
      clearPersistedChat();
      const freshSession = createSessionId();
      const freshMessages = [WELCOME_MESSAGE];
      setSessionId(freshSession);
      setMessages(freshMessages);
      savePersistedChat({
        sessionId: freshSession,
        messages: freshMessages,
        lastActiveAt: Date.now(),
        userId: currentUserId,
      });
    }
  }, [currentUserId]);

  // Enforce 30-min inactivity expiry if tab stayed open idle and user re-opens drawer
  useEffect(() => {
    if (!isOpen) return;
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<PersistedChatState>;
        if (
          typeof parsed?.lastActiveAt === 'number' &&
          Date.now() - parsed.lastActiveAt > INACTIVITY_TTL_MS
        ) {
          clearPersistedChat();
          const freshSession = createSessionId();
          const freshMessages = [WELCOME_MESSAGE];
          setSessionId(freshSession);
          setMessages(freshMessages);
          savePersistedChat({
            sessionId: freshSession,
            messages: freshMessages,
            lastActiveAt: Date.now(),
            userId: currentUserId,
          });
        }
      }
    } catch {
      clearPersistedChat();
    }
  }, [isOpen, currentUserId]);

  useEffect(() => {
    if (isOpen && scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isSending, isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (pendingBookingFlight) {
          setPendingBookingFlight(null);
        } else {
          setIsOpen(false);
        }
      }
    };
    const onPointerDownOutside = (e: MouseEvent | TouchEvent) => {
      if (panelRef.current && !panelRef.current.contains(e.target as Node)) {
        setPendingBookingFlight(null);
        setIsOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    document.addEventListener('mousedown', onPointerDownOutside);
    document.addEventListener('touchstart', onPointerDownOutside);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('mousedown', onPointerDownOutside);
      document.removeEventListener('touchstart', onPointerDownOutside);
    };
  }, [isOpen, pendingBookingFlight]);

  useEffect(() => {
    if (!isLandingPage && isOpen) {
      setPendingBookingFlight(null);
      setIsOpen(false);
    }
  }, [isLandingPage, isOpen]);

  if (!isLandingPage) return null;

  const hasFlightCardsShown = messages.some((m) => m.flights && m.flights.length > 0);

  const handleReset = () => {
    clearPersistedChat();
    const fresh = createSessionId();
    const resetMessages: ChatMessage[] = [
      {
        id: 'welcome',
        role: 'assistant',
        text: 'Chat cleared. How can I help you with your next flight or trip?',
      },
    ];
    setSessionId(fresh);
    setMessages(resetMessages);
    savePersistedChat({
      sessionId: fresh,
      messages: resetMessages,
      lastActiveAt: Date.now(),
      userId: currentUserId,
    });
  };

  const sendMessage = async (rawText?: string) => {
    const text = (rawText ?? input).trim();
    if (!text || isSending) return;
    if (text.length > 500) return;

    const userMsg: ChatMessage = {
      id: `u_${Date.now()}`,
      role: 'user',
      text,
    };

    setMessages((prev) => {
      const next = [...prev, userMsg];
      savePersistedChat({
        sessionId,
        messages: next,
        lastActiveAt: Date.now(),
        userId: currentUserId,
      });
      return next;
    });
    if (!rawText) setInput('');
    setIsSending(true);

    try {
      const { data } = await api.post('/api/ai/chat', {
        message: text,
        sessionId,
      });

      const assistantMsg: ChatMessage = {
        id: `a_${Date.now()}`,
        role: 'assistant',
        text:
          data?.reply ||
          'Sorry, I could not generate a response right now. Please try again.',
        flights: Array.isArray(data?.flights) ? data.flights : undefined,
      };
      setMessages((prev) => {
        const next = [...prev, assistantMsg];
        savePersistedChat({
          sessionId,
          messages: next,
          lastActiveAt: Date.now(),
          userId: currentUserId,
        });
        return next;
      });
    } catch (err: any) {
      const errText =
        err?.response?.data?.reply ||
        err?.response?.data?.error ||
        'Network error occurred. Please try again in a moment.';
      setMessages((prev) => {
        const next: ChatMessage[] = [
          ...prev,
          {
            id: `e_${Date.now()}`,
            role: 'assistant',
            text: errText,
          },
        ];
        savePersistedChat({
          sessionId,
          messages: next,
          lastActiveAt: Date.now(),
          userId: currentUserId,
        });
        return next;
      });
    } finally {
      setIsSending(false);
    }
  };

  const handleBookFlight = (flight: any) => {
    setPendingBookingFlight(flight);
  };

  const confirmBookFlight = () => {
    if (!pendingBookingFlight) return;
    const flight = pendingBookingFlight;
    setPendingBookingFlight(null);
    setIsOpen(false);
    navigate('/flights/booking', {
      state: {
        selectedOutbound: flight,
        tripType: 'One Way',
        adults: 1,
        children: 0,
        infants: 0,
      },
    });
  };

  const renderMessageText = (text: string) => {
    const linkRegex = /\[([^\]]+)\]\((\/[^)]+)\)/g;
    const parts: React.ReactNode[] = [];
    let lastIndex = 0;
    let match: RegExpExecArray | null;

    while ((match = linkRegex.exec(text)) !== null) {
      if (match.index > lastIndex) {
        parts.push(text.slice(lastIndex, match.index));
      }
      const label = match[1];
      const href = match[2];
      parts.push(
        <button
          key={`${href}_${match.index}`}
          type="button"
          onClick={() => {
            setIsOpen(false);
            navigate(href);
          }}
          className="text-[#2563eb] font-bold underline hover:text-[#1d4ed8] cursor-pointer"
        >
          {label}
        </button>
      );
      lastIndex = linkRegex.lastIndex;
    }

    if (lastIndex < text.length) {
      parts.push(text.slice(lastIndex));
    }

    return parts.length > 0 ? parts : text;
  };

  return (
    <>
      {/* Floating Trigger Button */}
      {!isOpen && (
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          aria-label="Open TrippeChalo AI Assistant"
          className="fixed bottom-20 lg:bottom-6 right-4 sm:right-6 z-[95] flex items-center gap-2.5 pl-3 pr-4 py-2.5 rounded-full bg-gradient-to-r from-[#071228] via-[#0B1F4D] to-[#2563eb] text-white border border-white/20 shadow-[0_12px_32px_rgba(37,99,235,0.45)] hover:scale-[1.03] active:scale-[0.98] transition cursor-pointer print:hidden"
        >
          <span className="w-8 h-8 rounded-full bg-white/15 border border-white/20 flex items-center justify-center shrink-0">
            <img
              src="/trippechalo-logo-icon.png"
              alt=""
              className="w-5 h-5 object-contain"
            />
          </span>
          <span className="text-xs sm:text-sm font-bold tracking-tight flex items-center gap-1.5">
            <span>Ask AI</span>
            <Sparkles className="w-3.5 h-3.5 text-[#38BDF8]" />
          </span>
        </button>
      )}

      {/* Floating Chat Panel */}
      {isOpen && (
        <div
          ref={panelRef}
          role="dialog"
          aria-label="TrippeChalo AI Assistant"
          className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-[140] w-[calc(100vw-2rem)] sm:w-[410px] h-[580px] max-h-[85dvh] rounded-3xl overflow-hidden shadow-[0_24px_70px_rgba(7,18,40,0.45)] border border-slate-200 bg-white flex flex-col animate-in fade-in zoom-in-95 duration-200 print:hidden"
        >
          {/* Booking Confirmation Overlay */}
          {pendingBookingFlight && (
            <div className="absolute inset-0 z-30 bg-[#071228]/60 backdrop-blur-[2px] flex items-center justify-center p-4">
              <div className="w-full max-w-[340px] rounded-2xl bg-white border border-slate-200 shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
                <div className="bg-gradient-to-r from-[#071228] to-[#0D214A] text-white px-4 py-3 flex items-center justify-between">
                  <span className="text-sm font-bold">Confirm Flight Selection</span>
                  <button
                    type="button"
                    onClick={() => setPendingBookingFlight(null)}
                    aria-label="Cancel booking confirmation"
                    className="w-7 h-7 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-slate-200 hover:text-white transition cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-8 h-8 rounded-lg bg-[#EFF6FF] border border-slate-200/80 flex items-center justify-center shrink-0 overflow-hidden">
                        {pendingBookingFlight.airlineLogo ? (
                          <img
                            src={pendingBookingFlight.airlineLogo}
                            alt={pendingBookingFlight.airline || 'Airline'}
                            className="w-6 h-6 object-contain"
                            onError={(e) => {
                              (e.currentTarget as HTMLImageElement).style.display = 'none';
                            }}
                          />
                        ) : (
                          <Plane className="w-4 h-4 text-[#2563eb]" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-extrabold text-[#08142c] truncate">
                          {pendingBookingFlight.airline || 'Airline'}
                        </p>
                        <p className="text-[11px] font-semibold text-slate-500 truncate">
                          {pendingBookingFlight.flightNumber || ''} • 1 Adult • Economy
                        </p>
                      </div>
                    </div>
                    <span className="text-base font-extrabold text-[#2563eb] tabular-nums shrink-0">
                      ₹{Number(pendingBookingFlight.price || 0).toLocaleString('en-IN')}
                    </span>
                  </div>

                  <div className="rounded-xl bg-[#F4F7FC] border border-slate-200/80 px-3 py-2.5 space-y-1.5">
                    <div className="flex items-center justify-between text-xs font-bold text-[#08142c] tabular-nums">
                      <span>
                        {pendingBookingFlight.departureAirportCode || pendingBookingFlight.departureCity || ''}{' '}
                        {pendingBookingFlight.departureTime
                          ? new Date(pendingBookingFlight.departureTime).toLocaleTimeString('en-GB', {
                              hour: '2-digit',
                              minute: '2-digit',
                            })
                          : ''}
                      </span>
                      <Plane className="w-3.5 h-3.5 text-[#2563eb]" />
                      <span>
                        {pendingBookingFlight.arrivalAirportCode || pendingBookingFlight.arrivalCity || ''}{' '}
                        {pendingBookingFlight.arrivalTime
                          ? new Date(pendingBookingFlight.arrivalTime).toLocaleTimeString('en-GB', {
                              hour: '2-digit',
                              minute: '2-digit',
                            })
                          : ''}
                      </span>
                    </div>
                    {pendingBookingFlight.departureTime && (
                      <p className="text-[11px] font-medium text-slate-500 text-center">
                        {[
                          new Date(pendingBookingFlight.departureTime).toLocaleDateString('en-GB', {
                            weekday: 'short',
                            day: '2-digit',
                            month: 'short',
                            year: 'numeric',
                          }),
                          pendingBookingFlight.durationMinutes
                            ? `${Math.floor(pendingBookingFlight.durationMinutes / 60)}h ${
                                pendingBookingFlight.durationMinutes % 60
                              }m`
                            : '',
                          pendingBookingFlight.stops && Number(pendingBookingFlight.stops) > 0
                            ? `${pendingBookingFlight.stops} Stop`
                            : 'Non-stop',
                        ]
                          .filter(Boolean)
                          .join(' • ')}
                      </p>
                    )}
                  </div>

                  <p className="text-[11px] text-slate-500 leading-relaxed">
                    Proceed to the booking page to enter passenger details and verify the live fare?
                  </p>

                  <div className="flex items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setPendingBookingFlight(null)}
                      className="flex-1 py-2 rounded-xl border border-slate-300 text-xs font-bold text-slate-700 hover:bg-slate-50 transition cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={confirmBookFlight}
                      className="flex-1 py-2 rounded-xl bg-[#2563eb] hover:bg-[#1d4ed8] text-white text-xs font-bold flex items-center justify-center gap-1 transition cursor-pointer shadow-sm"
                    >
                      <span>Confirm</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
          {/* Midnight-Navy Header */}
          <div className="bg-gradient-to-r from-[#071228] to-[#0D214A] text-white px-4 py-3.5 flex items-center justify-between gap-2 border-b border-[#1E3A8A] shrink-0">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-full bg-[#0A1936] ring-2 ring-[#38BDF8]/50 shadow-[0_0_16px_rgba(56,189,248,0.3)] flex items-center justify-center shrink-0">
                <img
                  src="/trippechalo-logo-icon.png"
                  alt="TrippeChalo AI"
                  className="w-6 h-6 object-contain"
                />
              </div>
              <div className="min-w-0">
                <h3 className="text-sm font-extrabold tracking-tight truncate flex items-center gap-1.5">
                  <span>TrippeChalo AI</span>
                  <Sparkles className="w-3.5 h-3.5 text-[#38BDF8]" />
                </h3>
                <p className="text-[11px] text-slate-300 truncate flex items-center gap-1.5 mt-0.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 inline-block" />
                  <span>Live Flights • Fares • Support</span>
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={handleReset}
                title="Clear chat"
                aria-label="Clear chat"
                className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 border border-white/10 flex items-center justify-center text-slate-200 hover:text-white transition cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                title="Close chat"
                aria-label="Close chat"
                className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 border border-white/10 flex items-center justify-center text-slate-200 hover:text-white transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Messages */}
          <div
            ref={scrollRef}
            className="flex-1 overflow-y-auto bg-[#F4F7FC] p-3.5 space-y-3"
          >
            {messages.map((msg) => {
              const hasFlights = Boolean(msg.flights && msg.flights.length > 0);
              const displayText = hasFlights
                ? summarizeTextWhenFlightsPresent(msg.text)
                : msg.text;
              const minFlightPrice = hasFlights
                ? Math.min(...msg.flights!.map((f: any) => Number(f.price || Infinity)))
                : Infinity;

              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${
                    msg.role === 'user' ? 'items-end' : 'items-start'
                  }`}
                >
                  {msg.role === 'user' ? (
                    <div className="max-w-[85%] rounded-2xl rounded-br-md px-3.5 py-2.5 text-xs sm:text-[13px] leading-relaxed bg-[#2563eb] text-white shadow-xs whitespace-pre-line">
                      {displayText}
                    </div>
                  ) : (
                    <div className="flex items-start gap-2 w-full">
                      <div className="w-7 h-7 rounded-full bg-[#071228] border border-slate-200 flex items-center justify-center shrink-0 mt-0.5 shadow-2xs">
                        <img
                          src="/trippechalo-logo-icon.png"
                          alt=""
                          className="w-4 h-4 object-contain"
                        />
                      </div>
                      <div className="max-w-[88%] rounded-2xl rounded-tl-md px-3.5 py-2.5 text-xs sm:text-[13px] leading-relaxed bg-white text-[#08142c] border border-slate-200/90 shadow-2xs whitespace-pre-line">
                        {renderMessageText(displayText)}
                      </div>
                    </div>
                  )}

                  {/* Rich Boarding-Pass Flight Cards */}
                  {hasFlights && (
                    <div className="w-full pl-9 mt-2.5 space-y-2.5">
                      {msg.flights!.map((flight: any, idx: number) => {
                        const depStr = flight.departureTime
                          ? new Date(flight.departureTime).toLocaleTimeString('en-GB', {
                              hour: '2-digit',
                              minute: '2-digit',
                            })
                          : '--:--';
                        const arrStr = flight.arrivalTime
                          ? new Date(flight.arrivalTime).toLocaleTimeString('en-GB', {
                              hour: '2-digit',
                              minute: '2-digit',
                            })
                          : '--:--';
                        const dateStr = flight.departureTime
                          ? new Date(flight.departureTime).toLocaleDateString('en-GB', {
                              day: '2-digit',
                              month: 'short',
                            })
                          : '';
                        const dur = flight.durationMinutes
                          ? `${Math.floor(flight.durationMinutes / 60)}h ${
                              flight.durationMinutes % 60
                            }m`
                          : '';
                        const stopsLabel =
                          flight.stops && Number(flight.stops) > 0
                            ? `${flight.stops} Stop`
                            : 'Non-stop';
                        const isBestValue =
                          Number(flight.price || Infinity) === minFlightPrice && idx === 0;

                        return (
                          <div
                            key={`${flight._id || flight.flightNumber || idx}-${idx}`}
                            className={`rounded-2xl p-3.5 transition ${
                              isBestValue
                                ? 'bg-[#F0F7FF] border border-[#93C5FD] shadow-xs'
                                : 'bg-white border border-slate-200 shadow-2xs hover:border-[#93C5FD]'
                            }`}
                          >
                            {/* Top Airline Row */}
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex items-center gap-2 min-w-0">
                                <Plane className="w-4 h-4 text-[#2563eb] shrink-0" />
                                <span className="text-sm font-extrabold text-[#08142c] truncate">
                                  {flight.airline}
                                </span>
                                {flight.flightNumber && (
                                  <span className="bg-white/80 border border-slate-200 text-slate-600 text-[11px] font-semibold px-2 py-0.5 rounded-md shrink-0">
                                    {flight.flightNumber}
                                  </span>
                                )}
                              </div>
                              {isBestValue && (
                                <span className="bg-[#DBEAFE] text-[#1D4ED8] text-[10px] font-bold px-2.5 py-0.5 rounded-full shrink-0">
                                  Best Value
                                </span>
                              )}
                            </div>

                            {/* Timeline Row */}
                            <div className="flex items-center justify-between gap-2 mt-2.5">
                              <span className="text-xs sm:text-[13px] font-extrabold text-[#08142c] tabular-nums shrink-0">
                                {flight.departureAirportCode || flight.departureCity || ''} {depStr}
                              </span>

                              <div className="flex-1 flex items-center mx-2 min-w-[50px]">
                                <span className="w-1.5 h-1.5 rounded-full bg-slate-300 shrink-0" />
                                <div className="flex-1 border-t border-slate-300" />
                                <Plane className="w-3.5 h-3.5 text-slate-400 mx-1 shrink-0" />
                                <div className="flex-1 border-t border-slate-300" />
                                <span className="w-1.5 h-1.5 rounded-full bg-slate-300 shrink-0" />
                              </div>

                              <span className="text-xs sm:text-[13px] font-extrabold text-[#08142c] tabular-nums shrink-0">
                                {flight.arrivalAirportCode || flight.arrivalCity || ''} {arrStr}
                              </span>
                            </div>

                            <p className="text-[11px] text-slate-500 mt-1">
                              {[dateStr, dur, stopsLabel].filter(Boolean).join(' • ')}
                            </p>

                            {/* Footer Price + Book Now */}
                            <div className="border-t border-slate-200/80 mt-2.5 pt-2.5 flex items-center justify-between gap-2">
                              <span
                                className={`text-lg font-extrabold tabular-nums ${
                                  isBestValue ? 'text-[#2563eb]' : 'text-[#08142c]'
                                }`}
                              >
                                ₹{Number(flight.price || 0).toLocaleString('en-IN')}
                              </span>

                              <button
                                type="button"
                                onClick={() => handleBookFlight(flight)}
                                className={`px-4 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1 transition cursor-pointer ${
                                  isBestValue
                                    ? 'bg-[#2563eb] hover:bg-[#1d4ed8] text-white shadow-sm'
                                    : 'bg-white border border-slate-300 hover:border-[#2563eb] text-[#08142c] hover:text-[#2563eb]'
                                }`}
                              >
                                <span>Book Now</span>
                                <ArrowRight className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}

            {/* Quick Starter Chips when chat only has welcome message */}
            {messages.length === 1 && !isSending && (
              <div className="flex flex-wrap gap-1.5 pl-9 pt-1">
                {QUICK_PROMPTS.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => sendMessage(prompt)}
                    className="px-3 py-1.5 rounded-full bg-white border border-slate-200 hover:border-[#2563eb] text-[11px] font-semibold text-slate-700 hover:text-[#2563eb] transition cursor-pointer shadow-2xs"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            )}

            {isSending && (
              <div className="flex items-start gap-2">
                <div className="w-7 h-7 rounded-full bg-[#071228] border border-slate-200 flex items-center justify-center shrink-0 mt-0.5">
                  <img
                    src="/trippechalo-logo-icon.png"
                    alt=""
                    className="w-4 h-4 object-contain"
                  />
                </div>
                <div className="bg-white border border-slate-200/80 rounded-2xl rounded-tl-md px-3.5 py-2.5 text-xs text-slate-500 flex items-center gap-2 shadow-2xs">
                  <span className="flex gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#2563eb] animate-bounce" />
                    <span
                      className="w-1.5 h-1.5 rounded-full bg-[#2563eb] animate-bounce"
                      style={{ animationDelay: '0.15s' }}
                    />
                    <span
                      className="w-1.5 h-1.5 rounded-full bg-[#2563eb] animate-bounce"
                      style={{ animationDelay: '0.3s' }}
                    />
                  </span>
                  <span>Searching &amp; thinking...</span>
                </div>
              </div>
            )}
          </div>

          {/* Follow-up Suggestion Chips */}
            {hasFlightCardsShown && !isSending && (
            <div className="bg-white border-t border-slate-100 px-3 pt-2.5 pb-1 flex items-center gap-1.5 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden shrink-0">
              {FOLLOWUP_CHIPS.map((chip) => (
                <button
                  key={chip.label}
                  type="button"
                  onClick={() => {
                    if (chip.action === 'SEARCH_PAGE') {
                      setIsOpen(false);
                      navigate('/flights/search');
                    } else if (chip.query) {
                      sendMessage(chip.query);
                    }
                  }}
                  className="px-3 py-1 rounded-full bg-slate-50 border border-slate-200 hover:border-[#2563eb] hover:bg-blue-50/50 text-[11px] font-semibold text-slate-700 hover:text-[#2563eb] whitespace-nowrap shrink-0 transition cursor-pointer"
                >
                  {chip.label}
                </button>
              ))}
            </div>
          )}

          {/* Input Bar */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage();
            }}
            className="bg-white border-t border-slate-200 px-3 pt-2.5 pb-2.5 shrink-0"
          >
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={input}
                maxLength={500}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask about flights, fares, or trips..."
                className="flex-1 bg-slate-50 border border-slate-200 rounded-2xl px-3.5 py-2.5 text-xs text-[#08142c] placeholder:text-slate-400 focus:outline-none focus:border-[#2563eb] focus:ring-2 focus:ring-[#2563eb]/15"
              />
              <button
                type="submit"
                disabled={isSending || !input.trim()}
                aria-label="Send message"
                className="w-10 h-10 rounded-full bg-gradient-to-br from-[#3B82F6] to-[#2563eb] hover:brightness-110 text-white flex items-center justify-center shrink-0 disabled:opacity-50 shadow-md transition cursor-pointer"
              >
                <Send className="w-4 h-4" />
              </button>
            </div>
            <div className="flex justify-between items-center mt-1.5 px-1 text-[10px] text-slate-400">
              <span className="inline-flex items-center gap-1">
                <Zap className="w-3 h-3 text-amber-500" />
                Powered by TrippeChalo AI
              </span>
              <span className="tabular-nums">{input.length} / 500</span>
            </div>
          </form>
        </div>
      )}
    </>
  );
}
