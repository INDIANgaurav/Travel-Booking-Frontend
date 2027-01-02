import React, { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import {
  useSearchParams,
  useNavigate,
  Link,
  useLocation,
} from "react-router-dom";
import api from "../../services/api";
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Check,
  Plane,
  Building2,
  User,
  ArrowLeft,
  ArrowRight,
  ShieldCheck,
  SlidersHorizontal,
  Clock,
  RotateCcw,
  Tag,
  Pencil,
  CheckCircle2,
  X,
  Briefcase,
} from "lucide-react";
import { useSelector, useDispatch } from "react-redux";
import {
  selectCurrentUser,
  logout,
  logoutUserThunk,
} from "../../store/authSlice";
import CustomCalendar from "../../components/common/CustomCalendar";
import TravellerPicker from "../../components/common/TravellerPicker";
import CityPicker from "../../components/common/CityPicker";
import TripTypePicker from "../../components/common/TripTypePicker";
import LoginModal from "../../components/auth/LoginModal";
import Loader from "../../components/common/Loader";
import toast from "react-hot-toast";
import { useFlightSearch } from "../../hooks/useFlightSearch";
import AgentFlightSearchResults from "./AgentFlightSearchResults";
import InteractiveGridBackground from "../../components/ui/InteractiveGridBackground";
import { format } from "date-fns";
import {
  formatAirlineName,
  resolveCrispAirlineLogo,
} from "../../utils/airlineFormatter";
import { getCityName } from "../../utils/airportCities";

interface Flight {
  _id: string;
  airline: string;
  airlineLogo: string;
  flightNumber: string;
  departureCity: string;
  departureAirportCode: string;
  arrivalCity: string;
  arrivalAirportCode: string;
  departureTime: string;
  arrivalTime: string;
  departureTerminal?: string;
  arrivalTerminal?: string;
  durationMinutes: number;
  price: number;
  stops: number;
  adultPrice?: number;
  childPrice?: number;
  infantPrice?: number;
  nexus_total_price?: number;
  nexus_query?: any;
  isSeriesFare?: boolean;
  agentCommission?: number;
  returnFlight?: any;
  isRoundTripCombo?: boolean;
  isRoundTripComboReturn?: boolean;
  segments?: {
    origin: string;
    destination: string;
    airline: string;
    flightNo: string;
    departureTime: string;
    arrivalTime: string;
    departureTerminal?: string;
    arrivalTerminal?: string;
  }[];
}

const CITIES: Record<string, string> = {
  DEL: "New Delhi",
  BOM: "Mumbai",
  BLR: "Bengaluru",
  GOI: "Goa",
  CCU: "Kolkata",
  HYD: "Hyderabad",
  MAA: "Chennai",
  DXB: "Dubai",
  BKK: "Bangkok",
  LHR: "London",
  SYD: "Sydney",
  BNE: "Brisbane",
  AKL: "Auckland",
  DPS: "Bali",
  SIN: "Singapore",
};

