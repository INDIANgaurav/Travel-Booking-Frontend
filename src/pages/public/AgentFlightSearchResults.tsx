import React, { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import toast from 'react-hot-toast';
import { Plane, Building2, Shield, ShieldCheck, CreditCard, Compass, ChevronDown, Check, ArrowLeft, LogOut, Search, Clock, MoreHorizontal, ChevronLeft, ChevronRight, X, User, Users, Smile, Baby, ArrowRightLeft, Tag, Filter, Briefcase } from 'lucide-react';
import { useDispatch, useSelector } from 'react-redux';
import {  logout, logoutUserThunk } from '../../store/authSlice';
import CustomCalendar from '../../components/common/CustomCalendar';
import DualMonthCalendar from '../../components/ui/DualMonthCalendar';
import TravellerPicker from '../../components/common/TravellerPicker';
import CityPicker from '../../components/common/CityPicker';
import TripTypePicker from '../../components/common/TripTypePicker';
import { format } from 'date-fns';
import B2BMobileBottomNav from '../../components/layout/B2BMobileBottomNav';
import api from '../../services/api';
import { getCityName } from '../../utils/airportCities';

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
  isSeriesFare?: boolean;
  agentCommission?: number;
  seatsAvailable?: number;
  availableSeats?: number;
  adultPrice?: number;
  childPrice?: number;
  infantPrice?: number;
  checkinBaggage?: string;
  cabinBaggage?: string;
  cabinClass?: string;
  mealsIncluded?: boolean;
  isRefundable?: boolean;
  refundable?: boolean | string;
  fareRules?: any[];
  segments?: {
    origin: string;
    destination: string;
    airline: string;
    flightNo: string;
    departureTime: string;
    arrivalTime: string;
    duration: number;
    departureTerminal?: string;
    arrivalTerminal?: string;
  }[];
}

