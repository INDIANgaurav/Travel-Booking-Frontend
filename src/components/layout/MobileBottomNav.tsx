import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Home, Briefcase, BadgePercent, User } from 'lucide-react';

export default function MobileBottomNav({ onProfileClick }: { onProfileClick?: () => void }) {
  const navigate = useNavigate();
  const location = useLocation();

  const isHome = location.pathname === '/';
  const isTrips = location.pathname === '/dashboard/bookings';
  const isOffers = location.pathname === '/dashboard/wishlist';
  const isProfile = location.pathname === '/dashboard/profile';

  const navItems = [
    { label: 'Home', icon: Home, path: '/', action: () => navigate('/') },
    { label: 'My Trips', icon: Briefcase, path: '/dashboard/bookings', action: () => navigate('/dashboard/bookings') },
    { label: 'Offers', icon: BadgePercent, path: '/dashboard/wishlist', action: () => navigate('/dashboard/wishlist') },
    { label: 'Profile', icon: User, action: () => { if(onProfileClick) { onProfileClick(); } else { navigate('/dashboard/profile'); } } },
  ];

  return (
    <div className="lg:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-[#F1F5F9] z-[100] pb-safe flex justify-between items-center px-6 py-2">
      <button onClick={navItems[0].action} className="flex flex-col items-center justify-center gap-0.5 min-w-[56px] cursor-pointer">
        <Home size={21} strokeWidth={isHome ? 2.4 : 1.8} className={isHome ? 'text-[#0066FF]' : 'text-[#94A3B8]'} />
        <span className={`text-[11px] ${isHome ? 'text-[#0066FF] font-semibold' : 'text-[#94A3B8] font-medium'}`}>{navItems[0].label}</span>
        {isHome && <span className="w-1 h-1 rounded-full bg-[#0066FF] mx-auto" />}
      </button>

      <button onClick={navItems[1].action} className="flex flex-col items-center justify-center gap-0.5 min-w-[56px] cursor-pointer">
        <Briefcase size={21} strokeWidth={isTrips ? 2.4 : 1.8} className={isTrips ? 'text-[#0066FF]' : 'text-[#94A3B8]'} />
        <span className={`text-[11px] ${isTrips ? 'text-[#0066FF] font-semibold' : 'text-[#94A3B8] font-medium'}`}>{navItems[1].label}</span>
      </button>

      <button onClick={navItems[2].action} className="flex flex-col items-center justify-center gap-0.5 min-w-[56px] cursor-pointer">
        <BadgePercent size={21} strokeWidth={isOffers ? 2.4 : 1.8} className={isOffers ? 'text-[#0066FF]' : 'text-[#94A3B8]'} />
        <span className={`text-[11px] ${isOffers ? 'text-[#0066FF] font-semibold' : 'text-[#94A3B8] font-medium'}`}>{navItems[2].label}</span>
      </button>

      <button onClick={navItems[3].action} className="flex flex-col items-center justify-center gap-0.5 min-w-[56px] cursor-pointer">
        <User size={21} strokeWidth={isProfile ? 2.4 : 1.8} className={isProfile ? 'text-[#0066FF]' : 'text-[#94A3B8]'} />
        <span className={`text-[11px] ${isProfile ? 'text-[#0066FF] font-semibold' : 'text-[#94A3B8] font-medium'}`}>{navItems[3].label}</span>
      </button>
    </div>
  );
}
