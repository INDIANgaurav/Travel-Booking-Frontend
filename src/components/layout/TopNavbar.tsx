import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, Link, useLocation } from 'react-router-dom';
import { Plane, Building2, Briefcase, User, ChevronDown, ArrowLeft, Heart, Menu, X, CreditCard, MessageSquare, ChevronRight, Globe, Phone } from 'lucide-react';
import { useSelector, useDispatch } from 'react-redux';
import {  selectIsAuthenticated, selectCurrentUser, logout, logoutUserThunk } from '../../store/authSlice';
import LoginModal from '../auth/LoginModal';
import { useConfirm } from '../../context/ConfirmContext';
import { useAdminSocket } from '../../hooks/useAdminSocket';
import { Bell, Megaphone, Info, AlertTriangle, CheckCircle, XCircle } from 'lucide-react';
import { settingsApi } from '../../api/settingsApi';

interface TopNavbarProps {
  onMenuClick?: () => void;
  onProfileClick?: () => void;
  forceWhite?: boolean;
  portalMode?: boolean;
  festiveBanner?: any;
  onDismissFestiveBanner?: () => void;
}

const FESTIVE_THEME_GRADIENTS: Record<string, string> = {
  DIWALI_GOLD: 'from-[#420b05] via-[#7c2d03] to-[#b45309]',
  HOLI_COLORS: 'from-[#831843] via-[#581c87] to-[#1e40af]',
  NEW_YEAR_MIDNIGHT: 'from-[#030712] via-[#0f172a] to-[#312e81]',
  CHRISTMAS_RED: 'from-[#7f1d1d] via-[#881337] to-[#14532d]',
  EID_EMERALD: 'from-[#064e3b] via-[#047857] to-[#854d0e]',
  TRICOLOR_INDIA: 'from-[#9a3412] via-[#0f172a] to-[#15803d]',
  ROYAL_PURPLE: 'from-[#3b0764] via-[#581c87] to-[#701a75]',
  SUNSET_ORANGE: 'from-[#9a3412] via-[#be123c] to-[#831843]',
  CUSTOM: 'from-[#0f172a] to-[#1e293b]'
};