export default function AgentFlightSearchResults(props: any) {
  const dispatch = useDispatch();
  const {
    from, setFrom, to, setTo, date, setDate, tripType, setTripType, returnDate, setReturnDate,
    adults, setAdults, children, setChildren, infants, setInfants, cabinClass, setCabinClass,
    nonStopFilter, setNonStopFilter, morningFilter, setMorningFilter, sortBy, setSortBy,
    outboundFlights, returnFlights, loading, selectedOutbound, setSelectedOutbound,
    selectedReturn, setSelectedReturn, showFlightDetails, setShowFlightDetails,
    sortedOutboundFlights, cheapestFlight, nonStopFlight, preferFlight,
    handleSearch, getDisplayPrice, navigate, setHasSearched
  } = props;

  const [activeDatePicker, setActiveDatePicker] = useState<'depart' | 'return' | null>(null);
  const [isTravellerPickerOpen, setIsTravellerPickerOpen] = useState(false);
  const [isFromPickerOpen, setIsFromPickerOpen] = useState(false);
  const [isToPickerOpen, setIsToPickerOpen] = useState(false);
  const [isTripTypePickerOpen, setIsTripTypePickerOpen] = useState(false);

  const closeAllPickers = () => {
    setActiveDatePicker(null);
    setIsTravellerPickerOpen(false);
    setIsFromPickerOpen(false);
    setIsToPickerOpen(false);
    setIsTripTypePickerOpen(false);
  };

  const formatTime = (d: string) => new Date(d).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false });
  const formatDuration = (mins: number) => `${Math.floor(mins / 60)}h ${mins % 60}m`;
  
  const loggedInUser = useSelector((state: any) => state.auth?.user) || props.user;
  const agentName = loggedInUser?.companyName || (loggedInUser?.firstName ? `${loggedInUser.firstName} ${loggedInUser.lastName || ''}`.trim() : loggedInUser?.name) || '';
  const agentInitial = (agentName.charAt(0) || '').toUpperCase();
  const agentCode = loggedInUser?.agencyCode || loggedInUser?.agencyId || (loggedInUser?._id ? `UPTF${loggedInUser._id.slice(-6).toUpperCase()}` : '');
  const agentBalance = loggedInUser?.walletBalance ?? loggedInUser?.balance ?? 0;

  const [moreFaresFlight, setMoreFaresFlight] = useState<Flight | null>(null);
  const [selectedFareType, setSelectedFareType] = useState<string>('INSTANT FARE');

  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [showMobileFilters, setShowMobileFilters] = useState(false);
  const profileRef = useRef<HTMLDivElement>(null);
  const [showMoreMenu, setShowMoreMenu] = useState(false);
  const moreRef = useRef<HTMLDivElement>(null);

  const [progress, setProgress] = useState(0);

  // New UI states
  const [expandedFlightId, setExpandedFlightId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<string>('FLIGHT DETAIL');
  const [showFareRulesForFlight, setShowFareRulesForFlight] = useState<Flight | null>(null);
  const [isSearchModalOpen, setIsSearchModalOpen] = useState(false);

  // B2B Feature States
  const [showIncentive, setShowIncentive] = useState<boolean>(() => {
    return localStorage.getItem('b2b_show_incentive') === 'true'; // Default is false (Customer Safe Mode)
  });
  // Agent Customer Markup State & Dynamic Rule Fetcher
  const [applyMarkup, setApplyMarkup] = useState<boolean>(() => {
    return localStorage.getItem('b2b_apply_markup') !== 'false'; // Default is true (Customer View Mode)
  });
  const [agentMarkups, setAgentMarkups] = useState<any[]>([]);

  useEffect(() => {
    api.get('/api/markup')
      .then(res => {
        if (Array.isArray(res.data)) {
          setAgentMarkups(res.data);
        }
      })
      .catch(err => {
        console.error('Failed to load agent markup rules:', err);
      });
  }, []);

  const getFlightMarkup = (airline?: string, rawPrice: number = 0): number => {
    if (!applyMarkup || !agentMarkups.length) return 0;
    const activeRules = agentMarkups.filter(r => r.status === 'ACTIVE');
    if (!activeRules.length) return 0;

    // 1. Specific airline rule match (e.g. IndiGo, SpiceJet)
    const specific = activeRules.find(r => 
      airline && r.operator && r.operator !== 'ALL' && r.operator !== 'All Airlines' &&
      (r.operator.trim().toLowerCase() === airline.trim().toLowerCase() ||
       airline.trim().toLowerCase().includes(r.operator.trim().toLowerCase()))
    );
    // 2. Fallback to 'ALL' / All Airlines rule
    const generic = activeRules.find(r => 
      !r.operator || r.operator === 'ALL' || r.operator === 'All Airlines' || r.airline === 'ALL'
    );
    const rule = specific || generic;
    if (!rule) return 0;

    if (rule.type === 'percentage') {
      let val = Math.round((rawPrice * Number(rule.value || 0)) / 100);
      if (rule.min && val < rule.min) val = rule.min;
      if (rule.max && val > rule.max) val = rule.max;
      return val;
    }
    return Number(rule.value || 0);
  };

  const getEffectivePrice = (rawPrice: number, airline?: string): number => {
    const base = getDisplayPrice ? getDisplayPrice(rawPrice) : rawPrice;
    return base + getFlightMarkup(airline, base);
  };

  const [filterRefundable, setFilterRefundable] = useState<'ALL' | 'REFUNDABLE' | 'NON_REFUNDABLE'>('ALL');
  const [filterStops, setFilterStops] = useState<number | null>(null);
  const [filterDepTime, setFilterDepTime] = useState<string | null>(null);
  const [filterArrTime, setFilterArrTime] = useState<string | null>(null);
  const [selectedAirlines, setSelectedAirlines] = useState<string[]>([]);

  // Helper for accurate flight refundability detection across Series Fares, AirIQ and GAPI
  const isFlightRefundable = (f: any): boolean => {
    if (!f) return false;
    if (f.isSeriesFare) return false;
    if (typeof f.isRefundable === 'boolean') return f.isRefundable;
    if (typeof f.refundable === 'boolean') return f.refundable;
    if (typeof f.refundable === 'string') {
      return !f.refundable.toLowerCase().includes('non');
    }
    if (typeof f.fareType === 'string' && f.fareType.toUpperCase().includes('INSTANT')) {
      return false;
    }
    return false;
  };

  // Navigation handlers for Previous Day / Next Day
  const handlePrevDay = () => {
    try {
      const parts = (date || '').split('-');
      const currentDate = parts.length === 3 
        ? new Date(parseInt(parts[0]), parseInt(parts[1]) - 1, parseInt(parts[2])) 
        : new Date(date);
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      const prev = new Date(currentDate);
      prev.setDate(prev.getDate() - 1);
      if (prev < today) {
        toast.error('Cannot select a past date');
        return;
      }
      const newDateStr = format(prev, 'yyyy-MM-dd');
      setDate(newDateStr);
      toast.loading(`Loading flights for ${format(prev, 'dd MMM yyyy')}...`, { id: 'date-shift', duration: 1500 });
      if (handleSearch) {
        handleSearch({ date: newDateStr } as any);
      }
    } catch (e) {
      console.error('Error shifting date backwards', e);
    }
  };

  const handleNextDay = () => {
    try {
      const parts = (date || '').split('-');
      const currentDate = parts.length === 3 
        ? new Date(parseInt(parts[0]), parseInt(parts[1]) - 1, parseInt(parts[2])) 
        : new Date(date);
      const next = new Date(currentDate);
      next.setDate(next.getDate() + 1);
      const newDateStr = format(next, 'yyyy-MM-dd');
      setDate(newDateStr);
      toast.loading(`Loading flights for ${format(next, 'dd MMM yyyy')}...`, { id: 'date-shift', duration: 1500 });
      if (handleSearch) {
        handleSearch({ date: newDateStr } as any);
      }
    } catch (e) {
      console.error('Error shifting date forwards', e);
    }
  };

  // Dynamic Available Airlines extracted from outboundFlights
  const availableAirlines = React.useMemo(() => {
    const list = outboundFlights || [];
    const map = new Map<string, { name: string; count: number; minPrice: number }>();
    list.forEach((f: any) => {
      const name = f.airline || 'Other';
      const effPrice = getEffectivePrice(f.price, f.airline);
      const cur = map.get(name) || { name, count: 0, minPrice: effPrice };
      cur.count += 1;
      if (effPrice < cur.minPrice) cur.minPrice = effPrice;
      map.set(name, cur);
    });
    return Array.from(map.values());
  }, [outboundFlights, applyMarkup, agentMarkups]);

  const hasActiveFilters = filterRefundable !== 'ALL' || filterStops !== null || filterDepTime !== null || filterArrTime !== null || selectedAirlines.length > 0;

  const handleResetFilters = () => {
    setFilterRefundable('ALL');
    setFilterStops(null);
    setFilterDepTime(null);
    setFilterArrTime(null);
    setSelectedAirlines([]);
  };

  const toggleAirlineFilter = (airlineName: string) => {
    setSelectedAirlines(prev => 
      prev.includes(airlineName) ? prev.filter(a => a !== airlineName) : [...prev, airlineName]
    );
  };

  // Filter application helper
  const applyFilters = (flightsToFilter: any[]) => {
    if (!flightsToFilter) return [];
    return flightsToFilter.filter((f: any) => {
      // 1. Refundable
      const isRef = isFlightRefundable(f);
      if (filterRefundable === 'REFUNDABLE' && !isRef) return false;
      if (filterRefundable === 'NON_REFUNDABLE' && isRef) return false;

      // 2. Stops
      if (filterStops !== null) {
        if (filterStops === 2 && (f.stops ?? 0) < 2) return false;
        if (filterStops !== 2 && (f.stops ?? 0) !== filterStops) return false;
      }

      // 3. Departure Time
      if (filterDepTime) {
        const h = new Date(f.departureTime).getHours();
        if (filterDepTime === '00-06' && !(h >= 0 && h < 6)) return false;
        if (filterDepTime === '06-12' && !(h >= 6 && h < 12)) return false;
        if (filterDepTime === '12-18' && !(h >= 12 && h < 18)) return false;
        if (filterDepTime === '18-00' && !(h >= 18 && h < 24)) return false;
      }

      // 4. Arrival Time
      if (filterArrTime) {
        const h = new Date(f.arrivalTime).getHours();
        if (filterArrTime === '00-06' && !(h >= 0 && h < 6)) return false;
        if (filterArrTime === '06-12' && !(h >= 6 && h < 12)) return false;
        if (filterArrTime === '12-18' && !(h >= 12 && h < 18)) return false;
        if (filterArrTime === '18-00' && !(h >= 18 && h < 24)) return false;
      }

      // 5. Airlines
      if (selectedAirlines.length > 0 && !selectedAirlines.includes(f.airline)) {
        return false;
      }

      return true;
    });
  };

  const filteredOutboundFlights = React.useMemo(() => {
    const list = applyFilters(outboundFlights || []);
    if (sortBy === 'price_asc') {
      return [...list].sort((a: any, b: any) => a.price - b.price);
    } else if (sortBy === 'price_desc') {
      return [...list].sort((a: any, b: any) => b.price - a.price);
    } else if (sortBy === 'duration_asc') {
      return [...list].sort((a: any, b: any) => a.durationMinutes - b.durationMinutes);
    } else if (sortBy === 'departure_asc') {
      return [...list].sort((a: any, b: any) => new Date(a.departureTime).getTime() - new Date(b.departureTime).getTime());
    }
    return list;
  }, [outboundFlights, filterRefundable, filterStops, filterDepTime, filterArrTime, selectedAirlines, sortBy]);

  const filteredReturnFlights = React.useMemo(() => {
    return applyFilters(returnFlights || []);
  }, [returnFlights, filterRefundable, filterStops, filterDepTime, filterArrTime, selectedAirlines]);

  // Quotation generator for WhatsApp & Email sharing
  const generateFlightQuotationText = () => {
    const flightList = (filteredOutboundFlights && filteredOutboundFlights.length > 0 ? filteredOutboundFlights : outboundFlights || []).slice(0, 5);
    if (!flightList || flightList.length === 0) {
      return `Flight options for ${from} to ${to} on ${date}: No flights currently available.`;
    }

    let text = `✈️ *TRIPPE CHALO INDIA - FLIGHT QUOTATION*\n`;
    text += `📍 *Route:* ${from} ➔ ${to}\n`;
    text += `📅 *Date:* ${new Date(date).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })}\n`;
    text += `👥 *Pax:* ${adults || 1} Adult(s)${children ? `, ${children} Child` : ''}${infants ? `, ${infants} Infant` : ''}\n`;
    text += `-------------------------------------------\n`;

    flightList.forEach((f: any, idx: number) => {
      const dep = formatTime(f.departureTime);
      const arr = formatTime(f.arrivalTime);
      const dur = formatDuration(f.durationMinutes);
      const stopsStr = f.stops === 0 ? 'Non-Stop' : `${f.stops} Stop(s)`;
      text += `*${idx + 1}. ${f.airline}* (${f.flightNumber})\n`;
      text += `   🕒 ${dep} ➔ ${arr} (${dur} | ${stopsStr})\n`;
      text += `   💰 Fare: ₹${Number(getEffectivePrice(f.price, f.airline)).toLocaleString('en-IN')}/pax\n`;
      text += `   🧳 Baggage: 15 Kg Check-in | 7 Kg Cabin\n\n`;
    });

    text += `-------------------------------------------\n`;
    text += `_Fares and seats are subject to availability at the time of final confirmation._\n`;
    text += `📞 TrippeChalo B2B Desk: +91 9555934205`;
    return text;
  };

  const handleShareWhatsApp = () => {
    const text = generateFlightQuotationText();
    const url = `https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`;
    window.open(url, '_blank');
    toast.success('Opening WhatsApp to share quotation!');
  };

  const handleShareEmail = () => {
    const text = generateFlightQuotationText();
    const subject = encodeURIComponent(`Flight Quotation: ${from} to ${to} (${date})`);
    const body = encodeURIComponent(text);
    window.location.href = `mailto:?subject=${subject}&body=${body}`;
  };

  const carouselRef = useRef<HTMLDivElement>(null);
  const scrollCarousel = (direction: 'left' | 'right') => {
    if (carouselRef.current) {
      const scrollAmount = direction === 'left' ? -320 : 320;
      carouselRef.current.scrollBy({ left: scrollAmount, behavior: 'smooth' });
    }
  };

  useEffect(() => {
    let interval: any;
    if (props.loading) {
      setProgress(0);
      interval = setInterval(() => {
        setProgress(prev => {
          if (prev >= 98) {
            clearInterval(interval);
            return 98;
          }
          return prev + 1;
        });
      }, 30); // 30ms * 100 = ~3000ms total
    } else {
      setProgress(100);
    }
    return () => clearInterval(interval);
  }, [props.loading]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (profileRef.current && !profileRef.current.contains(event.target as Node)) {
        setShowProfileMenu(false);
      }
      if (moreRef.current && !moreRef.current.contains(event.target as Node)) {
        setShowMoreMenu(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleLogout = () => {
    dispatch(logout());
    dispatch(logoutUserThunk() as any);
    sessionStorage.removeItem('b2bSearchState');
    props.navigate('/', { replace: true });
  };

  const renderFlightCard = (flight: Flight, isReturn = false) => {
    const isSelected = isReturn ? selectedReturn?._id === flight._id : selectedOutbound?._id === flight._id;
    return (
      <div 
        key={flight._id} 
        className={`bg-white rounded-xl shadow-[0_2px_15px_rgba(0,0,0,0.06)] hover:shadow-lg transition-all border ${isSelected ? 'border-blue-600 ring-2 ring-blue-600' : 'border-gray-100'} overflow-hidden relative ${tripType === 'Round Trip' ? 'cursor-pointer' : ''}`}
        onClick={() => {
           if (tripType === 'Round Trip') {
             if (isReturn) setSelectedReturn(flight);
             else setSelectedOutbound(flight);
           }
        }}
        style={{
          backgroundImage: agentCode ? `url("data:image/svg+xml,%3Csvg width='200' height='150' xmlns='http://www.w3.org/2000/svg'%3E%3Ctext transform='rotate(-20 100 100)' x='50' y='100' font-size='20' font-family='Arial' font-weight='bold' fill='rgba(0,0,0,0.08)'%3E${agentCode}%3C/text%3E%3C/svg%3E")` : 'none',
          backgroundRepeat: 'repeat',
          backgroundPosition: 'center center'
        }}
      >
        <div className={`p-5 flex flex-col ${tripType === 'Round Trip' ? 'gap-4' : 'md:flex-row md:items-center md:justify-between gap-4 md:gap-0'} relative z-10`}>
           <div className={`flex items-center justify-between md:justify-start gap-3 w-full ${tripType === 'Round Trip' ? '' : 'md:w-[22%]'}`}>
             <img src={flight.airlineLogo} alt={flight.airline} className="w-8 h-8 object-contain" />
             <div>
               <p className="font-black text-gray-900 text-sm">{flight.airline}</p>
               <p className="text-[11px] text-gray-500 font-bold">{flight.flightNumber}</p>
             </div>
             {flight.segments && flight.segments.length > 1 && (
               <span className="ml-2 bg-purple-100 text-purple-700 px-2 py-0.5 rounded text-[9px] font-bold uppercase border border-purple-200">
                 {flight.segments.length - 1} Stop{flight.segments.length > 2 ? 's' : ''}
               </span>
             )}
           </div>
           
           {flight.segments && flight.segments.length > 1 ? (
             <div className={`flex flex-col w-full ${tripType === 'Round Trip' ? '' : 'md:w-[42%]'}`}>
               {flight.segments.map((segment: any, idx: number) => {
                 const segDep = new Date(segment.departureTime);
                 const segArr = new Date(segment.arrivalTime);
                 return (
                   <React.Fragment key={idx}>
                     {idx > 0 && (
                       <div className="flex justify-center py-2">
                         <div className="bg-amber-50 text-amber-700 px-3 py-1 rounded-full text-[9px] font-bold border border-amber-200">
                           Change at {flight.segments![idx-1].destination}
                         </div>
                       </div>
                     )}
                     <div className="flex items-center justify-between w-full md:gap-6 text-center">
                       <div className="text-left w-1/3">
                         <div className="text-[9px] bg-gray-100 px-1 py-0.5 rounded text-gray-600 mb-1 inline-block">{segment.airline}-{segment.flightNo}</div>
                         <p className="font-black text-lg text-gray-900 leading-tight">{formatTime(segment.departureTime)}</p>
                         <p className="text-[10px] text-gray-500 font-semibold">{segment.origin}</p>
                       </div>
                       
                       <div className="flex-1 flex flex-col items-center">
                         <div className="w-full h-[2px] bg-blue-200 relative flex items-center justify-center">
                           <Plane size={12} className="text-blue-400" style={{ transform: 'rotate(90deg)' }} />
                         </div>
                       </div>

                       <div className="text-right w-1/3">
                         <div className="flex items-center justify-end gap-1 mt-4">
                            <p className="font-black text-lg text-gray-900 leading-tight">{formatTime(segment.arrivalTime)}</p>
                            {((segment as any).dayChange > 0 || (segment.arrivalTime && segment.departureTime && segment.arrivalTime < segment.departureTime)) && (
                              <span className="text-[9px] font-black text-rose-600 bg-rose-50 border border-rose-200 px-1 py-0.2 rounded leading-none">
                                +{(segment as any).dayChange || 1}D
                              </span>
                            )}
                          </div>
                         <p className="text-[10px] text-gray-500 font-semibold">{segment.destination}</p>
                       </div>
                     </div>
                   </React.Fragment>
                 );
               })}
             </div>
           ) : (
             <div className={`flex items-center justify-between w-full ${tripType === 'Round Trip' ? '' : 'md:w-[42%] md:gap-6 text-center'}`}>
               <div className="text-left">
                 <p className="font-black text-lg text-gray-900">{formatTime(flight.departureTime)}</p>
                 <p className="text-[10px] text-gray-500 font-semibold">{getCityName(flight.departureAirportCode || flight.departureCity) || flight.departureCity} ({flight.departureAirportCode})</p>
               </div>
               
               <div className="flex-1 flex flex-col items-center">
                 <p className="text-[10px] font-bold text-gray-500 mb-1">{formatDuration(flight.durationMinutes)}</p>
                 <div className="w-full h-[2px] bg-gray-300 relative flex items-center justify-center">
                   <div className="w-1.5 h-1.5 rounded-full bg-blue-600" />
                 </div>
                 <p className="text-[10px] text-gray-500 mt-1 font-semibold">{flight.stops === 0 ? 'Non-Stop' : `${flight.stops} stop`}</p>
               </div>

               <div className="text-right">
                 <div className="flex items-center justify-end gap-1">
                  <p className="font-black text-lg text-gray-900">{formatTime(flight.arrivalTime)}</p>
                  {((flight as any).dayChange > 0 || (flight.arrivalTime && flight.departureTime && new Date(flight.arrivalTime) < new Date(flight.departureTime))) && (
                    <span className="text-[9px] font-black text-rose-600 bg-rose-50 border border-rose-200 px-1.5 py-0.5 rounded leading-none">
                      +{(flight as any).dayChange || 1} Day
                    </span>
                  )}
                </div>
                 <p className="text-[10px] text-gray-500 font-semibold">{getCityName(flight.arrivalAirportCode || flight.arrivalCity) || flight.arrivalCity} ({flight.arrivalAirportCode})</p>
               </div>
             </div>
           )}

           <div className={`flex items-center justify-between w-full ${tripType === 'Round Trip' ? 'border-t border-gray-100 pt-3 mt-1' : 'md:w-[32%] md:flex-col md:items-end gap-2 mt-3 md:mt-0 pt-3 md:pt-0 border-t border-gray-100 md:border-t-0'}`}>
             <div className={`flex flex-col ${tripType === 'Round Trip' ? 'items-start gap-1' : 'items-end gap-1'}`}>
               <span className="font-black text-2xl text-[#0c1a40]">₹ {getEffectivePrice(flight.price, flight.airline).toLocaleString('en-IN')}</span>
               {showIncentive && (
                 <div className="flex items-center gap-1.5 flex-wrap justify-end">
                   <span className="text-[10px] font-black text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded shadow-2xs inline-flex items-center gap-1">
                     Incentive: ₹ {Number(flight.agentCommission || 0).toLocaleString('en-IN')}
                   </span>
                 </div>
               )}
               {Number(flight.isSeriesFare) > 0 && Number(flight.agentCommission) > 0 && (
                 <span className="text-[9px] font-bold text-gray-500 uppercase">(Includes ₹ {flight.agentCommission} Taxes)</span>
               )}
             </div>
             
             <div className="flex items-center gap-2">
               <button 
                 onClick={(e) => { e.stopPropagation(); setMoreFaresFlight(flight); }}
                 className="border border-blue-600 text-blue-600 hover:bg-blue-50 font-bold px-4 py-1.5 rounded-full text-xs transition"
               >
                 + More Fares
               </button>

               {tripType !== 'Round Trip' && (
                 <button 
                   onClick={(e) => { e.stopPropagation(); setSelectedOutbound(flight); navigate('/b2b/checkout', { state: { flight: { ...flight, appliedMarkup: getFlightMarkup(flight.airline, flight.price), isSelfBooking: !applyMarkup }, fareType: 'INSTANT FARE', adults, children, infants } }); }} 
                   className="bg-[#0b1031] hover:bg-blue-900 text-white font-bold px-6 py-1.5 rounded-full text-xs transition shadow-sm"
                 >
                   Book
                 </button>
               )}
             </div>
           </div>
        </div>

        {/* Tags Bar */}
        <div className="bg-gray-50/80 px-3 sm:px-5 py-2 border-t border-gray-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[10px] font-bold">
          <div className="flex items-center gap-2 flex-wrap">
            {(flight.seatsAvailable ?? flight.availableSeats) !== undefined ? (
              <span className={`px-2 py-0.5 rounded ${(flight.seatsAvailable ?? flight.availableSeats)! < 10 ? 'bg-red-600 text-white font-black shadow-sm animate-pulse' : 'bg-emerald-100 text-emerald-800'}`}>
                {flight.seatsAvailable ?? flight.availableSeats} Seat(s) Left
              </span>
            ) : (
              <span className="bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded">Available</span>
            )}
            
            {flight.isRefundable !== undefined ? (
              <span className={`px-2 py-0.5 rounded ${flight.isRefundable ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                {flight.isRefundable ? 'Refundable' : 'Non Refundable'}
              </span>
            ) : (
              <span className="bg-red-100 text-red-800 px-2 py-0.5 rounded">Non Refundable</span>
            )}

            <span className="bg-pink-100 text-pink-800 px-2 py-0.5 rounded">
              {flight.mealsIncluded ? 'Free Meal' : '! Paid Meals'}
            </span>
            
            <span className="bg-amber-100 text-amber-800 px-2 py-0.5 rounded">
              {flight.checkinBaggage && flight.cabinBaggage 
                ? `ADT: ${flight.checkinBaggage} / ${flight.cabinBaggage}`
                : 'ADT: 15 Kg / 7 Kg'}
            </span>
            
            <span className="bg-purple-100 text-purple-800 px-2 py-0.5 rounded uppercase">INSTANT FARE</span>
            <span className="text-blue-700 font-bold uppercase">Class: {flight.cabinClass || 'Economy'}</span>
          </div>
          <div className="flex items-center justify-end gap-3 sm:gap-4 text-[#0c1a40] shrink-0">
            <span 
              className="cursor-pointer text-[11px] font-bold hover:text-blue-600 hover:underline transition-colors whitespace-nowrap" 
              onClick={(e) => { e.stopPropagation(); setShowFareRulesForFlight(flight); }}
            >
              Fare Rules
            </span>
            <button 
              className="cursor-pointer text-[11px] font-black border border-gray-300 px-3 sm:px-4 py-1.5 rounded flex items-center gap-1 hover:bg-gray-50 transition-colors whitespace-nowrap"
              onClick={(e) => { e.stopPropagation(); setExpandedFlightId(expandedFlightId === flight._id ? null : flight._id); }}
            >
              Flight Details
              <span className={`transition-transform duration-200 ${expandedFlightId === flight._id ? 'rotate-180' : ''}`}>▼</span>
            </button>
          </div>
        </div>

        {/* Flight Details Accordion */}
        {expandedFlightId === flight._id && (
          <div 
            className="border-t border-gray-300 bg-white animate-in slide-in-from-top-2 fade-in duration-200"
            style={{ 
              backgroundImage: agentCode ? `url("data:image/svg+xml,%3Csvg width='200' height='150' xmlns='http://www.w3.org/2000/svg'%3E%3Ctext transform='rotate(-20 100 100)' x='50' y='100' font-size='20' font-family='Arial' font-weight='bold' fill='rgba(0,0,0,0.08)'%3E${agentCode}%3C/text%3E%3C/svg%3E")` : 'none',
              backgroundRepeat: 'repeat' 
            }}
          >
            <div className="flex border-b border-gray-200 px-5">
              {['FLIGHT DETAIL', 'FARE BREAKUP', 'BAGGAGE'].map(tab => (
                <button 
                  key={tab}
                  onClick={(e) => { e.stopPropagation(); setActiveTab(tab); }}
                  className={`px-4 py-3 text-xs font-black transition-colors border-b-2 ${activeTab === tab ? 'border-[#0c1a40] text-[#0c1a40]' : 'border-transparent text-gray-500 hover:text-gray-900'}`}
                >
                  {tab}
                </button>
              ))}
            </div>
            
            <div className="p-6">
              {activeTab === 'FLIGHT DETAIL' && (
                <div>
                  <div className="flex justify-between items-center mb-6">
                    <div>
                      <h3 className="text-sm font-black text-[#0c1a40]">{flight.departureCity} ({flight.departureAirportCode}) - {flight.arrivalCity} ({flight.arrivalAirportCode})</h3>
                      <p className="text-[10px] text-gray-500 font-bold uppercase mt-0.5">ECONOMY - {flight.cabinClass || 'RI'} (INSTANT FARE)</p>
                    </div>
                    <span className="text-[10px] text-gray-500 font-bold">Partially Refundable</span>
                  </div>

                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mt-4 sm:mt-6 bg-gray-50 p-3 sm:p-4 rounded-lg border border-gray-100">
                    <div className="flex items-center gap-3 sm:gap-4 sm:flex-1">
                      <div className="bg-white p-2 rounded shadow-sm border border-gray-100 shrink-0">
                        <img src={flight.airlineLogo} alt={flight.airline} className="w-9 h-9 sm:w-10 sm:h-10 object-contain" />
                      </div>
                      <div>
                        <p className="font-black text-sm text-[#0c1a40]">{flight.airline}</p>
                        <p className="text-[11px] text-gray-500 font-semibold">{flight.flightNumber}</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 sm:gap-8 sm:flex-[2] justify-between sm:justify-center text-[#0c1a40]">
                      <div className="text-left sm:text-right">
                        <p className="font-black text-lg sm:text-xl">{formatTime(flight.departureTime)}</p>
                        <p className="text-xs font-bold mt-0.5">{flight.departureAirportCode}</p>
                        <p className="text-[10px] text-gray-500">{new Date(flight.departureTime).toLocaleDateString('en-US', { weekday: 'short', day: '2-digit', month: 'short' })}</p>
                        {flight.departureTerminal ? (
                          <p className="text-[9px] text-gray-500 font-semibold mt-1">Terminal: {flight.departureTerminal.toUpperCase().startsWith('T') ? flight.departureTerminal.toUpperCase() : flight.departureTerminal}</p>
                        ) : null}
                      </div>

                      <div className="flex flex-col items-center min-w-[70px] sm:min-w-[120px] flex-1 max-w-[140px]">
                        <p className="text-[10px] text-gray-400 font-bold mb-1">{formatDuration(flight.durationMinutes)}</p>
                        <div className="w-full flex items-center gap-2">
                          <div className="w-2 h-2 rounded-full border-2 border-blue-200 bg-white" />
                          <div className="flex-1 h-px bg-gray-300" />
                          <div className="w-2 h-2 rounded-full border-2 border-blue-200 bg-white" />
                        </div>
                      </div>

                      <div className="text-left">
                        <div className="flex items-center gap-1.5">
                          <p className="font-black text-xl">{formatTime(flight.arrivalTime)}</p>
                          {((flight as any).dayChange > 0 || (flight.arrivalTime && flight.departureTime && new Date(flight.arrivalTime) < new Date(flight.departureTime))) && (
                            <span className="text-[10px] font-black text-rose-600 bg-rose-50 border border-rose-200 px-1.5 py-0.5 rounded leading-none">
                              +{(flight as any).dayChange || 1} Day
                            </span>
                          )}
                        </div>
                        <p className="text-xs font-bold mt-0.5">{flight.arrivalAirportCode}</p>
                        <p className="text-[10px] text-gray-500">{new Date(flight.arrivalTime).toLocaleDateString('en-US', { weekday: 'short', day: '2-digit', month: 'short' })}</p>
                        {flight.arrivalTerminal ? (
                          <p className="text-[9px] text-gray-500 font-semibold mt-1">Terminal: {flight.arrivalTerminal.toUpperCase().startsWith('T') ? flight.arrivalTerminal.toUpperCase() : flight.arrivalTerminal}</p>
                        ) : null}
                      </div>
                    </div>
                    
                    <div className="flex-1" />
                  </div>
                </div>
              )}
              {activeTab === 'FARE BREAKUP' && (
                <div className="p-4">
                  <table className="w-full text-sm">
                    <tbody className="divide-y divide-gray-300">
                      {flight.adultPrice ? (
                        <>
                          <tr className="py-2">
                            <td className="py-3 font-bold text-gray-500">Adult Fare ({adults} x {Math.round(flight.adultPrice * (getEffectivePrice(flight.price, flight.airline) / flight.price)).toLocaleString('en-IN')})</td>
                            <td className="py-3 text-right font-black text-[#0c1a40]">₹ {Math.round(flight.adultPrice * adults * (getEffectivePrice(flight.price, flight.airline) / flight.price)).toLocaleString('en-IN')}</td>
                          </tr>
                          {children > 0 && flight.childPrice ? (
                            <tr className="py-2">
                              <td className="py-3 font-bold text-gray-500">Child Fare ({children} x {Math.round(flight.childPrice * (getEffectivePrice(flight.price, flight.airline) / flight.price)).toLocaleString('en-IN')})</td>
                              <td className="py-3 text-right font-black text-[#0c1a40]">₹ {Math.round(flight.childPrice * children * (getEffectivePrice(flight.price, flight.airline) / flight.price)).toLocaleString('en-IN')}</td>
                            </tr>
                          ) : null}
                          {infants > 0 && flight.infantPrice ? (
                            <tr className="py-2">
                              <td className="py-3 font-bold text-gray-500">Infant Fare ({infants} x {Math.round(flight.infantPrice * (getEffectivePrice(flight.price, flight.airline) / flight.price)).toLocaleString('en-IN')})</td>
                              <td className="py-3 text-right font-black text-[#0c1a40]">₹ {Math.round(flight.infantPrice * infants * (getEffectivePrice(flight.price, flight.airline) / flight.price)).toLocaleString('en-IN')}</td>
                            </tr>
                          ) : null}
                        </>
                      ) : (
                        <tr className="py-2">
                          <td className="py-3 font-bold text-gray-500">Total Pax Fare</td>
                          <td className="py-3 text-right font-black text-[#0c1a40]">₹ {getEffectivePrice(flight.price, flight.airline).toLocaleString('en-IN')}</td>
                        </tr>
                      )}
                      <tr className="bg-gray-50">
                        <td className="py-3 px-1 font-black text-[#0c1a40]">Total Fare</td>
                        <td className="py-3 px-1 text-right font-black text-blue-600 text-lg">₹ {getEffectivePrice(flight.price, flight.airline).toLocaleString('en-IN')}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              )}
              {activeTab === 'BAGGAGE' && (
                <div className="p-6 space-y-4">
                  <div className="flex justify-between items-center border-b border-gray-100 pb-3">
                    <span className="font-bold text-gray-500 text-sm">Check-in Baggage</span>
                    <span className="font-black text-[#0c1a40] bg-blue-50 px-3 py-1 rounded-full text-xs">{flight.checkinBaggage || '15 KG'}</span>
                  </div>
                  <div className="flex justify-between items-center pb-1">
                    <span className="font-bold text-gray-500 text-sm">Cabin Baggage</span>
                    <span className="font-black text-[#0c1a40] bg-blue-50 px-3 py-1 rounded-full text-xs">{flight.cabinBaggage || '7 KG'}</span>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    );
  };

  return (
    <>
    <div className="min-h-screen bg-[#f4f4f4] font-sans pb-28 lg:pb-12" onClick={closeAllPickers}>
      
      {/* 4-Step Searching Loader Modal (Matching Screenshot 3) */}
      {loading && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-8 shadow-2xl border border-gray-100 text-center animate-in fade-in zoom-in duration-300">
            <h3 className="text-xl font-black text-[#0c1a40] mb-1">Please Wait.....</h3>
            <p className="text-xs text-gray-500 font-semibold mb-6">We are looking for all available flights for {tripType.toUpperCase()}</p>

            {/* Route */}
            <div className="flex items-center justify-between max-w-xs mx-auto mb-6 text-sm font-black text-[#0c1a40]">
              <span>{from.toUpperCase().slice(0, 3)}</span>
              <div className="flex-1 flex items-center justify-center px-4 relative">
                <div className="w-full h-0.5 bg-gray-300 relative">
                  <div className="absolute left-1/2 -top-2.5 -translate-x-1/2 bg-white px-1 text-blue-600">
                    <Plane size={18} className="transform rotate-90" />
                  </div>
                </div>
              </div>
              <span>{to.toUpperCase().slice(0, 3)}</span>
            </div>

            {/* Step Progress Line */}
            <div className="relative max-w-xs mx-auto mb-4">
              <div className="h-1 bg-gray-200 rounded-full overflow-hidden">
                <div 
                  className="h-full bg-blue-600 transition-all duration-300 ease-out" 
                  style={{ width: `${progress}%` }}
                />
              </div>
              <div className="flex justify-between -mt-3.5">
                {[1, 2, 3, 4].map((stepNum) => {
                  const currentStep = progress < 25 ? 1 : progress < 50 ? 2 : progress < 75 ? 3 : 4;
                  const isCompleted = stepNum < currentStep;
                  const isActive = stepNum === currentStep;
                  
                  return (
                    <div 
                      key={stepNum}
                      className={`w-6 h-6 rounded-full text-xs font-bold flex items-center justify-center border-2 shadow transition-all duration-300 ${
                        isCompleted 
                          ? 'bg-blue-600 text-white border-white' 
                          : isActive
                            ? 'bg-blue-600 text-white border-white ring-4 ring-blue-100'
                            : 'bg-gray-200 text-gray-500 border-white'
                      }`}
                    >
                      {isCompleted ? '✓' : stepNum}
                    </div>
                  );
                })}
              </div>
            </div>

            <p className="text-[11px] font-bold text-gray-700 mb-6">
              Step {progress < 25 ? 1 : progress < 50 ? 2 : progress < 75 ? 3 : 4} of 4 · {
                progress < 25 ? 'Initializing search...' : 
                progress < 50 ? 'Searching airline inventories...' : 
                progress < 75 ? 'Fetching best B2B deals...' : 
                'Finalizing flight results...'
              } <span className="text-blue-600">{progress}%</span>
            </p>

            {/* Date & Passenger Pill */}
            <div className="bg-gray-50 border border-gray-200 rounded-xl p-3 flex justify-around text-xs font-bold text-gray-700">
              <div>Departure: <span className="text-blue-700">{new Date(date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</span></div>
              <div className="w-px h-4 bg-gray-300" />
              <div>Passengers: <span className="text-blue-700">{adults} Adult(s)</span></div>
            </div>
          </div>
        </div>
      )}

      {/* + More Fares Modal (Matching Screenshot 5) */}
      {moreFaresFlight && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[120] flex items-center justify-center p-3 sm:p-4">
          <div className="bg-[#f8f9fa] rounded-2xl max-w-5xl w-full max-h-[95vh] shadow-2xl border border-gray-200 overflow-hidden animate-in fade-in zoom-in duration-200 relative flex flex-col">
            {/* Close Button Top Right */}
            <button 
              onClick={() => setMoreFaresFlight(null)}
              className="absolute top-3 right-3 sm:top-4 sm:right-4 w-8 h-8 bg-red-500 hover:bg-red-600 rounded-full flex items-center justify-center text-white transition-colors z-20 shadow-md"
            >
              <X size={16} strokeWidth={3} />
            </button>

            {/* Header Bar */}
            <div className="bg-white px-4 sm:px-6 py-3 sm:py-4 flex flex-wrap justify-between items-center gap-2 pr-12 sm:pr-14 border-b border-gray-100 shrink-0">
              
              <div className="flex items-center gap-3 sm:gap-4 text-[#0c1a40] min-w-0">
                <div className="flex items-center gap-2 min-w-0">
                  <img src={moreFaresFlight.airlineLogo} alt={moreFaresFlight.airline} className="w-7 h-7 sm:w-8 sm:h-8 object-contain shrink-0" />
                  <div className="min-w-0">
                    <span className="font-black text-xs sm:text-sm block leading-tight truncate">{moreFaresFlight.airline}</span>
                    <span className="text-[10px] text-gray-500 font-bold block">{moreFaresFlight.flightNumber}</span>
                  </div>
                </div>
                
                <div className="flex items-baseline gap-1.5 shrink-0">
                  <span className="font-black text-sm sm:text-base">{from}</span>
                  <span className="text-gray-500 text-xs font-bold">{formatTime(moreFaresFlight.departureTime)}</span>
                </div>
              </div>

              <div className="text-[10px] font-bold text-gray-400 whitespace-nowrap">
                --- Non-Stop ---
              </div>

              <div className="flex items-baseline gap-1.5 text-[#0c1a40] shrink-0">
                <span className="font-black text-sm sm:text-base">{to}</span>
                <span className="text-gray-500 text-xs font-bold">{formatTime(moreFaresFlight.arrivalTime)}</span>
              </div>
            </div>

            {/* 4 Fare Option Cards */}
            {(() => {
              const baseFare = getEffectivePrice(moreFaresFlight.price, moreFaresFlight.airline);
              const couponFare = Math.round(baseFare * 1.12);
              const specialFare = Math.round(baseFare * 1.18);
              const corporateFare = Math.round(baseFare * 1.25);

              const getTierPrice = (tier: string) => {
                if (tier === 'Coupon fares' || tier === 'COUPON FARES') return couponFare;
                if (tier === 'Special fares' || tier === 'SPECIAL FARES') return specialFare;
                if (tier === 'Corporate Fares' || tier === 'CORPORATE FARES') return corporateFare;
                return baseFare;
              };

              return (
                <>
                  <div className="p-6 relative flex-1 overflow-y-auto">
                    <button onClick={() => scrollCarousel('left')} className="absolute left-1 top-1/2 -translate-y-1/2 w-8 h-8 bg-white border border-gray-200 rounded-full flex items-center justify-center text-gray-400 hover:text-blue-600 hover:border-blue-600 transition shadow-sm z-10 hidden md:flex">
                      <ChevronLeft size={20} />
                    </button>
                    
                    <div ref={carouselRef} className="flex overflow-x-auto snap-x gap-4 pb-4 pt-4 px-2" style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}>
                    <style>{`.flex::-webkit-scrollbar { display: none; }`}</style>
                    {/* Card 1: INSTANT FARE */}
                    <div className={`min-w-[280px] bg-white rounded-xl border ${selectedFareType === 'INSTANT FARE' ? 'border-blue-600 ring-4 ring-blue-500/10 shadow-lg scale-[1.02]' : 'border-gray-200'} p-4 flex flex-col justify-between transition-all cursor-pointer`} onClick={() => setSelectedFareType('INSTANT FARE')}>
                      <div>
                        <div className="text-center text-[13px] font-black text-[#0c1a40] uppercase mb-1">
                          INSTANT FARE
                        </div>
                        <div className="text-[11px] text-red-500 font-bold text-center mb-3">Non Refundable</div>

                        <div className="flex justify-between items-center mb-3">
                          <div className="flex items-center gap-2">
                            <div className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${selectedFareType === 'INSTANT FARE' ? 'border-blue-600' : 'border-gray-300'}`}>
                              {selectedFareType === 'INSTANT FARE' && <div className="w-2 h-2 rounded-full bg-blue-600" />}
                            </div>
                            <span className="text-xl font-black text-red-500">₹ {baseFare.toLocaleString('en-IN')}.00</span>
                          </div>
                          <span className="text-[11px] font-bold text-red-500 underline cursor-pointer" onClick={(e) => { e.stopPropagation(); setShowFareRulesForFlight(moreFaresFlight); }}>Fare Rules</span>
                        </div>

                        <div className="flex gap-2 mb-3">
                          <div className="bg-blue-50/50 text-blue-900 border border-blue-100 px-3 py-1.5 rounded-full text-[10px] font-bold flex-1 text-center">CheckIn: 15 Kg</div>
                          <div className="bg-blue-50/50 text-blue-900 border border-blue-100 px-3 py-1.5 rounded-full text-[10px] font-bold flex-1 text-center">Cabin: 7 Kg</div>
                        </div>

                        <ul className="text-[11px] text-gray-500 space-y-3 mb-3">
                          <li className="flex items-start gap-2"><span className="text-emerald-500 font-bold">✓</span> Special fare</li>
                          <li className="flex items-start gap-2"><span className="text-emerald-500 font-bold">✓</span> Names will be updated 1 day prior to Departure</li>
                          <li className="flex items-start gap-2"><span className="text-emerald-500 font-bold">✓</span> Please reconfirm your flight departure time at least 24 hours prior</li>
                          <li className="flex items-start gap-2"><span className="text-emerald-500 font-bold">✓</span> Strictly non-refundable upon cancellation</li>
                        </ul>
                      </div>

                      <button 
                        className={`w-full py-2 rounded-xl text-xs font-bold transition-all ${selectedFareType === 'INSTANT FARE' ? 'bg-[#00a651] text-white shadow-md' : 'bg-[#0c1a40] text-white hover:bg-blue-900'}`}
                      >
                        {selectedFareType === 'INSTANT FARE' ? 'Selected ✓' : 'Select'}
                      </button>
                    </div>

                    {/* Card 2: Coupon Fares */}
                    <div className={`min-w-[280px] bg-white rounded-xl border ${selectedFareType === 'Coupon fares' ? 'border-blue-600 ring-4 ring-blue-500/10 shadow-lg scale-[1.02]' : 'border-gray-200'} p-4 flex flex-col justify-between transition-all cursor-pointer`} onClick={() => setSelectedFareType('Coupon fares')}>
                      <div>
                        <div className="text-center text-[13px] font-black text-[#0c1a40] uppercase mb-1">
                          Coupon fares
                        </div>
                        <div className="text-[11px] text-[#8dc63f] font-bold text-center mb-3">Partially Refundable</div>

                        <div className="flex justify-between items-center mb-3">
                          <div className="flex items-center gap-2">
                            <div className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${selectedFareType === 'Coupon fares' ? 'border-blue-600' : 'border-gray-300'}`}>
                              {selectedFareType === 'Coupon fares' && <div className="w-2 h-2 rounded-full bg-blue-600" />}
                            </div>
                            <span className="text-xl font-black text-red-500">₹ {couponFare.toLocaleString('en-IN')}.00</span>
                          </div>
                          <span className="text-[11px] font-bold text-red-500 underline cursor-pointer" onClick={(e) => { e.stopPropagation(); setShowFareRulesForFlight(moreFaresFlight); }}>Fare Rules</span>
                        </div>

                        <div className="flex gap-2 mb-3">
                          <div className="bg-blue-50/50 text-blue-900 border border-blue-100 px-3 py-1.5 rounded-full text-[10px] font-bold flex-1 text-center">CheckIn: 15 Kg</div>
                          <div className="bg-blue-50/50 text-blue-900 border border-blue-100 px-3 py-1.5 rounded-full text-[10px] font-bold flex-1 text-center">Cabin: 7 Kg</div>
                        </div>

                        <ul className="text-[11px] text-gray-500 space-y-3 mb-3">
                          <li className="flex items-start gap-2"><span className="text-emerald-500 font-bold">✓</span> Cancellation / Re-issue Permitted at nominal charges</li>
                          <li className="flex items-start gap-2"><span className="text-emerald-500 font-bold">✓</span> Seat & Meals available at add-on charge</li>
                          <li className="flex items-start gap-2"><span className="text-emerald-500 font-bold">✓</span> Check Fare Rules For Accurate Fees</li>
                        </ul>
                      </div>

                      <button 
                        className={`w-full py-2 rounded-xl text-xs font-bold transition-all ${selectedFareType === 'Coupon fares' ? 'bg-[#00a651] text-white shadow-md' : 'bg-[#0c1a40] text-white hover:bg-blue-900'}`}
                      >
                        {selectedFareType === 'Coupon fares' ? 'Selected ✓' : 'Select'}
                      </button>
                    </div>

                    {/* Card 3: Special Fares */}
                    <div className={`min-w-[280px] bg-white rounded-xl border ${selectedFareType === 'Special fares' ? 'border-blue-600 ring-4 ring-blue-500/10 shadow-lg scale-[1.02]' : 'border-gray-200'} p-4 flex flex-col justify-between transition-all cursor-pointer`} onClick={() => setSelectedFareType('Special fares')}>
                      <div>
                        <div className="text-center text-[13px] font-black text-[#0c1a40] uppercase mb-1">
                          Special fares
                        </div>
                        <div className="text-[11px] text-[#8dc63f] font-bold text-center mb-3">Partially Refundable</div>

                        <div className="flex justify-between items-center mb-3">
                          <div className="flex items-center gap-2">
                            <div className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${selectedFareType === 'Special fares' ? 'border-blue-600' : 'border-gray-300'}`}>
                              {selectedFareType === 'Special fares' && <div className="w-2 h-2 rounded-full bg-blue-600" />}
                            </div>
                            <span className="text-xl font-black text-red-500">₹ {specialFare.toLocaleString('en-IN')}.00</span>
                          </div>
                          <span className="text-[11px] font-bold text-red-500 underline cursor-pointer" onClick={(e) => { e.stopPropagation(); setShowFareRulesForFlight(moreFaresFlight); }}>Fare Rules</span>
                        </div>

                        <div className="flex gap-2 mb-3">
                          <div className="bg-blue-50/50 text-blue-900 border border-blue-100 px-3 py-1.5 rounded-full text-[10px] font-bold flex-1 text-center">CheckIn: 15 Kg</div>
                          <div className="bg-blue-50/50 text-blue-900 border border-blue-100 px-3 py-1.5 rounded-full text-[10px] font-bold flex-1 text-center">Cabin: 7 Kg</div>
                        </div>

                        <ul className="text-[11px] text-gray-500 space-y-3 mb-3">
                          <li className="flex items-start gap-2"><span className="text-emerald-500 font-bold">✓</span> Flexible date change policy</li>
                          <li className="flex items-start gap-2"><span className="text-emerald-500 font-bold">✓</span> Free standard seat selection included</li>
                        </ul>
                      </div>

                      <button 
                        className={`w-full py-2 rounded-xl text-xs font-bold transition-all ${selectedFareType === 'Special fares' ? 'bg-[#00a651] text-white shadow-md' : 'bg-[#0c1a40] text-white hover:bg-blue-900'}`}
                      >
                        {selectedFareType === 'Special fares' ? 'Selected ✓' : 'Select'}
                      </button>
                    </div>

                    {/* Card 4: Corporate Fares */}
                    <div className={`min-w-[280px] bg-white rounded-xl border ${selectedFareType === 'Corporate Fares' ? 'border-blue-600 ring-4 ring-blue-500/10 shadow-lg scale-[1.02]' : 'border-gray-200'} p-4 flex flex-col justify-between transition-all cursor-pointer`} onClick={() => setSelectedFareType('Corporate Fares')}>
                      <div>
                        <div className="text-center text-[13px] font-black text-[#0c1a40] uppercase mb-1">
                          Corporate Fares
                        </div>
                        <div className="text-[11px] text-[#00a651] font-bold text-center mb-3">Highly Flexible</div>

                        <div className="flex justify-between items-center mb-3">
                          <div className="flex items-center gap-2">
                            <div className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${selectedFareType === 'Corporate Fares' ? 'border-blue-600' : 'border-gray-300'}`}>
                              {selectedFareType === 'Corporate Fares' && <div className="w-2 h-2 rounded-full bg-blue-600" />}
                            </div>
                            <span className="text-xl font-black text-red-500">₹ {corporateFare.toLocaleString('en-IN')}.00</span>
                          </div>
                          <span className="text-[11px] font-bold text-red-500 underline cursor-pointer" onClick={(e) => { e.stopPropagation(); setShowFareRulesForFlight(moreFaresFlight); }}>Fare Rules</span>
                        </div>

                        <div className="flex gap-2 mb-3">
                          <div className="bg-blue-50/50 text-blue-900 border border-blue-100 px-3 py-1.5 rounded-full text-[10px] font-bold flex-1 text-center">CheckIn: 20 Kg</div>
                          <div className="bg-blue-50/50 text-blue-900 border border-blue-100 px-3 py-1.5 rounded-full text-[10px] font-bold flex-1 text-center">Cabin: 7 Kg</div>
                        </div>

                        <ul className="text-[11px] text-gray-500 space-y-3 mb-3">
                          <li className="flex items-start gap-2"><span className="text-emerald-500 font-bold">✓</span> Complimentary Hot Meal</li>
                          <li className="flex items-start gap-2"><span className="text-emerald-500 font-bold">✓</span> Free Priority Seats + Lowest Cancellation Fee</li>
                        </ul>
                      </div>

                      <button 
                        className={`w-full py-2 rounded-xl text-xs font-bold transition-all ${selectedFareType === 'Corporate Fares' ? 'bg-[#00a651] text-white shadow-md' : 'bg-[#0c1a40] text-white hover:bg-blue-900'}`}
                      >
                        {selectedFareType === 'Corporate Fares' ? 'Selected ✓' : 'Select'}
                      </button>
                    </div>
                    </div>

                    <button onClick={() => scrollCarousel('right')} className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 bg-white border border-gray-200 rounded-full flex items-center justify-center text-gray-400 hover:text-blue-600 hover:border-blue-600 transition shadow-sm z-10 hidden md:flex">
                      <ChevronRight size={20} />
                    </button>
                  </div>

                  {/* Modal Bottom Bar */}
                  <div className="bg-white p-3.5 sm:p-5 border-t border-gray-100 flex flex-wrap justify-between items-center gap-3 rounded-b-2xl shadow-[0_-4px_10px_rgba(0,0,0,0.02)]">
                    <div className="text-xs sm:text-sm font-black text-[#0c1a40] uppercase flex items-baseline gap-2 flex-wrap">
                      <span>{selectedFareType}</span>
                      <span className="text-[#0c1a40] text-base sm:text-lg whitespace-nowrap">₹ {getTierPrice(selectedFareType).toLocaleString('en-IN')}.00</span>
                    </div>

                    <button
                      onClick={() => {
                        const finalPrice = getTierPrice(selectedFareType);
                        const isTierRefundable = selectedFareType !== 'INSTANT FARE';
                        const flightToBook = {
                          ...moreFaresFlight,
                          price: finalPrice,
                          fareType: selectedFareType,
                          isRefundable: isTierRefundable,
                          refundable: isTierRefundable
                        };
                        setSelectedOutbound(flightToBook);
                        navigate('/b2b/checkout', {
                          state: {
                            flight: flightToBook,
                            fareType: selectedFareType,
                            adults,
                            children,
                            infants
                          }
                        });
                      }}
                      className="bg-[#0b1031] hover:bg-blue-900 text-white font-bold text-xs sm:text-sm px-6 sm:px-10 py-2.5 sm:py-3 rounded-full transition-all shadow-md cursor-pointer whitespace-nowrap ml-auto"
                    >
                      Book
                    </button>
                  </div>
                </>
              );
            })()}
          </div>
        </div>
      )}
      
      {/* B2B Header Bar (Matching Reference Screenshot 2) */}
      <header className="bg-white border-b border-gray-200 px-3 sm:px-6 lg:px-8 py-2.5 flex justify-between items-center gap-2 shadow-sm sticky top-0 z-50">
        {/* Logo & Category Navigation */}
        <div className="flex items-center gap-4 lg:gap-10 min-w-0">
          <div className="flex items-center gap-2 sm:gap-3 cursor-pointer min-w-0" onClick={() => { setHasSearched(false); navigate('/b2b/home'); }}>
            <button onClick={(e) => { e.stopPropagation(); setHasSearched(false); }} className="mr-1 p-2 rounded-full hover:bg-gray-100 text-gray-700 transition hidden md:block">
              <ArrowLeft size={20} />
            </button>
            <div className="flex items-center justify-center shrink-0">
              <img src="/trippechalo-logo-icon.png" alt="TrippeChalo India" className="w-8 h-8 sm:w-10 sm:h-10" crossOrigin="anonymous" />
            </div>
            <div className="min-w-0">
              <span className="text-sm sm:text-xl font-black text-[#0c1a40] tracking-tight uppercase flex items-center gap-1 sm:gap-1.5 whitespace-nowrap">TRIPPE<span className="text-blue-600">CHALO</span><span className="text-[9px] sm:text-[10px] bg-orange-500 text-white font-black px-1 sm:px-1.5 py-0.5 rounded tracking-wide">INDIA</span></span>
              <span className="hidden sm:block text-[8px] text-gray-400 font-bold uppercase tracking-widest -mt-1">B2B AGENT ENGINE</span>
            </div>
          </div>

          <nav className="hidden lg:flex items-center gap-8 text-xs font-bold text-gray-700">
            <div className="flex flex-col items-center gap-1 cursor-pointer text-blue-600 border-b-2 border-blue-600 pb-1">
              <div className="w-7 h-7 bg-blue-600 text-white rounded-lg flex items-center justify-center">
                <Plane size={16} />
              </div>
              <span>Flight</span>
            </div>

            <div onClick={() => navigate('/b2b/coming-soon')} className="flex flex-col items-center gap-1 cursor-pointer text-gray-600 hover:text-blue-600 transition">
              <div className="w-7 h-7 bg-gray-100 rounded-lg flex items-center justify-center">
                <ShieldCheck size={16} />
              </div>
              <span>Insurance</span>
            </div>

            <div onClick={() => navigate('/b2b/coming-soon')} className="flex flex-col items-center gap-1 cursor-pointer text-gray-600 hover:text-blue-600 transition">
              <div className="w-7 h-7 bg-gray-100 rounded-lg flex items-center justify-center">
                <CreditCard size={16} />
              </div>
              <span>Visa</span>
            </div>

            <div onClick={() => navigate('/b2b/coming-soon')} className="flex flex-col items-center gap-1 cursor-pointer text-gray-600 hover:text-blue-600 transition">
              <div className="w-7 h-7 bg-gray-100 rounded-lg flex items-center justify-center">
                <Compass size={16} />
              </div>
              <span>UMRAH Packages</span>
            </div>

            <div className="relative flex flex-col items-center gap-1 cursor-pointer text-gray-600 hover:text-blue-600 transition" ref={moreRef}>
              <div 
                className={`w-7 h-7 rounded-lg flex items-center justify-center border ${showMoreMenu ? 'border-gray-900 border-2' : 'border-transparent'}`}
                onClick={() => setShowMoreMenu(!showMoreMenu)}
              >
                <MoreHorizontal size={16} />
              </div>
              <span onClick={() => setShowMoreMenu(!showMoreMenu)}>More</span>

              {/* More Dropdown */}
              {showMoreMenu && (
                <div className="absolute top-full mt-3 w-48 bg-white rounded-xl shadow-[0_4px_20px_rgba(0,0,0,0.1)] py-2 border border-gray-100 z-50 -ml-16">
                  {[
                    { label: 'Dashboard', path: '/b2b/dashboard' },
                    { label: 'Markup Settings', path: '/b2b/markup' },
                    { label: 'Account Statement', path: '/b2b/account-statement' },
                    { label: 'Booking Status', path: '/b2b/booking-status' },
                    { label: 'Manage Booking', path: '/b2b/manage-booking' },
                    { label: 'Agent Certificate', path: '#' }
                  ].map((item, index) => (
                    <button 
                      key={index}
                      onClick={() => {
                        if (item.label === 'Agent Certificate') {
                          // Ignore for now in this view or add toast
                          toast.error('Certificate can be downloaded from Home Page.');
                        } else {
                          setShowMoreMenu(false);
                          if (item.path !== '#') navigate(item.path);
                        }
                      }}
                      className="w-full text-left px-4 py-2.5 text-xs font-bold text-[#0c1a40] hover:bg-blue-50 transition"
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </nav>
        </div>

        {/* Right Contacts & Agent Balance Profile */}
        <div className="flex items-center gap-2 sm:gap-4 shrink-0">
          <div className="hidden lg:flex items-center gap-2 bg-amber-50 border border-amber-200 px-3 py-1.5 rounded-full text-xs font-bold text-amber-900">
            <span>Call Us: +91 9555934205</span>
          </div>

          <button 
            onClick={() => navigate('/b2b/dashboard/wallet')}
            className="bg-gray-100 text-gray-800 hover:bg-gray-200 transition-colors cursor-pointer text-[11px] sm:text-xs font-black px-2.5 sm:px-4 py-1.5 sm:py-2 rounded-full border border-gray-200 whitespace-nowrap"
          >
            <span className="hidden sm:inline">Balance: </span>₹ {agentBalance.toLocaleString('en-IN')}
          </button>

          <div className="relative" ref={profileRef}>
            <div 
              className="flex items-center gap-2 bg-blue-50 px-1.5 sm:px-3 py-1 sm:py-1.5 rounded-full border border-blue-100 cursor-pointer hover:bg-blue-100 transition"
              onClick={() => setShowProfileMenu(!showProfileMenu)}
            >
              <div className="w-7 h-7 rounded-full bg-[#0b1031] text-white flex items-center justify-center font-bold text-xs shrink-0">
                {agentInitial}
              </div>
              <div className="hidden sm:block text-left leading-tight">
                <span className="block text-xs font-black text-[#0c1a40]">{agentName}</span>
                <span className="block text-[9px] text-gray-500 font-bold uppercase">({agentCode})</span>
              </div>
            </div>

            {/* Profile Dropdown */}
            {showProfileMenu && (
              <div className="absolute right-0 mt-2 w-48 bg-white rounded-xl shadow-lg py-2 border border-gray-100 z-50">
                <div className="px-4 py-2 border-b border-gray-50 mb-1">
                  <p className="text-xs font-bold text-[#0c1a40] truncate">{agentName}</p>
                  <p className="text-[10px] text-gray-500 truncate">{loggedInUser?.email}</p>
                </div>
                <button 
                  onClick={() => navigate('/b2b/profile')}
                  className="w-full text-left px-4 py-2 text-xs font-bold text-[#0c1a40] hover:bg-blue-50 flex items-center gap-2 transition"
                >
                  <Users size={14} />
                  <span>My Profile</span>
                </button>
                <button 
                  onClick={() => navigate('/b2b/markup')}
                  className="w-full text-left px-4 py-2 text-xs font-bold text-[#0c1a40] hover:bg-blue-50 flex items-center gap-2 transition"
                >
                  <Tag size={14} />
                  <span>Markup Settings</span>
                </button>
                {(loggedInUser?.roles?.includes('SUPPLIER_AGENT') || loggedInUser?.roles?.includes('SUPPLIER_STAFF')) && (
                  <button 
                    onClick={() => { setShowProfileMenu(false); navigate('/supplier-portal/dashboard'); }}
                    className="w-full text-left px-4 py-2 text-xs font-bold text-indigo-600 hover:bg-indigo-50 flex items-center gap-2 transition border-t border-gray-100"
                  >
                    <Briefcase size={14} />
                    <span>Supplier Portal</span>
                  </button>
                )}
                <button 
                  onClick={handleLogout}
                  className="w-full text-left px-4 py-2 text-xs font-bold text-red-600 hover:bg-red-50 flex items-center gap-2 transition"
                >
                  <LogOut size={14} />
                  <span>Logout</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </header>
      
      {/* Enhanced Search Header Bar (Summary View) */}
      <div className="bg-[#0b1031] text-white py-3 px-3 sm:px-6 lg:px-8 sticky top-0 z-40 shadow-md">
        <div className="max-w-[1240px] mx-auto flex flex-col gap-2.5 sm:gap-3">
          
          {/* Top Row: Route Title + Mobile Modify Search + Desktop Actions */}
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-2.5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm sm:text-lg font-black text-white">
                ({from}) {getCityName(from) || from} <span className="text-gray-400 mx-1 sm:mx-2">➔</span> ({to}) {getCityName(to) || to}
              </h2>
              <button 
                onClick={() => setIsSearchModalOpen(true)} 
                className="lg:hidden bg-blue-600 hover:bg-blue-500 text-white font-bold py-1.5 px-3.5 rounded-full text-[10px] transition uppercase shadow-md border border-blue-500 whitespace-nowrap shrink-0"
              >
                Modify Search
              </button>
            </div>

            {/* Mobile Compact Summary Info */}
            <div className="flex lg:hidden flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-gray-300 border-t border-white/10 pt-2">
              <span className="font-bold text-white">{new Date(date).toLocaleDateString('en-GB', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })}</span>
              {tripType === 'Round Trip' && returnDate && (
                <>
                  <span>•</span>
                  <span>Ret: <strong className="text-white">{new Date(returnDate).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}</strong></span>
                </>
              )}
              <span>•</span>
              <span>{adults} Adult{children > 0 ? `, ${children} Child` : ''}{infants > 0 ? `, ${infants} Inf` : ''} · Economy</span>
            </div>

            <div className="flex flex-wrap items-center justify-between lg:justify-end gap-2.5 sm:gap-4">
              <div className="flex items-center gap-1 sm:gap-2 bg-white/10 rounded-full p-1 whitespace-nowrap">
                <button 
                  onClick={handlePrevDay} 
                  title="Search previous day"
                  className="px-2.5 sm:px-3 py-1 text-[11px] sm:text-xs font-bold hover:bg-white/20 active:scale-95 rounded-full transition cursor-pointer whitespace-nowrap"
                >
                  « Prev Day
                </button>
                <div className="w-px h-4 bg-white/20" />
                <button 
                  onClick={handleNextDay} 
                  title="Search next day"
                  className="px-2.5 sm:px-3 py-1 text-[11px] sm:text-xs font-bold hover:bg-white/20 active:scale-95 rounded-full transition cursor-pointer whitespace-nowrap"
                >
                  Next Day »
                </button>
              </div>

              <div className="flex items-center gap-2 lg:order-last lg:border-l lg:border-white/20 lg:pl-4 text-[11px] sm:text-xs font-bold text-gray-300 whitespace-nowrap">
                Share:
                <button 
                  onClick={handleShareWhatsApp}
                  title="Share quotation via WhatsApp"
                  className="w-7 h-7 rounded-full bg-emerald-500 hover:bg-emerald-600 flex items-center justify-center text-white font-bold transition shadow-sm active:scale-90 cursor-pointer"
                >
                  <span className="text-xs">W</span>
                </button>
                <button 
                  onClick={handleShareEmail}
                  title="Share quotation via Email"
                  className="w-7 h-7 rounded-full bg-blue-500 hover:bg-blue-600 flex items-center justify-center text-white font-bold transition shadow-sm active:scale-90 cursor-pointer"
                >
                  <span className="text-xs">@</span>
                </button>
              </div>

              <div className="w-full lg:w-auto flex items-center justify-between lg:justify-start gap-3 sm:gap-4 pt-1 lg:pt-0 border-t border-white/10 lg:border-t-0">
                <div className="flex items-center gap-2 lg:border-l lg:border-white/20 lg:pl-4">
                  <span className="text-[11px] sm:text-xs font-bold cursor-pointer select-none whitespace-nowrap" onClick={() => setShowIncentive(!showIncentive)}>Show Incentive</span>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input 
                      type="checkbox" 
                      className="sr-only peer" 
                      checked={showIncentive} 
                      onChange={(e) => {
                        setShowIncentive(e.target.checked);
                        localStorage.setItem('b2b_show_incentive', String(e.target.checked));
                      }} 
                    />
                    <div className="w-9 h-5 bg-gray-600 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-green-500"></div>
                  </label>
                </div>

                {/* Customer Markup / Self Booking Mode Toggle */}
                <div className="flex items-center gap-2 lg:border-l lg:border-white/20 lg:pl-4">
                  <span 
                    className={`text-[11px] sm:text-xs font-bold cursor-pointer select-none transition-colors whitespace-nowrap ${applyMarkup ? 'text-white' : 'text-amber-300'}`}
                    onClick={() => {
                      const next = !applyMarkup;
                      setApplyMarkup(next);
                      localStorage.setItem('b2b_apply_markup', String(next));
                      toast(next ? 'Customer Mode: Markup Applied (+₹ added to fares)' : 'Self Booking Mode: Markup OFF (Wholesale Net Fare)', { icon: next ? '💼' : '👤' });
                    }}
                    title={applyMarkup ? "Customer Mode: Displaying fares with your markup added" : "Self Booking Mode: Displaying pure wholesale net fare"}
                  >
                    {applyMarkup ? 'Markup: ON' : 'Markup: OFF (Self)'}
                  </span>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input 
                      type="checkbox" 
                      className="sr-only peer" 
                      checked={applyMarkup} 
                      onChange={(e) => {
                        const next = e.target.checked;
                        setApplyMarkup(next);
                        localStorage.setItem('b2b_apply_markup', String(next));
                        toast(next ? 'Customer Mode: Markup Applied (+₹ added to fares)' : 'Self Booking Mode: Markup OFF (Wholesale Net Fare)', { icon: next ? '💼' : '👤' });
                      }} 
                    />
                    <div className="w-9 h-5 bg-gray-600 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-blue-500"></div>
                  </label>
                </div>
              </div>
            </div>
          </div>

          {/* Desktop Bottom Row: Search Summary */}
          <div className="hidden lg:flex items-center justify-between gap-2 text-xs border-t border-white/10 pt-2">
            <div className="flex flex-wrap items-center gap-6">
              <div className="flex items-center gap-2 text-gray-300">
                <span className="font-bold text-white">{new Date(date).toLocaleDateString('en-GB', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })}</span>
              </div>

              {tripType === 'Round Trip' && returnDate && (
                <>
                  <div className="h-4 w-px bg-white/20" />
                  <div className="flex items-center gap-2 text-gray-300">
                    <span>Return:</span>
                    <span className="font-bold text-white">{new Date(returnDate).toLocaleDateString('en-GB', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })}</span>
                  </div>
                </>
              )}

              <div className="h-4 w-px bg-white/20" />
              <div className="flex items-center gap-2 text-gray-300">
                <span>Travellers:</span>
                <span className="font-bold text-white">{adults} Adult, {children} Child, {infants} Infant · Economy</span>
              </div>
            </div>

            <button 
              onClick={() => setIsSearchModalOpen(true)} 
              className="bg-blue-600 hover:bg-blue-500 text-white font-bold py-1.5 px-6 rounded-full text-[11px] transition uppercase shadow-md border border-blue-500 whitespace-nowrap"
            >
              Modify Search
            </button>
          </div>

        </div>
      </div>

      <div className="max-w-[1240px] mx-auto mt-4 sm:mt-6 flex flex-col lg:flex-row gap-4 lg:gap-6 px-3 sm:px-4 pb-24 lg:pb-10">
        
        {/* Mobile Filter Toggle Button */}
        <div className="flex lg:hidden items-center justify-between bg-white rounded-xl border border-gray-200 px-4 py-2.5 shadow-sm">
          <button
            type="button"
            onClick={() => setShowMobileFilters((v) => !v)}
            className="flex items-center gap-2 text-xs font-black text-[#0c1a40] uppercase tracking-wider cursor-pointer"
          >
            <Filter size={15} className="text-blue-600" />
            {showMobileFilters ? 'Hide Filters' : 'Filter Results'}
          </button>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={handleResetFilters}
              className="text-xs font-bold text-blue-600 hover:underline cursor-pointer"
            >
              Clear All
            </button>
          )}
        </div>

        {/* Left Sidebar Filters */}
        <div className={`${showMobileFilters ? 'block w-full' : 'hidden'} lg:block lg:w-[260px] shrink-0 space-y-4`}>
          
          {/* Header with Clear Filter option */}
          <div className="flex items-center justify-between px-1">
            <span className="text-xs font-black text-gray-500 tracking-wider uppercase">Filter Results</span>
            {hasActiveFilters && (
              <button 
                onClick={handleResetFilters}
                className="text-xs font-bold text-blue-600 hover:text-blue-800 hover:underline transition cursor-pointer"
              >
                Clear All
              </button>
            )}
          </div>

          {/* Refundability */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4">
            <h3 className="font-black text-[#0c1a40] mb-3 text-xs uppercase border-b border-gray-100 pb-2">Refundable</h3>
            <div className="space-y-2 text-xs">
              <label className="flex items-center gap-2 cursor-pointer group">
                <input 
                  type="checkbox" 
                  checked={filterRefundable === 'REFUNDABLE'}
                  onChange={() => setFilterRefundable(filterRefundable === 'REFUNDABLE' ? 'ALL' : 'REFUNDABLE')}
                  className="rounded text-blue-600 focus:ring-blue-500 cursor-pointer" 
                />
                <span className={`font-bold transition ${filterRefundable === 'REFUNDABLE' ? 'text-blue-600' : 'text-gray-700 group-hover:text-blue-600'}`}>Refundable</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer group">
                <input 
                  type="checkbox" 
                  checked={filterRefundable === 'NON_REFUNDABLE'}
                  onChange={() => setFilterRefundable(filterRefundable === 'NON_REFUNDABLE' ? 'ALL' : 'NON_REFUNDABLE')}
                  className="rounded text-blue-600 focus:ring-blue-500 cursor-pointer" 
                />
                <span className={`font-bold transition ${filterRefundable === 'NON_REFUNDABLE' ? 'text-blue-600' : 'text-gray-700 group-hover:text-blue-600'}`}>Non Refundable</span>
              </label>
            </div>
          </div>

          {/* Stops */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4">
            <h3 className="font-black text-[#0c1a40] mb-3 text-xs uppercase border-b border-gray-100 pb-2">Stops</h3>
            <div className="flex gap-2">
              <button 
                onClick={() => setFilterStops(filterStops === 0 ? null : 0)}
                className={`flex-1 py-1.5 border rounded text-xs font-bold transition cursor-pointer ${filterStops === 0 ? 'bg-[#0b1031] text-white border-[#0b1031] shadow-xs' : 'border-gray-300 text-gray-700 hover:border-blue-600 hover:text-blue-600'}`}
              >
                0
              </button>
              <button 
                onClick={() => setFilterStops(filterStops === 1 ? null : 1)}
                className={`flex-1 py-1.5 border rounded text-xs font-bold transition cursor-pointer ${filterStops === 1 ? 'bg-[#0b1031] text-white border-[#0b1031] shadow-xs' : 'border-gray-300 text-gray-700 hover:border-blue-600 hover:text-blue-600'}`}
              >
                1
              </button>
              <button 
                onClick={() => setFilterStops(filterStops === 2 ? null : 2)}
                className={`flex-1 py-1.5 border rounded text-xs font-bold transition cursor-pointer ${filterStops === 2 ? 'bg-[#0b1031] text-white border-[#0b1031] shadow-xs' : 'border-gray-300 text-gray-700 hover:border-blue-600 hover:text-blue-600'}`}
              >
                2+
              </button>
            </div>
          </div>

          {/* Departure Time */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4">
            <h3 className="font-black text-[#0c1a40] mb-3 text-xs uppercase border-b border-gray-100 pb-2">Departure Time</h3>
            <div className="grid grid-cols-2 gap-2">
              <button 
                onClick={() => setFilterDepTime(filterDepTime === '00-06' ? null : '00-06')}
                className={`p-2 border rounded flex flex-col items-center gap-1 transition cursor-pointer group ${filterDepTime === '00-06' ? 'border-blue-600 bg-blue-50 text-blue-700 ring-1 ring-blue-500 shadow-xs' : 'border-gray-200 text-gray-600 hover:border-blue-400 hover:text-blue-600'}`}
              >
                <span className="text-[10px] font-bold">00:00 - 06:00</span>
              </button>
              <button 
                onClick={() => setFilterDepTime(filterDepTime === '06-12' ? null : '06-12')}
                className={`p-2 border rounded flex flex-col items-center gap-1 transition cursor-pointer group ${filterDepTime === '06-12' ? 'border-blue-600 bg-blue-50 text-blue-700 ring-1 ring-blue-500 shadow-xs' : 'border-gray-200 text-gray-600 hover:border-blue-400 hover:text-blue-600'}`}
              >
                <span className="text-[10px] font-bold">06:00 - 12:00</span>
              </button>
              <button 
                onClick={() => setFilterDepTime(filterDepTime === '12-18' ? null : '12-18')}
                className={`p-2 border rounded flex flex-col items-center gap-1 transition cursor-pointer group ${filterDepTime === '12-18' ? 'border-blue-600 bg-blue-50 text-blue-700 ring-1 ring-blue-500 shadow-xs' : 'border-gray-200 text-gray-600 hover:border-blue-400 hover:text-blue-600'}`}
              >
                <span className="text-[10px] font-bold">12:00 - 18:00</span>
              </button>
              <button 
                onClick={() => setFilterDepTime(filterDepTime === '18-00' ? null : '18-00')}
                className={`p-2 border rounded flex flex-col items-center gap-1 transition cursor-pointer group ${filterDepTime === '18-00' ? 'border-blue-600 bg-blue-50 text-blue-700 ring-1 ring-blue-500 shadow-xs' : 'border-gray-200 text-gray-600 hover:border-blue-400 hover:text-blue-600'}`}
              >
                <span className="text-[10px] font-bold">18:00 - 00:00</span>
              </button>
            </div>
          </div>
          
          {/* Arrival Time */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4">
            <h3 className="font-black text-[#0c1a40] mb-3 text-xs uppercase border-b border-gray-100 pb-2">Arrival Time</h3>
            <div className="grid grid-cols-2 gap-2">
              <button 
                onClick={() => setFilterArrTime(filterArrTime === '00-06' ? null : '00-06')}
                className={`p-2 border rounded flex flex-col items-center gap-1 transition cursor-pointer group ${filterArrTime === '00-06' ? 'border-blue-600 bg-blue-50 text-blue-700 ring-1 ring-blue-500 shadow-xs' : 'border-gray-200 text-gray-600 hover:border-blue-400 hover:text-blue-600'}`}
              >
                <span className="text-[10px] font-bold">00:00 - 06:00</span>
              </button>
              <button 
                onClick={() => setFilterArrTime(filterArrTime === '06-12' ? null : '06-12')}
                className={`p-2 border rounded flex flex-col items-center gap-1 transition cursor-pointer group ${filterArrTime === '06-12' ? 'border-blue-600 bg-blue-50 text-blue-700 ring-1 ring-blue-500 shadow-xs' : 'border-gray-200 text-gray-600 hover:border-blue-400 hover:text-blue-600'}`}
              >
                <span className="text-[10px] font-bold">06:00 - 12:00</span>
              </button>
              <button 
                onClick={() => setFilterArrTime(filterArrTime === '12-18' ? null : '12-18')}
                className={`p-2 border rounded flex flex-col items-center gap-1 transition cursor-pointer group ${filterArrTime === '12-18' ? 'border-blue-600 bg-blue-50 text-blue-700 ring-1 ring-blue-500 shadow-xs' : 'border-gray-200 text-gray-600 hover:border-blue-400 hover:text-blue-600'}`}
              >
                <span className="text-[10px] font-bold">12:00 - 18:00</span>
              </button>
              <button 
                onClick={() => setFilterArrTime(filterArrTime === '18-00' ? null : '18-00')}
                className={`p-2 border rounded flex flex-col items-center gap-1 transition cursor-pointer group ${filterArrTime === '18-00' ? 'border-blue-600 bg-blue-50 text-blue-700 ring-1 ring-blue-500 shadow-xs' : 'border-gray-200 text-gray-600 hover:border-blue-400 hover:text-blue-600'}`}
              >
                <span className="text-[10px] font-bold">18:00 - 00:00</span>
              </button>
            </div>
          </div>

          {/* Airlines */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4">
            <h3 className="font-black text-[#0c1a40] mb-3 text-xs uppercase border-b border-gray-100 pb-2">Airlines</h3>
            <div className="space-y-2 text-xs">
              {availableAirlines.length > 0 ? (
                availableAirlines.map(airline => (
                  <label key={airline.name} className="flex items-center justify-between cursor-pointer group hover:bg-gray-50 p-1 rounded transition">
                    <div className="flex items-center gap-2">
                      <input 
                        type="checkbox" 
                        checked={selectedAirlines.includes(airline.name)}
                        onChange={() => toggleAirlineFilter(airline.name)}
                        className="rounded text-blue-600 focus:ring-blue-500 cursor-pointer" 
                      />
                      <span className={`font-bold transition ${selectedAirlines.includes(airline.name) ? 'text-blue-600' : 'text-gray-700 group-hover:text-blue-600'}`}>{airline.name}</span>
                    </div>
                    <span className="text-[10px] text-gray-400 font-semibold">₹{airline.minPrice.toLocaleString('en-IN')}</span>
                  </label>
                ))
              ) : (
                <p className="text-[11px] text-gray-400 italic">No airlines found</p>
              )}
            </div>
          </div>
        </div>

        {/* Main Flight Cards Content */}
        <div className="flex-1">
          {tripType === 'Round Trip' ? (
            <div className="flex flex-col md:flex-row gap-4">
              {/* Outbound List */}
              <div className="flex-1 space-y-4">
                <h3 className="text-sm font-black text-[#0c1a40] uppercase mb-2 border-b border-gray-200 pb-2 flex items-center justify-between">
                  <span>Departure Flights</span>
                  <span className="text-xs text-gray-500 font-medium">{from} → {to}</span>
                </h3>
                {filteredOutboundFlights && filteredOutboundFlights.length > 0 ? (
                  filteredOutboundFlights.map((flight: any, idx: number) => (
                    <React.Fragment key={flight._id || idx}>
                      {renderFlightCard(flight, false)}
                    </React.Fragment>
                  ))
                ) : !loading ? (
                   <div className="bg-white p-6 text-center border border-gray-100 rounded-lg"><p className="text-gray-500 font-bold text-sm text-center py-8">No outbound flights found matching criteria.</p></div>
                ) : null}
              </div>
              
              {/* Return List */}
              <div className="flex-1 space-y-4">
                <h3 className="text-sm font-black text-[#0c1a40] uppercase mb-2 border-b border-gray-200 pb-2 flex items-center justify-between">
                  <span>Return Flights</span>
                  <span className="text-xs text-gray-500 font-medium">{to} → {from}</span>
                </h3>
                {filteredReturnFlights && filteredReturnFlights.length > 0 ? (
                  filteredReturnFlights.map((flight: any, idx: number) => (
                    <React.Fragment key={flight._id || idx}>
                      {renderFlightCard(flight, true)}
                    </React.Fragment>
                  ))
                ) : !loading ? (
                   <div className="bg-white p-6 text-center border border-gray-100 rounded-lg"><p className="text-gray-500 font-bold text-sm text-center py-8">No return flights found matching criteria.</p></div>
                ) : null}
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredOutboundFlights && filteredOutboundFlights.length > 0 ? (
                filteredOutboundFlights.map((flight: any, idx: number) => (
                  <React.Fragment key={flight._id || idx}>
                    {renderFlightCard(flight, false)}
                  </React.Fragment>
                ))
              ) : !loading ? (
                <div className="bg-white p-8 rounded-xl shadow-sm border border-gray-200 text-center">
                  <h3 className="text-lg font-bold text-gray-800 mb-2">No flights found</h3>
                  <p className="text-gray-500 text-sm">
                    {hasActiveFilters 
                      ? 'No flights match your active filter criteria. Try resetting filters.'
                      : 'Try adjusting your dates or search criteria to find more options.'}
                  </p>
                  {hasActiveFilters && (
                    <button 
                      onClick={handleResetFilters} 
                      className="mt-4 px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-full text-xs font-bold transition shadow-sm cursor-pointer"
                    >
                      Reset All Filters
                    </button>
                  )}
                </div>
              ) : null}
            </div>
          )}
          
          {loading && (
             <div className="text-center py-12">
               <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto"></div>
               <p className="text-[#0c1a40] font-black mt-4 uppercase tracking-widest text-xs">Searching best deals...</p>
             </div>
          )}
        </div>
      </div>

      {/* Fare Rules Modal (Matching Screenshot 4) */}
      {showFareRulesForFlight && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-xl max-w-4xl w-full shadow-2xl border border-gray-200 overflow-hidden my-8 animate-in fade-in zoom-in duration-200">
            {/* Dark Blue Header */}
            <div className="bg-[#0b1031] text-white px-6 py-4 flex justify-between items-center">
              <h2 className="text-sm font-black tracking-wide uppercase">Fare Rule</h2>
              <button 
                onClick={() => setShowFareRulesForFlight(null)}
                className="w-7 h-7 bg-red-500 hover:bg-red-600 rounded-full flex items-center justify-center text-white transition-colors"
              >
                <X size={14} strokeWidth={3} />
              </button>
            </div>

            {/* Flight Info Sub-header */}
            <div className="bg-pink-50 px-6 py-3 border-b border-pink-100 flex items-center gap-2 text-[#0c1a40] text-sm">
              <span className="font-black">{showFareRulesForFlight.departureCity}-{showFareRulesForFlight.arrivalCity}</span>
              <span className="font-bold text-gray-500 text-xs">- {new Date(showFareRulesForFlight.departureTime).toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' })}</span>
            </div>

            <div className="p-6 overflow-y-auto max-h-[60vh]">
              {(() => {
                const isRef = isFlightRefundable(showFareRulesForFlight);
                return (
                  <>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                      {/* Cancellation Table */}
                      <div className="overflow-x-auto">
                        <h3 className="text-xs font-black text-white bg-[#0c1a40] py-2 px-4 rounded-t-lg">CANCELLATION CHARGES PER PAX</h3>
                        <table className="w-full text-left border-collapse border border-gray-200">
                          <thead>
                            <tr className="bg-gray-50 text-[10px] text-gray-500 font-bold uppercase">
                              <th className="border border-gray-200 px-4 py-2">Time Frame</th>
                              <th className="border border-gray-200 px-4 py-2">Air Fee + TPC Fee</th>
                            </tr>
                          </thead>
                          <tbody className="text-xs font-bold text-gray-700">
                            {isRef ? (
                              <>
                                <tr>
                                  <td className="border border-gray-200 px-4 py-2.5">72+ hours before departure</td>
                                  <td className="border border-gray-200 px-4 py-2.5 text-emerald-700">₹ 3,000 + ₹ 300 Fee</td>
                                </tr>
                                <tr>
                                  <td className="border border-gray-200 px-4 py-2.5">4 to 72 hours before departure</td>
                                  <td className="border border-gray-200 px-4 py-2.5 text-amber-700">₹ 3,500 + ₹ 300 Fee</td>
                                </tr>
                                <tr>
                                  <td className="border border-gray-200 px-4 py-2.5">Within 4 hours / No-Show</td>
                                  <td className="border border-gray-200 px-4 py-2.5 text-red-500">Non Refundable</td>
                                </tr>
                              </>
                            ) : (
                              <tr>
                                <td className="border border-gray-200 px-4 py-3">0 Days - 365 Days</td>
                                <td className="border border-gray-200 px-4 py-3 text-red-500">Non Refundable</td>
                              </tr>
                            )}
                          </tbody>
                        </table>
                      </div>

                      {/* Reschedule Table */}
                      <div className="overflow-x-auto">
                        <h3 className="text-xs font-black text-white bg-[#0c1a40] py-2 px-4 rounded-t-lg">RESCHEDULE CHARGES PER PAX</h3>
                        <table className="w-full text-left border-collapse border border-gray-200">
                          <thead>
                            <tr className="bg-gray-50 text-[10px] text-gray-500 font-bold uppercase">
                              <th className="border border-gray-200 px-4 py-2">Time Frame</th>
                              <th className="border border-gray-200 px-4 py-2">Air Fee + TPC Fee + Fare Diff</th>
                            </tr>
                          </thead>
                          <tbody className="text-xs font-bold text-gray-700">
                            {isRef ? (
                              <>
                                <tr>
                                  <td className="border border-gray-200 px-4 py-2.5">72+ hours before departure</td>
                                  <td className="border border-gray-200 px-4 py-2.5 text-emerald-700">₹ 2,500 + Fare Diff</td>
                                </tr>
                                <tr>
                                  <td className="border border-gray-200 px-4 py-2.5">4 to 72 hours before departure</td>
                                  <td className="border border-gray-200 px-4 py-2.5 text-amber-700">₹ 3,000 + Fare Diff</td>
                                </tr>
                                <tr>
                                  <td className="border border-gray-200 px-4 py-2.5">Within 4 hours / No-Show</td>
                                  <td className="border border-gray-200 px-4 py-2.5 text-red-500">Non Changeable</td>
                                </tr>
                              </>
                            ) : (
                              <tr>
                                <td className="border border-gray-200 px-4 py-3">0 Days - 365 Days</td>
                                <td className="border border-gray-200 px-4 py-3 text-red-500">Non Changeable</td>
                              </tr>
                            )}
                          </tbody>
                        </table>
                      </div>
                    </div>

                    {/* API Fare Rules if present */}
                    {showFareRulesForFlight.fareRules && showFareRulesForFlight.fareRules.length > 0 && (
                      <div className="mt-6">
                        <h4 className="text-xs font-black text-[#0c1a40] uppercase tracking-wider mb-2">Airline Specific API Fare Rules</h4>
                        <div className="bg-gray-50 p-4 rounded-xl border border-gray-200 text-xs space-y-2 text-gray-700">
                          {showFareRulesForFlight.fareRules.map((rule: any, idx: number) => (
                            <div key={idx} className="leading-relaxed">
                              {rule.fareRuleDetail || rule.rule || (typeof rule === 'string' ? rule : JSON.stringify(rule))}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </>
                );
              })()}

              {/* Disclaimer */}
              <div className="mt-8">
                <h3 className="text-sm font-black text-red-500 mb-3 border-b border-red-100 pb-1">Disclaimer</h3>
                <ul className="text-xs text-gray-600 space-y-2 list-disc pl-4 font-medium">
                  <li>Mentioned fees are Per Pax and Per Sector.</li>
                  <li>Apart from airline charges, GST + Agency Fee of Rs 500/Pax/Sector shall be levied.</li>
                  <li>To avoid No-Show charges, please cancel or change your flight at least 4 hours before departure for domestic and 24 hours for international flights.</li>
                  <li>In case of No-Show, no refund will be applicable.</li>
                  <li>The charges mentioned are based on standard airline policies and may vary.</li>
                  <li>For partial cancellation or changes, please contact our support team.</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      )}
      {/* Search Modal */}
      {isSearchModalOpen && (
        <div className="fixed inset-0 bg-slate-900/70 backdrop-blur-sm z-[120] flex items-start justify-center p-3 sm:p-4 pt-[6vh] sm:pt-[10vh] pb-24 sm:pb-8 overflow-y-auto" onClick={() => setIsSearchModalOpen(false)}>
          <div 
            className={`bg-white rounded-2xl w-full max-w-[1050px] shadow-2xl relative animate-in fade-in zoom-in-95 duration-200 transition-all ${(activeDatePicker || isFromPickerOpen || isToPickerOpen || isTravellerPickerOpen) ? 'mb-[450px]' : 'mb-[10vh]'}`}
            onClick={(e) => { e.stopPropagation(); closeAllPickers(); }}
          >
            {/* Modal Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 bg-gray-50 rounded-t-2xl">
              <h2 className="text-lg font-black text-[#0c1a40]">Modify Search</h2>
              <button 
                onClick={() => setIsSearchModalOpen(false)}
                className="w-8 h-8 bg-gray-200 hover:bg-gray-300 rounded-full flex items-center justify-center text-gray-600 transition-colors"
              >
                <X size={16} strokeWidth={3} />
              </button>
            </div>

            <div className="p-4 sm:p-8">
              {/* Flight Types */}
              <div className="flex flex-wrap items-center gap-4 sm:gap-6 mb-3 sm:mb-6">
                <label className="flex items-center gap-2 cursor-pointer group">
                  <input type="radio" name="tripType" checked={tripType === 'One Way'} onChange={() => setTripType('One Way')} className="w-4 h-4 text-blue-600 focus:ring-blue-500" />
                  <span className={`text-[13px] font-bold transition-colors ${tripType === 'One Way' ? 'text-gray-900' : 'text-gray-600 group-hover:text-gray-900'}`}>One Way</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer group">
                  <input type="radio" name="tripType" checked={tripType === 'Round Trip'} onChange={() => setTripType('Round Trip')} className="w-4 h-4 text-blue-600 focus:ring-blue-500" />
                  <span className={`text-[13px] font-bold transition-colors ${tripType === 'Round Trip' ? 'text-gray-900' : 'text-gray-600 group-hover:text-gray-900'}`}>Round Trip</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer group">
                  <input type="radio" name="tripType" checked={tripType === 'Multi City'} onChange={() => setTripType('Multi City')} className="w-4 h-4 text-blue-600 focus:ring-blue-500" />
                  <span className={`text-[13px] font-bold transition-colors ${tripType === 'Multi City' ? 'text-gray-900' : 'text-gray-600 group-hover:text-gray-900'}`}>Multi City</span>
                </label>
              </div>

              {/* Main Inputs Box */}
              <div className="flex flex-col lg:flex-row border border-gray-300 rounded-lg overflow-visible lg:h-[110px] relative hover:border-gray-400 transition-colors">
                
                {/* FROM */}
                <div 
                  className="w-full lg:flex-1 min-w-0 p-2.5 sm:p-3 px-4 sm:px-5 border-b lg:border-b-0 lg:border-r border-gray-200 cursor-pointer hover:bg-blue-50/30 transition-colors group relative"
                  onClick={(e) => { e.stopPropagation(); closeAllPickers(); setIsFromPickerOpen(true); }}
                >
                  <div className="flex items-center justify-between mb-0.5 sm:mb-1">
                    <span className="text-xs sm:text-sm font-bold text-gray-500 group-hover:text-blue-600 transition-colors">From</span>
                  </div>
                  <div className="w-full text-2xl sm:text-[32px] leading-none font-black text-gray-900 truncate bg-transparent flex flex-col mt-0.5 sm:mt-1">
                    {from}
                  </div>
                  
                  {isFromPickerOpen && (
                    <div className="absolute top-[100%] left-0 z-[110]" onClick={e => e.stopPropagation()}>
                      <CityPicker value={from} onChange={(c) => { setFrom(c); setIsFromPickerOpen(false); }} onClose={() => setIsFromPickerOpen(false)} title="FROM" />
                    </div>
                  )}
                  
                  {/* Swap Button */}
                  <div 
                    className="absolute right-8 lg:-right-4 top-[100%] lg:top-1/2 -translate-y-1/2 z-10 w-8 h-8 rounded-full bg-white border border-gray-200 shadow-[0_2px_5px_rgba(0,0,0,0.1)] flex items-center justify-center cursor-pointer hover:shadow-md transition"
                    onClick={(e) => {
                      e.stopPropagation();
                      const temp = from;
                      setFrom(to);
                      setTo(temp);
                    }}
                  >
                    <ArrowRightLeft size={14} className="text-blue-600 transform lg:rotate-0 rotate-90" />
                  </div>
                </div>

                {/* TO */}
                <div 
                  className="w-full lg:flex-1 min-w-0 p-2.5 sm:p-3 px-4 sm:px-5 border-b lg:border-b-0 lg:border-r border-gray-200 cursor-pointer hover:bg-blue-50/30 transition-colors group relative"
                  onClick={(e) => { e.stopPropagation(); closeAllPickers(); setIsToPickerOpen(true); }}
                >
                  <div className="flex items-center justify-between mb-0.5 sm:mb-1">
                    <span className="text-xs sm:text-sm font-bold text-gray-500 group-hover:text-blue-600 transition-colors">To</span>
                  </div>
                  <div className="w-full text-2xl sm:text-[32px] leading-none font-black text-gray-900 truncate bg-transparent flex flex-col mt-0.5 sm:mt-1">
                    {to}
                  </div>

                  {isToPickerOpen && (
                    <div className="absolute top-[100%] left-0 z-[110]" onClick={e => e.stopPropagation()}>
                      <CityPicker value={to} onChange={(c) => { setTo(c); setIsToPickerOpen(false); }} onClose={() => setIsToPickerOpen(false)} title="TO" />
                    </div>
                  )}
                </div>

                {/* Departure Date */}
                <div className="relative flex flex-col sm:flex-row w-full lg:w-auto">
                  <div 
                    className="w-full sm:flex-1 lg:w-[150px] p-2.5 sm:p-3 px-4 sm:px-5 border-b sm:border-b-0 sm:border-r border-gray-200 cursor-pointer hover:bg-blue-50/30 transition-colors group"
                    onClick={(e) => { e.stopPropagation(); closeAllPickers(); setActiveDatePicker('depart'); }}
                  >
                    <div className="flex items-center gap-1 mb-0.5 sm:mb-1">
                      <span className="text-xs sm:text-sm font-bold text-gray-500 group-hover:text-blue-600 transition-colors">Departure</span>
                      <ChevronDown size={16} className="text-blue-600" />
                    </div>
                    {date ? (
                      <>
                        <div className="flex items-baseline gap-1 mt-0.5 sm:mt-1">
                          <h3 className="text-2xl sm:text-[40px] leading-none font-black text-gray-900">{format(new Date(date), 'd')}</h3>
                          <span className="text-base sm:text-xl font-bold text-gray-900">{format(new Date(date), "MMM''yy")}</span>
                          <span className="text-[11px] text-gray-500 font-medium ml-1 sm:hidden">{format(new Date(date), 'EEE')}</span>
                        </div>
                        <p className="hidden sm:block text-[12px] text-gray-500 font-medium mt-1">{format(new Date(date), 'EEEE')}</p>
                      </>
                    ) : (
                      <p className="text-sm font-bold text-gray-400 mt-3">Select Date</p>
                    )}
                    {activeDatePicker === 'depart' && (
                      <div className="absolute top-[100%] left-0 z-[110]" onClick={e => e.stopPropagation()}>
                        <DualMonthCalendar 
                          checkIn={date ? new Date(date) : null} 
                          checkOut={null}
                          onDateChange={(type, d) => {
                            if (type === 'checkIn' && d) {
                              setDate(format(d, 'yyyy-MM-dd'));
                              setActiveDatePicker(tripType === 'Round Trip' ? 'return' : null);
                            }
                          }}
                          onClose={() => setActiveDatePicker(null)}
                          origin={from}
                          destination={to}
                          isOneWay={true}
                        />
                      </div>
                    )}
                  </div>

                  <div 
                    className="w-full sm:flex-1 lg:w-[150px] p-3 px-5 border-b lg:border-b-0 lg:border-r border-gray-200 cursor-pointer hover:bg-blue-50/30 transition-colors group relative"
                    onClick={(e) => { 
                      e.stopPropagation(); 
                      closeAllPickers(); 
                      if (tripType === 'One Way') {
                        setTripType('Round Trip');
                      }
                      setActiveDatePicker('return'); 
                    }}
                  >
                    <div className="flex items-center gap-1 mb-1">
                      <span className="text-sm font-bold text-gray-500 group-hover:text-blue-600 transition-colors">Return</span>
                      <ChevronDown size={16} className="text-blue-600" />
                    </div>
                    {returnDate ? (
                      <>
                        <div className="flex items-baseline gap-1 mt-1">
                          <h3 className="text-[40px] leading-none font-black text-gray-900">{format(new Date(returnDate), 'd')}</h3>
                          <span className="text-xl font-bold text-gray-900">{format(new Date(returnDate), "MMM''yy")}</span>
                        </div>
                        <p className="text-[12px] text-gray-500 font-medium mt-1">{format(new Date(returnDate), 'EEEE')}</p>
                      </>
                    ) : (
                      <p className="text-[10px] text-gray-500 mt-2 leading-tight font-medium">Tap to add a return date for bigger discounts</p>
                    )}

                    {activeDatePicker === 'return' && (
                      <div className="absolute top-[100%] left-0 z-[110]" onClick={e => e.stopPropagation()}>
                        <DualMonthCalendar 
                          checkIn={returnDate ? new Date(returnDate) : null} 
                          checkOut={null}
                          onDateChange={(type, d) => {
                            if (type === 'checkIn' && d) {
                              setReturnDate(format(d, 'yyyy-MM-dd'));
                              setActiveDatePicker(null);
                            }
                          }}
                          onClose={() => setActiveDatePicker(null)}
                          origin={to}
                          destination={from}
                          isOneWay={true}
                        />
                      </div>
                    )}
                  </div>
                </div>

                {/* Travellers */}
                <div className="relative flex flex-col sm:flex-row w-full lg:w-auto">
                  <div 
                    className="w-full sm:flex-1 lg:w-[190px] p-3 px-5 cursor-pointer hover:bg-blue-50/30 transition-colors group"
                    onClick={(e) => { e.stopPropagation(); closeAllPickers(); setIsTravellerPickerOpen(!isTravellerPickerOpen); }}
                  >
                    <div className="flex items-center gap-1 mb-1">
                      <span className="text-sm font-bold text-gray-500 group-hover:text-blue-600 transition-colors">Travellers</span>
                      <ChevronDown size={16} className="text-blue-600" />
                    </div>
                    <div className="flex items-baseline gap-2 mt-1">
                      <h3 className="text-[40px] leading-none font-black text-gray-900">{adults + children + infants}</h3>
                      <span className="text-xs font-bold text-gray-500">Economy</span>
                    </div>
                    <p className="text-[12px] text-gray-700 font-bold mt-1 flex items-center gap-2.5">
                      <span className="flex items-center gap-0.5" title="Adults"><User size={14} className="text-gray-900" /> {adults}</span>
                      <span className="flex items-center gap-0.5" title="Children"><Smile size={14} className="text-gray-900" /> {children}</span>
                      <span className="flex items-center gap-0.5" title="Infants"><Baby size={14} className="text-gray-900" /> {infants}</span>
                    </p>
                  </div>

                  {isTravellerPickerOpen && (
                    <div className="absolute top-[100%] right-0 z-[110]" onClick={e => e.stopPropagation()}>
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
              </div>

              {/* Action Buttons */}
              <div className="flex justify-end mt-8">
                <button 
                  onClick={() => {
                    setIsSearchModalOpen(false);
                    handleSearch();
                  }}
                  className="bg-blue-600 hover:bg-blue-700 text-white font-black text-base py-3 px-12 rounded-xl transition shadow-lg flex items-center gap-2"
                >
                  <Search size={20} />
                  UPDATE SEARCH
                </button>
              </div>

            </div>
          </div>
        </div>
      )}

    </div>

      {/* Sticky Footer for Selection */}
      {tripType === 'Round Trip' && selectedOutbound && selectedReturn && createPortal(
        <div className="fixed bottom-[70px] lg:bottom-0 left-0 w-full z-[30] pointer-events-none pb-0">
          <div className="max-w-[1240px] mx-auto flex gap-6 px-2 sm:px-4">
            <div className="w-[260px] shrink-0 hidden lg:block"></div>
            <div className="flex-1 bg-[#0b1031] text-white p-3 shadow-[0_-10px_30px_rgba(0,0,0,0.4)] rounded-t-lg flex flex-col sm:flex-row sm:items-center justify-between gap-2 pointer-events-auto border-t border-blue-900">
              
              <div className="flex gap-2 sm:gap-4 flex-1 sm:pl-2">
                <div className="flex-1 flex items-center gap-2 sm:gap-4 pr-2 sm:pr-6 border-r border-gray-700">
                  <img src={selectedOutbound.airlineLogo} alt="" className="w-8 h-8 object-contain bg-white rounded-md p-1 shrink-0" />
                  <div className="flex flex-col justify-center flex-1">
                    <p className="text-[10px] text-gray-400 uppercase font-bold tracking-wider mb-0.5">Departure • {selectedOutbound.airline}</p>
                    <div className="flex items-center gap-2 text-white">
                      <span className="font-black text-[15px]">{new Date(selectedOutbound.departureTime).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false })}</span>
                      <span className="text-gray-500 text-xs">→</span>
                      <span className="font-black text-[15px]">{new Date(selectedOutbound.arrivalTime).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false })}</span>
                      {((selectedOutbound as any).dayChange > 0 || new Date(selectedOutbound.arrivalTime) < new Date(selectedOutbound.departureTime)) && (
                        <span className="text-[9px] font-black text-rose-400 bg-rose-950/60 border border-rose-800 px-1 py-0.2 rounded leading-none">+{(selectedOutbound as any).dayChange || 1}D</span>
                      )}
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="font-black text-lg text-white">₹ {getEffectivePrice(selectedOutbound.price, selectedOutbound.airline).toLocaleString('en-IN')}</span>
                  </div>
                </div>

                {selectedReturn && (
                  <div className="flex-1 flex items-center gap-4 pr-6 border-r border-gray-700">
                    <img src={selectedReturn.airlineLogo} alt="" className="w-8 h-8 object-contain bg-white rounded-md p-1 shrink-0" />
                    <div className="flex flex-col justify-center flex-1">
                      <p className="text-[10px] text-gray-400 uppercase font-bold tracking-wider mb-0.5">Return • {selectedReturn.airline}</p>
                      <div className="flex items-center gap-2 text-white">
                        <span className="font-black text-[15px]">{new Date(selectedReturn.departureTime).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false })}</span>
                        <span className="text-gray-500 text-xs">→</span>
                        <span className="font-black text-[15px]">{new Date(selectedReturn.arrivalTime).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false })}</span>
                        {((selectedReturn as any).dayChange > 0 || new Date(selectedReturn.arrivalTime) < new Date(selectedReturn.departureTime)) && (
                          <span className="text-[9px] font-black text-rose-400 bg-rose-950/60 border border-rose-800 px-1 py-0.2 rounded leading-none">+{(selectedReturn as any).dayChange || 1}D</span>
                        )}
                      </div>
                    </div>
                    <div className="text-right">
                      <span className="font-black text-lg text-white">₹ {getEffectivePrice(selectedReturn.price, selectedReturn.airline).toLocaleString('en-IN')}</span>
                    </div>
                  </div>
                )}
              </div>

              <div className="flex items-center gap-6 pr-2">
                <div className="text-right flex flex-col justify-center">
                  <p className="font-black text-[22px] text-white leading-none">₹ {((selectedOutbound ? getEffectivePrice(selectedOutbound.price, selectedOutbound.airline) : 0) + (selectedReturn ? getEffectivePrice(selectedReturn.price, selectedReturn.airline) : 0)).toLocaleString('en-IN')}</p>
                  <p className="text-[10px] text-gray-400 mt-1 uppercase font-bold tracking-wider">Total Fare</p>
                </div>
                <button 
                  onClick={() => {
                    navigate('/b2b/checkout', { state: { selectedOutbound: { ...selectedOutbound, appliedMarkup: getFlightMarkup(selectedOutbound.airline, selectedOutbound.price), isSelfBooking: !applyMarkup }, selectedReturn: { ...selectedReturn, appliedMarkup: getFlightMarkup(selectedReturn.airline, selectedReturn.price), isSelfBooking: !applyMarkup }, tripType, adults, children, infants } });
                  }}
                  className="bg-blue-600 hover:bg-blue-500 text-white font-black py-2.5 px-8 rounded-lg text-sm transition uppercase shadow-[0_4px_14px_rgba(37,99,235,0.4)]"
                >
                  BOOK NOW
                </button>
              </div>
              
            </div>
          </div>
        </div>
      , document.body)}
      
      <B2BMobileBottomNav onProfileClick={() => navigate('/b2b/profile')} />
    </>
  );
}