export default function FlightSearchResults() {
  const dispatch = useDispatch();
  const flightSearchState = useFlightSearch();
  const {
    from,
    setFrom,
    to,
    setTo,
    date,
    setDate,
    tripType,
    setTripType,
    returnDate,
    setReturnDate,
    adults,
    setAdults,
    children,
    setChildren,
    infants,
    setInfants,
    cabinClass,
    setCabinClass,
    nonStopFilter,
    setNonStopFilter,
    morningFilter,
    setMorningFilter,
    sortBy,
    setSortBy,
    outboundFlights,
    returnFlights,
    loading,
    selectedOutbound,
    setSelectedOutbound,
    selectedReturn,
    setSelectedReturn,
    showFlightDetails,
    setShowFlightDetails,
    suggestedFlights,
    sortedOutboundFlights,
    cheapestFlight,
    nonStopFlight,
    preferFlight,
    handleSearch,
    getDisplayPrice,
    user,
  } = flightSearchState;

  const isAdmin = Boolean(
    user &&
    (user.roles?.includes("SUPER_ADMIN") ||
      user.roles?.includes("SUB_ADMIN") ||
      user.role === "SUPER_ADMIN" ||
      user.role === "SUB_ADMIN"),
  );

  const {
    // Multi-City State
    multiCityLegs,
    setMultiCityLegs,
    activeLegIndex,
    setActiveLegIndex,
    selectedLegFlights,
    setSelectedLegFlights,

    isAgentDiscount,
    navigate,
  } = flightSearchState;

  const [isLoginModalOpen, setIsLoginModalOpen] = useState(false);
  const [showFareSummaryModal, setShowFareSummaryModal] = useState(false);
  const [isMobileSearchOpen, setIsMobileSearchOpen] = useState(false);
  const [sortMode, setSortMode] = useState<"CHEAPEST" | "FASTEST" | "EARLIEST">("CHEAPEST");
  const [maxPriceFilter, setMaxPriceFilter] = useState<number | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsMobileSearchOpen(false);
        setIsMobileFiltersOpen(false);
        setShowFareSummaryModal(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // Picker States
  const [activeDatePicker, setActiveDatePicker] = useState<
    "depart" | "return" | null
  >(null);
  const [isTravellerPickerOpen, setIsTravellerPickerOpen] = useState(false);
  const [isFromPickerOpen, setIsFromPickerOpen] = useState(false);
  const [isToPickerOpen, setIsToPickerOpen] = useState(false);
  const [isTripTypePickerOpen, setIsTripTypePickerOpen] = useState(false);
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);

  // Calendar Prices State
  const [calendarPrices, setCalendarPrices] = useState<Record<string, any>>({});
  const [sliderOffset, setSliderOffset] = useState(0);
  const [cityNameMap, setCityNameMap] =
    useState<Record<string, string>>(CITIES);

  useEffect(() => {
    api
      .get("/api/searches/cities")
      .then((res) => {
        if (Array.isArray(res.data)) {
          const nextMap: Record<string, string> = { ...CITIES };
          res.data.forEach((c: any) => {
            if (c?.code && c?.name && c.name !== c.code) {
              nextMap[c.code.toUpperCase()] = c.name;
            }
          });
          setCityNameMap(nextMap);
        }
      })
      .catch(() => {});
  }, []);

  // Sidebar Interactive Filter States
  const [isMobileFiltersOpen, setIsMobileFiltersOpen] = useState(false);
  const [selectedAirlines, setSelectedAirlines] = useState<string[]>([]);
  const [depTimeSlot, setDepTimeSlot] = useState<
    "ALL" | "EARLY" | "MORNING" | "AFTERNOON" | "EVENING"
  >("ALL");
  const [fareTypeFilter, setFareTypeFilter] = useState<"ALL" | "SERIES">("ALL");

  const airlineFilterOptions = useMemo(() => {
    const map = new Map<
      string,
      { name: string; logo: string; minPrice: number; count: number }
    >();
    [...sortedOutboundFlights, ...returnFlights].forEach((f) => {
      const canonical = formatAirlineName(f.airline) || "Airline";
      const price = getDisplayPrice(f.price);
      const existing = map.get(canonical);
      if (!existing) {
        map.set(canonical, {
          name: canonical,
          logo: f.airlineLogo,
          minPrice: price,
          count: 1,
        });
      } else {
        existing.count += 1;
        if (
          price > 0 &&
          (existing.minPrice <= 0 || price < existing.minPrice)
        ) {
          existing.minPrice = price;
        }
      }
    });
    return Array.from(map.values()).sort((a, b) => a.minPrice - b.minPrice);
  }, [sortedOutboundFlights, returnFlights, getDisplayPrice]);

  const applySidebarFilters = (list: Flight[]) => {
    return list.filter((f) => {
      if (
        selectedAirlines.length > 0 &&
        !selectedAirlines.includes(formatAirlineName(f.airline))
      ) {
        return false;
      }
      if (fareTypeFilter === "SERIES" && !f.isSeriesFare) {
        return false;
      }
      if (depTimeSlot !== "ALL") {
        const dt = new Date(f.departureTime);
        const hr = isNaN(dt.getTime()) ? 12 : dt.getHours();
        if (depTimeSlot === "EARLY" && (hr < 0 || hr >= 6)) return false;
        if (depTimeSlot === "MORNING" && (hr < 6 || hr >= 12)) return false;
        if (depTimeSlot === "AFTERNOON" && (hr < 12 || hr >= 18)) return false;
        if (depTimeSlot === "EVENING" && hr < 18) return false;
      }
      return true;
    });
  };

  const priceBounds = useMemo(() => {
    const prices = sortedOutboundFlights
      .map((f) => getDisplayPrice(f.price))
      .filter((p) => p > 0);
    if (prices.length === 0) return { min: 0, max: 0 };
    return { min: Math.min(...prices), max: Math.max(...prices) };
  }, [sortedOutboundFlights, getDisplayPrice]);

  const filteredOutboundFlights = useMemo(() => {
    let base = applySidebarFilters(sortedOutboundFlights);
    if (maxPriceFilter !== null && priceBounds.max > 0) {
      base = base.filter((f) => getDisplayPrice(f.price) <= maxPriceFilter);
    }
    if (sortMode === "FASTEST") {
      return [...base].sort(
        (a, b) => (Number(a.durationMinutes) || 9999) - (Number(b.durationMinutes) || 9999),
      );
    }
    if (sortMode === "EARLIEST") {
      return [...base].sort(
        (a, b) => new Date(a.departureTime).getTime() - new Date(b.departureTime).getTime(),
      );
    }
    return base;
  }, [sortedOutboundFlights, selectedAirlines, depTimeSlot, fareTypeFilter, sortMode, maxPriceFilter, priceBounds.max, getDisplayPrice]);

  const filteredReturnFlights = useMemo(
    () => applySidebarFilters(returnFlights),
    [returnFlights, selectedAirlines, depTimeSlot, fareTypeFilter],
  );

  const activeSidebarFilterCount =
    (nonStopFilter ? 1 : 0) +
    (morningFilter ? 1 : 0) +
    (selectedAirlines.length > 0 ? 1 : 0) +
    (depTimeSlot !== "ALL" ? 1 : 0) +
    (fareTypeFilter !== "ALL" ? 1 : 0) +
    (maxPriceFilter !== null && maxPriceFilter < priceBounds.max ? 1 : 0);

  const clearAllFilters = () => {
    setNonStopFilter(false);
    setMorningFilter(false);
    setSelectedAirlines([]);
    setDepTimeSlot("ALL");
    setFareTypeFilter("ALL");
    setMaxPriceFilter(null);
  };

  useEffect(() => {
    const fetchCalendarPrices = async () => {
      if (!from || !to) return;
      try {
        const { data } = await api.get(
          `/api/searches/calendar-prices?origin=${from}&destination=${to}`,
        );
        if (data) {
          setCalendarPrices(data);
        }
      } catch (err) {
        console.error("Error fetching calendar prices:", err);
      }
    };
    fetchCalendarPrices();
  }, [from, to]);

  // Redirect removed, all users get normal UI

  const formatDate = (d: Date) => {
    return d
      .toLocaleDateString("en-GB", {
        weekday: "short",
        day: "numeric",
        month: "short",
        year: "2-digit",
      })
      .replace(",", "");
  };

  const closeAllPickers = () => {
    setActiveDatePicker(null);
    setIsTravellerPickerOpen(false);
    setIsFromPickerOpen(false);
    setIsToPickerOpen(false);
    setIsTripTypePickerOpen(false);
    setIsProfileMenuOpen(false);
  };

  const handleSearchClick = () => {
    closeAllPickers();
    handleSearch();
  };

  const getCityName = (code: string) =>
    cityNameMap[(code || "").toUpperCase()] || CITIES[code] || code;

  const formatDuration = (mins: number) => {
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    return `${h.toString().padStart(2, "0")}h ${m.toString().padStart(2, "0")}m`;
  };

  const totalPax = adults + children + infants;
  const formattedCabinShort = (cabinClass || "Economy").split("/")[0].trim();

  // Compute lowest fare among the 7 displayed calendar dates dynamically
  const calendarDays = useMemo(() => {
    const days = [];
    for (let i = 0; i < 7; i++) {
      const d = new Date(date);
      d.setDate(d.getDate() - 3 + i + sliderOffset);
      const isSelected = d.toDateString() === new Date(date).toDateString();
      const dStr = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
      const rawPrice = calendarPrices[dStr];
      const priceForDate = typeof rawPrice === "object" && rawPrice !== null ? rawPrice.price : rawPrice;
      const isFDDate = typeof rawPrice === "object" && rawPrice !== null ? Boolean(rawPrice.isFD) : false;

      let priceVal = null;
      if (isSelected && cheapestFlight && cheapestFlight.price != null && Number(cheapestFlight.price) > 0) {
        const val = getDisplayPrice(cheapestFlight.price);
        priceVal = val > 0 ? val : null;
      } else if (typeof priceForDate === "number" && priceForDate > 0) {
        const val = getDisplayPrice(priceForDate);
        priceVal = val > 0 ? val : null;
      }
      days.push({ dateObj: d, isSelected, priceVal, isFD: isFDDate });
    }
    return days;
  }, [date, sliderOffset, calendarPrices, cheapestFlight, getDisplayPrice]);

  const lowestCalPrice = useMemo(() => {
    const vals = calendarDays
      .map((d) => d.priceVal)
      .filter((v): v is number => v !== null && v > 0);
    return vals.length > 0 ? Math.min(...vals) : null;
  }, [calendarDays]);

  const totalSelectedFare =
    tripType === "Multi City"
      ? Object.values(selectedLegFlights).reduce((sum, f) => sum + getDisplayPrice(f.price), 0)
      : (selectedOutbound ? getDisplayPrice(selectedOutbound.price) : 0) +
        (tripType === "Round Trip" && selectedReturn ? getDisplayPrice(selectedReturn.price) : 0);

  const hasSelectedFlight =
    (tripType === "Multi City" && multiCityLegs && multiCityLegs.length > 0 && Object.keys(selectedLegFlights).length > 0) ||
    (tripType === "Round Trip" && selectedOutbound && selectedReturn) ||
    (tripType === "One Way" && selectedOutbound);

  return (
    <div
      className="bg-[#f4f7fb] min-h-screen font-sans pb-36 sm:pb-32 relative overflow-x-clip"
      onClick={closeAllPickers}
    >
      <LoginModal
        isOpen={isLoginModalOpen}
        onClose={() => setIsLoginModalOpen(false)}
      />

      {/* Midnight Navy Header & Dynamic 7-Day Date Strip */}
      <header className="bg-gradient-to-b from-[#08142c] to-[#0c1d42] rounded-b-2xl md:rounded-b-3xl relative overflow-hidden text-white pt-4 pb-5 shadow-lg z-30">
        {/* Atmospheric glow behind glassy date strip */}
        <div
          className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-[radial-gradient(ellipse_at_center,rgba(56,189,248,0.18),transparent_70%)]"
          aria-hidden="true"
        />
        {/* Orbital SVG Rings */}
        <svg
          viewBox="0 0 600 260"
          fill="none"
          className="pointer-events-none absolute -top-12 right-0 w-[420px] sm:w-[540px] h-72 opacity-[0.22]"
          aria-hidden="true"
        >
          <path d="M40 230C190 115 390 55 595 22" stroke="#93C5FD" strokeWidth="1.4" strokeDasharray="5 6" />
          <circle cx="485" cy="48" r="105" stroke="#60A5FA" strokeWidth="1.2" />
          <circle cx="485" cy="48" r="165" stroke="#38BDF8" strokeWidth="1" />
          <circle cx="485" cy="48" r="225" stroke="#93C5FD" strokeWidth="0.8" strokeOpacity="0.6" />
        </svg>

        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 relative z-10">
          {/* Top Bar */}
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => navigate(-1)}
                aria-label="Go back"
                className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 border border-white/10 text-white flex items-center justify-center shrink-0 transition cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>

              <Link
                to="/"
                className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/10 border border-white/15 text-xs font-bold hover:bg-white/15 transition shrink-0"
              >
                <img src="/trippechalo-logo-icon.png" alt="" className="w-4 h-4 object-contain" />
                <span>
                  <span className="text-white">Trippe</span>
                  <span className="text-[#38BDF8]">Chalo</span>{" "}
                  <span className="text-[#FB923C]">India</span>
                </span>
              </Link>
            </div>

            <div className="flex items-center gap-3 min-w-0">
              <div className="min-w-0 text-left sm:text-right">
                <div className="flex items-center sm:justify-end gap-1.5 text-lg sm:text-xl font-bold tracking-tight">
                  <span>{from}</span>
                  <Plane className="w-4 h-4 text-[#38BDF8] shrink-0" />
                  <span>{to}</span>
                </div>
                <p className="text-xs text-slate-300/85 truncate">
                  {formatDate(date)}
                  {tripType === "Round Trip" && returnDate ? ` – ${formatDate(returnDate)}` : ""}
                  {` • ${totalPax} Pax • ${formattedCabinShort}`}
                </p>
              </div>

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setIsMobileSearchOpen(true);
                }}
                className="px-3.5 py-1.5 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 text-xs font-semibold text-white flex items-center gap-1.5 shrink-0 transition cursor-pointer"
              >
                <Pencil className="w-3.5 h-3.5" />
                <span>Modify</span>
              </button>
            </div>
          </div>

          {/* 7-Day Interactive Fare Strip */}
          {tripType === "One Way" && (
            <div className="mt-4 flex items-center gap-2">
              <button
                type="button"
                aria-label="Previous dates"
                onClick={() => setSliderOffset((p) => p - 1)}
                className="hidden sm:flex w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 border border-white/10 items-center justify-center shrink-0 cursor-pointer transition"
              >
                <ChevronLeft className="w-4 h-4 text-white" />
              </button>

              <div className="flex-1 flex sm:grid sm:grid-cols-7 items-center gap-2 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                {calendarDays.map((item, i) => {
                  const dateLabel = item.dateObj.toLocaleDateString("en-GB", {
                    weekday: "short",
                    day: "numeric",
                  });
                  const isLowest =
                    lowestCalPrice !== null &&
                    item.priceVal !== null &&
                    item.priceVal === lowestCalPrice;
                  const priceText =
                    item.priceVal !== null
                      ? `₹${item.priceVal.toLocaleString("en-IN")}`
                      : item.isFD
                        ? "Avail."
                        : "—";

                  return (
                    <button
                      key={i}
                      type="button"
                      onClick={() => {
                        setDate(item.dateObj);
                        setSliderOffset(0);
                      }}
                      className={`relative rounded-xl px-3 py-2 min-w-[78px] sm:min-w-0 text-center transition shrink-0 cursor-pointer border backdrop-blur-xl ${
                        item.isSelected
                          ? "bg-white text-[#08142c] border-white shadow-[0_8px_24px_rgba(255,255,255,0.22)]"
                          : isLowest
                            ? "bg-emerald-400/10 text-white border-emerald-400/50 shadow-[inset_0_1px_0_rgba(255,255,255,0.2)] hover:bg-emerald-400/20"
                            : "bg-white/[0.04] text-white/90 border-white/20 shadow-[inset_0_1px_0_rgba(255,255,255,0.18)] hover:bg-white/[0.12] hover:border-white/30"
                      }`}
                    >
                      {isLowest && !item.isSelected && (
                        <span className="block text-[9px] font-extrabold uppercase tracking-wider text-emerald-400 leading-none mb-0.5">
                          LOWEST
                        </span>
                      )}
                      <span className={`block text-xs font-semibold ${item.isSelected ? "text-[#08142c]" : "text-slate-200"}`}>
                        {dateLabel}
                      </span>
                      <span
                        className={`block text-xs font-bold tabular-nums mt-0.5 ${
                          item.isSelected
                            ? "text-[#2563eb]"
                            : isLowest
                              ? "text-emerald-300"
                              : item.priceVal !== null
                                ? "text-white"
                                : "text-slate-400"
                        }`}
                      >
                        {priceText}
                      </span>
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                aria-label="Next dates"
                onClick={() => setSliderOffset((p) => p + 1)}
                className="hidden sm:flex w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 border border-white/10 items-center justify-center shrink-0 cursor-pointer transition"
              >
                <ChevronRight className="w-4 h-4 text-white" />
              </button>
            </div>
          )}
        </div>
      </header>

      {/* Modify Search Modal (Centered Midnight-Navy Glass) */}
      {isMobileSearchOpen &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            className="fixed inset-0 z-[260] bg-[#030712]/70 backdrop-blur-sm flex items-center justify-center p-4"
            onClick={() => setIsMobileSearchOpen(false)}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-[460px] bg-[#0A1633]/95 backdrop-blur-2xl border border-white/15 rounded-3xl p-5 sm:p-6 text-white shadow-2xl relative animate-in zoom-in-95 duration-200"
            >
              <div className="flex items-start justify-between mb-4">
                <div>
                  <h2 className="text-lg font-bold text-white">Modify Search</h2>
                  <p className="text-xs text-slate-300/80">Update route, date, or passengers</p>
                </div>
                <button
                  type="button"
                  onClick={() => setIsMobileSearchOpen(false)}
                  aria-label="Close modify search"
                  className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/15 border border-white/15 text-white flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      closeAllPickers();
                      setIsFromPickerOpen(true);
                    }}
                    className="text-left bg-[#12234B]/70 border border-white/15 rounded-xl px-3.5 py-2.5 hover:border-[#38BDF8]/60 transition cursor-pointer"
                  >
                    <span className="block text-[10px] font-bold text-[#38BDF8] uppercase">From</span>
                    <span className="block text-sm font-bold text-white truncate mt-0.5">
                      {from} — {getCityName(from)}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      closeAllPickers();
                      setIsToPickerOpen(true);
                    }}
                    className="text-left bg-[#12234B]/70 border border-white/15 rounded-xl px-3.5 py-2.5 hover:border-[#38BDF8]/60 transition cursor-pointer"
                  >
                    <span className="block text-[10px] font-bold text-[#38BDF8] uppercase">To</span>
                    <span className="block text-sm font-bold text-white truncate mt-0.5">
                      {to} — {getCityName(to)}
                    </span>
                  </button>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      closeAllPickers();
                      setActiveDatePicker("depart");
                    }}
                    className="text-left bg-[#12234B]/70 border border-white/15 rounded-xl px-3.5 py-2.5 hover:border-[#38BDF8]/60 transition cursor-pointer"
                  >
                    <span className="block text-[10px] font-bold text-[#38BDF8] uppercase">Date</span>
                    <span className="block text-xs font-bold text-white truncate mt-0.5">
                      {formatDate(date)}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      closeAllPickers();
                      setIsTravellerPickerOpen(true);
                    }}
                    className="text-left bg-[#12234B]/70 border border-white/15 rounded-xl px-3.5 py-2.5 hover:border-[#38BDF8]/60 transition cursor-pointer"
                  >
                    <span className="block text-[10px] font-bold text-[#38BDF8] uppercase">Passengers</span>
                    <span className="block text-xs font-bold text-white truncate mt-0.5">
                      {totalPax} Pax
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      closeAllPickers();
                      setIsTripTypePickerOpen(true);
                    }}
                    className="col-span-2 sm:col-span-1 text-left bg-[#12234B]/70 border border-white/15 rounded-xl px-3.5 py-2.5 hover:border-[#38BDF8]/60 transition cursor-pointer"
                  >
                    <span className="block text-[10px] font-bold text-[#38BDF8] uppercase">Trip</span>
                    <span className="block text-xs font-bold text-white truncate mt-0.5">
                      {tripType}
                    </span>
                  </button>
                </div>

                {isTripTypePickerOpen && (
                  <div className="pt-1">
                    <TripTypePicker value={tripType} onChange={setTripType} onClose={() => setIsTripTypePickerOpen(false)} />
                  </div>
                )}
                {isFromPickerOpen && (
                  <div className="pt-1">
                    <CityPicker value={from} onChange={(c) => { setFrom(c); setIsFromPickerOpen(false); }} onClose={() => setIsFromPickerOpen(false)} title="FROM" />
                  </div>
                )}
                {isToPickerOpen && (
                  <div className="pt-1">
                    <CityPicker value={to} onChange={(c) => { setTo(c); setIsToPickerOpen(false); }} onClose={() => setIsToPickerOpen(false)} title="TO" />
                  </div>
                )}
                {activeDatePicker === "depart" && (
                  <div className="pt-1 overflow-x-auto">
                    <CustomCalendar
                      startDate={date}
                      endDate={null}
                      isOneWay={true}
                      onChange={(start) => {
                        if (start) setDate(start);
                        setActiveDatePicker(null);
                      }}
                      onClose={() => setActiveDatePicker(null)}
                      origin={from}
                      destination={to}
                    />
                  </div>
                )}
                {isTravellerPickerOpen && (
                  <div className="pt-1">
                    <TravellerPicker
                      adults={adults}
                      children={children}
                      infants={infants}
                      cabinClass={cabinClass}
                      onChange={(a, c, i, cabin) => {
                        setAdults(a);
                        setChildren(c);
                        setInfants(i);
                        setCabinClass(cabin);
                      }}
                      onClose={() => setIsTravellerPickerOpen(false)}
                    />
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => {
                    setIsMobileSearchOpen(false);
                    handleSearch();
                  }}
                  className="w-full mt-2 h-11 rounded-xl bg-gradient-to-r from-[#0EA5E9] via-[#2563EB] to-[#1D4ED8] hover:brightness-110 text-white text-sm font-bold shadow-lg transition cursor-pointer"
                >
                  Update Search Results
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}

      {/* Main Content */}
      <main className="max-w-[1200px] mx-auto px-4 sm:px-6 pt-5">
        <div className="grid grid-cols-1 lg:grid-cols-[268px_1fr] gap-6 items-start">
          {/* Sticky Left Filters Sidebar (Desktop lg+) */}
          <aside className="hidden lg:block sticky top-4 self-start bg-white rounded-2xl border border-slate-200 p-4 shadow-xs space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <SlidersHorizontal className="w-4 h-4 text-[#2563eb]" />
                <h2 className="text-sm font-bold text-slate-900">Filters</h2>
                {activeSidebarFilterCount > 0 && (
                  <span className="bg-blue-50 text-[#2563eb] text-[10px] font-bold px-2 py-0.5 rounded-full">
                    {activeSidebarFilterCount}
                  </span>
                )}
              </div>
              {activeSidebarFilterCount > 0 && (
                <button
                  type="button"
                  onClick={clearAllFilters}
                  className="text-xs font-semibold text-[#2563eb] hover:underline cursor-pointer"
                >
                  Reset
                </button>
              )}
            </div>

            {/* Stops */}
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2.5">Stops</h3>
              <label className="flex items-center justify-between text-xs text-slate-700 py-1.5 cursor-pointer">
                <span className="flex items-center gap-2 font-medium">
                  <input
                    type="checkbox"
                    checked={nonStopFilter}
                    onChange={(e) => setNonStopFilter(e.target.checked)}
                    className="rounded border-slate-300 text-[#2563eb] focus:ring-[#2563eb]"
                  />
                  Non-stop only
                </span>
                <span className="text-slate-400 tabular-nums">
                  {sortedOutboundFlights.filter((f) => Number(f.stops ?? 0) === 0).length}
                </span>
              </label>
            </div>

            {/* Price Range */}
            {priceBounds.max > priceBounds.min && (
              <div>
                <div className="flex items-center justify-between mb-2">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">Max Price</h3>
                  <span className="text-xs font-bold text-[#2563eb] tabular-nums">
                    ₹{(maxPriceFilter ?? priceBounds.max).toLocaleString("en-IN")}
                  </span>
                </div>
                <input
                  type="range"
                  min={priceBounds.min}
                  max={priceBounds.max}
                  value={maxPriceFilter ?? priceBounds.max}
                  onChange={(e) => setMaxPriceFilter(Number(e.target.value))}
                  className="w-full accent-[#2563eb] cursor-pointer"
                />
                <div className="flex justify-between text-[10px] text-slate-400 tabular-nums mt-1">
                  <span>₹{priceBounds.min.toLocaleString("en-IN")}</span>
                  <span>₹{priceBounds.max.toLocaleString("en-IN")}</span>
                </div>
              </div>
            )}

            {/* Departure Time */}
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2.5">Departure Time</h3>
              <div className="grid grid-cols-2 gap-1.5">
                {(
                  [
                    { id: "ALL", label: "Any Time" },
                    { id: "EARLY", label: "Before 6 AM" },
                    { id: "MORNING", label: "6 AM – 12 PM" },
                    { id: "AFTERNOON", label: "12 PM – 6 PM" },
                    { id: "EVENING", label: "After 6 PM" },
                  ] as const
                ).map((slot) => (
                  <button
                    key={slot.id}
                    type="button"
                    onClick={() => setDepTimeSlot(slot.id)}
                    className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border text-left transition cursor-pointer ${
                      depTimeSlot === slot.id
                        ? "bg-[#08142c] text-white border-[#08142c]"
                        : "bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100"
                    }`}
                  >
                    {slot.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Airlines */}
            {airlineFilterOptions.length > 0 && (
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2.5">Airlines</h3>
                <div className="space-y-1.5 max-h-52 overflow-y-auto pr-1">
                  {airlineFilterOptions.map((al) => {
                    const checked = selectedAirlines.includes(al.name);
                    return (
                      <label
                        key={al.name}
                        className="flex items-center justify-between gap-2 text-xs text-slate-700 py-1 cursor-pointer"
                      >
                        <span className="flex items-center gap-2 min-w-0">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() =>
                              setSelectedAirlines((prev) =>
                                checked ? prev.filter((x) => x !== al.name) : [...prev, al.name],
                              )
                            }
                            className="rounded border-slate-300 text-[#2563eb] focus:ring-[#2563eb]"
                          />
                          <span className="truncate font-medium">{al.name}</span>
                        </span>
                        <span className="text-[11px] font-semibold text-slate-500 tabular-nums shrink-0">
                          ₹{al.minPrice.toLocaleString("en-IN")}
                        </span>
                      </label>
                    );
                  })}
                </div>
              </div>
            )}

            {isAdmin && (
              <div className="pt-2 border-t border-slate-100">
                <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={fareTypeFilter === "SERIES"}
                    onChange={(e) => setFareTypeFilter(e.target.checked ? "SERIES" : "ALL")}
                    className="rounded border-slate-300 text-amber-500 focus:ring-amber-500"
                  />
                  <span>Series Fares Only</span>
                </label>
              </div>
            )}
          </aside>

          {/* Right Results Column */}
          <div className="min-w-0">
            {/* Sort Toolbar + Metadata */}
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <div className="flex items-center gap-2 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden pb-0.5">
                <button
                  type="button"
                  onClick={() => setIsMobileFiltersOpen(true)}
                  className="lg:hidden bg-white border border-slate-200 text-[#08142c] rounded-full px-3.5 py-2 text-xs font-semibold flex items-center gap-1.5 shadow-2xs shrink-0 cursor-pointer"
                >
                  <SlidersHorizontal className="w-3.5 h-3.5 text-[#2563eb]" />
                  <span>Filters</span>
                  {activeSidebarFilterCount > 0 && (
                    <span className="bg-[#2563eb] text-white text-[10px] font-bold px-1.5 rounded-full">
                      {activeSidebarFilterCount}
                    </span>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setSortMode("CHEAPEST");
                    setSortBy("CHEAPEST");
                  }}
                  className={`rounded-full px-4 py-2 text-xs font-semibold shrink-0 cursor-pointer transition ${
                    sortMode === "CHEAPEST" && !nonStopFilter
                      ? "bg-[#08142c] text-white shadow-xs"
                      : "bg-white border border-slate-200 text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  Cheapest
                </button>

                <button
                  type="button"
                  onClick={() => setSortMode("FASTEST")}
                  className={`rounded-full px-4 py-2 text-xs font-semibold shrink-0 cursor-pointer transition ${
                    sortMode === "FASTEST"
                      ? "bg-[#08142c] text-white shadow-xs"
                      : "bg-white border border-slate-200 text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  Fastest
                </button>

                <button
                  type="button"
                  onClick={() => setNonStopFilter(!nonStopFilter)}
                  className={`rounded-full px-4 py-2 text-xs font-semibold shrink-0 cursor-pointer transition ${
                    nonStopFilter
                      ? "bg-[#08142c] text-white shadow-xs"
                      : "bg-white border border-slate-200 text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  Non-stop
                </button>

                <button
                  type="button"
                  onClick={() => setSortMode("EARLIEST")}
                  className={`rounded-full px-4 py-2 text-xs font-semibold shrink-0 cursor-pointer transition ${
                    sortMode === "EARLIEST"
                      ? "bg-[#08142c] text-white shadow-xs"
                      : "bg-white border border-slate-200 text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  Earliest
                </button>
              </div>

              <div className="flex items-center gap-3 text-xs ml-auto">
                <span className="text-slate-600 font-medium tabular-nums">
                  {filteredOutboundFlights.length} flight{filteredOutboundFlights.length === 1 ? "" : "s"} available
                </span>
                <span className="inline-flex items-center gap-1 text-[#059669] font-medium">
                  <Check className="w-3.5 h-3.5" />
                  Prices incl. taxes
                </span>
              </div>
            </div>

            {loading ? (
              <div className="bg-white rounded-2xl border border-slate-200 py-10">
                <Loader fullScreen={false} />
              </div>
            ) : (
              <>
                {/* Multi-City Itinerary Progress Bar */}
                {tripType === "Multi City" && multiCityLegs && multiCityLegs.length > 0 && (
                  <div className="bg-white rounded-2xl shadow-xs border border-slate-200 p-3 mb-4">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                        <Plane size={14} className="text-[#2563eb]" />
                        Multi-City Sectors ({multiCityLegs.length} Flights)
                      </span>
                      <span className="text-[11px] font-bold text-[#2563eb] bg-blue-50 px-2.5 py-0.5 rounded-full">
                        {Object.keys(selectedLegFlights).length} of {multiCityLegs.length} Selected
                      </span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
                      {multiCityLegs.map((leg, idx) => {
                        const isLegActive = activeLegIndex === idx;
                        const flightChosen = selectedLegFlights[idx];
                        return (
                          <div
                            key={idx}
                            onClick={() => setActiveLegIndex(idx)}
                            className={`p-3 rounded-xl border cursor-pointer transition-all ${
                              isLegActive
                                ? "border-blue-500 bg-blue-50/60"
                                : "border-slate-200 hover:border-slate-300 bg-slate-50/60"
                            }`}
                          >
                            <div className="flex items-center justify-between mb-1">
                              <span className="text-[10px] font-bold uppercase text-slate-500">Flight #{idx + 1}</span>
                              <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full ${flightChosen ? "text-emerald-700 bg-emerald-50" : "text-amber-700 bg-amber-50"}`}>
                                {flightChosen ? "✓ Selected" : "Pending"}
                              </span>
                            </div>
                            <div className="font-bold text-sm text-slate-900">
                              {leg.from} ➔ {leg.to}
                            </div>
                            <p className="text-[11px] text-slate-500 mt-0.5">
                              {format(new Date(leg.date), "dd MMM, yyyy")}
                            </p>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                <div className={`grid gap-4 ${tripType === "Round Trip" ? "grid-cols-1 xl:grid-cols-2" : "grid-cols-1"}`}>
                  <div className="space-y-3.5">
                    {tripType === "Round Trip" && (
                      <div className="flex items-center justify-between px-1">
                        <h3 className="text-sm font-bold text-slate-900">
                          {getCityName(from)} → {getCityName(to)}
                        </h3>
                        <span className="text-xs text-slate-500">{filteredOutboundFlights.length} flights</span>
                      </div>
                    )}

                    {filteredOutboundFlights.length > 0 ? (
                      filteredOutboundFlights.map((flight, index) => (
                        <FlightCard
                          key={`${flight._id}-${index}`}
                          flight={flight}
                          isSelected={
                            tripType === "Multi City"
                              ? selectedLegFlights[activeLegIndex]?._id === flight._id
                              : selectedOutbound?._id === flight._id
                          }
                          onSelect={() => {
                            if (tripType === "Multi City") {
                              setSelectedLegFlights((prev) => ({
                                ...prev,
                                [activeLegIndex]: flight,
                              }));
                              setSelectedOutbound(flight);
                              if (activeLegIndex < multiCityLegs.length - 1) {
                                toast.success(`Flight #${activeLegIndex + 1} chosen! Now select Flight #${activeLegIndex + 2}`);
                                setActiveLegIndex(activeLegIndex + 1);
                              } else {
                                toast.success(`Flight #${activeLegIndex + 1} chosen! All sectors confirmed.`);
                              }
                            } else {
                              setSelectedOutbound(flight);
                            }
                          }}
                          isRoundTrip={tripType === "Round Trip"}
                          displayPrice={getDisplayPrice(flight.price)}
                          showSeriesBadge={isAdmin}
                          isCheapest={Boolean(cheapestFlight && cheapestFlight._id === flight._id)}
                          cabinClass={cabinClass}
                          onShowDetails={() => setShowFlightDetails(flight)}
                        />
                      ))
                    ) : (
                      <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center">
                        <div className="w-14 h-14 bg-blue-50 rounded-full flex items-center justify-center mx-auto mb-3">
                          <Plane className="text-[#2563eb] w-7 h-7" />
                        </div>
                        <h3 className="text-base font-bold text-slate-900 mb-1">No flights found</h3>
                        <p className="text-xs text-slate-500 max-w-xs mx-auto mb-4">
                          Try adjusting your filters or picking another travel date.
                        </p>
                        <button
                          type="button"
                          onClick={clearAllFilters}
                          className="text-xs font-bold text-[#2563eb] border border-[#2563eb] rounded-full px-5 py-2 hover:bg-blue-50 transition cursor-pointer"
                        >
                          Clear Filters
                        </button>
                      </div>
                    )}
                  </div>

                  {tripType === "Round Trip" && (
                    <div className="space-y-3.5">
                      <div className="flex items-center justify-between px-1">
                        <h3 className="text-sm font-bold text-slate-900">
                          {getCityName(to)} → {getCityName(from)}
                        </h3>
                        <span className="text-xs text-slate-500">{filteredReturnFlights.length} flights</span>
                      </div>
                      {filteredReturnFlights.length > 0 ? (
                        filteredReturnFlights.map((flight) => (
                          <FlightCard
                            key={flight._id}
                            flight={flight}
                            isSelected={selectedReturn?._id === flight._id}
                            onSelect={() => setSelectedReturn(flight)}
                            isRoundTrip={true}
                            displayPrice={getDisplayPrice(flight.price)}
                            showSeriesBadge={isAdmin}
                            cabinClass={cabinClass}
                            onShowDetails={() => setShowFlightDetails(flight)}
                          />
                        ))
                      ) : (
                        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center">
                          <Plane className="text-blue-300 w-9 h-9 mx-auto mb-2" />
                          <h3 className="text-sm font-bold text-slate-900">No return flights found</h3>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      </main>

      {/* Fixed Bottom Fare Summary Bar */}
      {hasSelectedFlight && !loading
        ? createPortal(
            <div className="fixed bottom-3 sm:bottom-4 inset-x-3 sm:inset-x-6 z-40 mx-auto max-w-[1200px] animate-in slide-in-from-bottom-6 fade-in duration-300">
              <div className="rounded-2xl bg-[#08142c]/95 backdrop-blur-md text-white border border-white/10 shadow-2xl px-4 py-3 sm:px-5 sm:py-3.5 flex items-center justify-between gap-3">
                <div
                  className="flex items-center gap-3 min-w-0 cursor-pointer"
                  onClick={() => setShowFareSummaryModal(true)}
                >
                  <div className="hidden sm:flex w-9 h-9 rounded-xl bg-white/10 border border-white/15 items-center justify-center text-xs font-bold text-white shrink-0">
                    {(selectedOutbound?.airline || "FL").slice(0, 2).toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <p className="text-[11px] font-medium text-slate-300 truncate">
                      {selectedOutbound?.flightNumber ? `${selectedOutbound.flightNumber.toUpperCase()} • ` : ""}
                      {from} → {to}
                    </p>
                    <div className="flex items-center gap-2 mt-0.5">
                      <span className="text-lg sm:text-xl font-extrabold text-white tabular-nums leading-none">
                        ₹{totalSelectedFare.toLocaleString("en-IN")}
                      </span>
                      <span className="bg-white/10 text-slate-200 text-[10px] font-semibold px-2 py-0.5 rounded-md">
                        {totalPax} Pax
                      </span>
                      <span className="hidden sm:inline text-[11px] text-emerald-400 font-medium">
                        Incl. taxes
                      </span>
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    if (!user) {
                      toast.error("Please login or signup first to book flights.", {
                        id: "login-required-toast",
                      });
                      setIsLoginModalOpen(true);
                    } else if (tripType === "Multi City") {
                      const unselectedIdx = multiCityLegs.findIndex((_, idx) => !selectedLegFlights[idx]);
                      if (unselectedIdx !== -1) {
                        setActiveLegIndex(unselectedIdx);
                        toast(`Please select a flight for Sector #${unselectedIdx + 1}`);
                        return;
                      }
                      setShowFareSummaryModal(true);
                    } else {
                      setShowFareSummaryModal(true);
                    }
                  }}
                  className="bg-[#2563eb] hover:bg-[#3b82f6] active:scale-[0.98] text-white text-sm font-bold px-5 py-2.5 rounded-xl shadow-lg flex items-center gap-1.5 shrink-0 transition cursor-pointer"
                >
                  <span>Book Ticket</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>,
            document.body,
          )
        : null}

              {/* Fare Summary & Booking Confirmation Modal */}
              {showFareSummaryModal && (selectedOutbound || selectedReturn) && (
                <div
                  className="fixed inset-0 bg-[#030712]/70 backdrop-blur-sm z-[120] flex items-center justify-center p-4"
                  onClick={() => setShowFareSummaryModal(false)}
                >
                  <div
                    className="bg-white rounded-2xl w-full max-w-md overflow-hidden shadow-2xl relative animate-in fade-in zoom-in-95 duration-200 border border-slate-200"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div className="px-5 py-4 bg-[#08142c] text-white flex justify-between items-center">
                      <div className="flex items-center gap-2.5">
                        <span className="w-6 h-6 rounded-full bg-emerald-500/20 border border-emerald-400/40 text-emerald-400 flex items-center justify-center">
                          <Check className="w-3.5 h-3.5" />
                        </span>
                        <h3 className="font-bold text-base">
                          Ready to Book
                        </h3>
                      </div>
                      <button
                        type="button"
                        onClick={() => setShowFareSummaryModal(false)}
                        aria-label="Close modal"
                        className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-white/80 hover:text-white flex items-center justify-center transition cursor-pointer"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="p-5 space-y-4">
                      {selectedOutbound && (
                        <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
                          <div className="min-w-0">
                            <p className="text-sm font-bold text-[#08142c] truncate">
                              {formatAirlineName(selectedOutbound.airline)}
                              {selectedOutbound.flightNumber ? ` • ${selectedOutbound.flightNumber.toUpperCase()}` : ""}
                            </p>
                            <p className="text-xs text-slate-500 mt-0.5">
                              {from} → {to} • {formatDate(date)}
                            </p>
                          </div>
                          <span className="text-[10px] font-bold uppercase tracking-wider bg-blue-50 text-[#2563eb] border border-blue-200/70 px-2.5 py-1 rounded-full shrink-0">
                            {formattedCabinShort}
                          </span>
                        </div>
                      )}

                      <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-4 space-y-2.5 text-sm">
                        <div className="flex justify-between items-center">
                          <span className="text-slate-600 font-medium">Passengers</span>
                          <span className="font-bold text-[#08142c]">
                            {adults} Adult{adults > 1 ? "s" : ""}
                            {children > 0 ? `, ${children} Child` : ""}
                            {infants > 0 ? `, ${infants} Infant` : ""} ({formattedCabinShort})
                          </span>
                        </div>
                        <div className="flex justify-between items-center pt-2 border-t border-slate-200/70">
                          <span className="font-bold text-[#08142c]">
                            Total Fare (incl. taxes)
                          </span>
                          <span className="text-xl font-extrabold text-[#2563eb] tabular-nums">
                            ₹{totalSelectedFare.toLocaleString("en-IN")}
                          </span>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          setShowFareSummaryModal(false);
                          if (!user) {
                            toast.error("Please login or signup first to book flights.", {
                              id: "login-required-toast",
                            });
                            setIsLoginModalOpen(true);
                            return;
                          }
                          if (tripType === "Multi City") {
                            const unselectedIdx = multiCityLegs.findIndex((_, idx) => !selectedLegFlights[idx]);
                            if (unselectedIdx !== -1) {
                              setActiveLegIndex(unselectedIdx);
                              toast(`Please select a flight for Sector #${unselectedIdx + 1}`);
                              return;
                            }
                            const legsArray = multiCityLegs.map((_, idx) => selectedLegFlights[idx]);
                            navigate("/flights/booking", {
                              state: {
                                selectedOutbound: legsArray[0],
                                selectedReturn: legsArray[1] || null,
                                selectedLegs: legsArray,
                                tripType: "Multi City",
                                adults,
                                children,
                                infants,
                              },
                            });
                          } else {
                            navigate("/flights/booking", {
                              state: {
                                selectedOutbound,
                                selectedReturn,
                                tripType,
                                adults,
                                children,
                                infants,
                              },
                            });
                          }
                        }}
                        className="w-full py-3 rounded-xl bg-[#2563eb] hover:bg-[#1d4ed8] text-white text-sm font-bold shadow-md flex items-center justify-center gap-2 transition cursor-pointer"
                      >
                        <span>Confirm & Proceed to Traveller Details</span>
                        <ArrowRight className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              )}

      {/* Filters Drawer (Mobile & Desktop) */}
      {isMobileFiltersOpen &&
        createPortal(
          <div
            className="fixed inset-0 z-[120] bg-slate-900/60 backdrop-blur-xs flex items-end sm:items-center justify-center"
            onClick={() => setIsMobileFiltersOpen(false)}
          >
            <div
              className="bg-white w-full sm:max-w-md rounded-t-2xl sm:rounded-2xl max-h-[85vh] overflow-y-auto p-5 shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between pb-3 mb-4 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <SlidersHorizontal size={16} className="text-blue-600" />
                  <h3 className="font-black text-slate-900 text-base">
                    Filter Flights
                  </h3>
                </div>
                <div className="flex items-center gap-3">
                  {activeSidebarFilterCount > 0 && (
                    <button
                      type="button"
                      onClick={clearAllFilters}
                      className="text-xs font-bold text-blue-600"
                    >
                      Reset All
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setIsMobileFiltersOpen(false)}
                    className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-600 font-bold"
                  >
                    ✕
                  </button>
                </div>
              </div>

              <div className="space-y-5">
                <div>
                  <p className="text-[11px] font-black text-slate-500 uppercase tracking-wider mb-2">
                    Stops
                  </p>
                  <label className="flex items-center justify-between p-3 rounded-xl border border-slate-200 cursor-pointer">
                    <div className="flex items-center gap-2.5">
                      <input
                        type="checkbox"
                        checked={nonStopFilter}
                        onChange={(e) => setNonStopFilter(e.target.checked)}
                        className="w-4 h-4 accent-blue-600"
                      />
                      <span className="text-sm font-bold text-slate-800">
                        Non-Stop Only
                      </span>
                    </div>
                  </label>
                </div>

                {isAdmin && (
                  <div>
                    <p className="text-[11px] font-black text-slate-500 uppercase tracking-wider mb-2">
                      Fare Type
                    </p>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setFareTypeFilter("ALL")}
                        className={`py-2.5 rounded-xl text-xs font-bold border ${fareTypeFilter === "ALL" ? "bg-blue-600 text-white border-blue-600" : "bg-slate-50 text-slate-700 border-slate-200"}`}
                      >
                        All Fares
                      </button>
                      <button
                        type="button"
                        onClick={() => setFareTypeFilter("SERIES")}
                        className={`py-2.5 rounded-xl text-xs font-bold border ${fareTypeFilter === "SERIES" ? "bg-amber-500 text-white border-amber-500" : "bg-amber-50 text-amber-800 border-amber-200"}`}
                      >
                        Series Fare
                      </button>
                    </div>
                  </div>
                )}

                <div>
                  <p className="text-[11px] font-black text-slate-500 uppercase tracking-wider mb-2">
                    Departure Time
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    {[
                      { id: "EARLY", label: "00 - 06", sub: "Early" },
                      { id: "MORNING", label: "06 - 12", sub: "Morning" },
                      { id: "AFTERNOON", label: "12 - 18", sub: "Afternoon" },
                      { id: "EVENING", label: "18 - 24", sub: "Evening" },
                    ].map((slot) => (
                      <button
                        key={slot.id}
                        type="button"
                        onClick={() =>
                          setDepTimeSlot(
                            depTimeSlot === slot.id ? "ALL" : (slot.id as any),
                          )
                        }
                        className={`p-2.5 rounded-xl border text-left ${depTimeSlot === slot.id ? "bg-blue-50 border-blue-600 text-blue-700" : "bg-white border-slate-200 text-slate-700"}`}
                      >
                        <div className="text-xs font-black">{slot.label}</div>
                        <div className="text-[11px] text-slate-500">
                          {slot.sub}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>

                {airlineFilterOptions.length > 0 && (
                  <div>
                    <p className="text-[11px] font-black text-slate-500 uppercase tracking-wider mb-2">
                      Airlines
                    </p>
                    <div className="space-y-2">
                      {airlineFilterOptions.map((item) => {
                        const isChecked = selectedAirlines.includes(item.name);
                        return (
                          <label
                            key={item.name}
                            className="flex items-center justify-between p-2.5 rounded-xl border border-slate-200 cursor-pointer"
                          >
                            <div className="flex items-center gap-2.5">
                              <input
                                type="checkbox"
                                checked={isChecked}
                                onChange={() =>
                                  setSelectedAirlines((prev) =>
                                    prev.includes(item.name)
                                      ? prev.filter((a) => a !== item.name)
                                      : [...prev, item.name],
                                  )
                                }
                                className="w-4 h-4 accent-blue-600"
                              />
                              <span className="text-xs font-bold text-slate-800">
                                {item.name}
                              </span>
                            </div>
                            <span className="text-xs font-black text-slate-600">
                              {item.minPrice > 0
                                ? `₹${item.minPrice.toLocaleString("en-IN")}`
                                : "--"}
                            </span>
                          </label>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={() => setIsMobileFiltersOpen(false)}
                className="mt-6 w-full py-3 rounded-xl bg-blue-600 text-white font-black text-sm shadow-md"
              >
                Show {filteredOutboundFlights.length} Flights
              </button>
            </div>
          </div>,
          document.body,
        )}

      {/* Flight Details Modal */}
      {showFlightDetails && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm"
          onClick={() => setShowFlightDetails(null)}
        >
          <div
            className="bg-white rounded-xl shadow-2xl w-[620px] max-w-[95vw] overflow-hidden transform transition-all scale-100"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-5 bg-gradient-to-r from-blue-900 to-blue-800 text-white flex justify-between items-center">
              <h2 className="text-xl font-black tracking-wide">
                Flight Details
              </h2>
              <button
                onClick={() => setShowFlightDetails(null)}
                className="text-blue-200 hover:text-white transition cursor-pointer flex items-center justify-center w-8 h-8 rounded-full hover:bg-white/10"
              >
                <span className="text-2xl leading-none">&times;</span>
              </button>
            </div>

            <div className="p-6 md:p-8 max-h-[75vh] overflow-y-auto">
              <div className="flex items-center gap-4 border-b border-gray-100 pb-5 mb-6">
                <div className="w-24 h-12 rounded-xl bg-white border border-slate-200/90 shadow-xs flex items-center justify-center px-2 py-1 overflow-hidden shrink-0">
                  <img
                    src={resolveCrispAirlineLogo(showFlightDetails.airlineLogo)}
                    alt=""
                    className="max-w-full max-h-full object-contain"
                  />
                </div>
                <div>
                  <p className="font-black text-gray-900 text-xl capitalize">
                    {formatAirlineName(showFlightDetails.airline)}
                  </p>
                  <p className="text-sm font-medium text-gray-500">
                    {showFlightDetails.flightNumber} •{" "}
                    {(showFlightDetails as any).cabinClass ||
                      cabinClass.split("/")[0]}
                  </p>
                </div>
              </div>

              {showFlightDetails.segments &&
              showFlightDetails.segments.length > 1 ? (
                <div className="space-y-4">
                  {showFlightDetails.segments.map((seg, sIdx) => {
                    const segDep = parseDate(seg.departureTime);
                    const segArr = parseDate(seg.arrivalTime);
                    return (
                      <React.Fragment key={sIdx}>
                        {sIdx > 0 && (
                          <div className="flex justify-center py-2">
                            <div className="bg-amber-50 text-amber-700 px-3.5 py-1 rounded-full text-[10px] font-bold border border-amber-200 shadow-xs">
                              Change Plane at{" "}
                              {
                                showFlightDetails.segments![sIdx - 1]
                                  .destination
                              }
                            </div>
                          </div>
                        )}
                        <div className="border border-gray-200 rounded-xl p-4 bg-gray-50/60">
                          <div className="flex items-center justify-between text-xs font-bold text-gray-600 mb-3 pb-2 border-b border-gray-200">
                            <span>
                              Leg {sIdx + 1}: {seg.airline} {seg.flightNo}
                            </span>
                            <span>{formatDate(segDep)}</span>
                          </div>
                          <div className="flex justify-between items-center">
                            <div className="text-center w-1/3">
                              <p className="text-2xl font-black text-gray-900">
                                {formatTime(segDep)}
                              </p>
                              <p className="text-sm font-bold mt-1 text-gray-800">
                                {seg.origin}
                              </p>
                              {seg.departureTerminal ? (
                                <p className="text-[10px] bg-white border border-gray-300 px-2 py-0.5 rounded inline-block mt-1.5 text-gray-700 font-bold">
                                  {seg.departureTerminal
                                    .toUpperCase()
                                    .startsWith("T") ||
                                  seg.departureTerminal
                                    .toLowerCase()
                                    .startsWith("terminal")
                                    ? seg.departureTerminal.toUpperCase()
                                    : `Terminal ${seg.departureTerminal}`}
                                </p>
                              ) : null}
                            </div>
                            <div className="flex flex-col items-center px-2 w-1/3">
                              <div className="w-full h-[2px] bg-gray-300 relative flex items-center justify-center">
                                <div className="w-2 h-2 rounded-full bg-blue-500"></div>
                              </div>
                            </div>
                            <div className="text-center w-1/3">
                              <p className="text-2xl font-black text-gray-900">
                                {formatTime(segArr)}
                              </p>
                              <p className="text-sm font-bold mt-1 text-gray-800">
                                {seg.destination}
                              </p>
                              {seg.arrivalTerminal ? (
                                <p className="text-[10px] bg-white border border-gray-300 px-2 py-0.5 rounded inline-block mt-1.5 text-gray-700 font-bold">
                                  {seg.arrivalTerminal
                                    .toUpperCase()
                                    .startsWith("T") ||
                                  seg.arrivalTerminal
                                    .toLowerCase()
                                    .startsWith("terminal")
                                    ? seg.arrivalTerminal.toUpperCase()
                                    : `Terminal ${seg.arrivalTerminal}`}
                                </p>
                              ) : null}
                            </div>
                          </div>
                        </div>
                      </React.Fragment>
                    );
                  })}
                </div>
              ) : (
                <div className="flex justify-between items-center">
                  <div className="text-center w-1/3">
                    <p className="text-3xl font-black text-gray-900">
                      {new Date(
                        showFlightDetails.departureTime,
                      ).toLocaleTimeString("en-US", {
                        hour: "2-digit",
                        minute: "2-digit",
                        hour12: false,
                      })}
                    </p>
                    <p className="text-base font-bold mt-2 text-gray-800">
                      {showFlightDetails.departureCity || "City"}
                    </p>
                    <p className="text-xs text-gray-500 mt-0.5">
                      {new Date(
                        showFlightDetails.departureTime,
                      ).toLocaleDateString("en-GB", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })}
                    </p>
                    {showFlightDetails.departureTerminal ? (
                      <p className="text-[10px] bg-gray-100 px-2 py-1 rounded inline-block mt-2 text-gray-700 font-bold border border-gray-200">
                        {showFlightDetails.departureTerminal
                          .toUpperCase()
                          .startsWith("T") ||
                        showFlightDetails.departureTerminal
                          .toLowerCase()
                          .startsWith("terminal")
                          ? showFlightDetails.departureTerminal.toUpperCase()
                          : `Terminal ${showFlightDetails.departureTerminal}`}
                      </p>
                    ) : null}
                  </div>

                  <div className="flex flex-col items-center px-4 w-1/3">
                    <p className="text-xs font-bold text-gray-500 mb-2">
                      {Math.floor(showFlightDetails.durationMinutes / 60)}h{" "}
                      {showFlightDetails.durationMinutes % 60}m
                    </p>
                    <div className="w-full h-[2px] bg-gray-200 relative flex items-center justify-center">
                      <div className="w-2 h-2 rounded-full bg-blue-500"></div>
                    </div>
                    <p className="text-[10px] font-bold text-gray-400 mt-2">
                      {showFlightDetails.stops === 0
                        ? "NON STOP"
                        : `${showFlightDetails.stops} STOP`}
                    </p>
                  </div>

                  <div className="text-center w-1/3">
                    <div className="flex items-center justify-center gap-2">
                      <p className="text-3xl font-black text-gray-900">
                        {new Date(
                          showFlightDetails.arrivalTime,
                        ).toLocaleTimeString("en-US", {
                          hour: "2-digit",
                          minute: "2-digit",
                          hour12: false,
                        })}
                      </p>
                      {((showFlightDetails as any).dayChange > 0 ||
                        new Date(showFlightDetails.arrivalTime) <
                          new Date(showFlightDetails.departureTime)) && (
                        <span className="text-[11px] font-black text-rose-600 bg-rose-50 border border-rose-200 px-2 py-0.5 rounded-full">
                          +{(showFlightDetails as any).dayChange || 1} Day
                        </span>
                      )}
                    </div>
                    <p className="text-base font-bold mt-2 text-gray-800">
                      {showFlightDetails.arrivalCity || "City"}
                    </p>
                    <p className="text-xs text-gray-500 mt-0.5">
                      {new Date(
                        showFlightDetails.arrivalTime,
                      ).toLocaleDateString("en-GB", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })}
                    </p>
                    {showFlightDetails.arrivalTerminal ? (
                      <p className="text-[10px] bg-gray-100 px-2 py-1 rounded inline-block mt-2 text-gray-700 font-bold border border-gray-200">
                        {showFlightDetails.arrivalTerminal
                          .toUpperCase()
                          .startsWith("T") ||
                        showFlightDetails.arrivalTerminal
                          .toLowerCase()
                          .startsWith("terminal")
                          ? showFlightDetails.arrivalTerminal.toUpperCase()
                          : `Terminal ${showFlightDetails.arrivalTerminal}`}
                      </p>
                    ) : null}
                  </div>
                </div>
              )}
            </div>

            <div className="bg-gray-50 p-4 border-t border-gray-100 text-center text-xs text-gray-500">
              Baggage: {(showFlightDetails as any).checkinBaggage || "Included"}{" "}
              Check-in, {(showFlightDetails as any).cabinBaggage || "Included"}{" "}
              Cabin
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

const parseDate = (val: any) => {
  if (!val) return new Date();
  const d = new Date(val);
  return isNaN(d.getTime()) ? new Date() : d;
};

const formatTime = (d: any) => {
  const dt = parseDate(d);
  return dt.toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
};

const formatDate = (d: any) => {
  const dt = parseDate(d);
  return dt.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
};

// Subcomponent for Flight Card
function FlightCard({
  flight,
  isSelected,
  onSelect,
  isRoundTrip,
  displayPrice,
  showSeriesBadge = false,
  isCheapest = false,
  cabinClass = "Economy",
  onShowDetails,
}: {
  flight: Flight;
  isSelected?: boolean;
  onSelect?: () => void;
  isRoundTrip?: boolean;
  displayPrice?: number;
  showSeriesBadge?: boolean;
  isCheapest?: boolean;
  cabinClass?: string;
  onShowDetails?: () => void;
}) {
  const [logoFailed, setLogoFailed] = useState(false);
  const [isDetailsOpen, setIsDetailsOpen] = useState(false);

  const parseDate = (val: any) => {
    if (!val) return new Date();
    if (
      typeof val === "string" &&
      /^\d{2}:\d{2}/.test(val) &&
      !val.includes("T")
    ) {
      const base = flight.departureTime
        ? new Date(flight.departureTime)
        : new Date();
      const [hh, mm] = val.split(":").map(Number);
      const d = new Date(base);
      d.setHours(hh || 0, mm || 0, 0, 0);
      return d;
    }
    const d = new Date(val);
    return isNaN(d.getTime()) ? new Date() : d;
  };

  const depTime = parseDate(flight.departureTime);
  const arrTime = parseDate(flight.arrivalTime);

  const formatTime = (d: any) => {
    const dt = parseDate(d);
    return dt.toLocaleTimeString("en-US", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    });
  };
  const formatDate = (d: any) => {
    const dt = parseDate(d);
    return dt.toLocaleDateString("en-GB", {
      weekday: "short",
      day: "numeric",
      month: "short",
    });
  };
  const formatDuration = (mins: number) => {
    const m = Number(mins) || 120;
    return `${Math.floor(m / 60)}h ${m % 60}m`;
  };

  const finalPrice =
    Number(displayPrice) > 0 ? Number(displayPrice) : Number(flight.price) || 0;
  const originalPrice = Number(flight.price) || 0;

  const calculateLayover = (arrTime: string, depTime: string) => {
    const arr = parseDate(arrTime).getTime();
    const dep = parseDate(depTime).getTime();
    let diff = dep - arr;
    if (diff < 0) {
      diff += 24 * 60 * 60 * 1000;
    }
    const mins = Math.floor(diff / (1000 * 60));
    if (isNaN(mins)) return "0h 0m";
    return `${Math.floor(mins / 60)}h ${mins % 60}m`;
  };

  const getDuration = (arrTime: string, depTime: string) => {
    const arr = parseDate(arrTime).getTime();
    const dep = parseDate(depTime).getTime();
    let diff = arr - dep;
    if (diff < 0) {
      diff += 24 * 60 * 60 * 1000;
    }
    const mins = Math.floor(diff / (1000 * 60));
    return mins > 0 ? `${Math.floor(mins / 60)}h ${mins % 60}m` : "--";
  };

  const seatsLeft = (flight as any).seatsLeft ?? (flight as any).availableSeats ?? null;
  const numericSeats = seatsLeft !== null ? Number(seatsLeft) : null;
  const isLowSeats = numericSeats !== null && numericSeats > 0 && numericSeats <= 9;
  const cabinBag = (flight as any).cabinBaggage || (flight as any).baggage?.cabin || null;
  const checkInBag = (flight as any).checkInBaggage || (flight as any).baggage?.checkIn || null;
  const baggageSummary = [cabinBag && `${cabinBag} cabin`, checkInBag && `${checkInBag} check-in`]
    .filter(Boolean)
    .join(" • ");
  const refundableLabel =
    typeof (flight as any).refundable === "boolean"
      ? (flight as any).refundable
        ? "Refundable"
        : "Non-refundable"
      : (flight as any).cancellationPolicy || null;
  const baseFare = (flight as any).baseFare ?? null;
  const taxesFare = (flight as any).taxes ?? null;
  const formattedCabin = (cabinClass || "Economy").split("/")[0].trim();

  return (
    <div
      onClick={onSelect}
      className={`bg-white rounded-2xl relative overflow-visible transition-all cursor-pointer ${
        isSelected
          ? "border border-[#2563eb] ring-2 ring-[#2563eb]/15 shadow-[0_10px_28px_rgba(37,99,235,0.10)]"
          : "border border-slate-200 shadow-[0_2px_10px_rgba(15,23,42,0.03)] hover:border-blue-300"
      }`}
    >
      <div className="md:flex md:items-stretch">
        {/* Left Main Ticket Section */}
        <div className="flex-1 min-w-0 p-4 sm:p-5">
          {/* Top Metadata Row */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              {flight.airlineLogo && !logoFailed ? (
                <img
                  src={resolveCrispAirlineLogo(flight.airlineLogo)}
                  alt={flight.airline}
                  onError={() => setLogoFailed(true)}
                  className="w-7 h-7 object-contain shrink-0"
                />
              ) : (
                <div className="w-7 h-7 rounded-lg bg-[#EFF6FF] text-[#2563eb] text-[11px] font-bold flex items-center justify-center shrink-0">
                  {(formatAirlineName(flight.airline) || "FL").slice(0, 2).toUpperCase()}
                </div>
              )}
              <div className="flex items-center gap-2 min-w-0 flex-wrap">
                <p className="text-sm font-bold text-[#08142c] truncate capitalize">
                  {formatAirlineName(flight.airline)}
                </p>
                {flight.flightNumber && (
                  <span className="bg-slate-100 text-slate-600 text-[11px] font-semibold px-2 py-0.5 rounded-md uppercase shrink-0">
                    {flight.flightNumber.toUpperCase()}
                  </span>
                )}
                {isCheapest ? (
                  <span className="bg-[#ECFDF5] text-[#059669] text-[10px] font-bold uppercase tracking-wide px-2 py-0.5 rounded-full shrink-0">
                    Best Value
                  </span>
                ) : showSeriesBadge && flight.isSeriesFare ? (
                  <span
                    className="bg-amber-50 text-amber-700 text-[10px] font-bold uppercase tracking-wide px-2 py-0.5 rounded-full shrink-0"
                    title="Fixed Departure (FD) Series Fare - Direct Guaranteed Inventory"
                  >
                    Series Fare
                  </span>
                ) : null}
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <span className="text-xs text-slate-500 font-medium">
                {formattedCabin}
              </span>
              {numericSeats !== null && numericSeats > 0 && (
                <span
                  className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${
                    isLowSeats
                      ? "bg-[#FFFBEB] text-[#D97706] border border-amber-200/70"
                      : "bg-slate-100 text-slate-600"
                  }`}
                >
                  {numericSeats} seats left
                </span>
              )}
            </div>
          </div>

          {/* Compact Flight Timeline Row */}
          {flight.segments && flight.segments.length > 1 ? (
            <div className="mt-4 space-y-3">
              {flight.segments.map((segment, idx) => {
                const segDep = parseDate(segment.departureTime);
                const segArr = parseDate(segment.arrivalTime);
                return (
                  <React.Fragment key={idx}>
                    {idx > 0 && (
                      <div className="flex justify-center">
                        <span className="bg-[#FFFBEB] text-[#D97706] px-2.5 py-0.5 rounded-full text-[10px] font-semibold border border-amber-200/70">
                          Layover at {segment.origin}:{" "}
                          {calculateLayover(
                            flight.segments![idx - 1].arrivalTime,
                            segment.departureTime,
                          )}
                        </span>
                      </div>
                    )}
                    <div className="flex items-center justify-between gap-2 sm:gap-4">
                      <div className="text-left shrink-0">
                        <p className="text-xl sm:text-2xl font-extrabold text-[#08142c] tracking-tight tabular-nums leading-none">
                          {formatTime(segDep)}
                        </p>
                        <div className="flex items-center gap-1.5 mt-1">
                          <span className="text-xs font-semibold text-slate-700">
                            {segment.origin}
                          </span>
                          {segment.departureTerminal && (
                            <span className="bg-slate-100 text-slate-500 text-[10px] font-bold px-1.5 py-0.5 rounded">
                              {segment.departureTerminal.toUpperCase().startsWith("T")
                                ? segment.departureTerminal.toUpperCase()
                                : `T${segment.departureTerminal}`}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex flex-col items-center min-w-[88px] max-w-[180px] flex-1 mx-2 sm:mx-5">
                        <span className="text-[11px] font-semibold text-slate-500 tabular-nums mb-1">
                          {getDuration(segment.arrivalTime, segment.departureTime)}
                        </span>
                        <div className="w-full relative flex items-center">
                          <span className="w-1.5 h-1.5 rounded-full bg-[#2563eb] shrink-0" />
                          <div className="flex-1 border-t border-dashed border-slate-300" />
                          <Plane className="w-3.5 h-3.5 text-[#2563eb] bg-white px-0.5 shrink-0" />
                          <div className="flex-1 border-t border-dashed border-slate-300" />
                          <span className="w-1.5 h-1.5 rounded-full bg-[#2563eb] shrink-0" />
                        </div>
                        {idx === flight.segments!.length - 1 && (
                          <span className="text-[11px] font-semibold text-[#D97706] mt-1">
                            {flight.segments!.length - 1} Stop{flight.segments!.length > 2 ? "s" : ""}
                          </span>
                        )}
                      </div>

                      <div className="text-right shrink-0">
                        <div className="flex items-center justify-end gap-1">
                          <p className="text-xl sm:text-2xl font-extrabold text-[#08142c] tracking-tight tabular-nums leading-none">
                            {formatTime(segArr)}
                          </p>
                          {((segment as any).dayChange > 0 || segArr < segDep) && (
                            <span className="text-[10px] font-bold text-rose-600 bg-rose-50 px-1 py-0.5 rounded">
                              +{(segment as any).dayChange || 1}
                            </span>
                          )}
                        </div>
                        <div className="flex items-center justify-end gap-1.5 mt-1">
                          <span className="text-xs font-semibold text-slate-700">
                            {segment.destination}
                          </span>
                          {segment.arrivalTerminal && (
                            <span className="bg-slate-100 text-slate-500 text-[10px] font-bold px-1.5 py-0.5 rounded">
                              {segment.arrivalTerminal.toUpperCase().startsWith("T")
                                ? segment.arrivalTerminal.toUpperCase()
                                : `T${segment.arrivalTerminal}`}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  </React.Fragment>
                );
              })}
            </div>
          ) : (
            <div className="mt-4 flex items-center justify-between gap-2 sm:gap-4">
              {/* Departure */}
              <div className="text-left shrink-0">
                <p className="text-xl sm:text-2xl font-extrabold text-[#08142c] tracking-tight tabular-nums leading-none">
                  {formatTime(depTime)}
                </p>
                <div className="flex items-center gap-1.5 mt-1">
                  <span className="text-xs font-semibold text-slate-700">
                    {flight.departureAirportCode || flight.departureCity}
                  </span>
                  {flight.departureTerminal && (
                    <span className="bg-slate-100 text-slate-500 text-[10px] font-bold px-1.5 py-0.5 rounded">
                      {flight.departureTerminal.toUpperCase().startsWith("T")
                        ? flight.departureTerminal.toUpperCase()
                        : `T${flight.departureTerminal}`}
                    </span>
                  )}
                </div>
              </div>

              {/* Duration & Route Line */}
              <div className="flex flex-col items-center min-w-[88px] max-w-[180px] flex-1 mx-2 sm:mx-5">
                <span className="text-[11px] font-semibold text-slate-500 tabular-nums mb-1">
                  {formatDuration(flight.durationMinutes)}
                </span>
                <div className="w-full relative flex items-center">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#2563eb] shrink-0" />
                  <div className="flex-1 border-t border-dashed border-slate-300" />
                  <Plane className="w-3.5 h-3.5 text-[#2563eb] bg-white px-0.5 shrink-0" />
                  <div className="flex-1 border-t border-dashed border-slate-300" />
                  <span className="w-1.5 h-1.5 rounded-full bg-[#2563eb] shrink-0" />
                </div>
                <span
                  className={`text-[11px] font-semibold mt-1 ${
                    flight.stops === 0 ? "text-[#059669]" : "text-[#D97706]"
                  }`}
                >
                  {flight.stops === 0 ? "Non-stop" : `${flight.stops} Stop${flight.stops > 1 ? "s" : ""}`}
                </span>
              </div>

              {/* Arrival */}
              <div className="text-right shrink-0">
                <div className="flex items-center justify-end gap-1">
                  <p className="text-xl sm:text-2xl font-extrabold text-[#08142c] tracking-tight tabular-nums leading-none">
                    {formatTime(arrTime)}
                  </p>
                  {((flight as any).dayChange > 0 || arrTime < depTime) && (
                    <span className="text-[10px] font-bold text-rose-600 bg-rose-50 px-1 py-0.5 rounded">
                      +{(flight as any).dayChange || 1}
                    </span>
                  )}
                </div>
                <div className="flex items-center justify-end gap-1.5 mt-1">
                  <span className="text-xs font-semibold text-slate-700">
                    {flight.arrivalAirportCode || flight.arrivalCity}
                  </span>
                  {flight.arrivalTerminal && (
                    <span className="bg-slate-100 text-slate-500 text-[10px] font-bold px-1.5 py-0.5 rounded">
                      {flight.arrivalTerminal.toUpperCase().startsWith("T")
                        ? flight.arrivalTerminal.toUpperCase()
                        : `T${flight.arrivalTerminal}`}
                    </span>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Desktop Vertical Perforated Divider */}
        <div className="hidden md:flex flex-col items-center justify-between relative w-0 border-l border-dashed border-slate-200 my-2.5">
          <span className="w-3.5 h-3.5 rounded-full bg-[#f4f7fb] -mt-[19px] -ml-[7px] border-b border-slate-200" />
          <span className="w-3.5 h-3.5 rounded-full bg-[#f4f7fb] -mb-[19px] -ml-[7px] border-t border-slate-200" />
        </div>

        {/* Mobile Horizontal Perforated Divider */}
        <div className="md:hidden relative my-1 flex items-center">
          <div
            className={`w-4 h-4 rounded-full bg-[#f4f7fb] -ml-[9px] shrink-0 border-r ${
              isSelected ? "border-[#2563eb]" : "border-slate-200"
            }`}
          />
          <div className="flex-1 border-t border-dashed border-slate-200" />
          <div
            className={`w-4 h-4 rounded-full bg-[#f4f7fb] -mr-[9px] shrink-0 border-l ${
              isSelected ? "border-[#2563eb]" : "border-slate-200"
            }`}
          />
        </div>

        {/* Right Price & Select Stub */}
        <div className="md:w-[195px] lg:w-[215px] shrink-0 px-4 pb-3.5 pt-2 md:p-5 flex md:flex-col items-center md:items-end justify-between md:justify-center gap-3">
          {Boolean(flight.isRoundTripComboReturn) ? (
            <span className="font-bold text-xs text-[#059669] bg-[#ECFDF5] px-2.5 py-1 rounded-full">
              Included
            </span>
          ) : (
            <div className="text-left md:text-right">
              <p className="text-xl sm:text-2xl font-extrabold text-[#08142c] tabular-nums leading-none">
                ₹{finalPrice > 0 ? finalPrice.toLocaleString("en-IN") : "--"}
              </p>
              {originalPrice > 0 && finalPrice !== originalPrice && (
                <p className="text-[11px] text-rose-500 line-through tabular-nums mt-0.5">
                  ₹{originalPrice.toLocaleString("en-IN")}
                </p>
              )}
              <p className="text-[11px] text-slate-400 mt-1">
                per adult • incl. taxes
              </p>
            </div>
          )}

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              if (onSelect) onSelect();
            }}
            className={
              isSelected
                ? "bg-[#2563eb] text-white text-xs font-bold px-4 py-2 rounded-xl flex items-center gap-1.5 shadow-sm cursor-pointer"
                : "bg-white border border-slate-300 hover:border-[#2563eb] hover:bg-blue-50 text-[#08142c] hover:text-[#2563eb] text-xs font-bold px-5 py-2 rounded-xl transition cursor-pointer"
            }
          >
            {isSelected ? (
              <>
                <Check className="w-3.5 h-3.5" />
                <span>Selected</span>
              </>
            ) : (
              <span>Select</span>
            )}
          </button>
        </div>
      </div>

      {/* Card Footer Strip */}
      <div className="border-t border-slate-100 px-4 sm:px-5 py-2.5 bg-slate-50/60 rounded-b-2xl flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-500 min-w-0">
          {baggageSummary && (
            <span className="inline-flex items-center gap-1 truncate">
              <Briefcase className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              {baggageSummary}
            </span>
          )}
          {refundableLabel && (
            <span className="inline-flex items-center gap-1 truncate">
              <ShieldCheck className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              {refundableLabel}
            </span>
          )}
        </div>

        <button
          type="button"
          aria-expanded={isDetailsOpen}
          onClick={(e) => {
            e.stopPropagation();
            setIsDetailsOpen((prev) => !prev);
          }}
          className="inline-flex items-center gap-1 text-xs font-semibold text-[#2563eb] hover:text-[#1d4ed8] cursor-pointer ml-auto"
        >
          <span>Fare details</span>
          <ChevronDown
            className={`w-3.5 h-3.5 transition-transform duration-200 ${
              isDetailsOpen ? "rotate-180" : ""
            }`}
          />
        </button>
      </div>

      {/* Expandable Inline Fare Details Drawer */}
      <div
        className={`grid transition-all duration-300 ease-in-out ${
          isDetailsOpen ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
        }`}
      >
        <div className="overflow-hidden">
          <div
            onClick={(e) => e.stopPropagation()}
            className="border-t border-slate-100 bg-slate-50/80 px-4 sm:px-5 py-4 rounded-b-2xl grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs"
          >
            {/* Fare Breakdown */}
            <div className="space-y-1.5">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Fare Breakdown
              </p>
              {baseFare !== null && (
                <div className="flex justify-between text-slate-600">
                  <span>Base Fare</span>
                  <span className="tabular-nums font-medium">
                    ₹{Number(baseFare).toLocaleString("en-IN")}
                  </span>
                </div>
              )}
              {taxesFare !== null && (
                <div className="flex justify-between text-slate-600">
                  <span>Taxes & Fees</span>
                  <span className="tabular-nums font-medium">
                    ₹{Number(taxesFare).toLocaleString("en-IN")}
                  </span>
                </div>
              )}
              <div className="flex justify-between text-[#08142c] font-bold pt-1 border-t border-slate-200/70">
                <span>Total Fare</span>
                <span className="tabular-nums">
                  ₹{finalPrice > 0 ? finalPrice.toLocaleString("en-IN") : "--"}
                </span>
              </div>
            </div>

            {/* Baggage Allowance */}
            <div className="space-y-1.5">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Baggage Allowance
              </p>
              {cabinBag || checkInBag ? (
                <>
                  {cabinBag && (
                    <div className="flex justify-between text-slate-600">
                      <span>Cabin</span>
                      <span className="font-semibold text-slate-800">{cabinBag}</span>
                    </div>
                  )}
                  {checkInBag && (
                    <div className="flex justify-between text-slate-600">
                      <span>Check-in</span>
                      <span className="font-semibold text-slate-800">{checkInBag}</span>
                    </div>
                  )}
                </>
              ) : (
                <p className="text-slate-500">As per airline standard policy</p>
              )}
            </div>

            {/* Policy & Full Modal Link */}
            <div className="space-y-2 flex flex-col justify-between">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                  Policy
                </p>
                <p className="text-slate-600">
                  {refundableLabel || "Standard airline cancellation & reschedule rules apply."}
                </p>
              </div>
              {onShowDetails && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onShowDetails();
                  }}
                  className="text-left text-xs font-semibold text-[#2563eb] hover:underline cursor-pointer"
                >
                  View Full Flight Details →
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
