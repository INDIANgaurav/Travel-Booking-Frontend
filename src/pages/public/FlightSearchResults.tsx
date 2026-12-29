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
  const [sortMode, setSortMode] = useState<"CHEAPEST" | "FASTEST">("CHEAPEST");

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

  const filteredOutboundFlights = useMemo(() => {
    const base = applySidebarFilters(sortedOutboundFlights);
    if (sortMode === "FASTEST") {
      return [...base].sort(
        (a, b) => (Number(a.durationMinutes) || 9999) - (Number(b.durationMinutes) || 9999),
      );
    }
    return base;
  }, [sortedOutboundFlights, selectedAirlines, depTimeSlot, fareTypeFilter, sortMode]);

  const filteredReturnFlights = useMemo(
    () => applySidebarFilters(returnFlights),
    [returnFlights, selectedAirlines, depTimeSlot, fareTypeFilter],
  );

  const activeSidebarFilterCount =
    (nonStopFilter ? 1 : 0) +
    (morningFilter ? 1 : 0) +
    (selectedAirlines.length > 0 ? 1 : 0) +
    (depTimeSlot !== "ALL" ? 1 : 0) +
    (fareTypeFilter !== "ALL" ? 1 : 0);

  const clearAllFilters = () => {
    setNonStopFilter(false);
    setMorningFilter(false);
    setSelectedAirlines([]);
    setDepTimeSlot("ALL");
    setFareTypeFilter("ALL");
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
      className="bg-[#F2F6FB] min-h-screen font-sans pb-32 relative overflow-x-clip"
      onClick={closeAllPickers}
    >
      <LoginModal
        isOpen={isLoginModalOpen}
        onClose={() => setIsLoginModalOpen(false)}
      />

      {/* Unified Midnight-Navy Header & Integrated Fare Strip */}
      <header className="bg-gradient-to-br from-[#060D21] via-[#0B1F4D] to-[#0E2A6E] rounded-b-[28px] relative overflow-visible text-white pt-4 pb-5 shadow-lg z-30">
        {/* Decorative subtle curved flight-path arcs */}
        <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-b-[28px]">
          <svg
            viewBox="0 0 400 200"
            fill="none"
            className="absolute -top-6 right-0 w-72 sm:w-96 h-48 opacity-[0.08]"
            aria-hidden="true"
          >
            <path d="M40 170C130 95 250 55 390 28" stroke="#93C5FD" strokeWidth="1.2" strokeDasharray="4 6" />
            <circle cx="310" cy="40" r="95" stroke="#60A5FA" strokeWidth="0.9" />
            <circle cx="310" cy="40" r="145" stroke="#38BDF8" strokeWidth="0.7" />
          </svg>
        </div>

        {/* Top Bar */}
        <div className="px-4 sm:px-6 flex items-center justify-between gap-3 max-w-5xl mx-auto relative z-10">
          <button
            type="button"
            onClick={() => navigate(-1)}
            aria-label="Go back"
            className="w-9 h-9 rounded-full hover:bg-white/10 text-white flex items-center justify-center shrink-0 transition cursor-pointer"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>

          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5 text-lg sm:text-xl font-bold tracking-tight">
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
              setIsMobileSearchOpen((prev) => !prev);
            }}
            className="px-3 py-1.5 rounded-full bg-white/12 hover:bg-white/20 border border-white/20 text-xs font-semibold text-white flex items-center gap-1.5 shrink-0 transition cursor-pointer"
          >
            <Pencil className="w-3.5 h-3.5" />
            <span>{isMobileSearchOpen ? "Close" : "Modify"}</span>
          </button>
        </div>

        {/* Expandable Modify Search Bar */}
        {isMobileSearchOpen && (
          <div
            className="max-w-5xl mx-auto px-4 sm:px-6 mt-4 relative z-40 animate-in fade-in slide-in-from-top-2 duration-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-white/10 backdrop-blur-md border border-white/15 rounded-2xl p-3 flex flex-col md:flex-row items-stretch md:items-center gap-2">
              <div
                className="flex flex-col bg-white/10 hover:bg-white/15 border border-white/15 rounded-xl px-3 py-1.5 cursor-pointer md:w-32 transition"
                onClick={(e) => {
                  e.stopPropagation();
                  closeAllPickers();
                  setIsTripTypePickerOpen(true);
                }}
              >
                <span className="text-[10px] text-sky-300 font-semibold uppercase tracking-wider">Trip Type</span>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-white">{tripType}</span>
                  <ChevronDown size={14} className="text-sky-200" />
                </div>
              </div>

              <div className="flex items-center gap-1.5 flex-1">
                <div
                  className="flex flex-col bg-white/10 hover:bg-white/15 border border-white/15 rounded-xl px-3 py-1.5 cursor-pointer flex-1 min-w-0 transition"
                  onClick={(e) => {
                    e.stopPropagation();
                    closeAllPickers();
                    setIsFromPickerOpen(true);
                  }}
                >
                  <span className="text-[10px] text-sky-300 font-semibold uppercase tracking-wider">From</span>
                  <span className="text-xs font-bold text-white truncate">{getCityName(from)}</span>
                </div>

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    const temp = from;
                    setFrom(to);
                    setTo(temp);
                  }}
                  aria-label="Swap cities"
                  className="w-8 h-8 rounded-full bg-blue-500 hover:bg-blue-400 border border-blue-300/40 text-white flex items-center justify-center shrink-0 transition cursor-pointer"
                >
                  <span className="text-xs font-bold">⇄</span>
                </button>

                <div
                  className="flex flex-col bg-white/10 hover:bg-white/15 border border-white/15 rounded-xl px-3 py-1.5 cursor-pointer flex-1 min-w-0 transition text-right md:text-left"
                  onClick={(e) => {
                    e.stopPropagation();
                    closeAllPickers();
                    setIsToPickerOpen(true);
                  }}
                >
                  <span className="text-[10px] text-sky-300 font-semibold uppercase tracking-wider">To</span>
                  <span className="text-xs font-bold text-white truncate">{getCityName(to)}</span>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <div
                  className="flex flex-col bg-white/10 hover:bg-white/15 border border-white/15 rounded-xl px-3 py-1.5 cursor-pointer flex-1 md:w-32 transition"
                  onClick={(e) => {
                    e.stopPropagation();
                    closeAllPickers();
                    setActiveDatePicker("depart");
                  }}
                >
                  <span className="text-[10px] text-sky-300 font-semibold uppercase tracking-wider">Depart</span>
                  <span className="text-xs font-bold text-white truncate">{formatDate(date)}</span>
                </div>

                {tripType === "Round Trip" && (
                  <div
                    className="flex flex-col bg-white/10 hover:bg-white/15 border border-white/15 rounded-xl px-3 py-1.5 cursor-pointer flex-1 md:w-32 relative transition"
                    onClick={(e) => {
                      e.stopPropagation();
                      closeAllPickers();
                      setActiveDatePicker("return");
                    }}
                  >
                    <span className="text-[10px] text-sky-300 font-semibold uppercase tracking-wider">Return</span>
                    <span className="text-xs font-bold text-white truncate">{formatDate(returnDate)}</span>
                  </div>
                )}

                <div
                  className="flex flex-col bg-white/10 hover:bg-white/15 border border-white/15 rounded-xl px-3 py-1.5 cursor-pointer flex-1 md:w-36 transition"
                  onClick={(e) => {
                    e.stopPropagation();
                    closeAllPickers();
                    setIsTravellerPickerOpen(true);
                  }}
                >
                  <span className="text-[10px] text-sky-300 font-semibold uppercase tracking-wider">Travellers</span>
                  <span className="text-xs font-bold text-white truncate">
                    {totalPax} Pax • {formattedCabinShort}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setIsMobileSearchOpen(false);
                  handleSearch();
                }}
                className="bg-gradient-to-r from-[#0EA5E9] via-[#2563EB] to-[#1D4ED8] hover:brightness-110 text-white font-bold text-xs px-6 py-3 rounded-xl cursor-pointer transition shadow-md shrink-0"
              >
                Search Flights
              </button>
            </div>

            {/* Positioned Pickers */}
            {isTripTypePickerOpen && (
              <div className="mt-2 z-50">
                <TripTypePicker
                  value={tripType}
                  onChange={setTripType}
                  onClose={() => setIsTripTypePickerOpen(false)}
                />
              </div>
            )}
            {isFromPickerOpen && (
              <div className="mt-2 z-50">
                <CityPicker
                  value={from}
                  onChange={setFrom}
                  onClose={() => setIsFromPickerOpen(false)}
                  title="FROM"
                />
              </div>
            )}
            {isToPickerOpen && (
              <div className="mt-2 z-50">
                <CityPicker
                  value={to}
                  onChange={setTo}
                  onClose={() => setIsToPickerOpen(false)}
                  title="TO"
                />
              </div>
            )}
            {activeDatePicker === "depart" && (
              <div className="mt-2 z-50" onClick={(e) => e.stopPropagation()}>
                <CustomCalendar
                  startDate={date}
                  endDate={null}
                  isOneWay={true}
                  onChange={(start) => {
                    if (start) setDate(start);
                    setActiveDatePicker(tripType === "Round Trip" ? "return" : null);
                  }}
                  onClose={() => setActiveDatePicker(null)}
                  origin={from}
                  destination={to}
                />
              </div>
            )}
            {activeDatePicker === "return" && (
              <div className="mt-2 z-50" onClick={(e) => e.stopPropagation()}>
                <CustomCalendar
                  startDate={returnDate}
                  endDate={null}
                  minDate={date}
                  isOneWay={true}
                  onChange={(start) => {
                    if (start) setReturnDate(start);
                    setActiveDatePicker(null);
                  }}
                  onClose={() => setActiveDatePicker(null)}
                  origin={to}
                  destination={from}
                />
              </div>
            )}
            {isTravellerPickerOpen && (
              <div className="mt-2 z-50">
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
          </div>
        )}

        {/* Integrated Fare Calendar Strip (One Way) */}
        {tripType === "One Way" && (
          <div className="mt-4 px-4 sm:px-6 flex items-center gap-2 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden max-w-5xl mx-auto relative z-10">
            {calendarDays.map((item, i) => {
              const dateLabel = item.dateObj.toLocaleDateString("en-GB", {
                weekday: "short",
                day: "numeric",
              });
              const isLowest = lowestCalPrice !== null && item.priceVal !== null && item.priceVal === lowestCalPrice;
              const priceText =
                item.priceVal !== null
                  ? `₹${item.priceVal.toLocaleString("en-IN")}`
                  : item.isFD
                    ? "Avail."
                    : "--";

              if (item.isSelected) {
                return (
                  <button
                    key={i}
                    type="button"
                    onClick={() => {
                      setDate(item.dateObj);
                      setSliderOffset(0);
                    }}
                    className="bg-white text-[#0B1528] rounded-2xl px-3.5 py-2.5 min-w-[78px] text-center shadow-md shrink-0 cursor-pointer transition"
                  >
                    <span className="block text-xs font-bold">{dateLabel}</span>
                    <span className="block text-sm font-bold text-[#0066FF] tabular-nums mt-0.5">
                      {priceText}
                    </span>
                    {isLowest && (
                      <span className="mt-0.5 inline-flex items-center gap-1 text-[10px] font-bold text-[#059669]">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#059669]" />
                        Low
                      </span>
                    )}
                  </button>
                );
              }

              return (
                <button
                  key={i}
                  type="button"
                  onClick={() => {
                    setDate(item.dateObj);
                    setSliderOffset(0);
                  }}
                  className="px-3 py-2 min-w-[72px] rounded-2xl text-center text-white/75 hover:bg-white/10 transition shrink-0 cursor-pointer"
                >
                  <span className="block text-xs font-medium">{dateLabel}</span>
                  <span
                    className={`block text-xs font-bold tabular-nums mt-0.5 ${
                      isLowest ? "text-[#6EE7B7]" : "text-white/90"
                    }`}
                  >
                    {priceText}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </header>

      {loading ? (
        <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-5 space-y-3.5">
          {[1, 2, 3, 4].map((n) => (
            <div
              key={n}
              className="bg-white rounded-[24px] border border-[#E2E8F0] p-5 animate-pulse"
            >
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2.5">
                  <div className="w-6 h-6 rounded-full bg-slate-200" />
                  <div className="h-4 w-28 bg-slate-200 rounded" />
                  <div className="h-4 w-14 bg-slate-100 rounded" />
                </div>
                <div className="h-3 w-16 bg-slate-100 rounded" />
              </div>
              <div className="grid grid-cols-[auto_1fr_auto] items-center gap-4 my-4">
                <div className="space-y-1.5">
                  <div className="h-6 w-16 bg-slate-200 rounded" />
                  <div className="h-3 w-12 bg-slate-100 rounded" />
                </div>
                <div className="h-2 bg-slate-100 rounded-full" />
                <div className="space-y-1.5 flex flex-col items-end">
                  <div className="h-6 w-16 bg-slate-200 rounded" />
                  <div className="h-3 w-12 bg-slate-100 rounded" />
                </div>
              </div>
              <div className="pt-3 border-t border-dashed border-slate-200 flex items-center justify-between">
                <div className="h-3 w-24 bg-slate-100 rounded" />
                <div className="h-7 w-28 bg-slate-200 rounded-full" />
              </div>
            </div>
          ))}
        </div>
      ) : (
        <main className="max-w-5xl mx-auto px-4 sm:px-6">
          {/* Slim Filter & Sort Chip Rail */}
          <div className="pt-4 pb-2 flex items-center gap-2 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            <button
              type="button"
              onClick={() => setIsMobileFiltersOpen(true)}
              className="bg-white border border-[#E2E8F0] text-[#0B1528] rounded-full px-3.5 py-2 text-xs font-semibold flex items-center gap-1.5 shadow-sm shrink-0 cursor-pointer hover:bg-slate-50 transition"
            >
              <SlidersHorizontal className="w-3.5 h-3.5 text-[#0066FF]" />
              <span>Filters</span>
              {activeSidebarFilterCount > 0 && (
                <span className="bg-[#0066FF] text-white text-[10px] font-bold px-1.5 py-0.2 rounded-full">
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
                  ? "bg-[#0B1528] text-white shadow-sm"
                  : "bg-white border border-[#E2E8F0] text-[#334155] hover:bg-slate-50"
              }`}
            >
              Cheapest
            </button>

            <button
              type="button"
              onClick={() => setNonStopFilter(!nonStopFilter)}
              className={`rounded-full px-4 py-2 text-xs font-semibold shrink-0 cursor-pointer transition ${
                nonStopFilter
                  ? "bg-[#0B1528] text-white shadow-sm"
                  : "bg-white border border-[#E2E8F0] text-[#334155] hover:bg-slate-50"
              }`}
            >
              Non-stop
            </button>

            <button
              type="button"
              onClick={() => setSortMode("FASTEST")}
              className={`rounded-full px-4 py-2 text-xs font-semibold shrink-0 cursor-pointer transition ${
                sortMode === "FASTEST"
                  ? "bg-[#0B1528] text-white shadow-sm"
                  : "bg-white border border-[#E2E8F0] text-[#334155] hover:bg-slate-50"
              }`}
            >
              Fastest
            </button>

            {isAdmin && (
              <button
                type="button"
                onClick={() =>
                  setFareTypeFilter(fareTypeFilter === "SERIES" ? "ALL" : "SERIES")
                }
                className={`rounded-full px-4 py-2 text-xs font-semibold shrink-0 cursor-pointer transition ${
                  fareTypeFilter === "SERIES"
                    ? "bg-amber-500 text-white shadow-sm"
                    : "bg-white border border-[#E2E8F0] text-[#334155] hover:bg-slate-50"
                }`}
              >
                Series Fare
              </button>
            )}

            {activeSidebarFilterCount > 0 && (
              <button
                type="button"
                onClick={clearAllFilters}
                className="px-3 py-2 text-xs font-semibold text-[#0066FF] hover:underline shrink-0 cursor-pointer"
              >
                Reset
              </button>
            )}
          </div>

          {/* Single-Line Metadata Row */}
          <div className="py-2 flex items-center justify-between gap-2 text-xs">
            <span className="text-slate-600 font-medium">
              {filteredOutboundFlights.length} flight{filteredOutboundFlights.length === 1 ? "" : "s"} available
            </span>
            <span className="inline-flex items-center gap-1 text-[#059669] font-medium">
              <Check className="w-3.5 h-3.5" />
              Prices incl. taxes
            </span>
          </div>

          {/* Multi-City Itinerary Progress Bar */}
          {tripType === "Multi City" && multiCityLegs && multiCityLegs.length > 0 && (
            <div className="bg-white rounded-2xl shadow-xs border border-[#E2E8F0] p-3 mb-3.5">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold text-[#0B1528] uppercase tracking-wider flex items-center gap-1.5">
                  <Plane size={14} className="text-[#0066FF]" />
                  Multi-City Sectors ({multiCityLegs.length} Flights)
                </span>
                <span className="text-[11px] font-bold text-[#0066FF] bg-[#EFF6FF] px-2.5 py-0.5 rounded-full">
                  {Object.keys(selectedLegFlights).length} of {multiCityLegs.length} Selected
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2">
                {multiCityLegs.map((leg, idx) => {
                  const isLegActive = activeLegIndex === idx;
                  const flightChosen = selectedLegFlights[idx];
                  return (
                    <div
                      key={idx}
                      onClick={() => setActiveLegIndex(idx)}
                      className={`p-3 rounded-xl border cursor-pointer transition-all ${
                        isLegActive
                          ? "border-[#2563EB] bg-[#EFF6FF]/60 shadow-xs"
                          : "border-[#E2E8F0] hover:border-slate-300 bg-slate-50/60"
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-[10px] font-bold uppercase text-slate-500">Flight #{idx + 1}</span>
                        {flightChosen ? (
                          <span className="text-[10px] font-bold text-[#059669] bg-[#ECFDF5] px-1.5 py-0.5 rounded-full">
                            ✓ Selected
                          </span>
                        ) : (
                          <span className="text-[10px] font-bold text-[#D97706] bg-[#FFFBEB] px-1.5 py-0.5 rounded-full">
                            Pending
                          </span>
                        )}
                      </div>
                      <div className="font-bold text-sm text-[#0B1528] flex items-center gap-1.5">
                        <span>{leg.from}</span>
                        <span className="text-[#0066FF] text-xs">➔</span>
                        <span>{leg.to}</span>
                      </div>
                      <p className="text-[11px] text-slate-500 font-medium mt-0.5">
                        {format(new Date(leg.date), "dd MMM, yyyy")}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Flight Results Grid */}
          <div className={`grid gap-4 ${tripType === "Round Trip" ? "grid-cols-1 lg:grid-cols-2" : "grid-cols-1"}`}>
            {/* Outbound Flights */}
            <div className="space-y-3.5">
              {tripType === "Round Trip" && (
                <div className="flex items-center justify-between px-1">
                  <h3 className="text-sm font-bold text-[#0B1528]">
                    {getCityName(from)} → {getCityName(to)}
                  </h3>
                  <span className="text-xs font-medium text-slate-500">
                    {filteredOutboundFlights.length} flights
                  </span>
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
                <div className="bg-white rounded-[24px] border border-[#E2E8F0] p-10 text-center">
                  <div className="w-16 h-16 bg-[#EFF6FF] rounded-full flex items-center justify-center mx-auto mb-4">
                    <Plane className="text-[#0066FF] w-8 h-8" />
                  </div>
                  <h3 className="text-base font-bold text-[#0B1528] mb-1.5">
                    No flights found
                  </h3>
                  <p className="text-xs text-slate-500 max-w-xs mx-auto mb-5">
                    We couldn&apos;t find any flights matching your current filters. Try adjusting your date or clearing filters.
                  </p>
                  <button
                    type="button"
                    onClick={clearAllFilters}
                    className="text-xs font-bold text-[#0066FF] border border-[#0066FF] rounded-full px-5 py-2 hover:bg-[#EFF6FF] transition cursor-pointer"
                  >
                    Clear Filters
                  </button>

                  {suggestedFlights.length > 0 && (
                    <div className="mt-8 text-left space-y-3">
                      <h4 className="text-sm font-bold text-[#0B1528]">Suggested Flights</h4>
                      {suggestedFlights.map((flight) => (
                        <FlightCard
                          key={`sugg-${flight._id}`}
                          flight={flight}
                          isSelected={selectedOutbound?._id === flight._id}
                          onSelect={() => setSelectedOutbound(flight)}
                          isRoundTrip={false}
                          displayPrice={getDisplayPrice(flight.price)}
                          showSeriesBadge={isAdmin}
                          cabinClass={cabinClass}
                          onShowDetails={() => setShowFlightDetails(flight)}
                        />
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Return Flights (Round Trip) */}
            {tripType === "Round Trip" && (
              <div className="space-y-3.5">
                <div className="flex items-center justify-between px-1">
                  <h3 className="text-sm font-bold text-[#0B1528]">
                    {getCityName(to)} → {getCityName(from)}
                  </h3>
                  <span className="text-xs font-medium text-slate-500">
                    {filteredReturnFlights.length} flights
                  </span>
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
                  <div className="bg-white rounded-[24px] border border-[#E2E8F0] p-10 text-center">
                    <Plane className="text-[#0066FF]/40 w-10 h-10 mx-auto mb-3" />
                    <h3 className="text-sm font-bold text-[#0B1528] mb-1">No return flights found</h3>
                    <p className="text-xs text-slate-500">Try selecting another return date.</p>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Floating Midnight-Navy Fare Summary Dock */}
          {hasSelectedFlight
            ? createPortal(
                <div className="fixed inset-x-3 sm:inset-x-auto sm:left-1/2 sm:-translate-x-1/2 sm:w-full sm:max-w-[calc(64rem-3rem)] bottom-[calc(0.75rem+env(safe-area-inset-bottom))] z-40 animate-in slide-in-from-bottom-6 fade-in duration-300">
                  <div className="bg-[#071024]/95 backdrop-blur-xl border border-white/15 rounded-2xl px-4 py-3 sm:px-5 sm:py-3.5 shadow-[0_16px_48px_rgba(6,13,33,0.45)] flex items-center justify-between gap-3">
                    <div
                      className="min-w-0 cursor-pointer"
                      onClick={() => setShowFareSummaryModal(true)}
                    >
                      <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 truncate">
                        {selectedOutbound?.flightNumber
                          ? `${selectedOutbound.flightNumber.toUpperCase()} • FARE SUMMARY`
                          : "FARE SUMMARY"}
                      </p>
                      <div className="flex items-center gap-2 mt-0.5">
                        <span className="text-lg sm:text-xl font-extrabold text-white tabular-nums leading-none">
                          ₹{totalSelectedFare.toLocaleString("en-IN")}
                        </span>
                        <span className="bg-white/10 text-slate-200 text-[10px] font-semibold px-2 py-0.5 rounded-md">
                          {totalPax} Pax
                        </span>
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
                        } else {
                          if (tripType === "Multi City") {
                            const unselectedIdx = multiCityLegs.findIndex(
                              (_, idx) => !selectedLegFlights[idx],
                            );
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
                        }
                      }}
                      className="bg-gradient-to-r from-[#0EA5E9] via-[#2563EB] to-[#1D4ED8] hover:brightness-110 active:scale-[0.98] text-white text-sm font-bold px-5 py-2.5 rounded-xl shadow-[0_8px_24px_rgba(37,99,235,0.45)] flex items-center gap-1.5 shrink-0 transition cursor-pointer"
                    >
                      <span>
                        {tripType === "Multi City"
                          ? multiCityLegs && Object.keys(selectedLegFlights).length === multiCityLegs.length
                            ? `Book All (${multiCityLegs.length})`
                            : `Sector #${activeLegIndex + 1}`
                          : "Book Ticket"}
                      </span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>,
                document.body,
              )
            : null}

              {/* Fare Summary Modal */}
              {showFareSummaryModal && (selectedOutbound || selectedReturn) && (
                <div
                  className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[100] flex items-center justify-center p-4"
                  onClick={() => setShowFareSummaryModal(false)}
                >
                  <div
                    className="bg-white rounded-lg w-full max-w-sm overflow-hidden shadow-2xl relative animate-in fade-in zoom-in-95 duration-200"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div className="p-4 bg-gray-50 border-b border-gray-100 flex justify-between items-center">
                      <h3 className="font-black text-gray-900 text-lg">
                        Fare Summary
                      </h3>
                      <button
                        onClick={() => setShowFareSummaryModal(false)}
                        className="text-gray-500 hover:text-gray-700 font-bold text-xl"
                      >
                        ✕
                      </button>
                    </div>
                    <div className="p-4">
                      {(() => {
                        const outPrice = selectedOutbound
                          ? getDisplayPrice(selectedOutbound.price)
                          : 0;
                        const adultTotal = Math.round(
                          selectedOutbound?.adultPrice
                            ? selectedOutbound.adultPrice *
                                (outPrice / (selectedOutbound.price || 1))
                            : outPrice,
                        );
                        const adultBase =
                          (selectedOutbound as any)?.baseFarePerPax ||
                          Math.round(adultTotal * 0.72);
                        const adultTaxes = adultTotal - adultBase;
                        const totalBase =
                          adultBase * adults +
                          (children > 0 && selectedOutbound?.childPrice
                            ? Math.round(selectedOutbound.childPrice * 0.72) *
                              children
                            : 0);
                        const totalTaxes =
                          adultTaxes * adults +
                          (children > 0 && selectedOutbound?.childPrice
                            ? (selectedOutbound.childPrice -
                                Math.round(
                                  selectedOutbound.childPrice * 0.72,
                                )) *
                              children
                            : 0);
                        const fuelSurcharge = Math.round(totalTaxes * 0.58);
                        const airportFee = Math.round(totalTaxes * 0.24);
                        const govtTaxes =
                          totalTaxes - fuelSurcharge - airportFee;

                        return (
                          <table className="w-full text-sm">
                            <tbody className="divide-y divide-gray-100">
                              <tr className="py-2">
                                <td className="py-2.5 font-bold text-gray-700">
                                  Base Fare{" "}
                                  <span className="text-xs text-gray-400 font-normal">
                                    ({adults} Adult{adults > 1 ? "s" : ""}
                                    {children > 0 ? `, ${children} Child` : ""})
                                  </span>
                                </td>
                                <td className="py-2.5 text-right font-black text-gray-900">
                                  ₹ {totalBase.toLocaleString("en-IN")}
                                </td>
                              </tr>
                              <tr className="py-2">
                                <td className="py-2.5 font-bold text-gray-700">
                                  Taxes & Surcharges
                                </td>
                                <td className="py-2.5 text-right font-black text-gray-900">
                                  ₹ {totalTaxes.toLocaleString("en-IN")}
                                </td>
                              </tr>
                              <tr className="bg-slate-50/80">
                                <td
                                  colSpan={2}
                                  className="py-2 px-3 space-y-1 text-xs text-gray-500 border-l-2 border-blue-500 rounded-r"
                                >
                                  <div className="flex justify-between">
                                    <span>• Airline Fuel Surcharge (YQ)</span>
                                    <span className="font-semibold text-gray-700">
                                      ₹ {fuelSurcharge.toLocaleString("en-IN")}
                                    </span>
                                  </div>
                                  <div className="flex justify-between">
                                    <span>
                                      • Airport Dev & User Fee (UDF/PSF)
                                    </span>
                                    <span className="font-semibold text-gray-700">
                                      ₹ {airportFee.toLocaleString("en-IN")}
                                    </span>
                                  </div>
                                  <div className="flex justify-between">
                                    <span>• Aviation Security Fee & GST</span>
                                    <span className="font-semibold text-gray-700">
                                      ₹ {govtTaxes.toLocaleString("en-IN")}
                                    </span>
                                  </div>
                                </td>
                              </tr>
                              {infants > 0 && selectedOutbound?.infantPrice ? (
                                <tr className="py-2">
                                  <td className="py-2.5 font-bold text-gray-600">
                                    Infant Fare ({infants} x ₹
                                    {Math.round(
                                      selectedOutbound.infantPrice,
                                    ).toLocaleString("en-IN")}
                                    )
                                  </td>
                                  <td className="py-2.5 text-right font-black text-gray-900">
                                    ₹{" "}
                                    {Math.round(
                                      selectedOutbound.infantPrice * infants,
                                    ).toLocaleString("en-IN")}
                                  </td>
                                </tr>
                              ) : null}
                              <tr className="bg-gray-50 font-black">
                                <td className="py-3 text-gray-900 text-base">
                                  Total Amount
                                </td>
                                <td className="py-3 text-right text-blue-600 text-lg">
                                  ₹{" "}
                                  {(
                                    (selectedOutbound
                                      ? getDisplayPrice(selectedOutbound.price)
                                      : 0) +
                                    (tripType === "Round Trip" && selectedReturn
                                      ? getDisplayPrice(selectedReturn.price)
                                      : 0)
                                  ).toLocaleString("en-IN")}
                                </td>
                              </tr>
                            </tbody>
                          </table>
                        );
                      })()}
                    </div>
                  </div>
                </div>
              )}
        </main>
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
  const navigate = useNavigate();
  const [logoFailed, setLogoFailed] = useState(false);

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
  const cabinBag = (flight as any).cabinBaggage || (flight as any).baggage?.cabin || null;
  const checkInBag = (flight as any).checkInBaggage || (flight as any).baggage?.checkIn || null;
  const baggageSummary = [cabinBag && `${cabinBag} cabin`, checkInBag && `${checkInBag} bag`]
    .filter(Boolean)
    .join(" • ");
  const hasTopBadges = isCheapest || (showSeriesBadge && flight.isSeriesFare) || (seatsLeft !== null && Number(seatsLeft) > 0);
  const formattedCabin = (cabinClass || "Economy").split("/")[0].trim();

  return (
    <div
      onClick={onSelect}
      className={`bg-white rounded-[24px] relative overflow-visible transition cursor-pointer ${
        isSelected
          ? "border-[1.5px] border-[#2563EB]/60 shadow-[0_10px_30px_rgba(37,99,235,0.12)]"
          : "border border-[#E2E8F0] shadow-[0_4px_16px_rgba(15,23,42,0.04)] hover:border-[#BFDBFE]"
      }`}
    >
      {/* Top Section */}
      <div className="px-4 sm:px-5 pt-4 pb-3">
        {/* Optional Badges Row */}
        {hasTopBadges && (
          <div className="flex items-center justify-between gap-2 mb-2.5">
            <div className="flex items-center gap-1.5">
              {isCheapest && (
                <span className="bg-[#ECFDF5] text-[#059669] text-[10px] font-bold uppercase tracking-wide px-2.5 py-1 rounded-full">
                  Best Value
                </span>
              )}
              {showSeriesBadge && flight.isSeriesFare && (
                <span
                  className="bg-[#FFFBEB] text-[#D97706] text-[10px] font-bold uppercase tracking-wide px-2.5 py-1 rounded-full"
                  title="Fixed Departure (FD) Series Fare - Direct Guaranteed Inventory"
                >
                  Series Fare
                </span>
              )}
            </div>
            {seatsLeft !== null && Number(seatsLeft) > 0 && (
              <span className="bg-[#FFFBEB] text-[#D97706] text-[11px] font-semibold px-2.5 py-1 rounded-full ml-auto">
                {seatsLeft} seats left
              </span>
            )}
          </div>
        )}

        {/* Airline Row */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            {flight.airlineLogo && !logoFailed ? (
              <img
                src={resolveCrispAirlineLogo(flight.airlineLogo)}
                alt={flight.airline}
                onError={() => setLogoFailed(true)}
                className="w-6 h-6 object-contain shrink-0"
              />
            ) : (
              <div className="w-6 h-6 rounded-full bg-[#EFF6FF] text-[#0066FF] text-[10px] font-bold flex items-center justify-center shrink-0">
                {(formatAirlineName(flight.airline) || "FL").slice(0, 2).toUpperCase()}
              </div>
            )}
            <p className="text-sm font-bold text-[#0B1528] truncate capitalize">
              {formatAirlineName(flight.airline)}
            </p>
            {flight.flightNumber && (
              <span className="bg-[#F1F5F9] text-[#475569] text-[11px] font-semibold px-2 py-0.5 rounded-md uppercase shrink-0">
                {flight.flightNumber.toUpperCase()}
              </span>
            )}
          </div>
          <span className="text-xs text-[#64748B] font-medium shrink-0">
            {formattedCabin}
          </span>
        </div>

        {/* Flight Timeline Row */}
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
                  <div className="grid grid-cols-[auto_1fr_auto] items-center gap-3 sm:gap-5">
                    <div className="text-left">
                      <p className="text-[22px] sm:text-2xl font-extrabold text-[#0B1528] tracking-tight tabular-nums leading-none">
                        {formatTime(segDep)}
                      </p>
                      <div className="flex items-center gap-1.5 mt-1">
                        <span className="text-xs font-semibold text-[#334155]">
                          {segment.origin}
                        </span>
                        {segment.departureTerminal && (
                          <span className="bg-[#F1F5F9] text-[#64748B] text-[10px] font-bold px-1.5 py-0.5 rounded">
                            {segment.departureTerminal.toUpperCase().startsWith("T")
                              ? segment.departureTerminal.toUpperCase()
                              : `T${segment.departureTerminal}`}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-col items-center">
                      <span className="text-[11px] font-semibold text-[#64748B] tabular-nums mb-1.5">
                        {getDuration(segment.arrivalTime, segment.departureTime)}
                      </span>
                      <div className="w-full relative flex items-center">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#2563EB] shrink-0" />
                        <div className="flex-1 border-t border-dashed border-[#CBD5E1]" />
                        <Plane className="w-3.5 h-3.5 text-[#2563EB] bg-white px-0.5 shrink-0" />
                        <div className="flex-1 border-t border-dashed border-[#CBD5E1]" />
                        <span className="w-1.5 h-1.5 rounded-full bg-[#2563EB] shrink-0" />
                      </div>
                      {idx === flight.segments!.length - 1 && (
                        <span className="text-[11px] font-semibold text-[#D97706] mt-1">
                          {flight.segments!.length - 1} Stop{flight.segments!.length > 2 ? "s" : ""}
                        </span>
                      )}
                    </div>

                    <div className="text-right">
                      <div className="flex items-center justify-end gap-1">
                        <p className="text-[22px] sm:text-2xl font-extrabold text-[#0B1528] tracking-tight tabular-nums leading-none">
                          {formatTime(segArr)}
                        </p>
                        {((segment as any).dayChange > 0 || segArr < segDep) && (
                          <span className="text-[10px] font-bold text-rose-600 bg-rose-50 px-1 py-0.5 rounded">
                            +{(segment as any).dayChange || 1}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center justify-end gap-1.5 mt-1">
                        <span className="text-xs font-semibold text-[#334155]">
                          {segment.destination}
                        </span>
                        {segment.arrivalTerminal && (
                          <span className="bg-[#F1F5F9] text-[#64748B] text-[10px] font-bold px-1.5 py-0.5 rounded">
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
          <div className="mt-4 grid grid-cols-[auto_1fr_auto] items-center gap-3 sm:gap-5">
            {/* Departure */}
            <div className="text-left">
              <p className="text-[22px] sm:text-2xl font-extrabold text-[#0B1528] tracking-tight tabular-nums leading-none">
                {formatTime(depTime)}
              </p>
              <div className="flex items-center gap-1.5 mt-1">
                <span className="text-xs font-semibold text-[#334155]">
                  {flight.departureAirportCode || flight.departureCity}
                </span>
                {flight.departureTerminal && (
                  <span className="bg-[#F1F5F9] text-[#64748B] text-[10px] font-bold px-1.5 py-0.5 rounded">
                    {flight.departureTerminal.toUpperCase().startsWith("T")
                      ? flight.departureTerminal.toUpperCase()
                      : `T${flight.departureTerminal}`}
                  </span>
                )}
              </div>
            </div>

            {/* Duration & Route Line */}
            <div className="flex flex-col items-center">
              <span className="text-[11px] font-semibold text-[#64748B] tabular-nums mb-1.5">
                {formatDuration(flight.durationMinutes)}
              </span>
              <div className="w-full relative flex items-center">
                <span className="w-1.5 h-1.5 rounded-full bg-[#2563EB] shrink-0" />
                <div className="flex-1 border-t border-dashed border-[#CBD5E1]" />
                <Plane className="w-3.5 h-3.5 text-[#2563EB] bg-white px-0.5 shrink-0" />
                <div className="flex-1 border-t border-dashed border-[#CBD5E1]" />
                <span className="w-1.5 h-1.5 rounded-full bg-[#2563EB] shrink-0" />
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
            <div className="text-right">
              <div className="flex items-center justify-end gap-1">
                <p className="text-[22px] sm:text-2xl font-extrabold text-[#0B1528] tracking-tight tabular-nums leading-none">
                  {formatTime(arrTime)}
                </p>
                {((flight as any).dayChange > 0 || arrTime < depTime) && (
                  <span className="text-[10px] font-bold text-rose-600 bg-rose-50 px-1 py-0.5 rounded">
                    +{(flight as any).dayChange || 1}
                  </span>
                )}
              </div>
              <div className="flex items-center justify-end gap-1.5 mt-1">
                <span className="text-xs font-semibold text-[#334155]">
                  {flight.arrivalAirportCode || flight.arrivalCity}
                </span>
                {flight.arrivalTerminal && (
                  <span className="bg-[#F1F5F9] text-[#64748B] text-[10px] font-bold px-1.5 py-0.5 rounded">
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

      {/* Boarding-Pass Perforation Seam */}
      <div className="relative my-1 flex items-center">
        <div
          className={`w-4 h-4 rounded-full bg-[#F2F6FB] -ml-[9px] shrink-0 border-r ${
            isSelected ? "border-[#2563EB]/60" : "border-[#E2E8F0]"
          }`}
        />
        <div className="flex-1 border-t border-dashed border-[#E2E8F0]" />
        <div
          className={`w-4 h-4 rounded-full bg-[#F2F6FB] -mr-[9px] shrink-0 border-l ${
            isSelected ? "border-[#2563EB]/60" : "border-[#E2E8F0]"
          }`}
        />
      </div>

      {/* Stub Footer Row */}
      <div className="px-4 sm:px-5 pt-2.5 pb-4 flex items-center justify-between gap-3">
        <div className="min-w-0">
          {baggageSummary && (
            <p className="text-[11px] text-[#64748B] truncate mb-0.5">
              {baggageSummary}
            </p>
          )}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              if (onShowDetails) onShowDetails();
            }}
            className="text-xs font-semibold text-[#0066FF] hover:underline cursor-pointer"
          >
            Fare details ›
          </button>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          {Boolean(flight.isRoundTripComboReturn) ? (
            <span className="font-bold text-xs text-[#059669] bg-[#ECFDF5] px-2.5 py-1 rounded-full">
              Included
            </span>
          ) : (
            <div className="text-right">
              <p className="text-lg sm:text-xl font-extrabold text-[#0B1528] tabular-nums leading-none">
                ₹{finalPrice > 0 ? finalPrice.toLocaleString("en-IN") : "--"}
              </p>
              {originalPrice > 0 && finalPrice !== originalPrice && (
                <p className="text-[10px] text-rose-500 line-through tabular-nums">
                  ₹{originalPrice.toLocaleString("en-IN")}
                </p>
              )}
            </div>
          )}

          <div
            className={
              isSelected
                ? "bg-[#EFF6FF] border border-[#BFDBFE] text-[#0066FF] text-xs font-bold px-3 py-1.5 rounded-full flex items-center gap-1"
                : "bg-white border border-[#93C5FD] hover:bg-[#EFF6FF] text-[#0066FF] text-xs font-bold px-3.5 py-1.5 rounded-full transition"
            }
          >
            {isSelected ? (
              <>
                <CheckCircle2 className="w-3.5 h-3.5 fill-[#0066FF] text-white" />
                <span>Selected</span>
              </>
            ) : (
              <span>Select</span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