export default function TopNavbar({ forceWhite = false, portalMode = false, onProfileClick, onMenuClick, festiveBanner, onDismissFestiveBanner }: TopNavbarProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const dispatch = useDispatch();
  const isAuthenticated = useSelector(selectIsAuthenticated);
  const user = useSelector(selectCurrentUser);
  const confirm = useConfirm();

  const [isScrolled, setIsScrolled] = useState(false);
  const [isLoginModalOpen, setIsLoginModalOpen] = useState(false);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const { unreadCount } = useAdminSocket();
  const isAdmin = user?.roles?.includes('SUPER_ADMIN') || user?.roles?.includes('SUB_ADMIN');
  const isAgentOrSupplier = user?.roles?.includes('B2B_AGENT') || user?.roles?.includes('SUPPLIER_AGENT') || user?.roles?.includes('SUPPLIER_STAFF') || user?.roles?.includes('SELLER');

  const [announcements, setAnnouncements] = useState<any[]>([]);
  const [showAnnouncementsDropdown, setShowAnnouncementsDropdown] = useState(false);
  const [dismissedBanners, setDismissedBanners] = useState<string[]>(() => {
    try { return JSON.parse(sessionStorage.getItem('dismissedBanners') || '[]'); } catch { return []; }
  });
  const [seenAnnouncements, setSeenAnnouncements] = useState<string[]>(() => {
    try { return JSON.parse(sessionStorage.getItem('seenAnnouncements') || '[]'); } catch { return []; }
  });

  const urgentAnnouncements = announcements.filter(a => (a.type === 'ERROR' || a.type === 'WARNING') && !dismissedBanners.includes(a._id));
  const hasUrgentAnnouncements = urgentAnnouncements.length > 0;
  
  const handleDismissBanner = () => {
    const newDismissed = Array.from(new Set([...dismissedBanners, ...urgentAnnouncements.map(a => a._id)]));
    setDismissedBanners(newDismissed);
    sessionStorage.setItem('dismissedBanners', JSON.stringify(newDismissed));
  };
  
  const unseenCount = announcements.filter(a => !seenAnnouncements.includes(a._id)).length;
  
  const announcementsRef = useRef<HTMLDivElement>(null);
  
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isAuthenticated) {
      settingsApi.getActiveAnnouncements().then(res => {
        if (res.data) {
          // Filter announcements by target audience
          const filtered = res.data.filter((a: any) => 
            a.targetAudience === 'ALL' || 
            (a.targetAudience === 'B2B' && user?.roles?.includes('B2B_AGENT')) ||
            (a.targetAudience === 'B2C' && !isAgentOrSupplier && !isAdmin)
          );
          setAnnouncements(filtered);
        }
      }).catch(() => {});
    }
  }, [isAuthenticated, user]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsDropdownOpen(false);
      }
      if (announcementsRef.current && !announcementsRef.current.contains(event.target as Node)) {
        setShowAnnouncementsDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);
    };
    // Initialize immediately on mount in case of mid-page reloads
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const showMidnightBar = forceWhite || portalMode || isScrolled;
  const isDarkText = false;

  const navBgClass = showMidnightBar
    ? 'bg-gradient-to-r from-[#071228] to-[#0D214A] border-[#1E3A8A] h-[72px] flex items-center shadow-lg relative'
    : 'bg-transparent border-transparent py-4 relative';

  const handleLogout = async () => {
    const isConfirmed = await confirm({
      title: 'Logout',
      message: 'Are you sure you want to log out?',
      confirmText: 'Logout',
      isDestructive: true
    });
    
    if (isConfirmed) {
      try {
        sessionStorage.setItem('tc_just_logged_out', '1');
      } catch {}
      navigate('/', { replace: true });
      setTimeout(() => {
        dispatch(logoutUserThunk() as any);
      }, 0);
    }
  };

  return (
    <>
      <div className="fixed top-0 left-0 w-full z-50 transition-all duration-300 print:hidden flex flex-col">
        {/* Ticker / Banner for urgent announcements */}
        {hasUrgentAnnouncements && (
          <div className="w-full bg-red-600 text-white text-xs font-medium py-1.5 px-2 overflow-hidden relative flex items-center">
            <button 
              onClick={handleDismissBanner} 
              className="absolute right-2 z-10 p-1 bg-red-700/80 hover:bg-red-800 rounded text-white cursor-pointer shadow-sm backdrop-blur-sm transition-colors"
              title="Dismiss"
            >
              <X size={14} />
            </button>
            
            <div className="flex-1 overflow-hidden mr-8 relative flex">
              <div className="animate-[scrollText_25s_linear_infinite] flex whitespace-nowrap items-center hover:[animation-play-state:paused]">
                {/* First Set */}
                <div className="flex items-center gap-8 px-4">
                  {urgentAnnouncements.map((a, i) => (
                    <span key={`a1-${i}`} className="flex items-center gap-2">
                      <AlertTriangle size={14} />
                      {a.title}: {a.message}
                      {a.validUntil && ` (Valid till ${new Date(a.validUntil).toLocaleDateString()})`}
                    </span>
                  ))}
                </div>
                {/* Second Set (Duplicate for smooth loop) */}
                <div className="flex items-center gap-8 px-4">
                  {urgentAnnouncements.map((a, i) => (
                    <span key={`a2-${i}`} className="flex items-center gap-2">
                      <AlertTriangle size={14} />
                      {a.title}: {a.message}
                      {a.validUntil && ` (Valid till ${new Date(a.validUntil).toLocaleDateString()})`}
                    </span>
                  ))}
                </div>
              </div>
            </div>
            
            <style>{`
              @keyframes scrollText {
                0% { transform: translateX(0%); }
                100% { transform: translateX(-50%); }
              }
            `}</style>
          </div>
        )}
        
        {/* Festive Marquee Ticker — Positioned ABOVE the navbar moving right to left */}
        {festiveBanner && festiveBanner.showTopStrip && (
          <div 
            className={`w-full bg-gradient-to-r ${
              festiveBanner.bgTheme ? (FESTIVE_THEME_GRADIENTS[festiveBanner.bgTheme] || FESTIVE_THEME_GRADIENTS.DIWALI_GOLD) : FESTIVE_THEME_GRADIENTS.DIWALI_GOLD
            } text-white text-xs font-medium py-1.5 px-2 overflow-hidden relative flex items-center shadow-xs border-b border-white/10`}
          >
            {onDismissFestiveBanner && (
              <button
                onClick={(e) => { e.stopPropagation(); onDismissFestiveBanner(); }}
                className="absolute right-2 z-20 p-1 bg-black/30 hover:bg-black/50 rounded text-white/90 hover:text-white cursor-pointer shadow-xs backdrop-blur-xs transition-colors shrink-0"
                title="Dismiss"
              >
                <X size={13} />
              </button>
            )}

            <style>{`
              @keyframes festiveTickerScroll {
                0% { transform: translateX(0%); }
                100% { transform: translateX(-50%); }
              }
              .festive-ticker-animated {
                display: flex;
                white-space: nowrap;
                align-items: center;
                width: max-content;
                animation: festiveTickerScroll 28s linear infinite;
              }
              .festive-ticker-animated:hover {
                animation-play-state: paused;
              }
            `}</style>

            <div 
              className="flex-1 overflow-hidden mr-7 relative flex cursor-pointer select-none"
              onClick={() => {
                if (festiveBanner.ctaLink && festiveBanner.ctaLink !== '/' && festiveBanner.ctaLink !== '#search') {
                  navigate(festiveBanner.ctaLink);
                } else {
                  window.scrollTo({ top: 120, behavior: 'smooth' });
                }
              }}
            >
              <div className="festive-ticker-animated">
                {/* First Set */}
                <div className="flex items-center gap-8 sm:gap-12 px-4 shrink-0">
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold tracking-wider uppercase bg-white/20 border border-white/25">
                      {festiveBanner.badgeText || 'Special'}
                    </span>
                    <span className="font-semibold text-xs drop-shadow-xs">
                      {festiveBanner.title}
                    </span>
                    {festiveBanner.subtitle && (
                      <span className="hidden sm:inline text-white/85 text-xs">
                        — {festiveBanner.subtitle}
                      </span>
                    )}
                    {festiveBanner.bannerType === 'PROMOTIONAL' && festiveBanner.promoCode && (
                      <span className="font-mono font-bold text-[10px] bg-white text-slate-900 px-1.5 py-0.5 rounded shadow-xs ml-1">
                        USE CODE: {festiveBanner.promoCode}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold tracking-wider uppercase bg-white/20 border border-white/25">
                      {festiveBanner.badgeText || 'Special'}
                    </span>
                    <span className="font-semibold text-xs drop-shadow-xs">
                      {festiveBanner.title}
                    </span>
                    {festiveBanner.bannerType === 'PROMOTIONAL' && festiveBanner.discountText && (
                      <span className="text-amber-200 font-bold text-xs">
                        ({festiveBanner.discountText})
                      </span>
                    )}
                  </div>
                </div>

                {/* Second Set (Duplicate for smooth infinite marquee loop) */}
                <div className="flex items-center gap-8 sm:gap-12 px-4 shrink-0">
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold tracking-wider uppercase bg-white/20 border border-white/25">
                      {festiveBanner.badgeText || 'Special'}
                    </span>
                    <span className="font-semibold text-xs drop-shadow-xs">
                      {festiveBanner.title}
                    </span>
                    {festiveBanner.subtitle && (
                      <span className="hidden sm:inline text-white/85 text-xs">
                        — {festiveBanner.subtitle}
                      </span>
                    )}
                    {festiveBanner.bannerType === 'PROMOTIONAL' && festiveBanner.promoCode && (
                      <span className="font-mono font-bold text-[10px] bg-white text-slate-900 px-1.5 py-0.5 rounded shadow-xs ml-1">
                        USE CODE: {festiveBanner.promoCode}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold tracking-wider uppercase bg-white/20 border border-white/25">
                      {festiveBanner.badgeText || 'Special'}
                    </span>
                    <span className="font-semibold text-xs drop-shadow-xs">
                      {festiveBanner.title}
                    </span>
                    {festiveBanner.bannerType === 'PROMOTIONAL' && festiveBanner.discountText && (
                      <span className="text-amber-200 font-bold text-xs">
                        ({festiveBanner.discountText})
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
        
        <nav 
          className={`w-full transition-[background-color,box-shadow,border-color,padding,backdrop-filter] duration-500 ease-out border-b ${navBgClass}`}
        >
        {showMidnightBar && (
          <div className="pointer-events-none absolute inset-0 overflow-hidden">
            <svg
              className="w-full h-full opacity-[0.18]"
              viewBox="0 0 1440 72"
              fill="none"
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              <path d="M420 68 C 680 12, 980 12, 1260 64" stroke="#3B82F6" strokeWidth="1" strokeDasharray="4 5" />
              <ellipse cx="820" cy="36" rx="260" ry="44" stroke="#60A5FA" strokeWidth="0.8" />
            </svg>
          </div>
        )}
        <div className={`${portalMode ? 'w-full' : 'max-w-[1200px] mx-auto'} px-6 flex justify-between items-center relative z-10 w-full`}>
          
          {/* Back Button & Logo */}
          <div className="flex items-center gap-2 md:gap-3">
            {onMenuClick && (
              <button 
                onClick={onMenuClick}
                className="md:hidden w-9 h-9 -ml-2 mr-1 rounded-full bg-white/10 hover:bg-white/20 border border-white/10 text-white flex items-center justify-center transition"
              >
                <Menu size={20} />
              </button>
            )}
            {location.pathname !== '/' && !location.pathname.startsWith('/page/') && !onMenuClick && (
              <button 
                onClick={() => navigate(-1)} 
                className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 border border-white/10 text-white flex items-center justify-center transition cursor-pointer"
                title="Go back"
              >
                <ArrowLeft size={17} />
              </button>
            )}
            <div className="flex items-center gap-1.5 sm:gap-2 cursor-pointer min-w-0" onClick={() => navigate('/')}>
              <>
                <img
                  id="navbar-plane-icon"
                  src="/trippechalo-logo-icon.png"
                  alt="TrippeChalo"
                  className="w-7 h-7 sm:w-8 sm:h-8 object-contain shrink-0"
                />
                <span className="text-base sm:text-lg md:text-xl font-extrabold tracking-tight whitespace-nowrap text-white flex items-center">
                  Trippe<span className="text-[#38BDF8]">Chalo</span>
                  <span className="ml-1.5 bg-[#F97316] text-white text-[9px] font-black px-1.5 py-0.5 rounded tracking-wide uppercase">
                    INDIA
                  </span>
                </span>
              </>
            </div>
          </div>
        <div className="flex items-center gap-1 sm:gap-2 lg:gap-4 shrink-0">
            {user?.role === 'B2B_AGENT' ? (
              <>
                <Link to="/agent/requests" className={`hidden md:flex items-center gap-1.5 cursor-pointer hover:opacity-80 transition px-2 py-1 rounded-md ${isDarkText ? 'text-gray-700 hover:bg-gray-100' : 'text-white hover:bg-white/10'}`}>
                  <Briefcase size={16} className="text-orange-500" />
                  <span className="text-xs font-semibold">Pending Requests</span>
                </Link>
                <Link to="/dashboard/bookings" className={`hidden md:flex items-center gap-1.5 cursor-pointer hover:opacity-80 transition px-2 py-1 rounded-md ${isDarkText ? 'text-gray-700 hover:bg-gray-100' : 'text-white hover:bg-white/10'}`}>
                  <Briefcase size={16} />
                  <span className="text-xs font-semibold">My Trips</span>
                </Link>
                <Link to="/agent/wallet" className={`hidden md:flex items-center gap-1.5 cursor-pointer hover:opacity-80 transition px-2.5 py-1 rounded-md ${isDarkText ? 'bg-orange-50 border border-orange-200 text-gray-700' : 'bg-white/10 text-white'}`}>
                  <span className="text-xs font-semibold">Agent Wallet</span>
                </Link>
              </>
            ) : user?.role === 'B2B_AGENT' || user?.role === 'SUPPLIER_AGENT' ? (
              <>
                <Link to="/b2b/home" className={`hidden md:flex items-center gap-1.5 cursor-pointer hover:opacity-80 transition px-2 py-1 rounded-md ${isDarkText ? 'text-gray-700 hover:bg-gray-100' : 'text-white hover:bg-white/10'}`}>
                  <Briefcase size={16} />
                  <span className="text-xs font-semibold">B2B Dashboard</span>
                </Link>
              </>
            ) : !isAdmin ? (
              <>
                {/* My Trips */}
                {isAuthenticated ? (
                  <Link to="/dashboard/bookings" className="hidden lg:flex items-center gap-1.5 cursor-pointer transition px-2.5 py-1 rounded-md text-slate-200 hover:text-white hover:bg-white/10">
                    <Briefcase size={16} className="text-[#60A5FA]" />
                    <span className="text-xs font-semibold">My Trips</span>
                  </Link>
                ) : (
                  <button onClick={() => setIsLoginModalOpen(true)} className="hidden lg:flex items-center gap-1.5 cursor-pointer transition px-2.5 py-1 rounded-md text-slate-200 hover:text-white hover:bg-white/10">
                    <Briefcase size={16} className="text-[#60A5FA]" />
                    <span className="text-xs font-semibold">My Trips</span>
                  </button>
                )}

                {/* Wishlist */}
                {isAuthenticated ? (
                  <Link to="/dashboard/wishlist" className="hidden lg:flex items-center gap-1.5 cursor-pointer transition px-2.5 py-1 rounded-md text-slate-200 hover:text-white hover:bg-white/10">
                    <Heart size={16} className="text-[#60A5FA]" />
                    <span className="text-xs font-semibold">Wishlist</span>
                  </Link>
                ) : (
                  <button onClick={() => setIsLoginModalOpen(true)} className="hidden lg:flex items-center gap-1.5 cursor-pointer transition px-2.5 py-1 rounded-md text-slate-200 hover:text-white hover:bg-white/10">
                    <Heart size={16} className="text-[#60A5FA]" />
                    <span className="text-xs font-semibold">Wishlist</span>
                  </button>
                )}

                {/* Agent Sign Up & Supplier Login Quick Links */}
                {!isAuthenticated && (
                  <div className="hidden lg:flex items-center gap-1.5 pl-2 border-l border-gray-300/40">
                    <Link 
                      to="/b2b/login" 
                      className={`text-xs font-semibold px-2.5 py-1 rounded-md transition ${isDarkText ? 'bg-amber-100 text-amber-800 hover:bg-amber-200' : 'bg-amber-400/90 text-gray-900 hover:bg-amber-300'}`}
                    >
                      B2B Portal
                    </Link>
                    <Link 
                      to="/supplier/login" 
                      className={`text-xs font-semibold px-2.5 py-1 rounded-md transition border ${isDarkText ? 'border-emerald-600 text-emerald-700 hover:bg-emerald-50' : 'border-emerald-400/80 text-emerald-300 hover:bg-emerald-950/50'}`}
                    >
                      Supplier Login
                    </Link>
                  </div>
                )}
              </>
            ) : null}

            {/* Alerts Group */}
            <div className="flex items-center gap-1">
              {/* Admin Notifications */}
              {(user?.roles?.includes('SUPER_ADMIN') || user?.roles?.includes('SUB_ADMIN')) && (
                <button 
                  onClick={() => navigate('/admin/notifications')}
                  aria-label="Admin notifications"
                  className={`relative p-1.5 sm:p-2 rounded-full transition-colors ${isDarkText ? 'hover:bg-gray-100 text-gray-700' : 'hover:bg-white/10 text-white'}`}
                >
                  <Bell className={`w-4 h-4 sm:w-5 sm:h-5 ${unreadCount > 0 ? 'animate-pulse text-amber-400' : ''}`} />
                  {unreadCount > 0 && (
                    <span className="absolute top-0 right-0 transform translate-x-1/4 -translate-y-1/4 flex items-center justify-center">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                      <span className="relative bg-red-500 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full border-2 border-white min-w-[20px] text-center">
                        {unreadCount > 99 ? '99+' : unreadCount}
                      </span>
                    </span>
                  )}
                </button>
              )}

              {/* Agent Announcements (B2B / Supplier / Admin only — hidden for B2C customers) */}
              {isAuthenticated && (
                isAdmin ||
                user?.role === 'B2B_AGENT' ||
                user?.role === 'SUPPLIER_AGENT' ||
                user?.roles?.includes('B2B_AGENT') ||
                user?.roles?.includes('SUPPLIER_AGENT')
              ) && (
                <div className="relative" ref={announcementsRef}>
                  <button 
                    onClick={() => {
                      setShowAnnouncementsDropdown(!showAnnouncementsDropdown);
                      if (!showAnnouncementsDropdown) {
                        const newSeen = Array.from(new Set([...seenAnnouncements, ...announcements.map(a => a._id)]));
                        setSeenAnnouncements(newSeen);
                        sessionStorage.setItem('seenAnnouncements', JSON.stringify(newSeen));
                      }
                    }}
                    className={`relative p-1.5 sm:p-2 rounded-full transition-colors ${isDarkText ? 'hover:bg-gray-100 text-gray-700' : 'hover:bg-white/10 text-white'}`}
                  >
                  <Megaphone className="w-4 h-4 sm:w-5 sm:h-5" />
                  {unseenCount > 0 && (
                    <span className="absolute top-0 right-0 transform translate-x-1/4 -translate-y-1/4 bg-blue-600 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full border-2 border-white min-w-[20px] text-center">
                      {unseenCount}
                    </span>
                  )}
                </button>

                {/* Announcements Dropdown */}
                {showAnnouncementsDropdown && (
                  <div className="absolute right-0 top-full mt-2 w-80 max-w-[calc(100vw-24px)] bg-white rounded-xl shadow-xl border border-gray-100 overflow-hidden z-50">
                    <div className="bg-slate-50 border-b border-gray-100 px-4 py-3 flex justify-between items-center">
                      <h3 className="font-bold text-slate-800 flex items-center gap-2">
                        <Megaphone size={16} className="text-blue-600" />
                        Announcements
                      </h3>
                      <span className="text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full font-bold">{announcements.length} New</span>
                    </div>
                    <div className="max-h-96 overflow-y-auto">
                      {announcements.length === 0 ? (
                        <div className="p-6 text-center text-gray-500 text-sm">No new announcements</div>
                      ) : (
                        announcements.map((a, i) => (
                          <div key={i} className="p-4 border-b border-gray-50 hover:bg-slate-50 transition-colors">
                            <div className="flex gap-3">
                              <div className="mt-0.5 flex-shrink-0">
                                {a.type === 'INFO' && <Info size={16} className="text-blue-500" />}
                                {a.type === 'WARNING' && <AlertTriangle size={16} className="text-amber-500" />}
                                {a.type === 'SUCCESS' && <CheckCircle size={16} className="text-green-500" />}
                                {a.type === 'ERROR' && <XCircle size={16} className="text-red-500" />}
                              </div>
                              <div>
                                <h4 className="text-sm font-bold text-slate-800">{a.title}</h4>
                                <p className="text-xs text-slate-600 mt-1 leading-relaxed">{a.message}</p>
                                <span className="text-[10px] text-slate-400 mt-2 block">{new Date(a.createdAt).toLocaleDateString()}</span>
                              </div>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}
            </div>

            {/* Login / User Button */}
            <div className="ml-0.5 sm:ml-2 md:ml-4 flex items-center gap-2 sm:gap-4 relative shrink-0">
              {isAuthenticated ? (
                <div className="group relative py-2" ref={dropdownRef}>
                  <button 
                    onClick={(e) => { e.stopPropagation(); setIsDropdownOpen(!isDropdownOpen); }}
                    className="flex items-center gap-2 p-1 md:pl-1.5 md:pr-3 md:py-1 rounded-[24px] font-semibold text-xs transition bg-white/[0.08] hover:bg-white/[0.14] border border-white/15 text-white cursor-pointer"
                  >
                    <div className="w-7 h-7 sm:w-8 sm:h-8 md:w-6 md:h-6 rounded-full bg-blue-600 text-white flex items-center justify-center overflow-hidden flex-shrink-0 shadow-sm">
                      {user?.avatar ? (
                        <img 
                          src={user.avatar} 
                          alt="Profile" 
                          className="w-full h-full object-cover"
                          onError={(e) => {
                            e.currentTarget.onerror = null;
                            e.currentTarget.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(user?.name || 'User')}&background=0D8ABC&color=fff`;
                          }}
                        />
                      ) : (
                        <span className="text-sm md:text-xs font-black">{user?.name?.charAt(0)?.toUpperCase() || <User size={14} />}</span>
                      )}
                    </div>
                    <span className="hidden md:flex items-center gap-1">
                        {user?.displayOnProfileIcon === 'Company Name' && user?.companyName
                          ? user?.companyName
                          : user?.displayOnProfileIcon === 'Show Both' && user?.companyName
                            ? `${user?.companyName} (${user?.name || 'User'})`
                            : (user?.name || 'User')
                        }
                      <ChevronDown size={14} />
                    </span>
                  </button>
                  
                  {/* Dropdown Menu */}
                  <div className={`absolute right-0 top-full pt-1 w-56 z-50 ${isDropdownOpen ? 'block' : 'hidden md:group-hover:block'}`}>
                    <div className="bg-white rounded-xl shadow-[0_10px_40px_rgba(0,0,0,0.15)] py-2 border border-gray-100 animate-[fadeInUp_0.2s_ease-out]">
                        
                        {/* Mobile User Info */}
                        <div className="px-4 py-4 border-b border-gray-100 bg-slate-50 mb-2 rounded-t-xl">
                          <p className="text-[10px] text-gray-500 font-bold uppercase tracking-widest">Logged In As</p>
                          <p className="text-base font-black text-slate-900 truncate mt-1">
                            {user?.displayOnProfileIcon === 'Company Name' && user?.companyName
                              ? user?.companyName
                              : user?.displayOnProfileIcon === 'Show Both' && user?.companyName
                                ? `${user?.companyName} (${user?.name})`
                                : user?.name || 'User'
                            }
                          </p>
                          <p className="text-[11px] text-gray-500 truncate">{user?.email}</p>
                        </div>

                        {/* Items hidden on large screens but visible in dropdown */}
                        <div className="lg:hidden border-b border-gray-100 mb-2">
                          {!isAdmin && (
                            <>
                              <div onClick={() => { navigate('/dashboard/bookings'); setIsDropdownOpen(false); }} className="px-4 py-3 hover:bg-blue-50 flex items-center gap-3 cursor-pointer text-slate-700 font-medium text-sm transition-colors">
                                <Briefcase size={16} /> My Trips
                              </div>
                              <div onClick={() => { navigate('/dashboard/wishlist'); setIsDropdownOpen(false); }} className="px-4 py-3 hover:bg-blue-50 flex items-center gap-3 cursor-pointer text-slate-700 font-medium text-sm transition-colors">
                                <Heart size={16} className="text-[#ff4f4f] fill-[#ff4f4f]" /> Wishlist
                              </div>
                            </>
                          )}
                        </div>
                      {(user?.roles?.includes('USER') || user?.role === 'USER' || (!user?.roles?.includes('B2B_AGENT') && !user?.roles?.includes('SUPER_ADMIN') && !user?.roles?.includes('SUPPLIER_AGENT') && user?.role !== 'B2B_AGENT' && user?.role !== 'SUPER_ADMIN' && user?.role !== 'SUPPLIER_AGENT' && user?.role !== 'SUB_ADMIN')) && (
                        <>
                          <div onClick={() => { navigate('/dashboard/profile'); setIsDropdownOpen(false); }} className="px-4 py-3 hover:bg-blue-50 flex items-center gap-3 cursor-pointer text-slate-700 font-medium text-sm transition-colors">
                            <User size={16} /> My Profile
                          </div>
                          <div onClick={() => { navigate('/dashboard/wallet'); setIsDropdownOpen(false); }} className="px-4 py-3 hover:bg-blue-50 flex items-center gap-3 cursor-pointer text-slate-700 font-medium text-sm transition-colors">
                            <CreditCard size={16} /> My Wallet
                          </div>
                          <div onClick={() => { navigate('/dashboard/helpdesk'); setIsDropdownOpen(false); }} className="px-4 py-3 hover:bg-blue-50 flex items-center gap-3 cursor-pointer text-slate-700 font-medium text-sm transition-colors">
                            <MessageSquare size={16} /> Support Tickets
                          </div>
                        </>
                      )}
                      {(user?.roles?.includes('B2B_AGENT') || user?.roles?.includes('SELLER') || user?.roles?.includes('SUPPLIER_AGENT') || user?.role === 'B2B_AGENT' || user?.role === 'SELLER' || user?.role === 'SUPPLIER_AGENT') && (
                        <div onClick={() => { navigate('/b2b/home'); setIsDropdownOpen(false); }} className="px-4 py-3 hover:bg-blue-50 flex items-center gap-3 cursor-pointer text-slate-700 font-medium text-sm transition-colors">
                          <Briefcase size={16} /> B2B Dashboard
                        </div>
                      )}
                      {(user?.roles?.includes('SUPER_ADMIN') || user?.roles?.includes('SUB_ADMIN') || user?.role === 'SUPER_ADMIN' || user?.role === 'SUB_ADMIN') && (
                        <>
                          <div onClick={() => { navigate('/admin/profile'); setIsDropdownOpen(false); }} className="px-4 py-3 hover:bg-blue-50 flex items-center gap-3 cursor-pointer text-slate-700 font-medium text-sm transition-colors">
                            <User size={16} /> My Profile
                          </div>
                          <div onClick={() => { navigate('/admin/dashboard'); setIsDropdownOpen(false); }} className="px-4 py-3 hover:bg-blue-50 flex items-center gap-3 cursor-pointer text-slate-700 font-medium text-sm transition-colors">
                            <Briefcase size={16} /> My Dashboard
                          </div>
                          <div onClick={() => { navigate('/admin/profile?tab=security'); setIsDropdownOpen(false); }} className="px-4 py-3 hover:bg-blue-50 flex items-center gap-3 cursor-pointer text-slate-700 font-medium text-sm transition-colors">
                            <Building2 size={16} /> Change Password
                          </div>
                        </>
                      )}
                      {(user?.roles?.includes('SUPPLIER_AGENT') || user?.roles?.includes('SUPPLIER_STAFF') || user?.roles?.includes('SUPPLIER_PORTAL_ONLY') || user?.role === 'SUPPLIER_AGENT' || user?.role === 'SUPPLIER_STAFF' || user?.role === 'SUPPLIER_PORTAL_ONLY') && (
                        <div onClick={() => { navigate('/supplier-portal/dashboard'); setIsDropdownOpen(false); }} className="px-4 py-3 hover:bg-blue-50 flex items-center gap-3 cursor-pointer text-slate-700 font-medium text-sm transition-colors">
                          <Briefcase size={16} /> Supplier Portal
                        </div>
                      )}
                      <button onClick={handleLogout} className="w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-red-50 border-t border-gray-100">Logout</button>
                    </div>
                  </div>
                </div>
              ) : (
                <button 
                  onClick={() => setIsLoginModalOpen(true)}
                  className="flex items-center gap-1.5 px-3 py-1.5 sm:px-4 sm:py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs shadow-sm hover:shadow transition group"
                >
                  <User size={15} className="text-white hidden sm:block" />
                  <span className="hidden sm:inline">Login or Create Account</span>
                  <span className="sm:hidden">Login</span>
                  <ChevronDown size={13} className="group-hover:translate-y-0.5 transition-transform hidden sm:block" />
                </button>
              )}
            </div>
            
            {!portalMode && !isAuthenticated && (
              <button 
                className={`md:hidden ml-2 p-2 rounded-full transition ${isDarkText ? "text-[#0c1a40] hover:bg-gray-100" : "text-white hover:bg-white/10"}`}
                onClick={() => setIsMobileMenuOpen(true)}
              >
                <Menu size={24} />
              </button>
            )}

          </div>
        </div>
        </nav>
      </div>

      {/* Mobile Sidebar Drawer */}
      <div 
        className={`fixed inset-0 z-[70] md:hidden transition-opacity duration-300 ${isMobileMenuOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'}`}
      >
        {/* Overlay */}
        <div 
          className="absolute inset-0 bg-black/70 backdrop-blur-sm"
          onClick={() => setIsMobileMenuOpen(false)}
        />
        
        {/* Drawer Panel */}
        <div 
          className={`absolute top-0 left-0 w-[86%] max-w-[330px] h-full bg-[#081433] text-white shadow-2xl border-r border-white/10 transition-transform duration-300 ease-in-out flex flex-col ${isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full'}`}
        >
          {/* Branded Midnight Header */}
          <div className="bg-[#0b1031] p-4 border-b border-white/10 space-y-4">
            <div className="flex items-center justify-between">
              <Link
                to="/"
                onClick={() => setIsMobileMenuOpen(false)}
                className="flex items-center gap-2 min-w-0"
              >
                <img
                  src="/trippechalo-logo-icon.png"
                  alt="TrippeChalo"
                  className="w-7 h-7 object-contain shrink-0"
                />
                <span className="text-lg font-black tracking-tight whitespace-nowrap text-white">
                  Trippe<span className="text-blue-400">Chalo</span>{' '}
                  <span className="text-orange-400 font-extrabold">India</span>
                </span>
              </Link>
              <button 
                onClick={() => setIsMobileMenuOpen(false)}
                aria-label="Close menu"
                className="p-2 bg-white/10 rounded-full hover:bg-white/20 text-slate-200 transition"
              >
                <X size={18} />
              </button>
            </div>

            {!isAuthenticated ? (
              <div
                onClick={() => { setIsMobileMenuOpen(false); setIsLoginModalOpen(true); }}
                className="bg-gradient-to-r from-blue-600/30 via-blue-500/20 to-orange-500/20 p-3.5 rounded-2xl cursor-pointer border border-blue-400/30 hover:border-blue-400/50 transition-all"
              >
                <h3 className="text-white font-extrabold text-base flex justify-between items-center">
                  <span>Login / Sign-up now</span>
                  <span className="w-7 h-7 rounded-full bg-blue-500 text-white flex items-center justify-center">
                    <ChevronRight size={16} />
                  </span>
                </h3>
                <p className="text-blue-200/80 text-xs mt-1">Unlock exclusive fares, offers &amp; instant bookings</p>
              </div>
            ) : (
              <div className="flex items-center gap-3 bg-white/[0.06] border border-white/10 p-3 rounded-2xl">
                <div className="w-11 h-11 rounded-full bg-gradient-to-br from-blue-500 to-blue-700 text-white flex items-center justify-center font-black text-lg shadow-sm shrink-0">
                  {user?.name?.charAt(0)?.toUpperCase() || <User size={22} />}
                </div>
                <div className="min-w-0">
                  <h3 className="font-bold text-white text-sm truncate">{user?.name}</h3>
                  <p className="text-xs text-slate-300 truncate">{user?.email}</p>
                </div>
              </div>
            )}
          </div>

          {/* Scrollable Links */}
          <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-3">
            <div className="text-[10px] font-extrabold text-blue-300/70 px-1 uppercase tracking-[0.16em]">
              Explore &amp; Trips
            </div>

            <Link
              to="/"
              onClick={() => setIsMobileMenuOpen(false)}
              className="flex items-center justify-between p-3.5 bg-white/[0.04] hover:bg-white/[0.08] rounded-2xl border border-white/10 transition"
            >
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-blue-500/15 border border-blue-400/25 flex items-center justify-center">
                  <Plane size={18} className="text-blue-400" />
                </div>
                <div>
                  <div className="font-bold text-white text-sm">Book Flights</div>
                  <div className="text-[11px] text-slate-400">Domestic &amp; international fares</div>
                </div>
              </div>
              <ChevronRight size={16} className="text-slate-400" />
            </Link>

            {isAuthenticated && (
              <Link
                to="/dashboard/bookings"
                onClick={() => setIsMobileMenuOpen(false)}
                className="flex items-center justify-between p-3.5 bg-white/[0.04] hover:bg-white/[0.08] rounded-2xl border border-white/10 transition"
              >
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-sky-500/15 border border-sky-400/25 flex items-center justify-center">
                    <Briefcase size={18} className="text-sky-400" />
                  </div>
                  <div>
                    <div className="font-bold text-white text-sm">View / Manage Trips</div>
                    <div className="text-[11px] text-slate-400">Check PNR &amp; e-tickets</div>
                  </div>
                </div>
                <ChevronRight size={16} className="text-slate-400" />
              </Link>
            )}

            <Link
              to="/dashboard/wishlist"
              onClick={() => setIsMobileMenuOpen(false)}
              className="flex items-center justify-between p-3.5 bg-white/[0.04] hover:bg-white/[0.08] rounded-2xl border border-white/10 transition"
            >
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-orange-500/15 border border-orange-400/25 flex items-center justify-center">
                  <Heart size={18} className="text-orange-400" />
                </div>
                <div>
                  <div className="font-bold text-white text-sm">Wishlist / Offers</div>
                  <div className="text-[11px] text-slate-400">Saved deals &amp; promo codes</div>
                </div>
              </div>
              <ChevronRight size={16} className="text-slate-400" />
            </Link>

            <div className="grid grid-cols-2 gap-2.5">
              <div className="flex items-center gap-2.5 p-3 bg-white/[0.04] rounded-xl border border-white/10">
                <Globe size={16} className="text-blue-400 shrink-0" />
                <div className="min-w-0">
                  <div className="text-[10px] text-slate-400 uppercase font-bold">Country</div>
                  <div className="text-xs font-bold text-white truncate">India</div>
                </div>
              </div>
              <div className="flex items-center gap-2.5 p-3 bg-white/[0.04] rounded-xl border border-white/10">
                <CreditCard size={16} className="text-orange-400 shrink-0" />
                <div className="min-w-0">
                  <div className="text-[10px] text-slate-400 uppercase font-bold">Currency</div>
                  <div className="text-xs font-bold text-white truncate">INR (₹)</div>
                </div>
              </div>
            </div>

            {!isAuthenticated && (
              <div className="mt-2 space-y-2.5">
                <div className="text-[10px] font-extrabold text-blue-300/70 px-1 uppercase tracking-[0.16em]">
                  Business Portals
                </div>
                <Link
                  to="/b2b/login"
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="flex items-center justify-between p-3.5 bg-white/[0.04] hover:bg-white/[0.08] rounded-2xl border border-white/10 transition"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-amber-500/15 border border-amber-400/25 flex items-center justify-center">
                      <Briefcase size={18} className="text-amber-400" />
                    </div>
                    <div>
                      <div className="font-bold text-white text-sm">B2B Agent Portal</div>
                      <div className="text-[11px] text-slate-400">Agency fares &amp; instant PNR</div>
                    </div>
                  </div>
                  <ChevronRight size={16} className="text-blue-400" />
                </Link>
                <Link
                  to="/supplier/login"
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="flex items-center justify-between p-3.5 bg-white/[0.04] hover:bg-white/[0.08] rounded-2xl border border-white/10 transition"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-blue-500/15 border border-blue-400/25 flex items-center justify-center">
                      <Building2 size={18} className="text-blue-400" />
                    </div>
                    <div>
                      <div className="font-bold text-white text-sm">Supplier Login</div>
                      <div className="text-[11px] text-slate-400">Inventory &amp; payouts hub</div>
                    </div>
                  </div>
                  <ChevronRight size={16} className="text-blue-400" />
                </Link>
              </div>
            )}
            
            {isAuthenticated && (
              <button 
                onClick={() => { handleLogout(); setIsMobileMenuOpen(false); }}
                className="mt-4 flex items-center justify-center p-3.5 bg-red-500/15 text-red-300 rounded-2xl border border-red-400/30 font-bold text-sm transition hover:bg-red-500/25"
              >
                Logout
              </button>
            )}
          </div>

          {/* Support Footer */}
          <div className="p-4 border-t border-white/10 bg-[#0b1031]/90 flex items-center justify-between">
            <a
              href="tel:+919555934205"
              className="flex items-center gap-2 text-xs font-bold text-slate-200 hover:text-white transition"
            >
              <Phone size={14} className="text-orange-400" />
              <span>24/7 Support: +91 9555934205</span>
            </a>
            <span className="text-[10px] font-bold text-slate-500 uppercase">v2.6</span>
          </div>
        </div>
      </div>

      <LoginModal isOpen={isLoginModalOpen} onClose={() => setIsLoginModalOpen(false)} />
    </>
  );
}






