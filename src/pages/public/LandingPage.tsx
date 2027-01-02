import React, { useState, useEffect, Suspense, lazy } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate, Link, useSearchParams } from 'react-router-dom';
import { Plane, Building2, Map, Search, Globe, Shield, CreditCard, ChevronRight, User, Briefcase, Calendar, ChevronDown, Bus, Car, Navigation, Ticket, Users, Gift, History, ArrowRightLeft, Baby, Smile, Heart, Share2, ThumbsUp, X, Check, EyeOff, Eye, Sparkles, Copy, ArrowRight, Plus, Bell, Star, ArrowUp, Headphones, Menu, Home, Wallet, LogOut } from 'lucide-react';
import toast from 'react-hot-toast';

import { useSelector, useDispatch } from 'react-redux';
import { selectIsAuthenticated, selectCurrentUser, logoutUserThunk } from '../../store/authSlice';
import api from '../../services/api';
import LoginModal from '../../components/auth/LoginModal';
import TopNavbar from '../../components/layout/TopNavbar';
import ScrollAirplane from '../../components/common/ScrollAirplane';
import AnimatedNightSky from '../../components/common/AnimatedNightSky';
const HeroThreeBackground = lazy(() => import('../../components/common/HeroThreeBackground'));
const InteractiveGlobe = lazy(() => import('../../components/common/InteractiveGlobe'));

import CustomCalendar from '../../components/common/CustomCalendar';
import DualMonthCalendar from '../../components/ui/DualMonthCalendar';
import TravellerPicker from '../../components/common/TravellerPicker';
import CityPicker from '../../components/common/CityPicker';
import TripTypePicker from '../../components/common/TripTypePicker';
import { format } from 'date-fns';

interface Destination {
  name: string;
  price: number;
  imgUrl: string;
}

const CITIES: Record<string, string> = {
  DEL: 'New Delhi',
  BOM: 'Mumbai',
  NMI: 'Navi Mumbai',
  BLR: 'Bengaluru',
  GOI: 'Goa (Dabolim)',
  GOX: 'Goa (Mopa)',
  CCU: 'Kolkata',
  HYD: 'Hyderabad',
  MAA: 'Chennai',
  AMD: 'Ahmedabad',
  PNQ: 'Pune',
  JAI: 'Jaipur',
  LKO: 'Lucknow',
  COK: 'Kochi',
  TRV: 'Thiruvananthapuram',
  CCJ: 'Kozhikode',
  IXB: 'Bagdogra',
  GAU: 'Guwahati',
  SXR: 'Srinagar',
  IXC: 'Chandigarh',
  PAT: 'Patna',
  VNS: 'Varanasi',
  NAG: 'Nagpur',
  BBI: 'Bhubaneswar',
  ATQ: 'Amritsar',
  IDR: 'Indore',
  RPR: 'Raipur',
  IXZ: 'Port Blair',
  BDQ: 'Vadodara',
  STV: 'Surat',
  BHO: 'Bhopal',
  DXB: 'Dubai',
  SHJ: 'Sharjah',
  AUH: 'Abu Dhabi',
  BKK: 'Bangkok',
  DMK: 'Bangkok (Don Mueang)',
  LHR: 'London',
  SYD: 'Sydney',
  BNE: 'Brisbane',
  AKL: 'Auckland',
  DPS: 'Bali',
  SIN: 'Singapore',
  KUL: 'Kuala Lumpur',
  DOH: 'Doha'
};

const AIRPORT_NAMES: Record<string, string> = {
  DEL: 'DEL, Indira Gandhi International Airport',
  BOM: 'BOM, Chhatrapati Shivaji International Airport',
  NMI: 'NMI, Navi Mumbai International Airport',
  BLR: 'BLR, Kempegowda International Airport India',
  GOI: 'GOI, Dabolim Airport India',
  GOX: 'GOX, Manohar International Airport Goa',
  CCU: 'CCU, Netaji Subhash Chandra Bose Airport',
  HYD: 'HYD, Rajiv Gandhi International Airport',
  MAA: 'MAA, Chennai International Airport',
  AMD: 'AMD, Sardar Vallabhbhai Patel Airport',
  PNQ: 'PNQ, Pune International Airport',
  JAI: 'JAI, Jaipur International Airport',
  LKO: 'LKO, Chaudhary Charan Singh Airport',
  COK: 'COK, Cochin International Airport',
  TRV: 'TRV, Trivandrum International Airport',
  CCJ: 'CCJ, Calicut International Airport',
  IXB: 'IXB, Bagdogra Airport',
  GAU: 'GAU, Lokpriya Gopinath Bordoloi Airport',
  SXR: 'SXR, Sheikh ul-Alam International Airport',
  IXC: 'IXC, Shaheed Bhagat Singh Airport',
  PAT: 'PAT, Jay Prakash Narayan Airport',
  VNS: 'VNS, Lal Bahadur Shastri Airport',
  NAG: 'NAG, Dr. Babasaheb Ambedkar Airport',
  BBI: 'BBI, Biju Patnaik International Airport',
  ATQ: 'ATQ, Sri Guru Ram Dass Jee Airport',
  IDR: 'IDR, Devi Ahilyabai Holkar Airport',
  RPR: 'RPR, Swami Vivekananda Airport',
  IXZ: 'IXZ, Veer Savarkar International Airport',
  BDQ: 'BDQ, Vadodara Airport',
  STV: 'STV, Surat Airport',
  BHO: 'BHO, Raja Bhoj Airport',
  DXB: 'DXB, Dubai International Airport UAE',
  SHJ: 'SHJ, Sharjah International Airport UAE',
  AUH: 'AUH, Abu Dhabi International Airport UAE',
  BKK: 'BKK, Suvarnabhumi Airport Thailand',
  DMK: 'DMK, Don Mueang International Airport',
  LHR: 'LHR, Heathrow Airport UK',
  SYD: 'SYD, Kingsford Smith Airport Australia',
  BNE: 'BNE, Brisbane Airport Australia',
  AKL: 'AKL, Auckland Airport New Zealand',
  DPS: 'DPS, Ngurah Rai International Airport Bali',
  SIN: 'SIN, Changi Airport Singapore',
  KUL: 'KUL, Kuala Lumpur International Airport',
  DOH: 'DOH, Hamad International Airport Qatar'
};

const getAirportSubtext = (code: string) => {
  if (!code) return 'Select City';
  return AIRPORT_NAMES[code] || `${code}, Airport`;
};

