import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, Link, useLocation } from 'react-router-dom';
import { Plane, Building2, Briefcase, User, ChevronDown, ArrowLeft, Heart, Menu, X, CreditCard, MessageSquare, ChevronRight, Globe } from 'lucide-react';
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
      setIsScrolled(window.scrollY > 10);
    };
    // Initialize immediately on mount in case of mid-page reloads
    handleScroll();
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const isNavWhite = forceWhite || (!portalMode && isScrolled);
  const isDarkText = portalMode ? false : isNavWhite;
  
  const navBgClass = portalMode 
    ? 'bg-[#1e3a8a] border-[#1e3a8a] py-3 shadow-md' 
    : (isNavWhite ? 'bg-white shadow-md border-gray-200 py-3' : 'bg-transparent border-transparent py-4');

  const handleLogout = async () => {
    const isConfirmed = await confirm({
      title: 'Logout',
      message: 'Are you sure you want to log out?',
      confirmText: 'Logout',
      isDestructive: true
    });
    
    if (isConfirmed) {
      navigate('/');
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
          className={`w-full transition-all duration-300 border-b ${navBgClass}`}
        >
        <div className={`${portalMode ? 'w-full' : 'max-w-[1200px] mx-auto'} px-6 flex justify-between items-center`}>
          
          {/* Back Button & Logo */}
          <div className="flex items-center gap-1 md:gap-4">
            {onMenuClick && (
              <button 
                onClick={onMenuClick}
                className={`md:hidden p-2 -ml-2 mr-1 rounded-full transition ${isDarkText ? 'hover:bg-gray-100 text-gray-700' : 'hover:bg-white/10 text-white'}`}
              >
                <Menu size={24} />
              </button>
            )}
            {location.pathname !== '/' && !location.pathname.startsWith('/page/') && !onMenuClick && (
              <button 
                onClick={() => navigate(-1)} 
                className={`p-2 rounded-full transition ${isDarkText ? 'hover:bg-gray-100 text-gray-700' : 'hover:bg-white/10 text-white'}`}
              >
                <ArrowLeft size={20} />
              </button>
            )}
            <div className="flex items-center gap-2 cursor-pointer" onClick={() => navigate('/')}>
              <>
                <Plane id="navbar-plane-icon" size={26} className={isNavWhite ? 'text-blue-600' : 'text-blue-400'} />
                <span className={`text-2xl font-black tracking-tight ${isDarkText ? 'text-gray-900' : 'text-white'}`}>
                  Trippe<span className={isNavWhite ? 'text-blue-600' : 'text-blue-400'}>Chalo</span> <span className={isNavWhite ? 'text-orange-500 font-extrabold' : 'text-orange-400 font-extrabold'}>India</span>
                </span>
              </>
            </div>
          </div>
        <div className="flex items-center gap-2 lg:gap-4">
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
                {/* List Your Property */}
                <Link to="/partner/connect" className={`hidden lg:flex items-center gap-1.5 cursor-pointer transition px-2.5 py-1 rounded-md ${isDarkText ? 'text-gray-700 hover:bg-gray-100' : 'text-white hover:bg-white/10'}`}>
                  <Building2 size={16} className="text-orange-500" />
                  <span className="text-xs font-semibold">List Your Property</span>
                </Link>

                {/* My Trips */}
                {isAuthenticated ? (
                  <Link to="/dashboard/bookings" className={`hidden lg:flex items-center gap-1.5 cursor-pointer transition px-2.5 py-1 rounded-md ${isDarkText ? 'text-gray-700 hover:bg-gray-100' : 'text-white hover:bg-white/10'}`}>
                    <Briefcase size={16} />
                    <span className="text-xs font-semibold">My Trips</span>
                  </Link>
                ) : (
                  <button onClick={() => setIsLoginModalOpen(true)} className={`hidden lg:flex items-center gap-1.5 cursor-pointer transition px-2.5 py-1 rounded-md ${isDarkText ? 'text-gray-700 hover:bg-gray-100' : 'text-white hover:bg-white/10'}`}>
                    <Briefcase size={16} />
                    <span className="text-xs font-semibold">My Trips</span>
                  </button>
                )}

                {/* Wishlist */}
                {isAuthenticated ? (
                  <Link to="/dashboard/wishlist" className={`hidden lg:flex items-center gap-1.5 cursor-pointer transition px-2.5 py-1 rounded-md ${isDarkText ? 'text-gray-700 hover:bg-gray-100' : 'text-white hover:bg-white/10'}`}>
                    <Heart size={16} className="text-[#ff4f4f] fill-[#ff4f4f]" />
                    <span className="text-xs font-semibold">Wishlist</span>
                  </Link>
                ) : (
                  <button onClick={() => setIsLoginModalOpen(true)} className={`hidden lg:flex items-center gap-1.5 cursor-pointer transition px-2.5 py-1 rounded-md ${isDarkText ? 'text-gray-700 hover:bg-gray-100' : 'text-white hover:bg-white/10'}`}>
                    <Heart size={16} className="text-[#ff4f4f] fill-[#ff4f4f]" />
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
                  className={`relative p-2 rounded-full transition-colors ${isDarkText ? 'hover:bg-gray-100 text-gray-700' : 'hover:bg-white/10 text-white'}`}
                >
                  <Bell size={20} className={unreadCount > 0 ? 'animate-pulse text-amber-400' : ''} />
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

              {/* Agent Announcements */}
              {isAuthenticated && (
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
                    className={`relative p-2 rounded-full transition-colors ${isDarkText ? 'hover:bg-gray-100 text-gray-700' : 'hover:bg-white/10 text-white'}`}
                  >
                  <Megaphone size={20} />
                  {unseenCount > 0 && (
                    <span className="absolute top-0 right-0 transform translate-x-1/4 -translate-y-1/4 bg-blue-600 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full border-2 border-white min-w-[20px] text-center">
                      {unseenCount}
                    </span>
                  )}
                </button>

                {/* Announcements Dropdown */}
                {showAnnouncementsDropdown && (
                  <div className="absolute right-0 top-full mt-2 w-80 bg-white rounded-xl shadow-xl border border-gray-100 overflow-hidden z-50">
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
            <div className="ml-2 md:ml-4 flex items-center gap-4 relative">
              {isAuthenticated ? (
                <div className="group relative py-2" ref={dropdownRef}>
                  <button 
                    onClick={(e) => { e.stopPropagation(); setIsDropdownOpen(!isDropdownOpen); }}
                    className={`flex items-center gap-2 p-1.5 md:px-4 md:py-2 rounded-full md:rounded-lg font-bold text-xs transition ${isDarkText ? 'bg-blue-50 hover:bg-blue-100 text-blue-700' : 'bg-white/20 hover:bg-white/30 text-white'}`}
                  >
                    <div className="w-8 h-8 md:w-6 md:h-6 rounded-full bg-blue-600 text-white flex items-center justify-center overflow-hidden flex-shrink-0 shadow-sm">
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
                          {!isAdmin && user?.role !== 'B2B_AGENT' && (
                            <div onClick={() => { navigate('/partner/connect'); setIsDropdownOpen(false); }} className="px-4 py-3 hover:bg-blue-50 flex items-center gap-3 cursor-pointer text-slate-700 font-medium text-sm transition-colors">
                              <Building2 size={16} className="text-orange-500" /> List Your Property
                            </div>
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
        className={`fixed inset-0 z-50 md:hidden transition-opacity duration-300 ${isMobileMenuOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'}`}
      >
        {/* Overlay */}
        <div 
          className="absolute inset-0 bg-black/60 backdrop-blur-sm"
          onClick={() => setIsMobileMenuOpen(false)}
        />
        
        {/* Drawer Panel */}
        <div 
          className={`absolute top-0 left-0 w-[85%] max-w-[320px] h-full bg-gray-50 shadow-2xl transition-transform duration-300 ease-in-out flex flex-col ${isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full'}`}
        >
          {/* Header */}
          <div className="bg-white p-4 pb-2 border-b border-gray-100 flex justify-between items-start">
            <div className="flex-1 mr-4">
              {!isAuthenticated ? (
                <div onClick={() => { setIsMobileMenuOpen(false); setIsLoginModalOpen(true); }} className="bg-blue-50/50 p-4 rounded-2xl cursor-pointer border border-blue-100 hover:bg-blue-50 transition-colors">
                  <h3 className="text-blue-600 font-bold text-lg flex justify-between items-center">
                    Login/Sign-up now
                    <ChevronRight size={18} />
                  </h3>
                  <p className="text-gray-500 text-xs mt-1">Login for best deals & offers</p>
                </div>
              ) : (
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center font-bold text-xl shadow-sm">
                    {user?.name?.charAt(0)?.toUpperCase() || <User size={24} />}
                  </div>
                  <div>
                    <h3 className="font-bold text-gray-900 text-lg">{user?.name}</h3>
                    <p className="text-xs text-gray-500">{user?.email}</p>
                  </div>
                </div>
              )}
            </div>
            <button 
              onClick={() => setIsMobileMenuOpen(false)}
              className="p-1.5 bg-gray-100 rounded-full hover:bg-gray-200 text-gray-500 transition"
            >
              <X size={18} />
            </button>
          </div>

          {/* Links */}
          <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-3">
            
            {isAuthenticated && (
              <Link to="/dashboard/bookings" onClick={() => setIsMobileMenuOpen(false)} className="flex items-center justify-between p-4 bg-white rounded-2xl border border-gray-100 hover:shadow-sm transition">
                <div className="flex items-center gap-3">
                  <Briefcase size={20} className="text-gray-400" />
                  <div>
                    <div className="font-bold text-gray-800 text-sm">View/Manage Trips</div>
                    <div className="text-xs text-gray-400 mt-0.5">View, modify your trips</div>
                  </div>
                </div>
                <ChevronRight size={16} className="text-blue-500" />
              </Link>
            )}

            <Link to="/dashboard/wishlist" onClick={() => setIsMobileMenuOpen(false)} className="flex items-center justify-between p-4 bg-white rounded-2xl border border-gray-100 hover:shadow-sm transition">
              <div className="flex items-center gap-3">
                <Heart size={20} className="text-gray-400" />
                <span className="font-bold text-gray-800 text-sm">Wishlist / Offers</span>
              </div>
              <ChevronRight size={16} className="text-blue-500" />
            </Link>

            <div className="flex items-center justify-between p-4 bg-white rounded-2xl border border-gray-100 hover:shadow-sm transition cursor-pointer">
              <div className="flex items-center gap-3">
                <Globe size={20} className="text-gray-400" />
                <span className="font-bold text-gray-800 text-sm">Country <span className="font-normal text-gray-500 ml-1">India</span></span>
              </div>
              <ChevronRight size={16} className="text-blue-500" />
            </div>

            <div className="flex items-center justify-between p-4 bg-white rounded-2xl border border-gray-100 hover:shadow-sm transition cursor-pointer">
              <div className="flex items-center gap-3">
                <CreditCard size={20} className="text-gray-400" />
                <span className="font-bold text-gray-800 text-sm">Currency <span className="font-normal text-gray-500 ml-1">INR</span></span>
              </div>
              <ChevronRight size={16} className="text-blue-500" />
            </div>

            {!isAuthenticated && (
              <div className="mt-4">
                <div className="text-xs font-bold text-gray-500 mb-2 px-2 uppercase tracking-wider">Business</div>
                <Link to="/b2b/login" onClick={() => setIsMobileMenuOpen(false)} className="flex items-center justify-between p-4 bg-white rounded-2xl border border-gray-100 hover:shadow-sm transition mb-3">
                  <div className="flex items-center gap-3">
                    <Briefcase size={20} className="text-amber-500" />
                    <span className="font-bold text-gray-800 text-sm">B2B Agent Portal</span>
                  </div>
                  <ChevronRight size={16} className="text-blue-500" />
                </Link>
                <Link to="/supplier/login" onClick={() => setIsMobileMenuOpen(false)} className="flex items-center justify-between p-4 bg-white rounded-2xl border border-gray-100 hover:shadow-sm transition">
                  <div className="flex items-center gap-3">
                    <Building2 size={20} className="text-emerald-500" />
                    <span className="font-bold text-gray-800 text-sm">Supplier Login</span>
                  </div>
                  <ChevronRight size={16} className="text-blue-500" />
                </Link>
              </div>
            )}
            
            {isAuthenticated && (
              <button 
                onClick={() => { handleLogout(); setIsMobileMenuOpen(false); }}
                className="mt-6 flex items-center justify-center p-4 bg-red-50 text-red-600 rounded-2xl border border-red-100 font-bold text-sm transition hover:bg-red-100"
              >
                Logout
              </button>
            )}
          </div>
        </div>
      </div>

      <LoginModal isOpen={isLoginModalOpen} onClose={() => setIsLoginModalOpen(false)} />
    </>
  );
}






