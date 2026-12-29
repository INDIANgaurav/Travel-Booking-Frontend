import React from 'react';
import { Outlet } from 'react-router-dom';

import TopNavbar from '../components/layout/TopNavbar';

export default function DashboardLayout() {
  return (
    <>
      <TopNavbar forceWhite={true} />
      <div className="min-h-dvh pt-[76px] pb-28 lg:pb-6 bg-[#F8FAFC] sm:bg-[#F5F8FA] font-sans">
        <Outlet />
      </div>
    </>
  );
}