export default function LandingPage() {
  const navigate = useNavigate();
  const isAuthenticated = useSelector(selectIsAuthenticated);
  const user = useSelector(selectCurrentUser);

  // Redirect B2B agents / Suppliers away from consumer landing page
  useEffect(() => {
    if (isAuthenticated && user) {
      if (user.roles?.includes('B2B_AGENT')) {
        navigate('/b2b/home', { replace: true });
      } else if (user.roles?.includes('SUPPLIER_AGENT') || user.roles?.includes('SUPPLIER_STAFF')) {
        navigate('/supplier-portal/dashboard', { replace: true });
      }
    }
  }, [isAuthenticated, user, navigate]);

  const [searchParams] = useSearchParams();
  const tabParam = searchParams.get('tab');
  const formattedTab = tabParam ? tabParam.charAt(0).toUpperCase() + tabParam.slice(1).toLowerCase() : 'Flights';
  const [activeTab, setActiveTab] = useState(formattedTab);
  const [tripType, setTripType] = useState('One Way');
  const [destinations, setDestinations] = useState<Destination[]>([]);
  const [isScrolled, setIsScrolled] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const [isLoginModalOpen, setIsLoginModalOpen] = useState(false);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const dispatch = useDispatch();
  const [isDirectOnly, setIsDirectOnly] = useState(true);
  const [mobilePicker, setMobilePicker] = useState<'from' | 'to' | 'depart' | 'return' | 'travellers' | null>(null);

  // Automatically open login modal if redirected with ?login=true, then immediately clean the URL
  useEffect(() => {
    const justLoggedOut = typeof window !== 'undefined' && sessionStorage.getItem('tc_just_logged_out') === '1';
    if (justLoggedOut) {
      try {
        sessionStorage.removeItem('tc_just_logged_out');
      } catch {}
    }

    if (searchParams.get('login') === 'true') {
      if (!isAuthenticated && !justLoggedOut) {
        setIsLoginModalOpen(true);
      }
      // Clean query params so Back button or history navigation never re-triggers the modal
      const newParams = new URLSearchParams(searchParams);
      newParams.delete('login');
      const cleanSearch = newParams.toString();
      navigate({ search: cleanSearch ? `?${cleanSearch}` : '' }, { replace: true });
    }
  }, [searchParams, isAuthenticated, navigate]);

  const CITY_LANDMARKS: Record<string, { landmark: string; img: string }> = {
    BOM: { landmark: 'Gateway of India', img: 'https://images.unsplash.com/photo-1570168007204-dfb528c6958f?w=500&q=80' },
    DEL: { landmark: 'India Gate', img: 'https://images.unsplash.com/photo-1587474260584-136574528ed5?w=500&q=80' },
    BLR: { landmark: 'Vidhana Soudha', img: 'https://images.unsplash.com/photo-1596176530529-78163a4f7af2?w=500&q=80' },
    GOI: { landmark: 'Goa Beaches', img: 'https://images.unsplash.com/photo-1512343879784-a960bf40e7f2?w=500&q=80' },
    GOX: { landmark: 'Goa Beaches', img: 'https://images.unsplash.com/photo-1512343879784-a960bf40e7f2?w=500&q=80' },
    CCU: { landmark: 'Victoria Memorial', img: 'https://images.unsplash.com/photo-1558431382-27e303142255?w=500&q=80' },
    HYD: { landmark: 'Charminar', img: 'https://images.unsplash.com/photo-1605649487212-47bdab064df7?w=500&q=80' },
    JAI: { landmark: 'Hawa Mahal', img: 'https://images.unsplash.com/photo-1477587458883-47145ed94245?w=500&q=80' },
    DXB: { landmark: 'Burj Khalifa', img: 'https://images.unsplash.com/photo-1512453979798-5ea266f8880c?w=500&q=80' },
    DPS: { landmark: 'Ulun Danu Temple', img: 'https://images.unsplash.com/photo-1537996194471-e657df975ab4?w=500&q=80' },
    BKK: { landmark: 'Wat Arun', img: 'https://images.unsplash.com/photo-1508009603885-50cf7c579365?w=500&q=80' },
    KUL: { landmark: 'Petronas Towers', img: 'https://images.unsplash.com/photo-1544644181-1484b3fdfc62?w=500&q=80' },
    ATQ: { landmark: 'Golden Temple', img: 'https://images.unsplash.com/photo-1514222134-b57cbb8ce073?w=500&q=80' },
    MAA: { landmark: 'Kapaleeshwarar Temple', img: 'https://images.unsplash.com/photo-1616843413587-9e3a37f7bbd8?w=500&q=80' },
    AMD: { landmark: 'Atal Bridge & Sabarmati', img: 'https://images.unsplash.com/photo-1609137144813-7d9921338f24?w=500&q=80' },
    NMI: { landmark: 'Mumbai Skyline', img: 'https://images.unsplash.com/photo-1567157577867-05ccb1388e66?w=500&q=80' },
    SXR: { landmark: 'Dal Lake Shikara', img: 'https://images.unsplash.com/photo-1595815771614-ade9d652a65d?w=500&q=80' },
    VNS: { landmark: 'Ganga Ghats', img: 'https://images.unsplash.com/photo-1561361513-2d000a50f0dc?w=500&q=80' }
  };

  const DEFAULT_TOP_ROUTES = [
    { from: 'Delhi', to: 'Mumbai', codeFrom: 'DEL', codeTo: 'BOM', landmark: 'Gateway of India', img: 'https://images.unsplash.com/photo-1570168007204-dfb528c6958f?w=500&q=80' },
    { from: 'Mumbai', to: 'Delhi', codeFrom: 'BOM', codeTo: 'DEL', landmark: 'India Gate', img: 'https://images.unsplash.com/photo-1587474260584-136574528ed5?w=500&q=80' },
    { from: 'Delhi', to: 'Bangalore', codeFrom: 'DEL', codeTo: 'BLR', landmark: 'Vidhana Soudha', img: 'https://images.unsplash.com/photo-1596176530529-78163a4f7af2?w=500&q=80' },
    { from: 'Delhi', to: 'Goa', codeFrom: 'DEL', codeTo: 'GOI', landmark: 'Goa Beaches', img: 'https://images.unsplash.com/photo-1512343879784-a960bf40e7f2?w=500&q=80' },
    { from: 'Delhi', to: 'Dubai', codeFrom: 'DEL', codeTo: 'DXB', landmark: 'Burj Khalifa', img: 'https://images.unsplash.com/photo-1512453979798-5ea266f8880c?w=500&q=80' },
    { from: 'Delhi', to: 'Bali', codeFrom: 'DEL', codeTo: 'DPS', landmark: 'Ulun Danu Temple', img: 'https://images.unsplash.com/photo-1537996194471-e657df975ab4?w=500&q=80' },
    { from: 'Kolkata', to: 'Delhi', codeFrom: 'CCU', codeTo: 'DEL', landmark: 'India Gate', img: 'https://images.unsplash.com/photo-1587474260584-136574528ed5?w=500&q=80' },
    { from: 'Hyderabad', to: 'Mumbai', codeFrom: 'HYD', codeTo: 'BOM', landmark: 'Gateway of India', img: 'https://images.unsplash.com/photo-1570168007204-dfb528c6958f?w=500&q=80' },
    { from: 'Delhi', to: 'Jaipur', codeFrom: 'DEL', codeTo: 'JAI', landmark: 'Hawa Mahal', img: 'https://images.unsplash.com/photo-1477587458883-47145ed94245?w=500&q=80' },
    { from: 'Bangalore', to: 'Mumbai', codeFrom: 'BLR', codeTo: 'BOM', landmark: 'Gateway of India', img: 'https://images.unsplash.com/photo-1570168007204-dfb528c6958f?w=500&q=80' }
  ];

  const [topFlightRoutes, setTopFlightRoutes] = useState<any[]>(DEFAULT_TOP_ROUTES);
  const [routeFilter, setRouteFilter] = useState<'ALL' | 'DOMESTIC' | 'INTERNATIONAL'>('ALL');
  const [showAllDesktopRoutes, setShowAllDesktopRoutes] = useState(false);
  const [activeFestiveBanner, setActiveFestiveBanner] = useState<any>(null);
  const [isBannerDismissed, setIsBannerDismissed] = useState(false);
  const [isPromoCopied, setIsPromoCopied] = useState(false);

  const FESTIVE_THEMES: Record<string, { gradient: string; badgeBg: string; buttonBg: string; textAccent: string; icon: string }> = {
    DIWALI_GOLD: {
      gradient: 'from-[#420b05] via-[#7c2d03] to-[#b45309]',
      badgeBg: 'bg-amber-500/20 text-amber-200 border-amber-400/30',
      buttonBg: 'bg-amber-400 hover:bg-amber-300 text-slate-950',
      textAccent: 'text-amber-200',
      icon: 'Festival of Lights'
    },
    HOLI_COLORS: {
      gradient: 'from-[#831843] via-[#581c87] to-[#1e40af]',
      badgeBg: 'bg-pink-500/20 text-pink-200 border-pink-400/30',
      buttonBg: 'bg-white hover:bg-slate-100 text-slate-900',
      textAccent: 'text-pink-200',
      icon: 'Spring Festival'
    },
    NEW_YEAR_MIDNIGHT: {
      gradient: 'from-[#030712] via-[#0f172a] to-[#312e81]',
      badgeBg: 'bg-indigo-500/20 text-indigo-200 border-indigo-400/30',
      buttonBg: 'bg-amber-400 hover:bg-amber-300 text-slate-950',
      textAccent: 'text-amber-200',
      icon: 'New Year 2026'
    },
    CHRISTMAS_RED: {
      gradient: 'from-[#7f1d1d] via-[#881337] to-[#14532d]',
      badgeBg: 'bg-red-500/20 text-red-200 border-red-400/30',
      buttonBg: 'bg-white hover:bg-slate-100 text-red-900',
      textAccent: 'text-red-200',
      icon: 'Merry Christmas'
    },
    EID_EMERALD: {
      gradient: 'from-[#064e3b] via-[#047857] to-[#854d0e]',
      badgeBg: 'bg-emerald-500/20 text-emerald-200 border-emerald-400/30',
      buttonBg: 'bg-amber-400 hover:bg-amber-300 text-slate-950',
      textAccent: 'text-emerald-200',
      icon: 'Eid Mubarak'
    },
    TRICOLOR_INDIA: {
      gradient: 'from-[#9a3412] via-[#0f172a] to-[#15803d]',
      badgeBg: 'bg-orange-500/20 text-orange-200 border-orange-400/30',
      buttonBg: 'bg-white hover:bg-slate-100 text-slate-900',
      textAccent: 'text-orange-200',
      icon: 'National Celebration'
    },
    ROYAL_PURPLE: {
      gradient: 'from-[#3b0764] via-[#581c87] to-[#701a75]',
      badgeBg: 'bg-purple-500/20 text-purple-200 border-purple-400/30',
      buttonBg: 'bg-white hover:bg-slate-100 text-purple-950',
      textAccent: 'text-purple-200',
      icon: 'Exclusive Offer'
    },
    SUNSET_ORANGE: {
      gradient: 'from-[#9a3412] via-[#be123c] to-[#831843]',
      badgeBg: 'bg-orange-500/20 text-orange-200 border-orange-400/30',
      buttonBg: 'bg-white hover:bg-slate-100 text-rose-950',
      textAccent: 'text-orange-200',
      icon: 'Seasonal Special'
    },
    CUSTOM: {
      gradient: 'from-[#0f172a] to-[#1e293b]',
      badgeBg: 'bg-slate-500/20 text-slate-200 border-slate-400/30',
      buttonBg: 'bg-white hover:bg-slate-100 text-slate-900',
      textAccent: 'text-slate-200',
      icon: 'Featured Special'
    }
  };

  const handleCopyPromo = (code: string) => {
    if (!code) return;
    navigator.clipboard.writeText(code);
    setIsPromoCopied(true);
    setTimeout(() => setIsPromoCopied(false), 2500);
  };

  useEffect(() => {
    const fetchTopRoutes = async () => {
      try {
        const response = await api.get('/searches/flights/top-routes');
        if (response.data && Array.isArray(response.data) && response.data.length > 0) {
          const dynamicRoutes = response.data.map((r: any) => {
            const destInfo = CITY_LANDMARKS[r.codeTo] || CITY_LANDMARKS[r.codeFrom] || {
              landmark: 'Iconic Landmark',
              img: 'https://images.unsplash.com/photo-1587474260584-136574528ed5?w=500&q=80'
            };
            return {
              from: r.from || CITIES[r.codeFrom] || r.codeFrom,
              to: r.to || CITIES[r.codeTo] || r.codeTo,
              codeFrom: r.codeFrom,
              codeTo: r.codeTo,
              landmark: destInfo.landmark,
              img: destInfo.img,
              count: r.count
            };
          });

          // Show only top 10 most booked flights in the tool
          setTopFlightRoutes(dynamicRoutes.slice(0, 10));
        }
      } catch (error) {
        console.error('Failed to fetch top routes:', error);
      }
    };
    fetchTopRoutes();
  }, []);

  useEffect(() => {
    const fetchFestiveBanner = async () => {
      try {
        const response = await api.get('/api/festive-banners/active');
        if (response.data && Array.isArray(response.data) && response.data.length > 0) {
          setActiveFestiveBanner(response.data[0]);
        }
      } catch (error) {
        // Silently ignore if festive banners can't be fetched
      }
    };
    fetchFestiveBanner();
  }, []);
  const [searchFrom, setSearchFrom] = useState('DEL');
  const [searchTo, setSearchTo] = useState('BOM');
  const [departureDate, setDepartureDate] = useState<Date | null>(new Date());
  const [returnDate, setReturnDate] = useState<Date | null>(null);
  
  // Pickers state
  const [activeDatePicker, setActiveDatePicker] = useState<'depart' | 'return' | null>(null);
  const [isTravellerPickerOpen, setIsTravellerPickerOpen] = useState(false);
  const [isBookingForOpen, setIsBookingForOpen] = useState(false);
  const [bookingFor, setBookingFor] = useState('MYSELF');
  const [isFromPickerOpen, setIsFromPickerOpen] = useState(false);
  const [isToPickerOpen, setIsToPickerOpen] = useState(false);
  const [isTripTypePickerOpen, setIsTripTypePickerOpen] = useState(false);

  // Multi-City State (MakeMyTrip Style)
  const [multiCityLegs, setMultiCityLegs] = useState<Array<{ id: string; from: string; to: string; date: Date }>>([
    { id: '1', from: 'DEL', to: 'BLR', date: new Date() },
    { id: '2', from: 'BLR', to: 'BOM', date: new Date(Date.now() + 86400000) }
  ]);
  const [activeMultiPicker, setActiveMultiPicker] = useState<{ legIndex: number; type: 'from' | 'to' | 'date' } | null>(null);

  const handleAddMultiCityLeg = () => {
    if (multiCityLegs.length >= 5) {
      toast.error('Maximum 5 cities can be added for Multi-City itineraries');
      return;
    }
    const lastLeg = multiCityLegs[multiCityLegs.length - 1];
    const nextDate = new Date(lastLeg.date.getTime() + 86400000);
    setMultiCityLegs(prev => [
      ...prev,
      {
        id: Math.random().toString(36).substring(7),
        from: lastLeg.to || 'DEL',
        to: '',
        date: nextDate
      }
    ]);
  };

  const handleRemoveMultiCityLeg = (index: number) => {
    if (multiCityLegs.length <= 2) return;
    setMultiCityLegs(prev => {
      const updated = prev.filter((_, i) => i !== index);
      // Auto connect previous destination to next departure
      for (let i = 1; i < updated.length; i++) {
        if (updated[i - 1].to) {
          updated[i].from = updated[i - 1].to;
        }
      }
      return updated;
    });
    if (activeMultiPicker?.legIndex === index) {
      setActiveMultiPicker(null);
    }
  };

  const handleUpdateMultiCityLeg = (index: number, field: 'from' | 'to' | 'date', value: any) => {
    setMultiCityLegs(prev => {
      const updated = [...prev];
      updated[index] = { ...updated[index], [field]: value };
      // MMT Auto-fill: changing leg i 'to' automatically updates leg i+1 'from'
      if (field === 'to' && updated[index + 1]) {
        updated[index + 1] = { ...updated[index + 1], from: value };
      }
      return updated;
    });
  };

  const [adults, setAdults] = useState(1);
  const [children, setChildren] = useState(0);
  const [infants, setInfants] = useState(0);
  const [cabinClass, setCabinClass] = useState('Economy');

  const [show30DaysWarning, setShow30DaysWarning] = useState(false);

  useEffect(() => {
    if (departureDate && returnDate) {
      const diffTime = returnDate.getTime() - departureDate.getTime();
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      if (diffDays > 30) {
        setShow30DaysWarning(true);
        const timer = setTimeout(() => setShow30DaysWarning(false), 4000);
        return () => clearTimeout(timer);
      } else {
        setShow30DaysWarning(false);
      }
    }
  }, [returnDate, departureDate]);

  const closeAllPickers = () => {
    setActiveDatePicker(null);
    setIsTravellerPickerOpen(false);
    setIsBookingForOpen(false);
    setIsFromPickerOpen(false);
    setIsToPickerOpen(false);
    setIsTripTypePickerOpen(false);
    setActiveMultiPicker(null);
  };

  // Close all pickers on outside click without requiring blocking overlay
  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target) return;
      if (target.closest('.picker-popup') || target.closest('.picker-trigger')) {
        return;
      }
      closeAllPickers();
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  // Handle scroll for sticky nav
  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 50);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Fetch Public Destinations
  useEffect(() => {
    api.get('/api/cms/destinations')
      .then((res) => setDestinations(res.data))
      .catch((err) => console.error("Error fetching destinations:", err));
  }, []);

  const getLocalISO = (d: Date | null) => {
    if (!d) return '';
    return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString();
  };

  const handleSearch = () => {
    if (activeTab === 'Hotels') {
      const query = new URLSearchParams({
        city: searchTo, // We can use 'searchTo' state as the destination city
        checkIn: getLocalISO(departureDate),
        checkOut: getLocalISO(returnDate)
      }).toString();
      navigate(`/hotels/search?${query}`);
      return;
    }

    if (tripType === 'Multi City') {
      for (let i = 0; i < multiCityLegs.length; i++) {
        const leg = multiCityLegs[i];
        if (!leg.from) {
          toast.error(`Please select Departure City for Flight #${i + 1}`);
          return;
        }
        if (!leg.to) {
          toast.error(`Please select Destination City for Flight #${i + 1}`);
          return;
        }
        if (leg.from === leg.to) {
          toast.error(`Flight #${i + 1}: Departure and Destination cannot be the same city`);
          return;
        }
      }

      const serializedLegs = multiCityLegs.map(l => ({
        from: l.from,
        to: l.to,
        date: getLocalISO(l.date)
      }));

      const query = new URLSearchParams({
        tab: activeTab,
        tripType: 'Multi City',
        from: multiCityLegs[0].from,
        to: multiCityLegs[0].to,
        date: getLocalISO(multiCityLegs[0].date),
        legs: JSON.stringify(serializedLegs),
        adults: adults.toString(),
        children: children.toString(),
        infants: infants.toString(),
        cabinClass: cabinClass
      }).toString();

      navigate(`/flights/search?${query}`);
      return;
    }

    const query = new URLSearchParams({
      tab: activeTab,
      from: searchFrom,
      to: searchTo,
      date: getLocalISO(departureDate),
      returnDate: getLocalISO(returnDate),
      tripType: tripType,
      adults: adults.toString(),
      children: children.toString(),
      infants: infants.toString(),
      cabinClass: cabinClass
    }).toString();

    navigate(`/flights/search?${query}`);
  };

  const isNavWhite = isScrolled || isHovered;

  return (
    <div className="min-h-[100dvh] bg-gray-50 flex flex-col font-sans relative">
      
      {/* Scroll Background Airplane */}
      <ScrollAirplane />

      {/* Public Navbar (Desktop only — mobile has its own clean app header below) */}
      <div className="hidden sm:block">
        <TopNavbar 
          festiveBanner={!isBannerDismissed ? activeFestiveBanner : null} 
          onDismissFestiveBanner={() => setIsBannerDismissed(true)} 
        />
      </div>

      <LoginModal 
        isOpen={isLoginModalOpen} 
        onClose={() => {
          setIsLoginModalOpen(false);
          if (searchParams.get('login') === 'true') {
            const newParams = new URLSearchParams(searchParams);
            newParams.delete('login');
            const cleanSearch = newParams.toString();
            navigate({ search: cleanSearch ? `?${cleanSearch}` : '' }, { replace: true });
          }
        }} 
      />

      {/* ==================== MOBILE HOME VIEW (< sm) ==================== */}
      <div className="sm:hidden flex flex-col relative overflow-x-clip pb-6 bg-gradient-to-b from-[#060D21] via-[#0B1C42] to-[#081533]">
        {/* Atmospheric radial glow & drifting flight-path arcs + random drifting stars/meteors */}
        <style>{`
          @keyframes tcArcFlow {
            0% { stroke-dashoffset: 0; }
            100% { stroke-dashoffset: -120; }
          }
          @keyframes tcGlowFloat {
            0%, 100% { transform: translate(0, 0) scale(1); opacity: 0.28; }
            50% { transform: translate(-18px, 14px) scale(1.12); opacity: 0.4; }
          }
        `}</style>
        <div
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_75%_18%,rgba(37,99,235,0.32),transparent_55%)]"
          style={{ animation: 'tcGlowFloat 10s ease-in-out infinite' }}
        />
        <AnimatedNightSky />
        <svg viewBox="0 0 390 420" fill="none" className="pointer-events-none absolute inset-x-0 top-0 w-full opacity-25" aria-hidden="true">
          <path d="M-20 120C90 35 250 15 410 140" stroke="#93C5FD" strokeWidth="1.2" strokeOpacity="0.45" />
          <path
            d="M30 220C140 160 280 150 400 245"
            stroke="#60A5FA"
            strokeWidth="1.1"
            strokeDasharray="5 7"
            strokeOpacity="0.55"
            style={{ animation: 'tcArcFlow 14s linear infinite' }}
          />
          <path
            d="M-10 290C110 240 240 220 405 310"
            stroke="#38BDF8"
            strokeWidth="0.9"
            strokeDasharray="3 8"
            strokeOpacity="0.3"
            style={{ animation: 'tcArcFlow 20s linear infinite reverse' }}
          />
        </svg>

        {/* 1. Top Header */}
        <header className="px-4 pt-4 pb-2 flex items-center justify-between relative z-10">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setIsMobileSidebarOpen(true)}
              aria-label="Open menu"
              className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/15 border border-white/15 text-white flex items-center justify-center transition cursor-pointer"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div
              className="flex items-center gap-2 cursor-pointer"
              onClick={() => navigate('/')}
            >
              <img
                src="/trippechalo-logo-icon.png"
                alt="TrippeChalo"
                className="w-7 h-7 object-contain shrink-0"
              />
              <span className="text-[17px] font-extrabold tracking-tight leading-none">
                <span className="text-white">Trippe</span>
                <span className="text-[#38BDF8]">Chalo</span>
                <span className="text-[#FB923C] text-xs font-bold ml-1">India</span>
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {isAuthenticated ? (
              <button
                type="button"
                onClick={() => navigate('/dashboard/profile')}
                className="w-9 h-9 rounded-full overflow-hidden border border-amber-300/60 ring-2 ring-blue-400/30 shadow-sm cursor-pointer bg-[#0f172a] flex items-center justify-center"
                aria-label="Profile"
              >
                {user?.avatar ? (
                  <img
                    src={user.avatar}
                    alt="Profile"
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      e.currentTarget.onerror = null;
                      e.currentTarget.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(user?.name || 'User')}&background=2563eb&color=fff&size=128`;
                    }}
                  />
                ) : (
                  <User className="w-4 h-4 text-blue-200" />
                )}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setIsLoginModalOpen(true)}
                className="px-3 py-1.5 rounded-full bg-white/10 border border-white/20 text-white text-xs font-semibold cursor-pointer"
              >
                Login
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                if (isAuthenticated) navigate('/dashboard/bookings');
                else setIsLoginModalOpen(true);
              }}
              className="p-1 text-white/90 hover:text-white transition cursor-pointer"
              aria-label="Notifications"
            >
              <Bell className="w-5 h-5" />
            </button>
          </div>
        </header>

        {/* 2. Hero Headline */}
        <div className="text-center px-4 mt-3 mb-4 relative z-10">
          <h1 className="text-2xl font-bold text-white leading-tight tracking-tight">
            Let&apos;s Book Your
          </h1>
          <p className="text-[26px] font-bold bg-gradient-to-r from-[#93C5FD] via-[#60A5FA] to-[#38BDF8] bg-clip-text text-transparent leading-tight">
            Dream Vacation
          </p>
          <p className="text-sm text-slate-300/85 mt-1">
            Where would you like to fly next?
          </p>
        </div>

        {/* 3. Frosted Glass Service Switcher */}
        <div className="mx-4 mb-3.5 p-1 rounded-full bg-white/10 backdrop-blur-md border border-white/15 grid grid-cols-3 gap-1 relative z-10">
          {[
            { name: 'Flights', icon: Plane },
            { name: 'Hotels', icon: Building2 },
            { name: 'Holidays', icon: Briefcase },
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.name;
            return (
              <button
                key={tab.name}
                type="button"
                onClick={() => setActiveTab(tab.name)}
                className={`py-2 rounded-full text-sm flex items-center justify-center gap-1.5 transition cursor-pointer ${
                  isActive
                    ? 'bg-white/20 border border-white/30 text-white font-semibold shadow-[0_0_16px_rgba(59,130,246,0.35)]'
                    : 'text-slate-300/85 font-medium hover:text-white border border-transparent'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{tab.name}</span>
              </button>
            );
          })}
        </div>

        {/* 4. Floating Glass Boarding-Pass Search Card (or Coming Soon Card for Hotels / Holidays) */}
        <div className="mx-4 relative z-10">
          {activeTab === 'Flights' ? (
          <div className="bg-[#0F1E42]/75 backdrop-blur-xl border border-white/15 rounded-3xl p-4 shadow-[0_20px_50px_rgba(0,0,0,0.45)] relative overflow-hidden">
            {/* Trip Type Radio Pills */}
            <div className="flex items-center justify-between gap-2 mb-4">
              {['One Way', 'Round Trip', 'Multi City'].map((type) => {
                const isActive = tripType === type;
                return (
                  <button
                    key={type}
                    type="button"
                    onClick={() => {
                      setTripType(type);
                      if (type === 'Round Trip' && !returnDate && departureDate) {
                        const next = new Date(departureDate);
                        next.setDate(next.getDate() + 2);
                        setReturnDate(next);
                      }
                    }}
                    className={`flex-1 justify-center px-2 py-1.5 rounded-full text-[11px] inline-flex items-center gap-1.5 whitespace-nowrap transition cursor-pointer ${
                      isActive
                        ? 'bg-gradient-to-r from-[#2563EB] to-[#3B82F6] text-white font-semibold shadow-[0_0_14px_rgba(59,130,246,0.5)]'
                        : 'bg-white/5 border border-white/20 text-slate-200 font-medium'
                    }`}
                  >
                    <span
                      className={`w-3.5 h-3.5 rounded-full flex items-center justify-center border ${
                        isActive ? 'border-white/70 bg-white/25' : 'border-white/40'
                      }`}
                    >
                      {isActive && <span className="w-1.5 h-1.5 rounded-full bg-white" />}
                    </span>
                    <span>{type}</span>
                  </button>
                );
              })}
            </div>

            {/* Side-by-Side Airport Selector (FROM ⇄ TO) */}
            <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2">
              <button
                type="button"
                onClick={() => setMobilePicker('from')}
                className="text-left min-w-0 cursor-pointer"
              >
                <span className="text-[11px] font-semibold tracking-wider text-[#38BDF8] uppercase block">
                  From
                </span>
                <span className="text-3xl font-bold text-white leading-tight mt-0.5 block">
                  {searchFrom}
                </span>
                <span className="text-sm font-medium text-white/90 truncate block">
                  {CITIES[searchFrom] || searchFrom}
                </span>
                <span className="text-[11px] text-slate-400 truncate block">
                  {getAirportSubtext(searchFrom).replace(`${searchFrom}, `, '')}
                </span>
              </button>

              {/* Center Swap Button with Glowing Flight Arc */}
              <div className="relative flex items-center justify-center px-1">
                <svg viewBox="0 0 88 32" fill="none" className="pointer-events-none absolute w-[88px] h-8 opacity-75" aria-hidden="true">
                  <path d="M4 24Q44 2 80 18" stroke="url(#swapArcGrad)" strokeWidth="1.5" strokeLinecap="round" />
                  <path d="M74 13l8 6-9 2" stroke="#60A5FA" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                  <defs>
                    <linearGradient id="swapArcGrad" x1="4" y1="24" x2="80" y2="18" gradientUnits="userSpaceOnUse">
                      <stop stopColor="#38BDF8" stopOpacity="0.1" />
                      <stop offset="0.5" stopColor="#60A5FA" stopOpacity="0.9" />
                      <stop offset="1" stopColor="#93C5FD" />
                    </linearGradient>
                  </defs>
                </svg>
                <button
                  type="button"
                  aria-label="Swap airports"
                  onClick={() => {
                    const tmp = searchFrom;
                    setSearchFrom(searchTo);
                    setSearchTo(tmp);
                  }}
                  className="w-10 h-10 rounded-full bg-gradient-to-br from-[#3B82F6] to-[#1D4ED8] border border-[#93C5FD]/50 shadow-[0_0_18px_rgba(59,130,246,0.55)] flex items-center justify-center active:rotate-180 transition-transform duration-300 z-10 cursor-pointer"
                >
                  <ArrowRightLeft className="w-4 h-4 text-white" />
                </button>
              </div>

              <button
                type="button"
                onClick={() => setMobilePicker('to')}
                className="text-right min-w-0 cursor-pointer"
              >
                <span className="text-[11px] font-semibold tracking-wider text-[#38BDF8] uppercase block">
                  To
                </span>
                <span className="text-3xl font-bold text-white leading-tight mt-0.5 block">
                  {searchTo}
                </span>
                <span className="text-sm font-medium text-white/90 truncate block">
                  {CITIES[searchTo] || searchTo}
                </span>
                <span className="text-[11px] text-slate-400 truncate block">
                  {getAirportSubtext(searchTo).replace(`${searchTo}, `, '')}
                </span>
              </button>
            </div>

            {/* Boarding-Pass Perforation Divider */}
            <div className="relative my-4 flex items-center">
              <span className="w-4 h-4 rounded-full bg-[#091636] -ml-6 border-r border-white/15 shrink-0" />
              <div className="flex-1 border-t border-dashed border-white/20 mx-1" />
              <span className="w-4 h-4 rounded-full bg-[#091636] -mr-6 border-l border-white/15 shrink-0" />
            </div>

            {/* Departure (& Return) + Travellers Inset Box */}
            <div className={`bg-[#162752]/60 border border-white/10 rounded-2xl grid ${tripType === 'Round Trip' ? 'grid-cols-3' : 'grid-cols-2'} divide-x divide-white/10`}>
              <button
                type="button"
                onClick={() => setMobilePicker('depart')}
                className="p-3 text-left min-w-0 cursor-pointer"
              >
                <span className="text-[10px] font-semibold tracking-wider text-slate-400 uppercase block">
                  Departure
                </span>
                <span className="text-[15px] font-bold text-white mt-0.5 block whitespace-nowrap">
                  {departureDate ? format(departureDate, "d MMM ''yy") : 'Select'}
                </span>
                <span className="text-[11px] text-slate-400 block truncate">
                  {departureDate ? format(departureDate, 'EEEE') : 'Pick date'}
                </span>
              </button>

              {tripType === 'Round Trip' && (
                <button
                  type="button"
                  onClick={() => setMobilePicker('return')}
                  className="p-3 text-left min-w-0 cursor-pointer"
                >
                  <span className="text-[10px] font-semibold tracking-wider text-slate-400 uppercase block">
                    Return
                  </span>
                  <span className="text-[15px] font-bold text-white mt-0.5 block whitespace-nowrap">
                    {returnDate ? format(returnDate, "d MMM ''yy") : 'Add'}
                  </span>
                  <span className="text-[11px] text-slate-400 block truncate">
                    {returnDate ? format(returnDate, 'EEEE') : 'Optional'}
                  </span>
                </button>
              )}

              <button
                type="button"
                onClick={() => setMobilePicker('travellers')}
                className="p-3 text-left min-w-0 cursor-pointer"
              >
                <span className="text-[10px] font-semibold tracking-wider text-slate-400 uppercase block truncate">
                  Travellers &amp; Class
                </span>
                <span className="text-[15px] font-bold text-white mt-0.5 block whitespace-nowrap">
                  {adults + children + infants} {adults + children + infants === 1 ? 'Adult' : 'Pax'}
                </span>
                <span className="text-[11px] text-slate-400 block truncate">
                  {cabinClass}
                </span>
              </button>
            </div>

            {/* Filter & Highlight Chips */}
            <div className="flex flex-wrap items-center gap-2 mt-3.5">
              <button
                type="button"
                onClick={() => setIsDirectOnly((prev) => !prev)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium transition border cursor-pointer ${
                  isDirectOnly
                    ? 'bg-[#0E3A4A]/70 border-[#38BDF8]/45 text-[#7DD3FC]'
                    : 'bg-white/5 border-white/15 text-slate-300'
                }`}
              >
                {isDirectOnly && <Check className="w-3.5 h-3.5" />}
                <span>Direct flights</span>
              </button>

              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#42321B]/70 border border-[#FBBF24]/50 text-[#FCD34D] text-xs font-medium">
                <Star className="w-3 h-3 fill-[#FBBF24]" />
                <span>Series Fares available</span>
              </span>
            </div>

            {/* Primary Search CTA */}
            <button
              type="button"
              onClick={handleSearch}
              className="w-full mt-4 h-12 rounded-2xl bg-gradient-to-r from-[#0EA5E9] via-[#2563EB] to-[#1D4ED8] text-white text-base font-semibold flex items-center justify-center gap-2 shadow-[0_8px_24px_rgba(37,99,235,0.45)] hover:brightness-110 active:scale-[0.98] transition cursor-pointer"
            >
              <span>Search Flights</span>
              <ArrowRight className="w-5 h-5" />
            </button>
          </div>
          ) : (
            <div className="bg-[#0F1E42]/80 backdrop-blur-xl border border-white/15 rounded-3xl p-6 text-center shadow-[0_20px_50px_rgba(0,0,0,0.45)] relative overflow-hidden">
              <div className="pointer-events-none absolute -top-12 -right-12 w-40 h-40 rounded-full bg-sky-500/20 blur-2xl" />
              <div className="pointer-events-none absolute -bottom-12 -left-12 w-40 h-40 rounded-full bg-indigo-500/20 blur-2xl" />

              <div className="relative z-10 flex flex-col items-center">
                <div className="relative w-16 h-16 rounded-2xl bg-gradient-to-br from-[#2563EB]/30 to-[#0EA5E9]/20 border border-sky-300/35 flex items-center justify-center shadow-[0_0_24px_rgba(56,189,248,0.3)] mb-4">
                  {activeTab === 'Hotels' ? (
                    <Building2 className="w-8 h-8 text-[#38BDF8]" />
                  ) : (
                    <Briefcase className="w-8 h-8 text-[#38BDF8]" />
                  )}
                  <span className="absolute -top-2 -right-2 px-2 py-0.5 rounded-full bg-gradient-to-r from-amber-400 to-orange-500 text-[#060D21] text-[9px] font-extrabold uppercase tracking-wider shadow">
                    Soon
                  </span>
                </div>

                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-[#7DD3FC] text-[11px] font-semibold mb-2.5">
                  <Sparkles className="w-3 h-3 text-amber-300" />
                  <span>Launching in Phase 2</span>
                </span>

                <h3 className="text-xl font-bold text-white leading-snug">
                  {activeTab === 'Hotels' ? 'Curated Hotel Stays' : 'Holiday Packages'}
                  <span className="block text-[#38BDF8] text-base font-semibold mt-0.5">
                    Coming Very Soon
                  </span>
                </h3>

                <p className="text-xs text-slate-300/85 leading-relaxed mt-2.5 max-w-[270px]">
                  {activeTab === 'Hotels'
                    ? 'Verified luxury hotels, boutique stays & instant vouchers across India and worldwide are almost ready.'
                    : 'All-inclusive flight + hotel + sightseeing holiday itineraries crafted at exclusive series rates.'}
                </p>

                <div className="flex flex-wrap items-center justify-center gap-2 mt-4">
                  <span className="px-2.5 py-1 rounded-full bg-white/8 border border-white/10 text-[11px] text-slate-200 font-medium">
                    Instant Confirmations
                  </span>
                  <span className="px-2.5 py-1 rounded-full bg-white/8 border border-white/10 text-[11px] text-slate-200 font-medium">
                    Zero Hidden Fees
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => setActiveTab('Flights')}
                  className="w-full mt-5 h-11 rounded-2xl bg-gradient-to-r from-[#0EA5E9] via-[#2563EB] to-[#1D4ED8] text-white text-sm font-semibold flex items-center justify-center gap-2 shadow-[0_8px_24px_rgba(37,99,235,0.45)] hover:brightness-110 active:scale-[0.98] transition cursor-pointer"
                >
                  <Plane className="w-4 h-4" />
                  <span>Book Flights Now</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
        </div>

        {/* 5. Featured Dream Destinations */}
        <section className="mt-5 relative z-10">
          <div className="px-4 mb-2.5 flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-[#FBBF24]" />
            <h2 className="text-base font-bold text-white">Featured Dream Destinations</h2>
          </div>

          <div className="flex gap-3 overflow-x-auto px-4 pb-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {topFlightRoutes.slice(0, 6).map((route: any, idx: number) => (
              <button
                key={`${route.codeFrom}-${route.codeTo}-${idx}`}
                type="button"
                onClick={() => {
                  if (route.codeFrom) setSearchFrom(route.codeFrom);
                  if (route.codeTo) setSearchTo(route.codeTo);
                }}
                className="w-[calc(50%-6px)] shrink-0 text-left bg-[#0F1E42]/75 backdrop-blur-md border border-white/15 rounded-2xl px-3 py-3 hover:border-[#38BDF8]/40 transition cursor-pointer"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-sm font-bold text-white whitespace-nowrap">
                    {route.codeFrom}
                    <Plane className="w-3 h-3 text-[#38BDF8]" />
                    {route.codeTo}
                  </span>
                  {route.price ? (
                    <span className="text-sm font-bold text-[#38BDF8] whitespace-nowrap">
                      ₹{Number(route.price).toLocaleString('en-IN')}
                    </span>
                  ) : null}
                </div>
                <p className="text-xs text-slate-400 mt-1 truncate">
                  {route.from} → {route.to}
                </p>
              </button>
            ))}
          </div>
        </section>

        {/* Mobile Sidebar Drawer */}
        {isMobileSidebarOpen && (
          <div
            className="fixed inset-0 z-[400] bg-[#030712]/70 backdrop-blur-sm flex"
            onClick={() => setIsMobileSidebarOpen(false)}
          >
            <aside
              onClick={(e) => e.stopPropagation()}
              className="w-[290px] max-w-[85vw] h-full bg-[#0A1633]/98 border-r border-white/15 p-5 flex flex-col justify-between text-white shadow-2xl animate-in slide-in-from-left duration-200"
            >
              <div>
                <div className="flex items-center justify-between pb-4 border-b border-white/10">
                  <div className="flex items-center gap-2">
                    <img src="/trippechalo-logo-icon.png" alt="TrippeChalo" className="w-7 h-7 object-contain" />
                    <span className="text-base font-extrabold tracking-tight">
                      <span className="text-white">Trippe</span>
                      <span className="text-[#38BDF8]">Chalo</span>
                      <span className="text-[#FB923C] text-xs font-bold ml-1">India</span>
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsMobileSidebarOpen(false)}
                    aria-label="Close menu"
                    className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/15 border border-white/15 text-white flex items-center justify-center cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {!isAuthenticated ? (
                  <div className="mt-4 p-3.5 rounded-2xl bg-white/5 border border-white/10">
                    <p className="text-xs text-slate-300 mb-2.5">Log in to manage trips, wallet &amp; exclusive fares.</p>
                    <button
                      type="button"
                      onClick={() => {
                        setIsMobileSidebarOpen(false);
                        setIsLoginModalOpen(true);
                      }}
                      className="w-full py-2.5 rounded-xl bg-gradient-to-r from-[#0EA5E9] to-[#2563EB] text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <span>Login / Sign Up</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ) : (
                  <div className="mt-4 p-3 rounded-2xl bg-white/5 border border-white/10 flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-blue-600 flex items-center justify-center text-sm font-bold shrink-0">
                      {user?.name?.charAt(0) || 'U'}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-white truncate">{user?.name || 'Traveller'}</p>
                      <p className="text-[11px] text-slate-400 truncate">{user?.email}</p>
                    </div>
                  </div>
                )}

                <nav className="mt-5 space-y-1">
                  <button
                    type="button"
                    onClick={() => { setIsMobileSidebarOpen(false); navigate('/'); }}
                    className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-slate-200 hover:bg-white/10 transition cursor-pointer"
                  >
                    <Home className="w-4 h-4 text-[#38BDF8]" />
                    <span>Home</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => { setIsMobileSidebarOpen(false); setActiveTab('Flights'); }}
                    className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-slate-200 hover:bg-white/10 transition cursor-pointer"
                  >
                    <Plane className="w-4 h-4 text-[#38BDF8]" />
                    <span>Flights</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => { setIsMobileSidebarOpen(false); setActiveTab('Hotels'); }}
                    className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-slate-200 hover:bg-white/10 transition cursor-pointer"
                  >
                    <Building2 className="w-4 h-4 text-[#38BDF8]" />
                    <span>Hotels</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => { setIsMobileSidebarOpen(false); setActiveTab('Holidays'); }}
                    className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-slate-200 hover:bg-white/10 transition cursor-pointer"
                  >
                    <Briefcase className="w-4 h-4 text-[#38BDF8]" />
                    <span>Holidays</span>
                  </button>
                  {isAuthenticated && (
                    <>
                      <button
                        type="button"
                        onClick={() => { setIsMobileSidebarOpen(false); navigate('/dashboard/bookings'); }}
                        className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-slate-200 hover:bg-white/10 transition cursor-pointer"
                      >
                        <Ticket className="w-4 h-4 text-[#38BDF8]" />
                        <span>My Trips</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => { setIsMobileSidebarOpen(false); navigate('/dashboard/wallet'); }}
                        className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-slate-200 hover:bg-white/10 transition cursor-pointer"
                      >
                        <Wallet className="w-4 h-4 text-[#38BDF8]" />
                        <span>My Wallet</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => { setIsMobileSidebarOpen(false); navigate('/dashboard/profile'); }}
                        className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-slate-200 hover:bg-white/10 transition cursor-pointer"
                      >
                        <User className="w-4 h-4 text-[#38BDF8]" />
                        <span>Profile</span>
                      </button>
                    </>
                  )}
                </nav>

                {!isAuthenticated && (
                  <div className="mt-5 space-y-2.5">
                    <div className="text-[10px] font-extrabold text-blue-300/70 px-1 uppercase tracking-[0.16em]">
                      Business Portals
                    </div>
                    <Link
                      to="/b2b/login"
                      onClick={() => setIsMobileSidebarOpen(false)}
                      className="flex items-center justify-between p-3 bg-white/[0.04] hover:bg-white/[0.08] rounded-2xl border border-white/10 transition"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-9 h-9 rounded-xl bg-amber-500/15 border border-amber-400/25 flex items-center justify-center shrink-0">
                          <Briefcase size={16} className="text-amber-400" />
                        </div>
                        <div className="min-w-0">
                          <div className="font-bold text-white text-xs truncate">B2B Agent Portal</div>
                          <div className="text-[10px] text-slate-400 truncate">Agency fares &amp; instant PNR</div>
                        </div>
                      </div>
                      <ChevronRight size={15} className="text-blue-400 shrink-0" />
                    </Link>
                    <Link
                      to="/supplier/login"
                      onClick={() => setIsMobileSidebarOpen(false)}
                      className="flex items-center justify-between p-3 bg-white/[0.04] hover:bg-white/[0.08] rounded-2xl border border-white/10 transition"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-9 h-9 rounded-xl bg-blue-500/15 border border-blue-400/25 flex items-center justify-center shrink-0">
                          <Building2 size={16} className="text-blue-400" />
                        </div>
                        <div className="min-w-0">
                          <div className="font-bold text-white text-xs truncate">Supplier Login</div>
                          <div className="text-[10px] text-slate-400 truncate">Inventory &amp; payouts hub</div>
                        </div>
                      </div>
                      <ChevronRight size={15} className="text-blue-400 shrink-0" />
                    </Link>
                  </div>
                )}
              </div>

              <div className="pt-4 border-t border-white/10 space-y-2">
                {isAuthenticated && (
                  <button
                    type="button"
                    onClick={() => {
                      setIsMobileSidebarOpen(false);
                      try { sessionStorage.setItem('tc_just_logged_out', '1'); } catch {}
                      navigate('/', { replace: true });
                      setTimeout(() => dispatch(logoutUserThunk() as any), 0);
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-semibold text-rose-300 hover:bg-rose-500/10 transition cursor-pointer"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>Log Out</span>
                  </button>
                )}
                <div className="flex items-center justify-between text-[11px] text-slate-400 px-2">
                  <Link to="/page/PrivacyPolicy" onClick={() => setIsMobileSidebarOpen(false)} className="hover:text-white">Privacy</Link>
                  <Link to="/page/TermsConditions" onClick={() => setIsMobileSidebarOpen(false)} className="hover:text-white">Terms</Link>
                  <span>© 2026 TrippeChalo</span>
                </div>
              </div>
            </aside>
          </div>
        )}

        {/* Mobile Picker Modals (Reusing existing CityPicker / CustomCalendar / TravellerPicker) */}
        {mobilePicker && (
          <div
            className="fixed inset-0 z-[260] bg-slate-950/70 backdrop-blur-[2px] flex items-center justify-center p-4"
            onClick={() => setMobilePicker(null)}
          >
            <div onClick={(e) => e.stopPropagation()} className="w-full max-w-[360px] flex justify-center">
              {mobilePicker === 'from' && (
                <CityPicker
                  value={searchFrom}
                  onChange={(c) => {
                    setSearchFrom(c);
                    setMobilePicker(null);
                  }}
                  onClose={() => setMobilePicker(null)}
                  title="FROM"
                />
              )}
              {mobilePicker === 'to' && (
                <CityPicker
                  value={searchTo}
                  onChange={(c) => {
                    setSearchTo(c);
                    setMobilePicker(null);
                  }}
                  onClose={() => setMobilePicker(null)}
                  title="TO"
                />
              )}
              {mobilePicker === 'depart' && (
                <CustomCalendar
                  startDate={departureDate}
                  endDate={null}
                  isOneWay={true}
                  onChange={(start) => {
                    if (start) setDepartureDate(start);
                    setMobilePicker(tripType === 'Round Trip' ? 'return' : null);
                  }}
                  onClose={() => setMobilePicker(null)}
                  origin={searchFrom}
                  destination={searchTo}
                />
              )}
              {mobilePicker === 'return' && (
                <CustomCalendar
                  startDate={departureDate}
                  endDate={returnDate}
                  isOneWay={false}
                  onChange={(start, end) => {
                    if (start) setDepartureDate(start);
                    if (end) setReturnDate(end);
                    setMobilePicker(null);
                  }}
                  onClose={() => setMobilePicker(null)}
                  origin={searchFrom}
                  destination={searchTo}
                />
              )}
              {mobilePicker === 'travellers' && (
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
                  onClose={() => setMobilePicker(null)}
                />
              )}
            </div>
          </div>
        )}
      </div>

      {/* ==================== DESKTOP VIEW (>= sm) ==================== */}
      <div className="hidden sm:block">
      {/* Massive Hero Section */}
      <div className={`relative min-h-screen flex flex-col justify-center ${activeFestiveBanner && activeFestiveBanner.showTopStrip && !isBannerDismissed ? 'pt-28 sm:pt-28 lg:pt-26' : 'pt-24 sm:pt-24 lg:pt-20'} pb-24 sm:pb-12 bg-[#00224f]`}>
        
        {/* Dynamic Custom 3D Aviation Background (Zero external images) */}
          <div className="absolute inset-0 z-0 overflow-hidden bg-[radial-gradient(ellipse_at_top,#102a5c_0%,#081433_52%,#04091d_100%)]">
            {/* Subtle atmospheric aurora glow */}
            <div className="absolute -top-24 left-1/4 w-[520px] h-[320px] rounded-full bg-sky-500/15 blur-3xl pointer-events-none"></div>
            <div className="absolute top-10 right-1/4 w-[420px] h-[280px] rounded-full bg-indigo-500/15 blur-3xl pointer-events-none"></div>
            {/* Interactive Three.js 3D Sky, Particle Wave & Flying Airplanes */}
            <Suspense fallback={null}>
              <HeroThreeBackground />
            </Suspense>
            
            <style>{`
              @keyframes fadeInUp {
                0% { opacity: 0; transform: translateY(20px); }
                100% { opacity: 1; transform: translateY(0); }
              }
            `}</style>
          </div>        {/* Search Widget Container */}
        <div className={`mx-auto w-full px-4 relative z-40 transition-all duration-300 max-w-[1250px]`}>
          
          {/* Welcome Headline */}
            <div className="text-center mb-4 sm:mb-5 animate-[fadeInUp_1s_ease-out]">
              <h1 className="text-[26px] sm:text-4xl md:text-5xl lg:text-[52px] leading-tight font-black text-white mb-1 tracking-tight drop-shadow-[0_4px_24px_rgba(0,0,0,0.45)]">
                Let's Book Your <span className="text-transparent bg-clip-text bg-gradient-to-r from-sky-200 via-indigo-200 to-purple-200">Dream Vacation</span>
              </h1>
            </div>
          {/* Top Tabs Pill - Dark Midnight Glass Capsule */}
          <div className="flex bg-[#0c1d42]/95 backdrop-blur-xl border border-sky-400/30 rounded-full shadow-[0_12px_36px_rgba(2,12,40,0.65)] items-center justify-center p-1 sm:p-1.5 mx-auto relative z-30 w-fit mb-[-20px] sm:mb-[-24px] lg:mb-[-28px] gap-2">
            {[
              { name: 'Flights', icon: Plane }
            ].map(tab => {
              const isActive = activeTab === tab.name;
              const Icon = tab.icon;
              return (
                <button
                  key={tab.name}
                  type="button"
                  className={`flex items-center gap-2 px-5 sm:px-7 py-2 sm:py-2.5 rounded-full cursor-pointer transition-all duration-300 font-black text-xs sm:text-sm tracking-wide ${
                    isActive 
                      ? 'bg-gradient-to-r from-blue-600 via-indigo-600 to-blue-600 text-white shadow-[0_4px_18px_rgba(37,99,235,0.45)] scale-[1.02]' 
                      : 'text-slate-600 hover:text-blue-600 hover:bg-white/60'
                  }`}
                  onClick={() => setActiveTab(tab.name)}
                >
                  <Icon size={16} className={isActive ? 'text-white' : 'text-slate-500'} />
                  <span>{tab.name}</span>
                </button>
              );
            })}
          </div>

          {/* Main Dark Midnight Glass Search Card */}
          <div className="relative z-20">
            {/* Ambient Sky-Blue & Indigo Backlight Glow */}
            <div className="absolute -inset-1.5 bg-gradient-to-r from-sky-400/30 via-blue-500/25 to-indigo-400/30 rounded-[30px] blur-2xl opacity-85 -z-10 pointer-events-none"></div>

            <div className="bg-[#0F1E42]/80 backdrop-blur-2xl rounded-[28px] border border-white/15 shadow-[0_24px_65px_rgba(0,0,0,0.55)] pt-7 lg:pt-8 pb-9 lg:pb-10 px-4 sm:px-6 lg:px-8 relative">
            
            {activeTab === 'Flights' ? (
              <div className="pb-3 lg:pb-4">
                {/* Flight Types & Tagline */}
                <div className="flex flex-wrap items-center justify-center lg:justify-between gap-3 mb-4 lg:mb-5 relative">
                  <div className="inline-flex items-center gap-2 max-w-full">
                    {[
                      { label: 'One Way', value: 'One Way' },
                      { label: 'Round Trip', value: 'Round Trip' },
                      { label: 'Multi City', value: 'Multi City' }
                    ].map(item => {
                      const isSelected = tripType === item.value;
                      return (
                        <button
                          key={item.value}
                          type="button"
                          onClick={() => {
                            setTripType(item.value as any);
                            if (item.value === 'One Way') {
                              setReturnDate(null);
                            } else if (item.value === 'Round Trip' && !returnDate) {
                              setReturnDate(new Date((departureDate || new Date()).getTime() + 86400000 * 2));
                            } else if (item.value === 'Multi City') {
                              setMultiCityLegs(prev => {
                                const copy = [...prev];
                                copy[0].from = searchFrom || 'DEL';
                                if (searchTo) {
                                  copy[0].to = searchTo;
                                  if (copy[1]) copy[1].from = searchTo;
                                }
                                if (departureDate) copy[0].date = departureDate;
                                return copy;
                              });
                            }
                          }}
                          className={`inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-xs whitespace-nowrap transition-all duration-200 cursor-pointer ${
                            isSelected 
                              ? 'bg-gradient-to-r from-[#2563EB] to-[#3B82F6] text-white font-semibold shadow-[0_0_16px_rgba(59,130,246,0.5)]' 
                              : 'bg-white/5 border border-white/20 text-slate-200 font-medium hover:bg-white/10 hover:text-white'
                          }`}
                        >
                          <span className={`w-3.5 h-3.5 rounded-full flex items-center justify-center border shrink-0 ${isSelected ? 'border-white/75 bg-white/25' : 'border-white/40'}`}>
                            {isSelected && <span className="w-1.5 h-1.5 rounded-full bg-white" />}
                          </span>
                          {item.label}
                        </button>
                      );
                    })}
                  </div>
                  
                  <div className="hidden lg:inline-flex items-center gap-2 text-xs font-semibold text-[#7DD3FC] bg-[#0E3A4A]/65 backdrop-blur-md border border-[#38BDF8]/35 px-3.5 py-1.5 rounded-full">
                    <Plane size={13} className="text-[#38BDF8]" />
                    <span>Book International and Domestic Flights</span>
                  </div>
                </div>

                {tripType === 'Multi City' ? (
                  /* MULTI-CITY STACKED ROWS (MakeMyTrip Architecture) */
                  <div className="space-y-3 relative z-30">
                    {multiCityLegs.map((leg, index) => {
                      const isFirstLeg = index === 0;
                      const isLastLeg = index === multiCityLegs.length - 1;
                      const canRemove = multiCityLegs.length > 2 && index >= 2;
                      const isPickerOpen = activeMultiPicker?.legIndex === index;

                      return (
                        <div 
                          key={leg.id}
                          className={`flex flex-col lg:flex-row bg-[#162752]/70 backdrop-blur-xl border border-white/15 rounded-2xl shadow-[0_8px_28px_rgba(0,0,0,0.3)] overflow-visible lg:h-[105px] relative divide-y lg:divide-y-0 lg:divide-x divide-white/10 transition-all duration-200 ${
                            isPickerOpen ? 'z-50 ring-2 ring-[#38BDF8]/40' : 'z-20'
                          }`}
                        >
                          {/* FROM */}
                          <div
                            className="w-full lg:flex-1 min-w-0 p-3 px-5 border-b lg:border-b-0 cursor-pointer hover:bg-white/[0.04] rounded-t-2xl lg:rounded-t-none lg:rounded-l-2xl transition-all group relative picker-trigger"
                            onClick={(e) => {
                              e.stopPropagation();
                              closeAllPickers();
                              setActiveMultiPicker({ legIndex: index, type: 'from' });
                            }}
                          >
                            <div className="flex items-center justify-between mb-1">
                              <span className="text-[11px] font-semibold uppercase tracking-wider text-[#38BDF8]">
                                From <span className="text-white/80 font-bold ml-1">#{index + 1}</span>
                              </span>
                            </div>
                            <div className="w-full text-2xl lg:text-[28px] leading-none font-bold text-white truncate bg-transparent flex flex-col mt-1">
                              {CITIES[leg.from] || leg.from || 'Select City'}
                            </div>
                            <p className="text-[12px] font-medium text-slate-400 truncate mt-1">
                              {getAirportSubtext(leg.from)}
                            </p>

                            {isPickerOpen && activeMultiPicker?.type === 'from' && (
                              <div className="absolute top-[100%] left-0 z-[100] mt-1 shadow-2xl picker-popup" onClick={e => e.stopPropagation()}>
                                <CityPicker
                                  value={leg.from}
                                  onChange={(c) => {
                                    handleUpdateMultiCityLeg(index, 'from', c);
                                    setActiveMultiPicker(null);
                                  }}
                                  onClose={() => setActiveMultiPicker(null)}
                                  title={`FLIGHT #${index + 1} - FROM`}
                                />
                              </div>
                            )}
                          </div>

                          {/* TO */}
                          <div
                            className="w-full lg:flex-1 min-w-0 p-3 px-5 border-b lg:border-b-0 cursor-pointer hover:bg-white/[0.04] transition-all group relative picker-trigger"
                            onClick={(e) => {
                              e.stopPropagation();
                              closeAllPickers();
                              setActiveMultiPicker({ legIndex: index, type: 'to' });
                            }}
                          >
                            <div className="flex items-center justify-between mb-1">
                              <span className="text-[11px] font-semibold uppercase tracking-wider text-[#38BDF8]">
                                To
                              </span>
                            </div>
                            <div className={`w-full text-2xl lg:text-[28px] leading-none font-bold truncate bg-transparent flex flex-col mt-1 ${
                              leg.to ? 'text-white' : 'text-slate-400'
                            }`}>
                              {leg.to ? (CITIES[leg.to] || leg.to) : 'Select City'}
                            </div>
                            <p className="text-[12px] font-medium text-slate-400 truncate mt-1">
                              {leg.to ? getAirportSubtext(leg.to) : 'Tap to select destination'}
                            </p>

                            {isPickerOpen && activeMultiPicker?.type === 'to' && (
                              <div className="absolute top-[100%] left-0 z-[100] mt-1 shadow-2xl picker-popup" onClick={e => e.stopPropagation()}>
                                <CityPicker
                                  value={leg.to}
                                  onChange={(c) => {
                                    handleUpdateMultiCityLeg(index, 'to', c);
                                    setActiveMultiPicker(null);
                                  }}
                                  onClose={() => setActiveMultiPicker(null)}
                                  title={`FLIGHT #${index + 1} - TO`}
                                />
                              </div>
                            )}
                          </div>

                          {/* DEPARTURE */}
                          <div
                            className="flex-1 lg:w-[150px] p-3 px-3 lg:px-5 cursor-pointer hover:bg-white/[0.04] transition-all group relative picker-trigger"
                            onClick={(e) => {
                              e.stopPropagation();
                              closeAllPickers();
                              setActiveMultiPicker({ legIndex: index, type: 'date' });
                            }}
                          >
                            <div className="flex items-center gap-1 mb-1">
                              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 group-hover:text-[#38BDF8] transition-colors">Departure</span>
                              <ChevronDown size={14} className="text-[#38BDF8] group-hover:translate-y-0.5 transition-transform" />
                            </div>
                            <div className="flex items-baseline gap-1 mt-1">
                              <h3 className="text-3xl lg:text-[34px] leading-none font-bold text-white">{format(leg.date, 'd')}</h3>
                              <span className="text-xl font-semibold text-white/90">{format(leg.date, "MMM''yy")}</span>
                            </div>
                            <p className="text-[11px] text-slate-400 font-medium mt-1">{format(leg.date, 'EEEE')}</p>

                            {isPickerOpen && activeMultiPicker?.type === 'date' && typeof document !== 'undefined' && createPortal(
                              <div
                                className="fixed inset-0 z-[500] bg-[#030712]/65 backdrop-blur-[2px] flex items-center justify-center p-4 picker-popup"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setActiveMultiPicker(null);
                                }}
                              >
                                <div onClick={(e) => e.stopPropagation()} className="max-w-full">
                                <CustomCalendar
                                  startDate={leg.date}
                                  endDate={null}
                                  isOneWay={true}
                                  minDate={index > 0 ? multiCityLegs[index - 1].date : new Date()}
                                  onChange={(start) => {
                                    if (start) {
                                      handleUpdateMultiCityLeg(index, 'date', start);
                                    }
                                    setActiveMultiPicker(null);
                                  }}
                                  onClose={() => setActiveMultiPicker(null)}
                                  origin={leg.from}
                                  destination={leg.to}
                                />
                                </div>
                              </div>,
                              document.body
                            )}
                          </div>

                          {/* ROW 1: TRAVELLERS (Global for trip) */}
                          {isFirstLeg ? (
                            <div className="relative flex flex-col sm:flex-row w-full lg:w-auto">
                              {/* Travellers */}
                              <div
                                className="w-full sm:flex-1 lg:w-[205px] p-3 px-3 lg:px-5 cursor-pointer hover:bg-white/[0.04] rounded-b-2xl sm:rounded-b-none lg:rounded-r-2xl transition-all group picker-trigger"
                                onClick={(e) => { e.stopPropagation(); closeAllPickers(); setIsTravellerPickerOpen(!isTravellerPickerOpen); }}
                              >
                                <div className="flex items-center gap-1 mb-1">
                                  <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 group-hover:text-[#38BDF8] transition-colors">Travellers</span>
                                  <ChevronDown size={14} className="text-[#38BDF8] group-hover:translate-y-0.5 transition-transform" />
                                </div>
                                <div className="flex items-baseline gap-2 mt-1">
                                  <h3 className="text-3xl lg:text-[34px] leading-none font-bold text-white">{adults + children + infants}</h3>
                                  <span className="text-xs font-medium text-slate-400">{cabinClass.split('/')[0].trim()}</span>
                                </div>
                                <p className="text-[12px] text-slate-300 font-semibold mt-1 flex items-center gap-2">
                                  <span className="flex items-center gap-0.5"><User size={13} className="text-[#38BDF8]" /> {adults}</span>
                                  {children > 0 && <span className="flex items-center gap-0.5"><Smile size={13} className="text-[#38BDF8]" /> {children}</span>}
                                  {infants > 0 && <span className="flex items-center gap-0.5"><Baby size={13} className="text-[#38BDF8]" /> {infants}</span>}
                                </p>
                              </div>

                              {isTravellerPickerOpen && (
                                <div className="absolute top-[100%] right-0 z-[100] mt-1 shadow-2xl picker-popup" onClick={e => e.stopPropagation()}>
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
                          ) : (
                            /* ROW 2 & BEYOND: + ADD ANOTHER CITY / REMOVE */
                            <div className="flex items-center justify-between lg:justify-end gap-3 p-3 px-5 lg:w-[205px] rounded-b-2xl lg:rounded-b-none lg:rounded-r-2xl bg-white/[0.03]">
                              {canRemove && (
                                <button
                                  type="button"
                                  onClick={() => handleRemoveMultiCityLeg(index)}
                                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold text-slate-300 hover:text-rose-300 hover:bg-rose-500/15 transition-all cursor-pointer"
                                  title="Remove this city leg"
                                >
                                  <X size={15} />
                                  <span>Remove</span>
                                </button>
                              )}

                              {isLastLeg && multiCityLegs.length < 5 && (
                                <button
                                  type="button"
                                  onClick={handleAddMultiCityLeg}
                                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl border border-[#38BDF8]/50 text-[#7DD3FC] font-bold text-xs tracking-wider uppercase hover:bg-[#2563EB] hover:text-white hover:border-[#2563EB] transition-all active:scale-95 cursor-pointer ml-auto"
                                >
                                  <Plus size={15} strokeWidth={2.8} />
                                  <span>Add City</span>
                                </button>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  /* Main Inputs Dark-Glass Box (One Way & Round Trip) */
                  <div className={`flex flex-col lg:flex-row bg-[#162752]/70 backdrop-blur-xl border border-white/15 rounded-2xl shadow-[0_8px_28px_rgba(0,0,0,0.3)] overflow-visible lg:h-[110px] relative divide-y lg:divide-y-0 lg:divide-x divide-white/10 transition-all duration-200 ${
                    (isFromPickerOpen || isToPickerOpen || activeDatePicker || isTravellerPickerOpen || isBookingForOpen) ? 'z-50' : 'z-20'
                  }`}>
                  
                  {/* FROM */}
                  <div 
                    className="w-full lg:flex-1 min-w-0 p-3 px-5 border-b lg:border-b-0 cursor-pointer hover:bg-white/[0.04] rounded-t-2xl lg:rounded-t-none lg:rounded-l-2xl transition-all group relative picker-trigger"
                    onClick={(e) => { e.stopPropagation(); closeAllPickers(); setIsFromPickerOpen(true); }}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-[#38BDF8]">From</span>
                    </div>
                    <div className="w-full text-2xl lg:text-[30px] leading-none font-bold text-white truncate bg-transparent flex flex-col mt-1">
                      {CITIES[searchFrom] || searchFrom}
                    </div>
                    <p className="text-[12px] font-medium text-slate-400 truncate mt-1">{getAirportSubtext(searchFrom)}</p>
                    
                    {isFromPickerOpen && (
                      <div className="absolute top-[100%] left-0 z-[100] mt-1 shadow-2xl picker-popup" onClick={e => e.stopPropagation()}>
                        <CityPicker value={searchFrom} onChange={(c) => { setSearchFrom(c); setIsFromPickerOpen(false); }} onClose={() => setIsFromPickerOpen(false)} title="FROM" />
                      </div>
                    )}
                    
                    {/* Swap Button */}
                    <div 
                      className="absolute right-4 lg:-right-4.5 top-[100%] lg:top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-gradient-to-br from-[#3B82F6] to-[#1D4ED8] border border-[#93C5FD]/50 shadow-[0_0_18px_rgba(59,130,246,0.55)] flex items-center justify-center cursor-pointer text-white transition-all duration-300 hover:scale-110 active:scale-95"
                      onClick={(e) => {
                        e.stopPropagation();
                        const temp = searchFrom;
                        setSearchFrom(searchTo);
                        setSearchTo(temp);
                      }}
                      title="Swap Origin and Destination"
                    >
                      <ArrowRightLeft size={14} className="text-white transform lg:rotate-0 rotate-90 transition-transform" />
                    </div>
                  </div>

                  {/* TO */}
                  <div 
                    className="w-full lg:flex-1 min-w-0 p-3 px-5 border-b lg:border-b-0 cursor-pointer hover:bg-white/[0.04] transition-all group relative picker-trigger"
                    onClick={(e) => { e.stopPropagation(); closeAllPickers(); setIsToPickerOpen(true); }}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-[#38BDF8]">To</span>
                    </div>
                    <div className="w-full text-2xl lg:text-[30px] leading-none font-bold text-white truncate bg-transparent flex flex-col mt-1">
                      {CITIES[searchTo] || searchTo}
                    </div>
                    <p className="text-[12px] font-medium text-slate-400 truncate mt-1">{getAirportSubtext(searchTo)}</p>

                    {isToPickerOpen && (
                      <div className="absolute top-[100%] left-0 z-[100] mt-1 shadow-2xl picker-popup" onClick={e => e.stopPropagation()}>
                        <CityPicker value={searchTo} onChange={(c) => { setSearchTo(c); setIsToPickerOpen(false); }} onClose={() => setIsToPickerOpen(false)} title="TO" />
                      </div>
                    )}
                  </div>

                <div className="relative flex flex-row w-full lg:w-auto divide-x divide-white/10">
                  <div 
                    className="flex-1 lg:w-[150px] p-3 px-3 lg:px-5 cursor-pointer hover:bg-white/[0.04] transition-all group picker-trigger"
                    onClick={(e) => { e.stopPropagation(); closeAllPickers(); setActiveDatePicker('depart'); }}
                  >
                    <div className="flex items-center gap-1 mb-1">
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 group-hover:text-[#38BDF8] transition-colors">Departure</span>
                      <ChevronDown size={14} className="text-[#38BDF8] group-hover:translate-y-0.5 transition-transform" />
                    </div>
                    {departureDate ? (
                      <>
                        <div className="flex items-baseline gap-1 mt-1">
                          <h3 className="text-3xl lg:text-[38px] leading-none font-bold text-white">{format(departureDate, 'd')}</h3>
                          <span className="text-xl font-semibold text-white/90">{format(departureDate, "MMM''yy")}</span>
                        </div>
                        <p className="text-[12px] text-slate-400 font-medium mt-1">{format(departureDate, 'EEEE')}</p>
                      </>
                    ) : (
                      <p className="text-sm font-bold text-slate-400 mt-3">Select Date</p>
                    )}
                  </div>

                  {/* Return Column - ONLY visible when Round Trip is selected */}
                  {tripType === 'Round Trip' && (
                    <div 
                      className="flex-1 lg:w-[150px] p-3 px-3 lg:px-5 cursor-pointer hover:bg-white/[0.04] transition-all group relative animate-in fade-in duration-200 picker-trigger"
                      onClick={(e) => { 
                        e.stopPropagation(); 
                        closeAllPickers(); 
                        setActiveDatePicker('return'); 
                      }}
                    >
                      <div className="flex items-center gap-1 mb-1">
                        <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 group-hover:text-[#38BDF8] transition-colors">Return</span>
                        <ChevronDown size={14} className="text-[#38BDF8] group-hover:translate-y-0.5 transition-transform" />
                      </div>
                      {returnDate ? (
                        <>
                          <div className="flex items-baseline gap-1 mt-1">
                            <h3 className="text-3xl lg:text-[38px] leading-none font-bold text-white">{format(returnDate, 'd')}</h3>
                            <span className="text-xl font-semibold text-white/90">{format(returnDate, "MMM''yy")}</span>
                          </div>
                          <p className="text-[12px] text-slate-400 font-medium mt-1">{format(returnDate, 'EEEE')}</p>
                        </>
                      ) : (
                        <p className="text-sm font-bold text-slate-400 mt-3">Select Date</p>
                      )}

                      {show30DaysWarning && (
                        <div className="absolute top-[85%] left-4 bg-[#cc7700] text-white text-[12px] px-3 py-1.5 rounded shadow-lg z-50 whitespace-nowrap animate-fade-in-up">
                          <div className="absolute -top-1 left-4 w-3 h-3 bg-[#cc7700] transform rotate-45"></div>
                          You are booking for more than 30 days
                        </div>
                      )}
                    </div>
                  )}

                  {activeDatePicker === 'depart' && typeof document !== 'undefined' && createPortal(
                    <div
                      className="fixed inset-0 z-[500] bg-[#030712]/65 backdrop-blur-[2px] flex items-center justify-center p-4 picker-popup"
                      onClick={(e) => {
                        e.stopPropagation();
                        setActiveDatePicker(null);
                      }}
                    >
                      <div onClick={(e) => e.stopPropagation()} className="max-w-full">
                      <CustomCalendar 
                        startDate={departureDate} 
                        endDate={null}
                        isOneWay={true}
                        onChange={(start) => { 
                          if (start) setDepartureDate(start); 
                          setActiveDatePicker(tripType === 'Round Trip' ? 'return' : null);
                        }}
                        onClose={() => setActiveDatePicker(null)}
                        origin={searchFrom}
                        destination={searchTo}
                      />
                      </div>
                    </div>,
                    document.body
                  )}

                  {activeDatePicker === 'return' && tripType === 'Round Trip' && typeof document !== 'undefined' && createPortal(
                    <div
                      className="fixed inset-0 z-[500] bg-[#030712]/65 backdrop-blur-[2px] flex items-center justify-center p-4 picker-popup"
                      onClick={(e) => {
                        e.stopPropagation();
                        setActiveDatePicker(null);
                      }}
                    >
                      <div onClick={(e) => e.stopPropagation()} className="max-w-full">
                      <CustomCalendar 
                        startDate={returnDate} 
                        endDate={null}
                        minDate={departureDate}
                        isOneWay={true}
                        onChange={(start) => { 
                          if (start) setReturnDate(start); 
                          setActiveDatePicker(null);
                        }}
                        onClose={() => setActiveDatePicker(null)}
                        origin={searchTo}
                        destination={searchFrom}
                      />
                      </div>
                    </div>,
                    document.body
                  )}
                </div>

                <div className="relative flex flex-col sm:flex-row w-full lg:w-auto">
                  {/* Travellers */}
                  <div 
                    className="w-full sm:flex-1 lg:w-[205px] p-3 px-3 lg:px-5 cursor-pointer hover:bg-white/[0.04] rounded-b-2xl sm:rounded-b-none lg:rounded-r-2xl transition-all group picker-trigger"
                    onClick={(e) => { e.stopPropagation(); closeAllPickers(); setIsTravellerPickerOpen(!isTravellerPickerOpen); }}
                  >
                    <div className="flex items-center gap-1 mb-1">
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 group-hover:text-[#38BDF8] transition-colors">Travellers</span>
                      <ChevronDown size={14} className="text-[#38BDF8] group-hover:translate-y-0.5 transition-transform" />
                    </div>
                    <div className="flex items-baseline gap-2 mt-1">
                      <h3 className="text-3xl lg:text-[38px] leading-none font-bold text-white">{adults + children + infants}</h3>
                      <span className="text-xs font-medium text-slate-400">{cabinClass.split('/')[0].trim()}</span>
                    </div>
                    <p className="text-[12px] text-slate-300 font-semibold mt-1 flex items-center gap-2.5">
                      <span className="flex items-center gap-0.5" title="Adults"><User size={13} className="text-[#38BDF8]" /> {adults}</span>
                      <span className="flex items-center gap-0.5" title="Children"><Smile size={13} className="text-[#38BDF8]" /> {children}</span>
                      <span className="flex items-center gap-0.5" title="Infants"><Baby size={13} className="text-[#38BDF8]" /> {infants}</span>
                    </p>
                  </div>

                  {isTravellerPickerOpen && (
                    <div className="absolute top-[100%] right-0 z-[100] mt-1 shadow-2xl picker-popup" onClick={e => e.stopPropagation()}>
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

                {user?.roles?.includes('B2B_AGENT') && (
                  <div className="relative flex flex-col sm:flex-row w-full lg:w-[150px] border-t md:border-t-0 md:border-l border-gray-200">
                    <div 
                      className="w-full sm:flex-1 p-3 px-5 cursor-pointer hover:bg-orange-50/30 transition-colors group picker-trigger"
                      onClick={(e) => {
                        e.stopPropagation();
                        closeAllPickers();
                        setIsBookingForOpen(!isBookingForOpen);
                      }}
                    >
                      <div className="flex items-center gap-1 mb-1">
                        <span className="text-sm font-bold text-gray-500 group-hover:text-orange-500 transition-colors">Booking For</span>
                        <ChevronDown size={16} className="text-orange-500" />
                      </div>
                      <p className="text-[13px] font-black text-gray-900 mt-2 leading-tight truncate">
                        {bookingFor === 'MYSELF' ? user.name : bookingFor === 'Others' ? 'Others' : bookingFor}
                      </p>
                      <p className="text-[10px] text-gray-500 truncate mt-0.5">
                        {bookingFor === 'MYSELF' ? user.email : bookingFor === 'Others' ? 'Guests, Interviewee, etc' : 'prerna.jha@mbp.in'}
                      </p>
                    </div>

                    {isBookingForOpen && (
                      <div className="absolute top-[100%] right-0 z-[100] w-[300px] bg-white rounded-xl shadow-[0_8px_30px_rgba(0,0,0,0.12)] border border-gray-100 overflow-hidden py-2 mt-2 animate-in fade-in zoom-in-95 picker-popup" onClick={e => e.stopPropagation()}>
                        <div className="px-4 py-3 bg-blue-50/50 border-b border-gray-100">
                          <input type="text" placeholder="Primary Traveller's Email ID" className="w-full bg-white border border-gray-200 rounded-md px-3 py-1.5 text-xs outline-none focus:border-blue-400" />
                          <p className="text-[10px] text-gray-500 mt-2">Enter Primary Traveller Email ID for whom you are making the booking.</p>
                        </div>
                        
                        <div className="max-h-[250px] overflow-y-auto custom-scrollbar">
                          {/* MYSELF */}
                          <div 
                            className={`px-4 py-3 cursor-pointer transition-colors ${bookingFor === 'MYSELF' ? 'bg-orange-50' : 'hover:bg-gray-50'}`}
                            onClick={() => { setBookingFor('MYSELF'); setIsBookingForOpen(false); }}
                          >
                            <div className="flex items-center gap-2">
                              <div className="w-1 h-4 bg-orange-500 rounded-full"></div>
                              <span className="font-bold text-sm text-gray-900">{user.name}</span>
                              <span className="text-[9px] font-bold text-orange-500 bg-orange-100 px-1.5 py-0.5 rounded">MYSELF</span>
                            </div>
                            <p className="text-xs text-gray-500 ml-3">{user.email}</p>
                          </div>

                          {/* Others */}
                          <div 
                            className={`px-4 py-3 cursor-pointer transition-colors ${bookingFor === 'Others' ? 'bg-orange-50' : 'hover:bg-gray-50'}`}
                            onClick={() => { setBookingFor('Others'); setIsBookingForOpen(false); }}
                          >
                            <div className="flex items-center gap-2">
                              <div className="w-1 h-4 bg-orange-500 rounded-full"></div>
                              <span className="font-bold text-sm text-gray-900">Others</span>
                            </div>
                            <p className="text-xs text-gray-500 ml-3">Guests, Interviewee, etc</p>
                          </div>

                        </div>
                      </div>
                    )}
                  </div>
                )}

                </div>
              )}

              </div>
            ) : activeTab === 'Hotels' ? (
              <div className="relative pb-10 md:pb-0">
                {/* Hotel Search Inputs */}
                <div className={`flex flex-col md:flex-row bg-white/75 backdrop-blur-xl border border-white/95 rounded-2xl shadow-[0_8px_30px_rgba(15,23,42,0.06),0_0_0_1px_rgba(255,255,255,0.85)_inset] overflow-visible md:h-[110px] relative divide-y md:divide-y-0 md:divide-x divide-slate-200/70 transition-all duration-200 ${
                  (isToPickerOpen || activeDatePicker) ? 'z-50' : 'z-20'
                }`}>
                  
                  {/* Destination */}
                  <div 
                    className="w-full md:flex-[2] p-3 px-5 cursor-pointer hover:bg-gradient-to-b hover:from-blue-500/[0.06] hover:to-indigo-500/[0.03] rounded-t-2xl md:rounded-t-none md:rounded-l-2xl transition-all group relative picker-trigger"
                    onClick={(e) => { e.stopPropagation(); closeAllPickers(); setIsToPickerOpen(true); }}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-[11px] font-black uppercase tracking-wider text-slate-500 group-hover:text-blue-600 transition-colors">City, Property name or Location</span>
                    </div>
                    <div className="w-full text-2xl lg:text-[30px] font-black text-slate-900 truncate bg-transparent flex flex-col mt-2">
                      {CITIES[searchTo] || searchTo}
                    </div>
                    
                    {isToPickerOpen && (
                      <div className="absolute top-[100%] left-0 z-[100] mt-1 shadow-2xl picker-popup" onClick={e => e.stopPropagation()}>
                        <CityPicker value={searchTo} onChange={(c) => { setSearchTo(c); setIsToPickerOpen(false); }} onClose={() => setIsToPickerOpen(false)} title="DESTINATION" type="hotel" />
                      </div>
                    )}
                  </div>

                  {/* Check-In */}
                  <div 
                    className="w-full md:flex-1 p-3 px-5 cursor-pointer hover:bg-gradient-to-b hover:from-blue-500/[0.06] hover:to-indigo-500/[0.03] transition-all group picker-trigger"
                    onClick={(e) => { e.stopPropagation(); closeAllPickers(); setActiveDatePicker('depart'); }}
                  >
                    <div className="flex items-center gap-1 mb-1">
                      <span className="text-[11px] font-black uppercase tracking-wider text-slate-500 group-hover:text-blue-600 transition-colors">Check-In</span>
                      <ChevronDown size={14} className="text-blue-600 group-hover:translate-y-0.5 transition-transform" />
                    </div>
                    {departureDate ? (
                      <>
                        <div className="flex items-baseline gap-1 mt-1">
                          <h3 className="text-3xl lg:text-[38px] leading-none font-black text-slate-900">{format(departureDate, 'd')}</h3>
                          <span className="text-xl font-bold text-slate-900">{format(departureDate, "MMM''yy")}</span>
                        </div>
                        <p className="text-[11px] text-slate-500 font-semibold mt-1">{format(departureDate, 'EEEE')}</p>
                      </>
                    ) : (
                      <p className="text-sm font-bold text-slate-400 mt-3">Select Date</p>
                    )}
                  </div>

                  {/* Check-Out */}
                  <div 
                    className="w-full md:flex-1 p-3 px-5 cursor-pointer hover:bg-gradient-to-b hover:from-blue-500/[0.06] hover:to-indigo-500/[0.03] transition-all group relative picker-trigger"
                    onClick={(e) => { e.stopPropagation(); closeAllPickers(); setActiveDatePicker('return'); }}
                  >
                    <div className="flex items-center gap-1 mb-1">
                      <span className="text-[11px] font-black uppercase tracking-wider text-slate-500 group-hover:text-blue-600 transition-colors">Check-Out</span>
                      <ChevronDown size={14} className="text-blue-600 group-hover:translate-y-0.5 transition-transform" />
                    </div>
                    {returnDate ? (
                      <>
                        <div className="flex items-baseline gap-1 mt-1">
                          <h3 className="text-3xl lg:text-[38px] leading-none font-black text-slate-900">{format(returnDate, 'd')}</h3>
                          <span className="text-xl font-bold text-slate-900">{format(returnDate, "MMM''yy")}</span>
                        </div>
                        <p className="text-[11px] text-slate-500 font-semibold mt-1">{format(returnDate, 'EEEE')}</p>
                      </>
                    ) : (
                      <p className="text-[10px] text-slate-500 mt-2 leading-tight font-medium">Select checkout date</p>
                    )}

                    {(activeDatePicker === 'depart' || activeDatePicker === 'return') && (
                      <div
                        className="fixed inset-0 z-[120] bg-slate-950/50 backdrop-blur-[2px] flex items-center justify-center p-4 sm:p-0 sm:bg-transparent sm:backdrop-blur-none sm:block sm:inset-auto sm:absolute sm:top-[100%] sm:left-[-200px] sm:mt-1 picker-popup"
                        onClick={(e) => {
                          e.stopPropagation();
                          if (window.innerWidth < 640) setActiveDatePicker(null);
                        }}
                      >
                        <DualMonthCalendar 
                          checkIn={departureDate} 
                          checkOut={returnDate}
                          onDateChange={(type, date) => {
                            if (type === 'checkIn') {
                              setDepartureDate(date);
                              setActiveDatePicker('return');
                            } else {
                              setReturnDate(date);
                              setActiveDatePicker(null);
                            }
                          }}
                          onClose={() => setActiveDatePicker(null)}
                          origin={searchFrom}
                          destination={searchTo}
                        />
                      </div>
                    )}
                  </div>

                  {/* Rooms & Guests */}
                  <div 
                    className="w-full md:flex-1 p-3 px-5 cursor-pointer hover:bg-gradient-to-b hover:from-blue-500/[0.06] hover:to-indigo-500/[0.03] rounded-b-2xl md:rounded-b-none md:rounded-r-2xl transition-all group"
                  >
                    <div className="flex items-center gap-1 mb-1">
                      <span className="text-[11px] font-black uppercase tracking-wider text-slate-500 group-hover:text-blue-600 transition-colors">Rooms & Guests</span>
                      <ChevronDown size={14} className="text-blue-600 group-hover:translate-y-0.5 transition-transform" />
                    </div>
                    <div className="flex items-baseline gap-1 mt-1">
                      <h3 className="text-2xl font-black text-slate-900">1</h3>
                      <span className="text-lg font-bold text-slate-900">Room, </span>
                      <h3 className="text-2xl font-black text-slate-900">2</h3>
                      <span className="text-lg font-bold text-slate-900">Adults</span>
                    </div>
                  </div>

                </div>
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center py-12 text-center animate-fade-in-up">
                 <div className="w-20 h-20 mb-5 bg-sky-500/15 border border-sky-300/30 rounded-3xl flex items-center justify-center shadow-[0_0_24px_rgba(56,189,248,0.25)]">
                    <Building2 className="text-sky-300" size={38} />
                 </div>
                 <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-sky-200 text-xs font-bold mb-3">
                   <Sparkles size={13} className="text-amber-300" /> Coming Soon
                 </span>
                 <h2 className="text-3xl font-black text-white mb-2">{activeTab} is Launching Soon!</h2>
                 <p className="text-sm text-slate-300 font-medium max-w-md mx-auto mb-6">
                   We are currently crafting verified inventory and exclusive series fares for {activeTab.toLowerCase()}. Meanwhile, explore live domestic &amp; international flights!
                 </p>
                 <button
                   type="button"
                   onClick={() => setActiveTab('Flights')}
                   className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-gradient-to-r from-[#2563eb] to-[#0ea5e9] text-white font-bold text-sm shadow-lg cursor-pointer"
                 >
                   <Plane size={16} />
                   <span>Switch to Flights</span>
                 </button>
              </div>
            )}

            {/* Massive Search Button Overlapping Bottom */}
            {activeTab === 'Flights' && (
            <div className="absolute -bottom-6 sm:-bottom-7 left-1/2 -translate-x-1/2 z-10 w-[90%] sm:w-auto">
              <button 
                onClick={handleSearch} 
                className="w-full sm:w-auto px-10 md:px-16 py-3.5 sm:py-4 rounded-full text-white font-black text-sm md:text-lg tracking-wider uppercase transition-all duration-300 hover:scale-105 active:scale-95 flex items-center justify-center gap-3 ring-4 ring-[#0b1938] border border-sky-300/30 shadow-[0_14px_36px_rgba(14,165,233,0.4)] hover:shadow-[0_18px_44px_rgba(14,165,233,0.6)] bg-gradient-to-r from-[#2563eb] via-[#3b82f6] to-[#0ea5e9] bg-[length:200%_auto] hover:bg-right"
              >
                <Search size={20} strokeWidth={2.8} className="shrink-0" />
                <span>SEARCH FLIGHTS</span>
              </button>
            </div>
            )}
            </div>
          </div>
          
          {/* Explore More Strip */}
          <div className="text-center mt-11 mb-5">
            <button 
              onClick={() => {
                document.getElementById('destinations')?.scrollIntoView({ behavior: 'smooth' });
              }}
              className="inline-flex items-center gap-2 mx-auto text-white/90 hover:text-white font-bold text-xs uppercase tracking-wider bg-white/10 hover:bg-white/20 backdrop-blur-md px-4 py-1.5 rounded-full border border-white/20 transition-all shadow-sm cursor-pointer"
            >
              <span>Explore Destinations</span>
              <ChevronDown size={14} className="animate-bounce" />
            </button>
          </div>

          {/* Bottom Pill Banners - Frosted Glass Bar */}
          <div className="bg-white/90 backdrop-blur-2xl border border-white/80 rounded-2xl lg:rounded-full shadow-[0_12px_40px_rgba(15,23,42,0.12),0_0_0_1px_rgba(255,255,255,0.7)_inset] flex items-center justify-start lg:justify-between px-5 lg:px-8 py-2.5 mx-auto w-[95%] lg:max-w-[1100px] gap-6 text-sm overflow-x-auto hidden-scrollbar">
            <div className="flex items-center gap-3 border-r border-slate-200/80 pr-6 shrink-0 cursor-pointer hover:bg-white/60 p-1.5 px-3 rounded-xl transition-all group">
              <div className="w-8 h-8 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center group-hover:bg-blue-600 group-hover:text-white transition-all shadow-xs">
                <Globe size={18} />
              </div>
              <span className="font-bold text-slate-800 group-hover:text-blue-600 transition-colors">Where2Go</span>
            </div>

            <div className="flex items-center gap-3 border-r border-slate-200/80 pr-6 shrink-0 cursor-pointer hover:bg-white/60 p-1.5 px-3 rounded-xl transition-all group">
              <div className="w-8 h-8 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center group-hover:bg-blue-600 group-hover:text-white transition-all shadow-xs">
                <Shield size={18} />
              </div>
              <div>
                <span className="font-bold text-slate-800 group-hover:text-blue-600 transition-colors">Insurance</span>
                <p className="text-[10px] text-slate-500 font-medium">For International Trips</p>
              </div>
            </div>

            <div className="flex items-center gap-3 border-r border-slate-200/80 pr-6 shrink-0 cursor-pointer hover:bg-white/60 p-1.5 px-3 rounded-xl transition-all group">
              <div className="w-8 h-8 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center group-hover:bg-blue-600 group-hover:text-white transition-all shadow-xs">
                <Plane size={18} />
              </div>
              <div>
                <span className="font-bold text-slate-800 group-hover:text-blue-600 transition-colors">Explore International Flights</span>
                <p className="text-[10px] text-slate-500 font-medium">Cheapest Flights to Paris, Bali, Tokyo & more</p>
              </div>
            </div>

            <div className="flex items-center gap-3 border-r border-slate-200/80 pr-6 shrink-0 cursor-pointer hover:bg-white/60 p-1.5 px-3 rounded-xl transition-all group">
              <div className="w-8 h-8 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center group-hover:bg-blue-600 group-hover:text-white transition-all shadow-xs">
                <Users size={18} />
              </div>
              <div>
                <span className="font-bold text-slate-800 group-hover:text-blue-600 transition-colors">MICE</span>
                <p className="text-[10px] text-slate-500 font-medium">Offsites, Events & Meetings</p>
              </div>
            </div>

            <div className="flex items-center gap-3 shrink-0 cursor-pointer hover:bg-white/60 p-1.5 px-3 rounded-xl transition-all group pr-2">
              <div className="w-8 h-8 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center group-hover:bg-blue-600 group-hover:text-white transition-all shadow-xs">
                <Gift size={18} />
              </div>
              <span className="font-bold text-slate-800 group-hover:text-blue-600 transition-colors">Gift Cards</span>
            </div>
          </div>

        </div>
      </div>

      {/* Active Festive Showcase Banner */}
      {activeFestiveBanner && (
        <div className="w-full bg-white pt-6 sm:pt-8 pb-4 px-3 sm:px-6 relative z-30">
          <div className="max-w-6xl mx-auto">
            <div 
              className={`rounded-2xl sm:rounded-3xl p-5 sm:p-7 md:p-9 bg-gradient-to-r ${
                FESTIVE_THEMES[activeFestiveBanner.bgTheme]?.gradient || FESTIVE_THEMES.DIWALI_GOLD.gradient
              } text-white shadow-xl relative overflow-hidden transition-all duration-300`}
            >
              {/* Background ambient lighting */}
              <div className="absolute -top-16 -right-16 w-60 h-60 bg-white/10 rounded-full blur-2xl pointer-events-none"></div>
              <div className="absolute -bottom-16 -left-16 w-60 h-60 bg-amber-400/20 rounded-full blur-2xl pointer-events-none"></div>

              <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-5 sm:gap-6">
                {/* Content side */}
                <div className="max-w-2xl space-y-2.5 sm:space-y-3">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded text-[10px] sm:text-[11px] font-bold uppercase tracking-wider bg-white/20 border border-white/25 backdrop-blur-md shadow-xs">
                      <Sparkles size={12} className="text-amber-300" />
                      {activeFestiveBanner.badgeText || FESTIVE_THEMES[activeFestiveBanner.bgTheme]?.icon || 'Special Campaign'}
                    </span>
                    {activeFestiveBanner.bannerType === 'GREETING' && (
                      <span className="px-2 py-0.5 rounded text-[10px] sm:text-[11px] font-semibold bg-white/20 text-white backdrop-blur-xs">
                        Holiday Greetings
                      </span>
                    )}
                    {activeFestiveBanner.bannerType === 'PROMOTIONAL' && activeFestiveBanner.discountText && (
                      <span className="px-2.5 py-0.5 rounded text-[10px] sm:text-[11px] font-bold bg-amber-400 text-slate-950 uppercase tracking-wider shadow-xs">
                        {activeFestiveBanner.discountText}
                      </span>
                    )}
                  </div>

                  <h2 className="text-xl sm:text-2xl md:text-3xl lg:text-4xl font-extrabold text-white leading-tight drop-shadow-md">
                    {activeFestiveBanner.title}
                  </h2>

                  <p className="text-xs sm:text-sm md:text-base text-white/90 leading-relaxed max-w-xl font-normal">
                    {activeFestiveBanner.subtitle}
                  </p>

                  {/* Promo Code Box for Promotional Banners */}
                  {activeFestiveBanner.bannerType === 'PROMOTIONAL' && activeFestiveBanner.promoCode && (
                    <div className="pt-1 flex items-center gap-2 sm:gap-3 flex-wrap">
                      <div className="flex items-center gap-1.5 sm:gap-2 bg-black/30 backdrop-blur-md border border-white/25 px-3 py-1.5 rounded-lg">
                        <span className="text-[11px] text-white/70 uppercase font-semibold">Promo:</span>
                        <span className="font-mono text-xs sm:text-sm font-bold text-amber-300 tracking-wider">
                          {activeFestiveBanner.promoCode}
                        </span>
                      </div>
                      <button
                        onClick={() => handleCopyPromo(activeFestiveBanner.promoCode)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/20 hover:bg-white/30 border border-white/25 text-white text-xs font-semibold transition-all cursor-pointer"
                      >
                        {isPromoCopied ? (
                          <>
                            <Check size={13} className="text-emerald-300" />
                            <span className="text-emerald-200">Copied</span>
                          </>
                        ) : (
                          <>
                            <Copy size={13} />
                            <span>Copy Code</span>
                          </>
                        )}
                      </button>
                    </div>
                  )}
                </div>

                {/* Action / CTA Button */}
                <div className="flex flex-col sm:flex-row md:flex-col items-stretch sm:items-start md:items-end justify-center gap-2 sm:gap-3 shrink-0 w-full md:w-auto mt-2 md:mt-0">
                  <Link
                    to={activeFestiveBanner.ctaLink || '/'}
                    onClick={(e) => {
                      if (!activeFestiveBanner.ctaLink || activeFestiveBanner.ctaLink === '/' || activeFestiveBanner.ctaLink === '#search') {
                        e.preventDefault();
                        window.scrollTo({ top: 120, behavior: 'smooth' });
                      }
                    }}
                    className={`w-full sm:w-auto text-center justify-center inline-flex items-center gap-2 px-5 sm:px-6 py-3 sm:py-3.5 rounded-xl sm:rounded-2xl font-bold text-xs sm:text-sm md:text-base shadow-lg hover:shadow-xl transition-all transform hover:scale-105 ${
                      FESTIVE_THEMES[activeFestiveBanner.bgTheme]?.buttonBg || 'bg-white text-slate-900'
                    }`}
                  >
                    <span>{activeFestiveBanner.ctaText || 'Explore Flights'}</span>
                    <ArrowRight size={16} />
                  </Link>

                  <span className="text-[11px] text-white/75 font-medium text-center sm:text-right">
                    {activeFestiveBanner.bannerType === 'GREETING' ? 'Celebrating with TrippeChalo' : 'Limited-time festive offer'}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      </div>

      {/* Top Flight Routes Section */}
      {(() => {
        const INTL_CODES = new Set(['DXB', 'SHJ', 'AUH', 'BKK', 'DMK', 'LHR', 'SYD', 'BNE', 'AKL', 'DPS', 'SIN', 'KUL', 'DOH']);
        const isIntlRoute = (r: any) => INTL_CODES.has(String(r?.codeFrom || '').toUpperCase()) || INTL_CODES.has(String(r?.codeTo || '').toUpperCase());
        const hasDomestic = topFlightRoutes.some((r) => !isIntlRoute(r));
        const hasIntl = topFlightRoutes.some((r) => isIntlRoute(r));
        const mobileRoutes = topFlightRoutes.filter((r) => {
          if (routeFilter === 'DOMESTIC') return !isIntlRoute(r);
          if (routeFilter === 'INTERNATIONAL') return isIntlRoute(r);
          return true;
        });
        const handleSelectRoute = (route: any) => {
          if (route?.codeFrom) setSearchFrom(route.codeFrom);
          if (route?.codeTo) setSearchTo(route.codeTo);
          setActiveTab('Flights');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        };

        return (
          <>
            {/* ========== MOBILE BENTO TOP FLIGHT ROUTES (< sm) ========== */}
            <section className="sm:hidden bg-[#F8FAFC] pb-8 relative overflow-hidden">
              {/* 1. Section Header */}
              <div className="px-4 pt-6 pb-3 relative z-20">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#EFF6FF] border border-[#BFDBFE]/50 text-[#0066FF] text-[11px] font-bold tracking-wider uppercase mb-2">
                  <Plane className="w-3.5 h-3.5" />
                  <span>Popular Corridors</span>
                </span>
                <h2 className="text-2xl font-extrabold text-[#0F172A] tracking-tight leading-tight">
                  Top Flight Routes
                </h2>
                <p className="text-xs text-[#64748B] font-medium mt-1">
                  Most booked domestic &amp; international corridors across our platform
                </p>
              </div>

              {/* 2. Dynamic Filter Chips (only rendered when dataset contains multiple scopes) */}
              {hasDomestic && hasIntl && (
                <div className="flex gap-2 overflow-x-auto px-4 pb-3.5 relative z-20 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                  {[
                    { id: 'ALL', label: 'All Routes' },
                    { id: 'DOMESTIC', label: 'Domestic' },
                    { id: 'INTERNATIONAL', label: 'International' },
                  ].map((chip) => {
                    const isActive = routeFilter === chip.id;
                    return (
                      <button
                        key={chip.id}
                        type="button"
                        onClick={() => setRouteFilter(chip.id as 'ALL' | 'DOMESTIC' | 'INTERNATIONAL')}
                        className={`px-4 py-1.5 rounded-full text-xs shrink-0 flex items-center gap-1 transition cursor-pointer ${
                          isActive
                            ? 'bg-[#0066FF] text-white shadow-sm font-semibold'
                            : 'bg-[#EEF2F6] text-[#475569] hover:bg-[#E2E8F0] font-medium'
                        }`}
                      >
                        <span>{chip.label}</span>
                      </button>
                    );
                  })}
                </div>
              )}

              {/* 3. Dynamic Bento Grid */}
              {mobileRoutes.length === 0 ? (
                <div className="mx-4 bg-white border border-[#E2E8F0] rounded-2xl p-6 text-center text-xs text-[#64748B] font-medium">
                  No routes found under this filter.
                </div>
              ) : (
                <>
                  {/* Featured Hero Card (routes[0]) */}
                  {(() => {
                    const hero = mobileRoutes[0];
                    const hasHeroImg = Boolean(hero?.img);
                    const heroMeta = [
                      hero?.landmark,
                      hero?.duration,
                      hero?.count ? `${hero.count}+ Bookings` : null,
                    ].filter(Boolean);
                    return (
                      <div
                        onClick={() => handleSelectRoute(hero)}
                        className="mx-4 mb-4 rounded-2xl overflow-hidden relative z-20 shadow-md group border border-[#E2E8F0] cursor-pointer aspect-[16/9] bg-gradient-to-br from-[#060D21] to-[#1D4ED8]"
                      >
                        {hasHeroImg && (
                          <img
                            src={hero.img}
                            alt={hero.to}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                          />
                        )}
                        <div className="bg-gradient-to-t from-black/85 via-black/40 to-transparent absolute inset-0" />

                        {/* Top Overlay Badges (conditional) */}
                        <div className="absolute top-3 inset-x-3 flex items-center justify-between gap-2">
                          <span className="bg-white/90 backdrop-blur-md text-[#0F172A] text-[10px] font-bold px-2.5 py-1 rounded-lg border border-white/20 uppercase tracking-wide truncate">
                            {hero.count ? `#1 Most Booked • ${hero.from} → ${hero.to}` : `${hero.from} → ${hero.to}`}
                          </span>
                          {hero.price && (
                            <span className="bg-white text-[#0066FF] text-xs font-bold px-2.5 py-1 rounded-lg shadow-sm shrink-0">
                              From ₹{Number(hero.price).toLocaleString('en-IN')}
                            </span>
                          )}
                        </div>

                        {/* Bottom Overlay */}
                        <div className="absolute bottom-3 inset-x-3 flex items-end justify-between gap-3">
                          <div className="min-w-0">
                            <h3 className="text-base font-bold text-white leading-tight truncate flex items-center gap-1.5">
                              <span>{hero.from} ({hero.codeFrom})</span>
                              <Plane className="w-3.5 h-3.5 shrink-0" />
                              <span>{hero.to} ({hero.codeTo})</span>
                            </h3>
                            {heroMeta.length > 0 && (
                              <p className="text-[11px] text-white/85 mt-0.5 truncate">
                                {heroMeta.join(' • ')}
                              </p>
                            )}
                          </div>
                          <span className="bg-white hover:bg-slate-50 text-[#0066FF] text-xs font-bold px-3 py-1.5 rounded-xl shadow-sm shrink-0">
                            Book Now →
                          </span>
                        </div>
                      </div>
                    );
                  })()}

                  {/* Two-Column Visual Grid (routes.slice(1, 3)) */}
                  {mobileRoutes.length > 1 && (
                    <div className="grid grid-cols-2 gap-3 mx-4 relative z-20">
                      {mobileRoutes.slice(1, 3).map((route: any, idx: number) => {
                        const subMeta = [route?.landmark, route?.duration].filter(Boolean);
                        return (
                          <div
                            key={`${route.codeFrom}-${route.codeTo}-grid-${idx}`}
                            onClick={() => handleSelectRoute(route)}
                            className="bg-white border border-[#E2E8F0] rounded-2xl overflow-hidden shadow-sm flex flex-col cursor-pointer active:scale-[0.98] transition"
                          >
                            <div className="h-28 w-full relative bg-gradient-to-br from-[#060D21] to-[#1D4ED8] overflow-hidden">
                              {route.img && (
                                <img
                                  src={route.img}
                                  alt={route.to}
                                  className="w-full h-full object-cover"
                                />
                              )}
                              <span className="bg-[#EFF6FF] text-[#0066FF] text-[9px] font-bold px-2 py-0.5 rounded-md absolute top-2 left-2 border border-[#BFDBFE]/50 inline-flex items-center gap-1">
                                <span>{route.codeFrom}</span>
                                <Plane className="w-2.5 h-2.5" />
                                <span>{route.codeTo}</span>
                              </span>
                            </div>

                            <div className="p-3 flex-1 flex flex-col justify-between">
                              <div>
                                <h4 className="text-sm font-bold text-[#0F172A] leading-snug truncate">
                                  {route.from} to {route.to}
                                </h4>
                                {subMeta.length > 0 && (
                                  <p className="text-[11px] text-[#64748B] truncate mt-0.5">
                                    {subMeta.join(' • ')}
                                  </p>
                                )}
                              </div>
                              <div className="mt-2.5 flex items-center justify-between gap-1">
                                {route.price ? (
                                  <span className="text-[11px] font-bold text-[#0F172A]">
                                    From ₹{Number(route.price).toLocaleString('en-IN')}
                                  </span>
                                ) : (
                                  <span className="text-[10px] font-semibold text-[#64748B]">
                                    {route.count ? `${route.count}+ Bookings` : 'View Fares'}
                                  </span>
                                )}
                                <span className="text-[11px] font-bold text-[#0066FF] shrink-0">
                                  Book Flight ›
                                </span>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </>
              )}
            </section>

            {/* ========== DESKTOP TOP FLIGHT ROUTES (>= sm) ========== */}
            <div className="hidden sm:block bg-gradient-to-b from-white via-slate-50/60 to-[#f4f7fb] py-16 md:py-20 w-full overflow-hidden relative">
              {/* Subtle Map Background */}
              <div className="absolute inset-0 bg-[url('https://upload.wikimedia.org/wikipedia/commons/8/80/World_map_-_low_resolution.svg')] bg-center bg-no-repeat bg-cover opacity-[0.045] pointer-events-none"></div>
              
              <div className="max-w-[1200px] mx-auto px-6 relative">
                <div className="text-center mb-8 relative z-20">
                  <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-[#EFF6FF] border border-[#BFDBFE]/60 text-[#2563eb] text-[11px] font-bold uppercase tracking-wider mb-3">
                    <Plane size={13} /> Popular Corridors
                  </span>
                  <h2 className="text-3xl md:text-4xl font-extrabold text-[#08142c] mb-2 tracking-tight">Top Flight Routes</h2>
                  <p className="text-slate-500 font-medium text-sm md:text-base max-w-xl mx-auto">Most booked domestic &amp; international destinations across our platform</p>
                </div>

                {/* Filter Pills */}
                {hasDomestic && hasIntl && (
                  <div className="flex items-center justify-center gap-2 mb-8 flex-wrap relative z-20">
                    {[
                      { id: 'ALL', label: 'All Routes' },
                      { id: 'DOMESTIC', label: 'Domestic' },
                      { id: 'INTERNATIONAL', label: 'International' },
                    ].map((chip) => {
                      const isActive = routeFilter === chip.id;
                      return (
                        <button
                          key={chip.id}
                          type="button"
                          onClick={() => setRouteFilter(chip.id as 'ALL' | 'DOMESTIC' | 'INTERNATIONAL')}
                          className={`px-4 py-1.5 rounded-full text-xs font-bold transition cursor-pointer border ${
                            isActive
                              ? 'bg-[#2563eb] text-white border-[#2563eb] shadow-sm'
                              : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                          }`}
                        >
                          {chip.label}
                        </button>
                      );
                    })}
                  </div>
                )}
                
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {(showAllDesktopRoutes ? mobileRoutes : mobileRoutes.slice(0, 9)).map((route, i) => {
                    const fareVal = route.fare ?? route.price ?? route.minPrice ?? null;
                    const tagVal = route.tag || route.badge || route.label || (isIntlRoute(route) ? 'International' : null);
                    const metaLine = [route.landmark, route.stops || (route.nonStop ? 'Non-stop' : null), route.duration]
                      .filter(Boolean)
                      .join(' • ');

                    return (
                      <div
                        key={i}
                        onClick={() => handleSelectRoute(route)}
                        className="group relative z-20 flex items-center gap-4 bg-white border border-slate-200/80 hover:border-[#2563eb]/45 shadow-2xs hover:shadow-xl hover:shadow-blue-900/5 hover:-translate-y-0.5 p-3.5 rounded-2xl transition-all duration-300 cursor-pointer"
                      >
                        <div className="w-20 h-20 rounded-xl overflow-hidden shrink-0 bg-slate-100 ring-1 ring-slate-200/60">
                          <img src={route.img} alt={route.to} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500" />
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="flex items-start justify-between gap-2">
                            <p className="text-sm font-extrabold text-[#08142c] truncate">
                              {route.from} ⇄ {route.to}
                            </p>
                            {tagVal && (
                              <span className="bg-slate-100 text-slate-600 text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0">
                                {tagVal}
                              </span>
                            )}
                          </div>

                          <p className="text-xs font-bold text-slate-700 mt-0.5">
                            {route.codeFrom} ⇄ {route.codeTo}
                          </p>

                          {metaLine && (
                            <p className="text-[11px] text-slate-500 font-medium truncate mt-0.5" title={metaLine}>
                              {metaLine}
                            </p>
                          )}

                          <div className="flex items-center justify-between gap-2 mt-2.5">
                            {fareVal ? (
                              <span className="bg-slate-100 text-[#08142c] text-[11px] font-bold px-2.5 py-1 rounded-lg tabular-nums">
                                From ₹{Number(fareVal).toLocaleString('en-IN')}
                              </span>
                            ) : (
                              <span className="bg-[#EFF6FF] text-[#2563eb] text-[10px] font-bold px-2 py-0.5 rounded-md">
                                {route.codeFrom} → {route.codeTo}
                              </span>
                            )}
                            <span className="inline-flex items-center gap-1 text-xs font-bold text-[#2563eb] group-hover:translate-x-0.5 transition-transform ml-auto shrink-0">
                              View Flights <ArrowRight size={13} />
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {mobileRoutes.length > 9 && (
                  <div className="text-center mt-8 relative z-20">
                    <button
                      type="button"
                      onClick={() => setShowAllDesktopRoutes((prev) => !prev)}
                      className="inline-flex items-center gap-1.5 text-xs font-bold text-[#08142c] hover:text-[#2563eb] transition cursor-pointer"
                    >
                      <span>
                        {showAllDesktopRoutes
                          ? 'Show Fewer Routes ↑'
                          : `Explore All ${mobileRoutes.length}+ Top Corridors ↓`}
                      </span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          </>
        );
      })()}

      {/* Global Network 3D Globe Section */}
      <div
        className="relative bg-[#0f172a] py-20 w-full border-t border-gray-800"
        style={{
          backgroundImage: `
            radial-gradient(2px 2px at 10% 15%, rgba(255,255,255,0.7) 0%, transparent 100%),
            radial-gradient(1px 1px at 25% 45%, rgba(255,255,255,0.5) 0%, transparent 100%),
            radial-gradient(2px 2px at 38% 22%, rgba(255,255,255,0.6) 0%, transparent 100%),
            radial-gradient(1px 1px at 50% 68%, rgba(255,255,255,0.4) 0%, transparent 100%),
            radial-gradient(1px 1px at 62% 12%, rgba(255,255,255,0.6) 0%, transparent 100%),
            radial-gradient(2px 2px at 75% 38%, rgba(255,255,255,0.5) 0%, transparent 100%),
            radial-gradient(1px 1px at 88% 55%, rgba(255,255,255,0.7) 0%, transparent 100%),
            radial-gradient(1px 1px at 5% 75%, rgba(255,255,255,0.4) 0%, transparent 100%),
            radial-gradient(2px 2px at 15% 90%, rgba(255,255,255,0.5) 0%, transparent 100%),
            radial-gradient(1px 1px at 30% 80%, rgba(255,255,255,0.6) 0%, transparent 100%),
            radial-gradient(1px 1px at 45% 95%, rgba(255,255,255,0.3) 0%, transparent 100%),
            radial-gradient(2px 2px at 55% 5%, rgba(255,255,255,0.6) 0%, transparent 100%),
            radial-gradient(1px 1px at 70% 82%, rgba(255,255,255,0.5) 0%, transparent 100%),
            radial-gradient(1px 1px at 82% 70%, rgba(255,255,255,0.4) 0%, transparent 100%),
            radial-gradient(2px 2px at 92% 20%, rgba(255,255,255,0.7) 0%, transparent 100%),
            radial-gradient(1px 1px at 96% 88%, rgba(255,255,255,0.5) 0%, transparent 100%),
            radial-gradient(1px 1px at 18% 35%, rgba(255,255,255,0.3) 0%, transparent 100%),
            radial-gradient(2px 2px at 42% 55%, rgba(255,255,255,0.4) 0%, transparent 100%),
            radial-gradient(1px 1px at 65% 62%, rgba(255,255,255,0.5) 0%, transparent 100%),
            radial-gradient(1px 1px at 80% 10%, rgba(255,255,255,0.6) 0%, transparent 100%)
          `,
          backgroundSize: "100% 100%",
        }}
      >
        <div className="max-w-7xl mx-auto px-6 flex flex-col md:flex-row-reverse items-center gap-8">
          
          <div className="w-full md:w-1/2 z-10">
            <h2 className="text-4xl font-black text-white mb-6">Seamless Travel Experience</h2>
            <p className="text-gray-400 font-medium text-lg mb-8 leading-relaxed">
              Discover a world of possibilities with TrippeChalo India. We partner with top airlines and premium hotels to bring you an extensive network of travel options. From business trips to family vacations, our intuitive platform ensures your booking is secure, fast, and reliable.
            </p>
            
            <ul className="space-y-4">
              <li className="flex items-start gap-3">
                <div className="w-6 h-6 rounded-full bg-blue-500/20 flex items-center justify-center shrink-0 mt-0.5">
                  <Check size={14} className="text-blue-400" />
                </div>
                <span className="text-gray-300">Curated premium travel inventory</span>
              </li>
              <li className="flex items-start gap-3">
                <div className="w-6 h-6 rounded-full bg-blue-500/20 flex items-center justify-center shrink-0 mt-0.5">
                  <Check size={14} className="text-blue-400" />
                </div>
                <span className="text-gray-300">Instant confirmations and secure payments</span>
              </li>
              <li className="flex items-start gap-3">
                <div className="w-6 h-6 rounded-full bg-blue-500/20 flex items-center justify-center shrink-0 mt-0.5">
                  <Check size={14} className="text-blue-400" />
                </div>
                <span className="text-gray-300">Dedicated support for B2B agents and partners</span>
              </li>
            </ul>
          </div>
          
          {/* Globe — fills available column width */}
          <div className="w-full md:w-1/2 flex justify-center items-center py-4">
            <div className="w-full" style={{ maxWidth: 480 }}>
              <Suspense fallback={<div className="w-full aspect-square max-w-[440px] rounded-full bg-white/5 animate-pulse mx-auto" />}>
                <InteractiveGlobe />
              </Suspense>
            </div>
          </div>

        </div>
      </div>


      {/* ==================== MOBILE: THE TRIPPECHALO ADVANTAGE (< sm) ==================== */}
      <section className="sm:hidden bg-[#F8FAFC] px-4 pt-6 pb-8 border-t border-slate-200/70 relative">
        <div className="relative z-20">
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#EFF6FF] border border-[#BFDBFE]/60 text-[#0066FF] text-[10px] font-bold tracking-wider uppercase mb-2.5">
          <Plane className="w-3 h-3" />
          <span>Built For Modern Travellers</span>
        </span>
        <h2 className="text-2xl font-extrabold text-[#0F172A] tracking-tight leading-tight">
          The TrippeChalo Advantage
        </h2>
        <p className="text-xs text-[#64748B] font-medium mt-1 leading-relaxed">
          Direct airline connectivity, transparent pricing, and instant automated refunds.
        </p>

        {/* 100% IATA Strip */}
        <div className="mt-3.5 mb-4 bg-white border border-[#E2E8F0] rounded-xl px-3.5 py-2.5 flex items-center gap-2 shadow-2xs">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse shrink-0" />
          <span className="text-xs font-bold text-[#0F172A]">100% IATA &amp; Direct Airline Fares</span>
        </div>

        {/* Hero Card: Exclusive Series Fares (Dark Navy) */}
        <div className="rounded-2xl p-4 text-white bg-gradient-to-br from-[#071129] via-[#0F2452] to-[#1E3A8A] shadow-md relative overflow-hidden mb-3">
          <div className="pointer-events-none absolute -right-8 -bottom-8 w-36 h-36 rounded-full border border-white/10" />
          <div className="pointer-events-none absolute right-6 -top-10 w-28 h-28 rounded-full bg-sky-400/10 blur-xl" />

          <div className="flex items-start justify-between gap-2 mb-4 relative z-10">
            <div className="w-10 h-10 rounded-xl bg-blue-500/30 border border-sky-300/30 flex items-center justify-center">
              <Plane className="w-5 h-5 text-white" />
            </div>
            <span className="px-2.5 py-1 rounded-full bg-white/10 border border-white/15 text-[10px] font-bold uppercase tracking-wider text-blue-100">
              Direct Airline Inventory
            </span>
          </div>

          <h3 className="text-lg font-extrabold text-white relative z-10">Exclusive Series Fares</h3>
          <p className="text-xs text-blue-100/80 leading-relaxed mt-1 relative z-10">
            Direct GDS &amp; NDC pipeline with IndiGo, SpiceJet &amp; Akasa Air. Zero middleman markups.
          </p>
          <div className="mt-3.5 flex items-center gap-1.5 text-xs font-semibold text-emerald-300 relative z-10">
            <Check className="w-3.5 h-3.5" />
            <span>Verified Direct Inventory</span>
          </div>
        </div>

        {/* Two-Column Visual Cards */}
        <div className="grid grid-cols-2 gap-3 mb-3">
          <div className="bg-white border border-[#E2E8F0] rounded-2xl p-3.5 shadow-2xs flex flex-col justify-between">
            <div>
              <div className="w-9 h-9 rounded-xl bg-emerald-50 border border-emerald-100 flex items-center justify-center text-emerald-600 mb-2.5">
                <ArrowRightLeft className="w-4 h-4" />
              </div>
              <span className="inline-block px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 text-[9px] font-bold uppercase tracking-wider mb-1.5">
                Automated
              </span>
              <h4 className="text-sm font-bold text-[#0F172A] leading-snug">Instant Wallet Refunds</h4>
              <p className="text-[11px] text-[#64748B] leading-relaxed mt-1">
                Wallet credit in 15 mins or tracked to your bank.
              </p>
            </div>
            <p className="text-[11px] font-bold text-emerald-600 mt-2.5">Zero Queue Delay →</p>
          </div>

          <div className="bg-white border border-[#E2E8F0] rounded-2xl p-3.5 shadow-2xs flex flex-col justify-between">
            <div>
              <div className="w-9 h-9 rounded-xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600 mb-2.5">
                <Shield className="w-4 h-4" />
              </div>
              <span className="inline-block px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700 text-[9px] font-bold uppercase tracking-wider mb-1.5">
                Transparent
              </span>
              <h4 className="text-sm font-bold text-[#0F172A] leading-snug">No Sneaky Surcharges</h4>
              <p className="text-[11px] text-[#64748B] leading-relaxed mt-1">
                What you see is what you pay. No hidden add-ons.
              </p>
            </div>
            <p className="text-[11px] font-bold text-indigo-600 mt-2.5">100% Transparent</p>
          </div>
        </div>

        {/* Bottom Dedicated Desk Card */}
        <div className="bg-amber-50/40 border border-amber-200/80 rounded-2xl p-4 flex items-start gap-3 shadow-2xs">
          <div className="w-10 h-10 rounded-xl bg-amber-100/70 border border-amber-200 flex items-center justify-center text-amber-600 shrink-0">
            <Headphones className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <span className="inline-block px-2 py-0.5 rounded-md bg-amber-100 text-amber-800 text-[9px] font-bold uppercase tracking-wider mb-1">
              Dedicated Desk
            </span>
            <h4 className="text-sm font-bold text-[#0F172A]">24/7 Travel Assistance</h4>
            <p className="text-[11px] text-[#64748B] leading-relaxed mt-0.5">
              Real-time operations desk &amp; priority WhatsApp helpline from booking to landing.
            </p>
          </div>
        </div>
        </div>
      </section>

      {/* ==================== DESKTOP: THE TRIPPECHALO ADVANTAGE (>= sm) ==================== */}
      <div id="features-cards" className="hidden sm:block relative bg-slate-50/70 py-20 w-full overflow-hidden border-t border-slate-200/80">
        <div className="max-w-7xl mx-auto px-6 relative z-10">
          <div className="flex flex-col md:flex-row md:items-end justify-between mb-12 gap-4">
            <div>
              <span className="text-xs font-black uppercase tracking-wider text-blue-600 bg-blue-50 border border-blue-200/70 px-3 py-1 rounded-full inline-block mb-3">
                Built For Modern Travellers
              </span>
              <h2 className="text-3xl md:text-4xl font-black text-slate-900 tracking-tight">The TrippeChalo Advantage</h2>
              <p className="text-slate-500 font-medium text-sm md:text-base mt-1">Direct airline connectivity, transparent pricing, and instant automated refunds.</p>
            </div>
            <div className="flex items-center gap-2 text-xs font-bold text-slate-600 bg-white border border-slate-200/80 px-4 py-2 rounded-xl shadow-2xs">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
              <span>100% IATA & Direct Airline Fares</span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            
            {/* Card 1: Official Series & Direct Fares */}
            <div className="relative z-20 bg-white border border-slate-200/80 rounded-2xl p-6 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300 flex flex-col justify-between group">
              <div>
                <div className="w-12 h-12 rounded-2xl bg-blue-50 border border-blue-100 flex items-center justify-center text-blue-600 mb-5 group-hover:scale-110 group-hover:bg-blue-600 group-hover:text-white transition-all duration-300 shadow-2xs">
                  <Plane size={24} />
                </div>
                <span className="text-[10px] font-black uppercase tracking-wider text-blue-700 bg-blue-50 px-2 py-0.5 rounded border border-blue-200/60 inline-block mb-2">
                  Direct Airline Inventory
                </span>
                <h3 className="text-lg font-black text-slate-900 mb-2 group-hover:text-blue-600 transition-colors">Exclusive Series Fares</h3>
                <p className="text-slate-500 text-xs leading-relaxed font-medium">Direct GDS & NDC pipeline with IndiGo, SpiceJet, and Akasa Air. Guaranteed lowest live market fares with zero middleman markups.</p>
              </div>
              <div className="mt-5 pt-4 border-t border-slate-100 flex items-center gap-1.5 text-xs font-bold text-blue-600">
                <span>Verified Direct Inventory</span>
              </div>
            </div>

            {/* Card 2: 15-Minute Instant Refunds */}
            <div className="relative z-20 bg-white border border-slate-200/80 rounded-2xl p-6 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300 flex flex-col justify-between group">
              <div>
                <div className="w-12 h-12 rounded-2xl bg-emerald-50 border border-emerald-100 flex items-center justify-center text-emerald-600 mb-5 group-hover:scale-110 group-hover:bg-emerald-600 group-hover:text-white transition-all duration-300 shadow-2xs">
                  <ArrowRightLeft size={24} />
                </div>
                <span className="text-[10px] font-black uppercase tracking-wider text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200/60 inline-block mb-2">
                  Automated Reversal
                </span>
                <h3 className="text-lg font-black text-slate-900 mb-2 group-hover:text-emerald-600 transition-colors">Instant Wallet Refunds</h3>
                <p className="text-slate-500 text-xs leading-relaxed font-medium">Cancellations shouldn't take weeks. Get your refund credited to your wallet in 15 minutes or tracked directly to your source bank account.</p>
              </div>
              <div className="mt-5 pt-4 border-t border-slate-100 flex items-center gap-1.5 text-xs font-bold text-emerald-600">
                <span>Zero Manual Queue Delay</span>
              </div>
            </div>

            {/* Card 3: Zero Hidden Fees */}
            <div className="relative z-20 bg-white border border-slate-200/80 rounded-2xl p-6 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300 flex flex-col justify-between group">
              <div>
                <div className="w-12 h-12 rounded-2xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600 mb-5 group-hover:scale-110 group-hover:bg-indigo-600 group-hover:text-white transition-all duration-300 shadow-2xs">
                  <Shield size={24} />
                </div>
                <span className="text-[10px] font-black uppercase tracking-wider text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded border border-indigo-200/60 inline-block mb-2">
                  100% Transparent
                </span>
                <h3 className="text-lg font-black text-slate-900 mb-2 group-hover:text-indigo-600 transition-colors">No Sneaky Surcharges</h3>
                <p className="text-slate-500 text-xs leading-relaxed font-medium">What you see on the search screen is what you pay. No forced insurance add-ons, auto-checked seat charges, or hidden convenience surprises.</p>
              </div>
              <div className="mt-5 pt-4 border-t border-slate-100 flex items-center gap-1.5 text-xs font-bold text-indigo-600">
                <span>Clear Itemized Breakdown</span>
              </div>
            </div>

            {/* Card 4: 24/7 Human Concierge */}
            <div className="relative z-20 bg-white border border-slate-200/80 rounded-2xl p-6 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300 flex flex-col justify-between group">
              <div>
                <div className="w-12 h-12 rounded-2xl bg-amber-50 border border-amber-100 flex items-center justify-center text-amber-600 mb-5 group-hover:scale-110 group-hover:bg-amber-600 group-hover:text-white transition-all duration-300 shadow-2xs">
                  <Smile size={24} />
                </div>
                <span className="text-[10px] font-black uppercase tracking-wider text-amber-700 bg-amber-50 px-2 py-0.5 rounded border border-amber-200/60 inline-block mb-2">
                  Dedicated Desk
                </span>
                <h3 className="text-lg font-black text-slate-900 mb-2 group-hover:text-amber-600 transition-colors">24/7 Travel Assistance</h3>
                <p className="text-slate-500 text-xs leading-relaxed font-medium">Flight delayed or gate changed? Our real-time operations desk and priority WhatsApp helpline support your journey from booking to landing.</p>
              </div>
              <div className="mt-5 pt-4 border-t border-slate-100 flex items-center gap-1.5 text-xs font-bold text-amber-600">
                <span>Direct Operations Desk</span>
              </div>
            </div>

          </div>
        </div>
      </div>

      {/* ==================== MOBILE: TRAVEL MADE EASY & HERITAGE FOOTER (< sm) ==================== */}
      <section className="sm:hidden bg-white relative">
        {/* Top Dark-Navy Rounded Banner */}
        <div className="bg-gradient-to-br from-[#060D21] via-[#0B1C42] to-[#102A5C] text-white px-4 pt-6 pb-7 rounded-b-3xl relative z-20 overflow-hidden">
          <svg viewBox="0 0 180 180" fill="none" className="pointer-events-none absolute -top-6 -right-8 w-44 h-44 opacity-15" aria-hidden="true">
            <circle cx="90" cy="90" r="72" stroke="#93C5FD" strokeWidth="1" />
            <ellipse cx="90" cy="90" rx="38" ry="72" stroke="#93C5FD" strokeWidth="1" />
            <path d="M18 90h144M28 56h124M28 124h124" stroke="#93C5FD" strokeWidth="0.9" />
          </svg>

          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-[10px] font-bold uppercase tracking-wider text-slate-200 mb-3 relative z-10">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
            <span>Travel Made Easy</span>
          </span>

          <h2 className="text-2xl font-extrabold leading-snug text-white relative z-10">
            Search Flights, Hotels,
            <span className="block text-[#60A5FA]">Bus and Holiday Packages</span>
          </h2>

          <div className="mt-4 bg-white/10 backdrop-blur-md border border-white/15 rounded-full px-3 py-2 flex items-center justify-around text-xs font-medium text-slate-200 relative z-10">
            <span className="inline-flex items-center gap-1"><Plane className="w-3.5 h-3.5 text-[#38BDF8]" /> Flights</span>
            <span className="text-white/20">|</span>
            <span className="inline-flex items-center gap-1"><Building2 className="w-3.5 h-3.5 text-slate-300" /> Hotels</span>
            <span className="text-white/20">|</span>
            <span className="inline-flex items-center gap-1"><Bus className="w-3.5 h-3.5 text-slate-300" /> Bus</span>
            <span className="text-white/20">|</span>
            <span className="inline-flex items-center gap-1"><Briefcase className="w-3.5 h-3.5 text-slate-300" /> Holidays</span>
          </div>
        </div>

        {/* 01 / 02 / 03 Timeline */}
        <div className="px-5 py-7 relative z-20">
          <div className="absolute left-[25px] top-10 bottom-12 w-[1.5px] bg-slate-200" />

          <div className="space-y-6">
            <div className="relative pl-6">
              <span className="absolute left-0 top-2 w-2.5 h-2.5 rounded-full bg-[#2563EB] ring-4 ring-white" />
              <div className="flex items-baseline gap-2.5">
                <span className="text-2xl font-extrabold text-[#93C5FD] leading-none">01</span>
                <h3 className="text-base font-bold text-[#0F172A]">Seamless Travel Ecosystem</h3>
              </div>
              <p className="text-xs text-[#64748B] leading-relaxed mt-1.5">
                A rapidly growing Indian travel platform and trusted companion for every journey — uniting flights, hotels, buses, and holiday packages with value-added services.
              </p>
            </div>

            <div className="relative pl-6 pt-4 border-t border-slate-100">
              <span className="absolute left-0 top-6 w-2.5 h-2.5 rounded-full bg-[#4F46E5] ring-4 ring-white" />
              <div className="flex items-baseline gap-2.5">
                <span className="text-2xl font-extrabold text-[#C4B5FD] leading-none">02</span>
                <h3 className="text-base font-bold text-[#0F172A]">Simplified Trip Planning</h3>
              </div>
              <p className="text-xs text-[#64748B] leading-relaxed mt-1.5">
                Trip planning made effortless. Find the right deals through our intuitive platform, built for every trip and constantly expanding to cover what you need.
              </p>
              <div className="flex flex-wrap items-center gap-3 mt-2.5 text-[11px] font-medium text-[#64748B]">
                <span className="inline-flex items-center gap-1"><span className="w-1.5 h-1.5 rounded-full bg-blue-500" /> Family Vacation</span>
                <span className="inline-flex items-center gap-1"><span className="w-1.5 h-1.5 rounded-full bg-indigo-500" /> Solo Adventure</span>
                <span className="inline-flex items-center gap-1"><span className="w-1.5 h-1.5 rounded-full bg-slate-500" /> Business Trip</span>
              </div>
            </div>

            <div className="relative pl-6 pt-4 border-t border-slate-100">
              <span className="absolute left-0 top-6 w-2.5 h-2.5 rounded-full bg-emerald-500 ring-4 ring-white" />
              <div className="flex items-baseline gap-2.5">
                <span className="text-2xl font-extrabold text-emerald-300 leading-none">03</span>
                <h3 className="text-base font-bold text-[#0F172A]">Honest &amp; Transparent Pricing</h3>
              </div>
              <p className="text-xs text-[#64748B] leading-relaxed mt-1.5">
                Zero hidden fees and highly competitive fares. Built on honesty and transparency for a hassle-free, affordable booking experience from start to finish.
              </p>
              <div className="mt-3 bg-emerald-50 border border-emerald-200/80 rounded-xl px-3 py-2 flex items-center gap-1.5 text-[11px] font-semibold text-emerald-800">
                <Shield className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                <span className="truncate">Transparent Pricing • No Hidden Fees • Trusted Companion</span>
              </div>
            </div>
          </div>
        </div>

        {/* Discover India Rounded Heritage Card */}
        <div className="px-4 pb-6 relative z-20">
          <div className="rounded-3xl overflow-hidden relative aspect-[4/5] shadow-lg">
            <img
              src="https://images.unsplash.com/photo-1587474260584-136574528ed5?q=80&w=1200&auto=format&fit=crop"
              alt="India Gate"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/35 to-black/15" />

            <div className="absolute top-4 left-4">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-black/35 backdrop-blur-md border border-white/20 text-[10px] font-bold uppercase tracking-wider text-white">
                <span className="w-1.5 h-1.5 rounded-full bg-orange-400" />
                <span>Discover India</span>
              </span>
            </div>

            <div className="absolute bottom-5 inset-x-5 text-white">
              <p className="text-[10px] font-bold uppercase tracking-widest text-amber-300 mb-1">
                Proudly Rooted In India
              </p>
              <h3 className="text-2xl font-black leading-tight">TrippeChalo India</h3>
              <p className="text-base font-bold text-amber-200 mt-0.5">
                Keeping India&apos;s Heritage Alive
              </p>
              <p className="text-xs text-white/80 mt-1">
                Timeless monuments to modern getaways across India.
              </p>

              <div className="flex flex-wrap items-center gap-2 mt-4">
                <button
                  type="button"
                  onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                  className="bg-white hover:bg-slate-100 text-[#0F172A] text-xs font-bold px-4 py-2 rounded-full shadow inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <span>Start Exploring</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
                <span className="px-3 py-2 rounded-full bg-white/10 backdrop-blur-md border border-white/20 text-[11px] font-medium text-white/90">
                  Heritage • Culture • Travel
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ==================== DESKTOP: TRAVEL MADE EASY & HERITAGE (>= sm) ==================== */}
      <div className="hidden sm:block">
      {/* Search Flights, Hotels Info Section */}
      <div className="bg-white pt-12 pb-4 w-full">
        <div className="max-w-7xl mx-auto px-6 relative z-20">
          <h2 className="text-3xl font-black text-gray-900 mb-6 text-center">Search Flights, Hotels, Bus and Holiday Packages</h2>
          <div className="text-gray-600 text-sm leading-relaxed space-y-4 w-full text-center md:text-left">
            <p>TrippeChalo India is a rapidly growing travel platform in India, designed to be a trusted companion for all your journeys. With our "Travel Made Easy" approach, we are building a seamless ecosystem for flight bookings, hotels, buses, and holiday packages, delivering continuous value-added services along the way.</p>
            <p>We understand that planning a trip can be overwhelming, so we have simplified the process to make it easy for you to find the perfect travel deals that suit your needs. Our intuitive website provides a wide range of options to choose from. Whether you're planning a family vacation, a solo adventure, or a business trip, we are constantly expanding to cover everything you need.</p>
            <p>We believe in transparency and honesty in all our dealings. We do not charge any hidden fees, and our prices are highly competitive. With TrippeChalo India, you can be assured of an honest booking experience. If you're looking for a hassle-free and affordable way to plan your next trip, you're at the right place.</p>
          </div>
        </div>
      </div>

      {/* Heritage Banner (Full width with top fade) */}
      <div className="relative w-full h-[400px] md:h-[550px]">
        {/* The background image */}
        <div className="absolute inset-0 bg-[url('https://images.unsplash.com/photo-1587474260584-136574528ed5?q=80&w=2070&auto=format&fit=crop')] bg-cover bg-[center_40%]"></div>
        
        {/* Gradient fading from white at the top to transparent, then maybe dark at the bottom */}
        <div className="absolute inset-0 bg-gradient-to-b from-white via-transparent to-transparent"></div>
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent"></div>
        
        <div className="relative z-10 w-full h-full max-w-7xl mx-auto px-6 flex flex-col justify-end pb-12">
          <div className="text-center md:text-left md:ml-auto md:mr-0 md:max-w-xl">
            <h3 className="text-4xl md:text-6xl font-black text-white mb-2 leading-tight">TrippeChalo India</h3>
            <h4 className="text-2xl md:text-3xl font-bold text-orange-200">Keeping India's Heritage Alive</h4>
          </div>
        </div>
      </div>
      </div>


      {/* Full Responsive Footer (Visible on Mobile & Desktop) */}
      <footer className="bg-[#060D21] sm:bg-gray-900 text-gray-400 pt-14 sm:pt-16 pb-28 lg:pb-12 text-sm relative">
        {/* Sleek Runway Strip */}
        <div id="runway-strip" className="absolute top-0 left-0 w-full h-8 bg-[#0b132b] sm:bg-[#111827] border-y border-gray-800/50 flex items-center overflow-hidden">
          <div className="w-[150%] h-1 border-t-[3px] border-dashed border-gray-600/40 -ml-10"></div>
        </div>

        <div className="max-w-7xl mx-auto px-5 sm:px-6 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-8 mb-8 mt-2 relative z-10">

          <div className="order-last md:order-first mt-4 md:mt-0">
            <div className="flex items-center gap-2.5 mb-4 sm:mb-6">
              <img
                id="footer-plane-icon"
                src="/trippechalo-logo-icon.png"
                alt="TrippeChalo"
                className="w-7 h-7 object-contain shrink-0"
              />
              <span className="text-xl font-black tracking-tight text-white">
                Trippe<span className="text-blue-400">Chalo</span> <span className="text-orange-400 font-extrabold">India</span>
              </span>
            </div>
            <p className="mb-2 text-gray-400 text-xs sm:text-sm leading-relaxed">The world's leading travel booking platform for users and agents.</p>
          </div>
          <div>
            <h4 className="text-white font-bold mb-4 uppercase tracking-wider">Company</h4>
            <ul className="space-y-2">
              <li><span className="text-gray-400 font-medium">TrippeChalo India Pvt Ltd</span></li>
              <li><a href="mailto:trippechaloindia@gmail.com" className="hover:text-white transition">trippechaloindia@gmail.com</a></li>
              <li><a href="tel:9555934205" className="hover:text-white transition">+91 9555934205</a></li>
            </ul>
          </div>
          <div>
            <h4 className="text-white font-bold mb-4 uppercase tracking-wider">Quick Links</h4>
            <ul className="space-y-2">
              <li><button onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })} className="hover:text-white transition">Book Flights</button></li>
              {isAuthenticated && !user?.roles?.includes('B2B_AGENT') && (
                <>
                  <li><Link to="/dashboard/profile" className="hover:text-white transition">My Profile</Link></li>
                  <li><Link to="/dashboard/wallet" className="hover:text-white transition">My Wallet</Link></li>
                </>
              )}
              {isAuthenticated && user?.roles?.includes('B2B_AGENT') && (
                <>
                  <li><Link to="/b2b/home" className="hover:text-white transition">Agent Portal</Link></li>
                  <li><Link to="/b2b/profile" className="hover:text-white transition">Agent Profile</Link></li>
                  <li><Link to="/b2b/dashboard/wallet" className="hover:text-white transition">Agent Wallet</Link></li>
                </>
              )}
            </ul>
          </div>
          <div>
            <h4 className="text-white font-bold mb-4 uppercase tracking-wider">Support</h4>
            <ul className="space-y-2">
              <li><span className="text-gray-400 leading-relaxed block mb-2">For refunds, cancellations or queries, reach out to our 24/7 support or chat with TrippeChalo India AI.</span></li>
              <li><a href="mailto:trippechaloindia@gmail.com" className="text-blue-500 hover:text-blue-400 transition">Email Support</a></li>
            </ul>
          </div>
        </div>
        <div className="max-w-7xl mx-auto px-6 border-t border-gray-800 pt-8 flex flex-col md:flex-row justify-between items-center">
          <p>&copy; {new Date().getFullYear()} TrippeChalo India Pvt Ltd. All rights reserved.</p>
          <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 mt-4 md:mt-0 text-sm">
            <Link to="/page/PrivacyPolicy" className="hover:text-white transition">Privacy Policy</Link>
            <Link to="/page/TermsConditions" className="hover:text-white transition">Terms of Service</Link>
          </div>
        </div>
      </footer>

      {/* Floating Scroll-to-Top Button */}
      {isScrolled && (
        <button
          type="button"
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          aria-label="Scroll to top"
          className="fixed bottom-36 lg:bottom-22 right-4 lg:right-6 z-[90] w-11 h-11 rounded-full bg-gradient-to-br from-[#0EA5E9] to-[#2563EB] hover:from-[#0284C7] hover:to-[#1D4ED8] text-white shadow-[0_8px_24px_rgba(37,99,235,0.45)] border border-white/25 flex items-center justify-center transition-all duration-200 hover:-translate-y-0.5 active:scale-95 cursor-pointer"
        >
          <ArrowUp className="w-5 h-5" />
        </button>
      )}

      {/* AI Chat Bot placeholder removed to keep LandingPage chunk light */}
    </div>
  );
}
