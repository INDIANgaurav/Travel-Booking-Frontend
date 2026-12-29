import React, { useEffect, useState, useMemo } from "react";
import {
  Plane,
  Calendar,
  Building2,
  ChevronRight,
  FileText,
  ChevronDown,
  ChevronUp,
  MapPin,
  Users,
  Briefcase,
  XCircle,
  CheckCircle2,
  AlertCircle,
  Ticket,
  Clock,
  ExternalLink,
  ArrowRight,
  ArrowLeft,
  Plus,
  Send,
  Download,
  ShieldCheck,
  Copy,
  Check,
  Sparkles,
  Navigation,
} from "lucide-react";
import api from "../../../services/api";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useSelector } from "react-redux";
import { selectCurrentUser } from "../../../store/authSlice";
import toast from "react-hot-toast";
import CancellationModal from "../../../components/bookings/CancellationModal";
import Loader from "../../../components/common/Loader";
import ETicketModal from "../../../components/bookings/ETicketModal";
import { getCityName } from "../../../utils/airportCities";

const CITY_NAMES: Record<string, string> = {
  DEL: "New Delhi",
  BOM: "Mumbai",
  BLR: "Bengaluru",
  MAA: "Chennai",
  CCU: "Kolkata",
  HYD: "Hyderabad",
  GOI: "Goa",
  PNQ: "Pune",
  AMD: "Ahmedabad",
  COK: "Kochi",
  JAI: "Jaipur",
  LKO: "Lucknow",
  IXC: "Chandigarh",
  GAU: "Guwahati",
  PAT: "Patna",
  DXB: "Dubai",
  BKK: "Bangkok",
  SIN: "Singapore",
  LHR: "London",
};

const getAirlineInfo = (airlineName = "") => {
  const name = (airlineName || "").toLowerCase();
  if (name.includes("indigo") || name.includes("6e")) {
    return {
      name: "IndiGo",
      logo: "/indigo-logo.svg",
      code: "6E",
      color: "#001b94",
    };
  }
  if (name.includes("spice") || name.includes("sg")) {
    return {
      name: "SpiceJet",
      logo: "/spicejet-logo.svg",
      code: "SG",
      color: "#ed1b24",
    };
  }
  if (name.includes("akasa") || name.includes("qp")) {
    return {
      name: "Akasa Air",
      logo: "/akasa-logo.svg",
      code: "QP",
      color: "#ff6600",
    };
  }
  if (
    name.includes("air india") ||
    name.includes("ai") ||
    name.includes("express")
  ) {
    return {
      name: "Air India Express",
      logo: "/airindia-express-logo.svg",
      code: "IX",
      color: "#e31837",
    };
  }
  if (name.includes("emirates") || name.includes("ek")) {
    return {
      name: "Emirates",
      logo: "/emirates-logo.svg",
      code: "EK",
      color: "#d71921",
    };
  }
  return {
    name: airlineName || "Airlines",
    logo: null,
    code: "FL",
    color: "#2563eb",
  };
};

export default function BookingsPage() {
  const user = useSelector(selectCurrentUser);
  const [bookings, setBookings] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedBookingId, setExpandedBookingId] = useState<string | null>(
    null,
  );
  const [activeTab, setActiveTab] = useState("UPCOMING");
  const [cancellationBookingId, setCancellationBookingId] = useState<
    string | null
  >(null);
  const [ticketModalBooking, setTicketModalBooking] = useState<any | null>(
    null,
  );
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const fetchBookings = async () => {
    try {
      const { data } = await api.get("/api/bookings/my-bookings");
      setBookings(data.bookings || data || []);
    } catch (error) {
      console.error("Error fetching bookings:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBookings();
  }, []);

  // Auto-open matching booking when navigated with ?ref= (e.g. from Wallet Transaction Details)
  useEffect(() => {
    const refParam = searchParams.get("ref");
    if (!refParam || bookings.length === 0) return;
    const match = bookings.find(
      (b: any) =>
        b.bookingId === refParam ||
        b._id === refParam ||
        b.details?.pnr === refParam,
    );
    if (!match) return;

    const status = match.status?.toUpperCase() || "PENDING";
    const isHotel = match.type?.toUpperCase() === "HOTEL";
    const travelDate = isHotel
      ? new Date(match.details?.checkOut || match.createdAt)
      : new Date(match.date || match.createdAt);
    const isPast = travelDate.getTime() < Date.now();
    if (status === "CANCELLED") setActiveTab("CANCELLED");
    else if (status === "COMPLETED" || (status === "CONFIRMED" && isPast))
      setActiveTab("COMPLETED");
    else if (status === "FAILED" || (status === "PENDING" && isPast))
      setActiveTab("UNSUCCESSFUL");
    else setActiveTab("UPCOMING");

    setExpandedBookingId(match._id);
    setTicketModalBooking(match);
  }, [bookings, searchParams]);

  const toggleExpand = (id: string) => {
    setExpandedBookingId((prev) => (prev === id ? null : id));
  };

  const handleCopy = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    toast.success("Copied to clipboard!", { id: "copy-toast" });
    setTimeout(() => setCopiedId(null), 2000);
  };

  const tabCounts = useMemo(() => {
    const counts = { UPCOMING: 0, CANCELLED: 0, COMPLETED: 0, UNSUCCESSFUL: 0 };
    bookings.forEach((b: any) => {
      const status = b.status?.toUpperCase() || "PENDING";
      const isHotel = b.type?.toUpperCase() === "HOTEL";
      const travelDate = isHotel
        ? new Date(b.details?.checkOut || b.createdAt)
        : new Date(b.date || b.createdAt);
      const isPast = travelDate.getTime() < new Date().getTime();

      if ((status === "CONFIRMED" || status === "PENDING") && !isPast)
        counts.UPCOMING++;
      else if (status === "CANCELLED") counts.CANCELLED++;
      else if (status === "COMPLETED" || (status === "CONFIRMED" && isPast))
        counts.COMPLETED++;
      else if (status === "FAILED" || (status === "PENDING" && isPast))
        counts.UNSUCCESSFUL++;
    });
    return counts;
  }, [bookings]);

  const filteredBookings = useMemo(() => {
    return bookings.filter((b: any) => {
      const status = b.status?.toUpperCase() || "PENDING";
      const isHotel = b.type?.toUpperCase() === "HOTEL";
      const travelDate = isHotel
        ? new Date(b.details?.checkOut || b.createdAt)
        : new Date(b.date || b.createdAt);
      const isPast = travelDate.getTime() < new Date().getTime();

      if (activeTab === "UPCOMING")
        return (status === "CONFIRMED" || status === "PENDING") && !isPast;
      if (activeTab === "CANCELLED") return status === "CANCELLED";
      if (activeTab === "COMPLETED")
        return status === "COMPLETED" || (status === "CONFIRMED" && isPast);
      if (activeTab === "UNSUCCESSFUL")
        return status === "FAILED" || (status === "PENDING" && isPast);
      return true;
    });
  }, [bookings, activeTab]);

  const tabs = [
    {
      id: "UPCOMING",
      label: "Upcoming",
      shortLabel: "Upcoming",
      icon: <Calendar size={15} />,
      count: tabCounts.UPCOMING,
    },
    {
      id: "COMPLETED",
      label: "Completed",
      shortLabel: "Completed",
      icon: <CheckCircle2 size={15} />,
      count: tabCounts.COMPLETED,
    },
    {
      id: "CANCELLED",
      label: "Cancelled",
      shortLabel: "Cancelled",
      icon: <XCircle size={15} />,
      count: tabCounts.CANCELLED,
    },
    {
      id: "UNSUCCESSFUL",
      label: "Failed / Expired",
      shortLabel: "Failed",
      icon: <AlertCircle size={15} />,
      count: tabCounts.UNSUCCESSFUL,
    },
  ];

  if (loading) {
    return <Loader />;
  }

  return (
    <div className="min-h-screen bg-[#F1F5F9] sm:bg-[#E9EEF5] pb-24 md:pb-12 font-sans relative flex flex-col">
      {/* Mobile Top Sub-Bar (sits cleanly below TopNavbar) */}
      <div className="sm:hidden h-12 px-4 flex items-center justify-between border-b border-[#F1F5F9] bg-white">
        <h1 className="text-base font-bold text-[#0F172A]">My Trips</h1>
        <button
          type="button"
          onClick={() => navigate("/")}
          className="border border-[#0066FF] text-[#0066FF] px-3.5 py-1 rounded-full text-xs font-semibold hover:bg-blue-50 transition flex items-center gap-1 cursor-pointer"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>Book</span>
        </button>
      </div>

      {/* Mobile Underline Tab Navigation (Zero scrollbar, fits all 4 tabs cleanly) */}
      <div className="sm:hidden bg-white border-b border-[#F1F5F9] px-3 flex items-center justify-between text-[13px] font-medium">
        {tabs.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`pt-2.5 pb-2.5 flex items-center gap-1 whitespace-nowrap border-b-2 transition-colors cursor-pointer ${
                isActive
                  ? "text-[#0066FF] border-[#0066FF] font-semibold"
                  : "text-[#64748B] border-transparent hover:text-[#0F172A]"
              }`}
            >
              <span>{tab.shortLabel}</span>
              <span
                className={`px-1.5 py-0.5 rounded-full text-[11px] leading-none font-semibold ${
                  isActive
                    ? "bg-[#EFF6FF] text-[#0066FF]"
                    : "bg-[#F1F5F9] text-[#64748B]"
                }`}
              >
                {tab.count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Desktop Premium Navy Hero Header Banner */}
      <div className="hidden sm:block relative bg-gradient-to-br from-[#070b24] via-[#0b1031] to-[#040717] text-white pt-8 pb-20 px-6 sm:px-10 border-b border-white/10 shadow-lg overflow-hidden">
        <div className="absolute top-0 right-0 w-[500px] h-[300px] bg-blue-600/10 blur-[100px] rounded-full pointer-events-none"></div>
        <div className="absolute -bottom-10 left-1/4 w-[400px] h-[200px] bg-indigo-500/10 blur-[90px] rounded-full pointer-events-none"></div>

        <div className="max-w-6xl mx-auto relative z-10">
          <div className="flex items-center gap-2 text-xs font-semibold text-blue-200/70 mb-3">
            <span
              className="cursor-pointer hover:text-white transition"
              onClick={() => navigate("/")}
            >
              Home
            </span>
            <span>/</span>
            <span className="text-blue-300">My Account</span>
            <span>/</span>
            <span className="text-white font-bold">My Trips</span>
          </div>

          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 shrink-0 rounded-2xl bg-gradient-to-tr from-blue-600 to-indigo-500 flex items-center justify-center shadow-lg shadow-blue-500/20 border border-white/20">
                <Plane size={22} className="text-white" />
              </div>
              <div>
                <h1 className="text-3xl font-black tracking-tight text-white">
                  My Trips & Bookings
                </h1>
                <p className="text-sm text-blue-100/80 font-medium mt-0.5">
                  Manage your flight & hotel itineraries, download verified
                  e-tickets and board with ease.
                </p>
              </div>
            </div>

            <button
              onClick={() => navigate("/")}
              className="shrink-0 inline-flex items-center gap-2 bg-gradient-to-r from-blue-600 to-blue-500 hover:from-blue-500 hover:to-blue-600 text-white font-bold px-5 py-2.5 rounded-xl shadow-md shadow-blue-600/20 text-sm transition-all transform hover:-translate-y-0.5 cursor-pointer"
            >
              <Sparkles size={16} />
              <span>Book New Trip</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 sm:-mt-10 relative z-10 flex flex-col">
        {/* Desktop Navigation Tabs Card */}
        <div className="hidden sm:block bg-white rounded-2xl shadow-sm border border-gray-200/80 p-2 mb-6">
          <div className="flex items-center gap-2">
            {tabs.map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-2 px-5 py-3 rounded-xl font-bold text-sm transition-all whitespace-nowrap cursor-pointer ${
                    isActive
                      ? "bg-[#0066FF] text-white shadow-sm shadow-blue-600/25"
                      : "text-gray-600 hover:text-gray-900 hover:bg-gray-100/80"
                  }`}
                >
                  {tab.icon}
                  <span>{tab.label}</span>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[11px] font-black ${
                      isActive
                        ? "bg-white/25 text-white"
                        : "bg-gray-200/80 text-gray-700"
                    }`}
                  >
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Bookings List */}
        {filteredBookings.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center px-2 sm:px-6 py-10 sm:py-16 sm:bg-white sm:rounded-2xl sm:border sm:border-gray-200/80 sm:shadow-sm text-center">
            {/* Travel Luggage Vector Illustration */}
            <div className="relative w-44 h-40 flex items-center justify-center">
              <svg
                viewBox="0 0 200 180"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                className="w-full h-full"
              >
                {/* Soft radial backdrop */}
                <circle cx="100" cy="95" r="64" fill="#EFF6FF" />
                <circle
                  cx="100"
                  cy="95"
                  r="46"
                  fill="#DBEAFE"
                  fillOpacity="0.45"
                />
                {/* Soft cloud left */}
                <path
                  d="M36 90c-6.6 0-12-4.6-12-10.3 0-4.9 4-9 9.3-10 1.4-5.4 6.7-9.4 13.1-9.4 6.9 0 12.6 4.7 13.4 10.9 4 .9 6.9 4.2 6.9 8.1 0 4.6-4.1 8.4-9.2 8.4L36 90z"
                  fill="#E0ECFF"
                />
                {/* Flight path arc */}
                <path
                  d="M62 142C24 130 22 76 68 62c32-10 60-14 78-22"
                  stroke="#BFDBFE"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeDasharray="4 5"
                />
                {/* Airplane */}
                <g transform="translate(138 26) rotate(22)">
                  <path
                    d="M18 0l3 10 11 4-1 3-11-1-3 9 4 3-1 2-5-1-5 1-1-2 4-3-3-9-11 1-1-3 11-4 3-10h2z"
                    fill="#60A5FA"
                  />
                </g>
                {/* Sparkles */}
                <path
                  d="M68 38l2.5 7 7 2.5-7 2.5-2.5 7-2.5-7-7-2.5 7-2.5L68 38z"
                  fill="#2DD4BF"
                />
                <path
                  d="M134 114l1.5 4 4 1.5-4 1.5-1.5 4-1.5-4-4-1.5 4-1.5 1.5-4z"
                  fill="#93C5FD"
                />
                <circle cx="52" cy="54" r="2.2" fill="#93C5FD" />
                <circle cx="144" cy="78" r="2.2" fill="#93C5FD" />
                {/* Suitcase shadow */}
                <ellipse
                  cx="100"
                  cy="154"
                  rx="34"
                  ry="4.5"
                  fill="#CBD5E1"
                  fillOpacity="0.55"
                />
                {/* Extendable handle */}
                <path
                  d="M88 68V47a4 4 0 0 1 4-4h16a4 4 0 0 1 4 4v21"
                  stroke="#3B82F6"
                  strokeWidth="4"
                  strokeLinecap="round"
                />
                <rect
                  x="85"
                  y="38"
                  width="30"
                  height="7"
                  rx="3.5"
                  fill="#60A5FA"
                  stroke="#2563EB"
                  strokeWidth="1.5"
                />
                {/* Wheels */}
                <circle cx="84" cy="148" r="5.5" fill="#334155" />
                <circle cx="84" cy="148" r="2" fill="#CBD5E1" />
                <circle cx="116" cy="148" r="5.5" fill="#334155" />
                <circle cx="116" cy="148" r="2" fill="#CBD5E1" />
                {/* Side handle */}
                <rect
                  x="128"
                  y="96"
                  width="5"
                  height="22"
                  rx="2.5"
                  fill="#60A5FA"
                  stroke="#2563EB"
                  strokeWidth="1.5"
                />
                {/* Suitcase body */}
                <rect
                  x="70"
                  y="68"
                  width="60"
                  height="78"
                  rx="14"
                  fill="#93C5FD"
                  stroke="#2563EB"
                  strokeWidth="2.5"
                />
                <rect
                  x="76"
                  y="74"
                  width="48"
                  height="66"
                  rx="10"
                  fill="#60A5FA"
                  fillOpacity="0.35"
                />
                {/* Suitcase ridges */}
                <rect
                  x="82"
                  y="80"
                  width="7"
                  height="54"
                  rx="3.5"
                  fill="#DBEAFE"
                  fillOpacity="0.7"
                />
                <rect
                  x="96.5"
                  y="80"
                  width="7"
                  height="54"
                  rx="3.5"
                  fill="#DBEAFE"
                  fillOpacity="0.7"
                />
                <rect
                  x="111"
                  y="80"
                  width="7"
                  height="54"
                  rx="3.5"
                  fill="#DBEAFE"
                  fillOpacity="0.7"
                />
              </svg>
            </div>

            <h3 className="text-xl font-bold text-[#0F172A] mt-4 mb-2">
              No{" "}
              {activeTab === "UNSUCCESSFUL"
                ? "failed"
                : activeTab.toLowerCase()}{" "}
              trips yet
            </h3>
            <p className="text-sm text-[#64748B] max-w-xs leading-relaxed mb-7">
              Your next adventure is just a tap away. Book flights & hotels at
              exclusive fares.
            </p>
            <button
              onClick={() => navigate("/")}
              className="w-full max-w-sm bg-[#0066FF] hover:bg-[#0052CC] active:scale-[0.98] text-white py-3.5 px-6 rounded-xl font-semibold text-sm flex items-center justify-center gap-2 shadow-sm transition cursor-pointer"
            >
              <Send className="h-4 w-4" />
              <span>Explore Flights & Hotels</span>
            </button>

            {tabCounts.COMPLETED > 0 && activeTab !== "COMPLETED" && (
              <button
                type="button"
                onClick={() => setActiveTab("COMPLETED")}
                className="bg-[#EFF6FF] border border-[#DBEAFE] text-[#0066FF] px-4 py-2.5 rounded-xl text-sm font-medium flex items-center gap-2 mt-4 hover:bg-[#D6E4FF] transition cursor-pointer"
              >
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>
                  View {tabCounts.COMPLETED} Completed Trip
                  {tabCounts.COMPLETED === 1 ? "" : "s"}
                </span>
                <ArrowRight className="h-4 w-4 shrink-0" />
              </button>
            )}
          </div>
        ) : (
          <div className="pt-4 sm:pt-0 space-y-5 sm:space-y-6">
            {filteredBookings.map((booking: any) => {
              const isHotel = booking.type?.toUpperCase() === "HOTEL";
              const isExpanded = expandedBookingId === booking._id;
              const status = booking.status?.toUpperCase() || "PENDING";
              const bookingIdStr = booking.bookingId || booking._id;

              const statusBorderClass =
                status === "CONFIRMED"
                  ? "border-l-emerald-500"
                  : status === "PENDING"
                    ? "border-l-amber-500"
                    : "border-l-rose-500";

              // Airline & Route details
              const airline = getAirlineInfo(booking.details?.airline);
              const pnr =
                booking.details?.pnr || booking.pnr || booking.airlinePnr;
              const fromCode = (booking.details?.from || "DEL").toUpperCase();
              const toCode = (booking.details?.to || "BOM").toUpperCase();
              const fromCity =
                getCityName(fromCode) || booking.details?.fromCity || fromCode;
              const toCity =
                getCityName(toCode) || booking.details?.toCity || toCode;
              const travelDate = new Date(booking.date || booking.createdAt);
              const formattedDate = travelDate.toLocaleDateString("en-GB", {
                weekday: "short",
                day: "numeric",
                month: "short",
                year: "numeric",
              });
              const passengerCount = booking.details?.passengers?.length || 1;
              const primaryPassenger =
                booking.details?.passengers?.[0]?.name ||
                `${booking.details?.passengers?.[0]?.firstName || ""} ${booking.details?.passengers?.[0]?.lastName || ""}`.trim() ||
                user?.name ||
                "Passenger";
              const shortDate = travelDate.toLocaleDateString("en-GB", {
                weekday: "short",
                day: "numeric",
                month: "short",
              });
              const formatTimeHHMM = (raw?: string) => {
                if (!raw) return "";
                const str = String(raw).trim();
                const match = str.match(/(\d{1,2}:\d{2})/);
                if (match) return match[1].padStart(5, "0");
                const parsed = new Date(str);
                if (!isNaN(parsed.getTime())) {
                  return parsed.toLocaleTimeString("en-GB", {
                    hour: "2-digit",
                    minute: "2-digit",
                    hour12: false,
                  });
                }
                return str;
              };
              const formatDurationText = (raw?: string | number) => {
                if (raw === undefined || raw === null || raw === "") return "";
                const num = Number(raw);
                if (!isNaN(num) && num > 0) {
                  const hrs = Math.floor(num / 60);
                  const mins = num % 60;
                  if (hrs > 0 && mins > 0) return `${hrs}h ${mins}m`;
                  if (hrs > 0) return `${hrs}h`;
                  return `${mins}m`;
                }
                return String(raw);
              };
              const depTime = formatTimeHHMM(
                booking.details?.departureTime ||
                  booking.details?.segments?.[0]?.departureTime
              );
              const arrTime = formatTimeHHMM(
                booking.details?.arrivalTime ||
                  booking.details?.segments?.[
                    (booking.details?.segments?.length || 1) - 1
                  ]?.arrivalTime
              );
              const durationText = formatDurationText(booking.details?.duration);
              const fromTerminal =
                booking.details?.fromTerminal ||
                booking.details?.departureTerminal ||
                "";
              const toTerminal =
                booking.details?.toTerminal ||
                booking.details?.arrivalTerminal ||
                "";
              const cabinClass = booking.details?.cabinClass || "Economy Class";
              const flightNumber =
                booking.details?.flightNumber || `${airline.code}-841`;
              const statusDisplay =
                activeTab === "COMPLETED"
                  ? "Completed"
                  : status.charAt(0) + status.slice(1).toLowerCase();
              const isPositiveStatus =
                activeTab === "COMPLETED" || status === "CONFIRMED";
              const isPendingStatus = status === "PENDING";
              const mobileStatusBadgeClass = isPositiveStatus
                ? "bg-emerald-50 text-emerald-700"
                : isPendingStatus
                  ? "bg-amber-50 text-amber-700"
                  : "bg-rose-50 text-rose-700";
              const mobileStatusDotClass = isPositiveStatus
                ? "bg-emerald-500"
                : isPendingStatus
                  ? "bg-amber-500"
                  : "bg-rose-500";
              const shortBookingId =
                String(bookingIdStr).length > 16
                  ? `${String(bookingIdStr).slice(0, 14)}…`
                  : bookingIdStr;

              return (
                <div
                  key={booking._id}
                  className="bg-white rounded-2xl border border-[#E2E8F0] sm:border-slate-200/90 shadow-[0_2px_14px_rgba(15,23,42,0.06)] sm:shadow-[0_6px_24px_-6px_rgba(15,23,42,0.12)] sm:hover:shadow-[0_12px_32px_-6px_rgba(15,23,42,0.16)] transition-all duration-300 overflow-hidden"
                >
                  {/* ========== MOBILE BOARDING-PASS CARD (< sm) ========== */}
                  <div className="sm:hidden">
                    <div className="p-4">
                      {/* Row 1: Airline / Hotel & Status Pill */}
                      <div className="flex items-center justify-between gap-2 pb-3.5 border-b border-[#F1F5F9]">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="w-10 h-10 rounded-xl bg-white border border-slate-200/80 shadow-2xs flex items-center justify-center p-1.5 shrink-0">
                            {isHotel ? (
                              <Building2 size={20} className="text-indigo-600" />
                            ) : airline.logo ? (
                              <img
                                src={airline.logo}
                                alt={airline.name}
                                className="w-full h-full object-contain"
                              />
                            ) : (
                              <Plane size={18} className="text-[#0066FF]" />
                            )}
                          </div>
                          <div className="min-w-0">
                            <h4 className="text-[15px] font-bold text-[#0F172A] leading-tight truncate">
                              {isHotel
                                ? booking.details?.hotelName || "Hotel Stay"
                                : airline.name}
                            </h4>
                            <p className="text-xs text-[#64748B] font-medium truncate mt-0.5">
                              {isHotel
                                ? booking.details?.roomType || "Standard Room"
                                : `${flightNumber} • ${cabinClass}`}
                            </p>
                          </div>
                        </div>

                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold shrink-0 ${mobileStatusBadgeClass}`}
                        >
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${mobileStatusDotClass}`}
                          />
                          {statusDisplay}
                        </span>
                      </div>

                      {/* Row 2: Route Times & Path (Flights) or Dates (Hotels) */}
                      {isHotel ? (
                        <div className="mt-4 flex items-center justify-between gap-2 text-xs">
                          <div>
                            <span className="text-[10px] font-semibold uppercase tracking-wider text-[#94A3B8] block">
                              Check-in
                            </span>
                            <span className="text-sm font-bold text-[#0F172A]">
                              {booking.details?.checkIn
                                ? new Date(
                                    booking.details.checkIn
                                  ).toLocaleDateString("en-GB", {
                                    day: "numeric",
                                    month: "short",
                                  })
                                : "N/A"}
                            </span>
                          </div>
                          <ArrowRight size={14} className="text-[#94A3B8]" />
                          <div className="text-right">
                            <span className="text-[10px] font-semibold uppercase tracking-wider text-[#94A3B8] block">
                              Check-out
                            </span>
                            <span className="text-sm font-bold text-[#0F172A]">
                              {booking.details?.checkOut
                                ? new Date(
                                    booking.details.checkOut
                                  ).toLocaleDateString("en-GB", {
                                    day: "numeric",
                                    month: "short",
                                  })
                                : "N/A"}
                            </span>
                          </div>
                        </div>
                      ) : (
                        <div className="mt-4 flex items-center justify-between gap-2">
                          {/* Origin */}
                          <div className="min-w-[78px] text-left">
                            {depTime && (
                              <span className="text-[22px] font-extrabold text-[#0F172A] leading-none tracking-tight block">
                                {depTime}
                              </span>
                            )}
                            <span
                              className={`${depTime ? "text-xs font-bold text-[#334155] mt-1" : "text-2xl font-black text-[#0F172A]"} block`}
                            >
                              {fromCode}
                            </span>
                            <span className="text-[11px] text-[#64748B] block truncate max-w-[92px]">
                              {fromCity}
                            </span>
                            {fromTerminal && (
                              <span className="text-[10px] text-[#94A3B8] block leading-tight">
                                {fromTerminal}
                              </span>
                            )}
                          </div>

                          {/* Center Flight Path */}
                          <div className="flex-1 px-2 text-center min-w-[100px]">
                            {durationText && (
                              <span className="text-[11px] font-medium text-[#64748B] block mb-1 whitespace-nowrap">
                                {durationText}
                              </span>
                            )}
                            <div className="relative flex items-center justify-center h-5">
                              <span className="w-1.5 h-1.5 rounded-full bg-slate-300 shrink-0" />
                              <div className="flex-1 border-t border-dashed border-slate-300 mx-1" />
                              <Plane
                                size={15}
                                className="text-[#0066FF] rotate-90 shrink-0"
                              />
                              <div className="flex-1 border-t border-dashed border-slate-300 mx-1" />
                              <span className="w-1.5 h-1.5 rounded-full bg-slate-300 shrink-0" />
                            </div>
                            <span className="text-[11px] font-semibold text-emerald-600 block mt-1 whitespace-nowrap">
                              Non-stop
                            </span>
                          </div>

                          {/* Destination */}
                          <div className="min-w-[78px] text-right">
                            {arrTime && (
                              <span className="text-[22px] font-extrabold text-[#0F172A] leading-none tracking-tight block">
                                {arrTime}
                              </span>
                            )}
                            <span
                              className={`${arrTime ? "text-xs font-bold text-[#334155] mt-1" : "text-2xl font-black text-[#0F172A]"} block`}
                            >
                              {toCode}
                            </span>
                            <span className="text-[11px] text-[#64748B] block truncate max-w-[92px] ml-auto">
                              {toCity}
                            </span>
                            {toTerminal && (
                              <span className="text-[10px] text-[#94A3B8] block leading-tight">
                                {toTerminal}
                              </span>
                            )}
                          </div>
                        </div>
                      )}

                      {/* Row 3: DATE | PNR | FARE Info Strip */}
                      <div className="mt-4 bg-[#F8FAFC] border border-[#F1F5F9] rounded-xl px-3.5 py-3 grid grid-cols-3 gap-2 items-center">
                        <div>
                          <span className="text-[10px] font-semibold uppercase tracking-wider text-[#94A3B8] block mb-1">
                            Date
                          </span>
                          <span className="text-[13px] font-bold text-[#0F172A] whitespace-nowrap">
                            {shortDate.replace(/^(\w{3})\s/, "$1, ")}
                          </span>
                        </div>

                        <div className="text-center">
                          <span className="text-[10px] font-semibold uppercase tracking-wider text-[#94A3B8] block mb-1">
                            PNR
                          </span>
                          {pnr ? (
                            <button
                              type="button"
                              onClick={() =>
                                handleCopy(pnr, booking._id + "-mpnr")
                              }
                              className="inline-flex items-center gap-1.5 text-[13px] font-bold text-[#0F172A] font-mono cursor-pointer"
                            >
                              <span>{pnr}</span>
                              {copiedId === booking._id + "-mpnr" ? (
                                <Check
                                  size={11}
                                  className="text-emerald-600 shrink-0"
                                />
                              ) : (
                                <Copy
                                  size={11}
                                  className="text-[#94A3B8] shrink-0"
                                />
                              )}
                            </button>
                          ) : (
                            <span className="text-[13px] font-bold text-[#94A3B8]">
                              —
                            </span>
                          )}
                        </div>

                        <div className="text-right">
                          <span className="text-[10px] font-semibold uppercase tracking-wider text-[#94A3B8] block mb-1">
                            Fare
                          </span>
                          <span className="text-[13px] font-extrabold text-[#0F172A]">
                            ₹{booking.totalAmount?.toLocaleString("en-IN") || "0"}
                          </span>
                        </div>
                      </div>

                      {/* Row 4: Passenger / Baggage / Booking ID */}
                      <div className="mt-3 flex flex-wrap items-center justify-between gap-x-2 gap-y-1 text-[11px] text-[#64748B]">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="inline-flex items-center gap-1 truncate max-w-[125px]">
                            <Users size={12} className="text-[#94A3B8] shrink-0" />
                            <span className="truncate font-medium text-[#334155]">
                              {primaryPassenger}
                              {passengerCount > 1
                                ? ` +${passengerCount - 1}`
                                : ""}
                            </span>
                          </span>
                          {!isHotel && (
                            <span className="inline-flex items-center gap-1 shrink-0">
                              <Briefcase
                                size={11}
                                className="text-[#94A3B8] shrink-0"
                              />
                              <span>
                                {booking.details?.baggage || "15kg • 7kg"}
                              </span>
                            </span>
                          )}
                        </div>

                        <button
                          type="button"
                          onClick={() =>
                            handleCopy(bookingIdStr, booking._id + "-mbid")
                          }
                          className="inline-flex items-center gap-1 font-mono text-[10px] text-[#64748B] cursor-pointer shrink-0"
                        >
                          <span>ID: {shortBookingId}</span>
                          {copiedId === booking._id + "-mbid" ? (
                            <Check size={11} className="text-emerald-600" />
                          ) : (
                            <Copy size={11} className="text-[#94A3B8]" />
                          )}
                        </button>
                      </div>
                    </div>

                    {/* Perforated Ticket Divider with Notches */}
                    <div className="relative flex items-center">
                      <span className="w-3.5 h-3.5 rounded-full bg-[#F1F5F9] border-r border-[#E2E8F0] -ml-2 shrink-0" />
                      <div className="flex-1 border-t border-dashed border-[#E2E8F0]" />
                      <span className="w-3.5 h-3.5 rounded-full bg-[#F1F5F9] border-l border-[#E2E8F0] -mr-2 shrink-0" />
                    </div>

                    {/* Row 5: Actions Footer */}
                    <div className="px-4 py-3 flex items-center justify-between gap-2">
                      {status !== "PENDING" ? (
                        <button
                          type="button"
                          onClick={() => setTicketModalBooking(booking)}
                          className="inline-flex items-center gap-1.5 bg-[#EFF6FF] hover:bg-[#DBEAFE] border border-[#DBEAFE] text-[#0066FF] px-3.5 py-2 rounded-full text-xs font-semibold transition cursor-pointer"
                        >
                          <Download size={13} />
                          <span>Download E-Ticket</span>
                        </button>
                      ) : (
                        <span className="text-xs font-semibold text-amber-600">
                          Awaiting Confirmation
                        </span>
                      )}

                      <button
                        type="button"
                        onClick={() => toggleExpand(booking._id)}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#0066FF] hover:text-[#0052CC] transition cursor-pointer shrink-0"
                      >
                        <span>
                          {isExpanded ? "Hide Details" : "View Details"}
                        </span>
                        <ChevronRight
                          size={14}
                          className={`transition-transform ${isExpanded ? "rotate-90" : ""}`}
                        />
                      </button>
                    </div>
                  </div>

                  {/* ========== DESKTOP CARD (>= sm) ========== */}
                  <div className="hidden sm:block">
                  {/* Top Bar: Status, Booking ID, PNR, Total Fare */}
                  <div className="px-4 sm:px-5 py-3.5 sm:py-4 bg-slate-50 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-center justify-between sm:justify-start gap-3 w-full sm:w-auto">
                      {/* Status Pill */}
                      <span
                        className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] sm:text-xs font-black tracking-wide uppercase border ${
                          status === "CONFIRMED"
                            ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                            : status === "PENDING"
                              ? "bg-amber-50 text-amber-700 border-amber-200"
                              : "bg-rose-50 text-rose-700 border-rose-200"
                        }`}
                      >
                        <span
                          className={`w-2 h-2 rounded-full ${
                            status === "CONFIRMED"
                              ? "bg-emerald-500 animate-pulse"
                              : status === "PENDING"
                                ? "bg-amber-500"
                                : "bg-rose-500"
                          }`}
                        />
                        {status}
                      </span>

                      {/* Mobile Total Price (aligned right of status pill) */}
                      <div className="text-right sm:hidden">
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block leading-none">
                          Total Fare
                        </span>
                        <span className="text-lg font-black text-slate-900 tracking-tight">
                          ₹{booking.totalAmount?.toLocaleString("en-IN") || "0"}
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 sm:gap-3">
                      {/* Booking ID Pill */}
                      <div className="flex items-center gap-1.5 bg-white border border-slate-200 rounded-lg px-2.5 py-1 text-[11px] sm:text-xs text-slate-600 font-semibold shadow-2xs max-w-full">
                        <span className="text-slate-400 font-medium shrink-0">
                          ID:
                        </span>
                        <span className="font-mono font-bold text-slate-800 truncate max-w-[170px] sm:max-w-none">
                          {bookingIdStr}
                        </span>
                        <button
                          onClick={() =>
                            handleCopy(bookingIdStr, booking._id + "-bid")
                          }
                          className="text-slate-400 hover:text-blue-600 transition ml-0.5 shrink-0"
                          title="Copy Booking ID"
                        >
                          {copiedId === booking._id + "-bid" ? (
                            <Check size={13} className="text-emerald-600" />
                          ) : (
                            <Copy size={13} />
                          )}
                        </button>
                      </div>

                      {/* Airline PNR Badge */}
                      {pnr && (
                        <div className="flex items-center gap-1.5 bg-blue-50 border border-blue-200/80 rounded-lg px-2.5 py-1 text-[11px] sm:text-xs text-blue-900 font-bold">
                          <span className="text-blue-600/80 font-medium uppercase text-[10px] tracking-wider">
                            PNR:
                          </span>
                          <span className="font-mono font-black">{pnr}</span>
                          <button
                            onClick={() =>
                              handleCopy(pnr, booking._id + "-pnr")
                            }
                            className="text-blue-400 hover:text-blue-800 transition ml-0.5"
                            title="Copy PNR"
                          >
                            {copiedId === booking._id + "-pnr" ? (
                              <Check size={13} className="text-emerald-600" />
                            ) : (
                              <Copy size={13} />
                            )}
                          </button>
                        </div>
                      )}
                    </div>

                    {/* Desktop Total Price */}
                    <div className="hidden sm:block text-right shrink-0">
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                        Total Fare
                      </span>
                      <span className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                        ₹{booking.totalAmount?.toLocaleString("en-IN") || "0"}
                      </span>
                    </div>
                  </div>

                  {/* Main Journey Row */}
                  <div className="p-5 sm:p-7">
                    {isHotel ? (
                      /* Hotel Summary */
                      <div className="flex flex-col md:flex-row gap-6 items-start">
                        <div className="w-14 h-14 rounded-2xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600 shrink-0">
                          <Building2 size={28} />
                        </div>
                        <div className="flex-1 space-y-2">
                          <h3 className="text-xl font-black text-slate-900">
                            {booking.details?.hotelName || "Luxury Hotel Stay"}
                          </h3>
                          <p className="text-xs text-slate-500 font-medium flex items-center gap-1">
                            <MapPin size={13} className="text-slate-400" />
                            <span>
                              {booking.details?.address ||
                                "Prime City Location"}
                            </span>
                          </p>
                          <div className="flex flex-wrap gap-4 pt-2 text-xs font-semibold text-slate-700">
                            <div className="bg-slate-50 border border-slate-100 rounded-xl px-3 py-1.5">
                              <span className="text-slate-400 block text-[10px] uppercase font-bold">
                                Check-in
                              </span>
                              <span>
                                {booking.details?.checkIn
                                  ? new Date(
                                      booking.details.checkIn,
                                    ).toLocaleDateString("en-GB")
                                  : "N/A"}
                              </span>
                            </div>
                            <div className="bg-slate-50 border border-slate-100 rounded-xl px-3 py-1.5">
                              <span className="text-slate-400 block text-[10px] uppercase font-bold">
                                Check-out
                              </span>
                              <span>
                                {booking.details?.checkOut
                                  ? new Date(
                                      booking.details?.checkOut,
                                    ).toLocaleDateString("en-GB")
                                  : "N/A"}
                              </span>
                            </div>
                            <div className="bg-slate-50 border border-slate-100 rounded-xl px-3 py-1.5">
                              <span className="text-slate-400 block text-[10px] uppercase font-bold">
                                Room & Guests
                              </span>
                              <span>
                                {booking.details?.roomType || "Standard"} ·{" "}
                                {booking.details?.guests || 1} Guest(s)
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>
                    ) : (
                      /* Flight Summary Ticket Card */
                      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
                        {/* Airline Logo & Name */}
                        <div className="lg:col-span-3 flex items-center gap-3.5">
                          <div className="w-14 h-14 rounded-2xl bg-white border border-slate-200/90 shadow-2xs flex items-center justify-center p-2 shrink-0">
                            {airline.logo ? (
                              <img
                                src={airline.logo}
                                alt={airline.name}
                                className="w-full h-full object-contain"
                              />
                            ) : (
                              <Plane size={24} className="text-blue-600" />
                            )}
                          </div>
                          <div>
                            <h4 className="font-black text-base text-slate-900 leading-snug">
                              {airline.name}
                            </h4>
                            <p className="text-xs font-bold text-slate-500 uppercase tracking-wider mt-0.5">
                              {booking.details?.flightNumber ||
                                `${airline.code}-841`}
                            </p>
                            <span className="inline-block mt-1 text-[10px] font-bold bg-slate-100 text-slate-600 px-2 py-0.5 rounded-md">
                              Economy Class
                            </span>
                          </div>
                        </div>

                        {/* Origin -> Route Duration -> Destination */}
                        <div className="lg:col-span-6 bg-slate-50/60 border border-slate-100 rounded-2xl p-4 sm:p-5">
                          <div className="flex items-center justify-between gap-4">
                            {/* Origin */}
                            <div className="text-left min-w-[80px]">
                              <span className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight block">
                                {fromCode}
                              </span>
                              <span
                                className="text-xs font-bold text-slate-600 truncate block max-w-[110px]"
                                title={fromCity}
                              >
                                {fromCity}
                              </span>
                              <span className="text-[10px] font-medium text-slate-400 block mt-0.5">
                                Terminal 1D
                              </span>
                            </div>

                            {/* Dotted Flight Path Graphic */}
                            <div className="flex-1 px-2 sm:px-5 text-center">
                              <span className="text-[11px] font-bold text-slate-500 block">
                                {formattedDate}
                              </span>
                              <div className="h-9 relative flex items-center justify-center my-1.5">
                                <div className="w-full border-t-2 border-dashed border-slate-300"></div>
                                <div className="absolute w-8 h-8 rounded-full bg-blue-50 border border-blue-200 flex items-center justify-center text-blue-600 shadow-2xs">
                                  <Plane
                                    size={15}
                                    className="rotate-90 transform"
                                  />
                                </div>
                              </div>
                              <span className="text-[10px] font-black text-emerald-600 uppercase tracking-wider block">
                                Non-Stop Flight
                              </span>
                            </div>

                            {/* Destination */}
                            <div className="text-right min-w-[80px]">
                              <span className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight block">
                                {toCode}
                              </span>
                              <span
                                className="text-xs font-bold text-slate-600 truncate block max-w-[110px]"
                                title={toCity}
                              >
                                {toCity}
                              </span>
                              <span className="text-[10px] font-medium text-slate-400 block mt-0.5">
                                Terminal 2
                              </span>
                            </div>
                          </div>
                        </div>

                        {/* Passenger & Baggage Chip Details */}
                        <div className="lg:col-span-3 border-l-0 lg:border-l border-slate-100 lg:pl-6 space-y-2">
                          <div className="flex items-center gap-2 text-xs text-slate-600">
                            <Users
                              size={14}
                              className="text-blue-600 shrink-0"
                            />
                            <span className="truncate font-semibold text-slate-800">
                              {primaryPassenger}
                            </span>
                            {passengerCount > 1 && (
                              <span className="text-[10px] font-bold bg-blue-50 text-blue-700 px-1.5 py-0.5 rounded-full shrink-0">
                                +{passengerCount - 1} more
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-2 text-xs text-slate-500 font-medium">
                            <ShieldCheck
                              size={14}
                              className="text-emerald-500 shrink-0"
                            />
                            <span>15kg Check-in · 7kg Cabin</span>
                          </div>
                          <div className="text-[11px] text-slate-400 font-medium">
                            Booked on:{" "}
                            {new Date(booking.createdAt).toLocaleDateString(
                              "en-GB",
                              { day: "2-digit", month: "short" },
                            )}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Actions Footer Bar */}
                  <div className="px-5 sm:px-7 py-3.5 bg-slate-50/70 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
                    {/* View Details Accordion Trigger */}
                    <button
                      onClick={() => toggleExpand(booking._id)}
                      className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-700 hover:text-blue-600 transition cursor-pointer py-1.5"
                    >
                      <span>
                        {isExpanded ? "Hide Details" : "View Flight Details"}
                      </span>
                      {isExpanded ? (
                        <ChevronUp size={15} />
                      ) : (
                        <ChevronDown size={15} />
                      )}
                    </button>

                    {/* Action Buttons */}
                    <div className="flex flex-wrap items-center gap-2">
                      {/* Cancel Booking (Only for upcoming active bookings) */}
                      {activeTab === "UPCOMING" && status === "CONFIRMED" && (
                        <button
                          onClick={() => setCancellationBookingId(booking._id)}
                          className="inline-flex items-center gap-1.5 bg-rose-50 hover:bg-rose-100/80 text-rose-700 border border-rose-200/80 px-3.5 py-2 rounded-xl text-xs font-bold transition cursor-pointer"
                        >
                          <XCircle size={14} />
                          <span>Cancel Booking</span>
                        </button>
                      )}

                      {/* Web Check-in */}
                      {!isHotel && status === "CONFIRMED" && (
                        <button
                          onClick={() => {
                            toast.success(
                              `Redirecting to ${airline.name} Web Check-in...`,
                            );
                            setTimeout(() => {
                              window.open(
                                "https://www.google.com/search?q=web+check+in+" +
                                  encodeURIComponent(airline.name),
                                "_blank",
                              );
                            }, 1000);
                          }}
                          className="inline-flex items-center gap-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 px-3.5 py-2 rounded-xl text-xs font-bold transition shadow-2xs cursor-pointer"
                        >
                          <Plane size={14} />
                          <span>Web Check-in</span>
                        </button>
                      )}

                      {/* Invoice */}
                      {status !== "PENDING" && (
                        <button
                          onClick={() => {
                            const basePath = user?.roles?.includes("B2B_AGENT")
                              ? "/agent-portal"
                              : user?.roles?.includes("SUPER_ADMIN")
                                ? "/admin"
                                : user?.roles?.includes("SUB_ADMIN")
                                  ? "/sub-admin"
                                  : "/dashboard";
                            navigate(`${basePath}/invoice/${booking._id}`);
                          }}
                          className="inline-flex items-center gap-1.5 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 px-3.5 py-2 rounded-xl text-xs font-bold transition shadow-2xs cursor-pointer"
                        >
                          <FileText size={14} className="text-slate-500" />
                          <span>Invoice</span>
                        </button>
                      )}

                      {/* E-Ticket (Primary CTA) */}
                      {status !== "PENDING" && (
                        <button
                          onClick={() => setTicketModalBooking(booking)}
                          className="inline-flex items-center gap-1.5 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-xl text-xs font-bold transition shadow-sm shadow-blue-600/20 cursor-pointer"
                        >
                          <Ticket size={14} />
                          <span>E-Ticket</span>
                        </button>
                      )}
                    </div>
                  </div>
                  </div>

                  {/* Expanded Flight / Hotel Details Sheet */}
                  {isExpanded && (
                    <div className="border-t border-slate-100 p-6 bg-slate-50/50 space-y-5 animate-in fade-in duration-200">
                      {isHotel ? (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-2xs">
                            <h5 className="text-xs font-bold uppercase text-slate-400 tracking-wider mb-2">
                              Guest Information
                            </h5>
                            <p className="text-sm font-bold text-slate-800">
                              {booking.details?.contactDetails?.name ||
                                user?.name}
                            </p>
                            <p className="text-xs text-slate-500 mt-1">
                              {booking.details?.contactDetails?.email ||
                                user?.email}
                            </p>
                            <p className="text-xs text-slate-500">
                              {booking.details?.contactDetails?.phone ||
                                user?.phone}
                            </p>
                          </div>
                          <div className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-2xs">
                            <h5 className="text-xs font-bold uppercase text-slate-400 tracking-wider mb-2">
                              Hotel Policy & Timing
                            </h5>
                            <p className="text-xs text-slate-600">
                              Standard Check-in: <strong>02:00 PM</strong>
                            </p>
                            <p className="text-xs text-slate-600 mt-1">
                              Standard Check-out: <strong>11:00 AM</strong>
                            </p>
                            <p className="text-xs text-slate-500 mt-2">
                              Government approved photo ID required during
                              check-in.
                            </p>
                          </div>
                        </div>
                      ) : (
                        <div className="space-y-4">
                          {/* Passenger List Cards */}
                          <div className="bg-white rounded-xl border border-slate-200/80 p-4 shadow-2xs">
                            <h5 className="text-xs font-black uppercase text-slate-500 tracking-wider mb-3 flex items-center justify-between">
                              <span>Passenger Itinerary & Assigned Seats</span>
                              <span className="text-[11px] font-bold text-blue-600">
                                {booking.details?.passengers?.length || 1} Total
                              </span>
                            </h5>

                            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                              {(
                                booking.details?.passengers || [
                                  { name: user?.name || "Passenger" },
                                ]
                              ).map((p: any, idx: number) => {
                                const seat =
                                  booking.details?.seats?.[idx] ||
                                  p.seat ||
                                  "Assigned at Check-in";
                                const fullName =
                                  p.name ||
                                  `${p.title || ""} ${p.firstName || ""} ${p.lastName || ""}`.trim() ||
                                  `Passenger ${idx + 1}`;
                                return (
                                  <div
                                    key={idx}
                                    className="bg-slate-50 border border-slate-200/70 rounded-xl p-3 flex items-center justify-between gap-2"
                                  >
                                    <div className="min-w-0">
                                      <p className="text-xs font-bold text-slate-800 truncate">
                                        {idx + 1}. {fullName}
                                      </p>
                                      <p className="text-[10px] text-slate-400 uppercase font-semibold">
                                        {p.type || "Adult"}
                                      </p>
                                    </div>
                                    <span className="text-xs font-mono font-bold bg-white border border-slate-200 text-slate-700 px-2 py-0.5 rounded shadow-2xs shrink-0">
                                      {seat}
                                    </span>
                                  </div>
                                );
                              })}
                            </div>
                          </div>

                          {/* Important Airport Guidelines */}
                          <div className="bg-blue-50/50 border border-blue-100 rounded-xl p-4 flex items-start gap-3 text-xs text-blue-900">
                            <ShieldCheck
                              size={18}
                              className="text-blue-600 shrink-0 mt-0.5"
                            />
                            <div>
                              <p className="font-bold">
                                Important Travel Guidelines:
                              </p>
                              <p className="text-blue-800/80 mt-0.5">
                                Please reach the airport at least 2 hours before
                                domestic flight departure. Web check-in opens 48
                                hours prior to flight departure. Carry a valid
                                government photo ID card.
                              </p>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Cancellation Modal */}
      {cancellationBookingId && (
        <CancellationModal
          bookingId={cancellationBookingId}
          onClose={() => setCancellationBookingId(null)}
          onSuccess={() => {
            setCancellationBookingId(null);
            fetchBookings();
          }}
        />
      )}

      {/* E-Ticket Preview Modal */}
      {ticketModalBooking && (
        <ETicketModal
          booking={ticketModalBooking}
          onClose={() => setTicketModalBooking(null)}
        />
      )}
    </div>
  );
}
