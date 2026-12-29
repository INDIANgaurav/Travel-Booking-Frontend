import React from 'react';

export default function PageSkeleton() {
  const isHome = typeof window !== 'undefined' && window.location.pathname === '/';

  if (isHome) {
    return (
      <div className="min-h-screen flex flex-col bg-gradient-to-b from-[#060D21] via-[#0B1C42] to-[#081533] text-white overflow-hidden">
        {/* Top bar skeleton */}
        <div className="max-w-7xl w-full mx-auto px-4 sm:px-6 pt-4 pb-2 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <img
              src="/trippechalo-logo-icon.png"
              alt="TrippeChalo"
              className="w-7 h-7 sm:w-8 sm:h-8 object-contain"
            />
            <span className="text-lg font-extrabold tracking-tight">
              <span className="text-white">Trippe</span>
              <span className="text-[#38BDF8]">Chalo</span>{' '}
              <span className="text-[#FB923C] text-xs font-bold">India</span>
            </span>
          </div>
          <div className="flex items-center gap-3">
            <div className="w-20 h-8 rounded-full bg-white/10 animate-pulse hidden sm:block" />
            <div className="w-9 h-9 rounded-full bg-white/15 animate-pulse" />
          </div>
        </div>

        {/* Hero title + card skeleton */}
        <div className="flex-1 flex flex-col items-center justify-start sm:justify-center px-4 pt-6 sm:pt-4 pb-24 max-w-5xl w-full mx-auto">
          <div className="space-y-2.5 text-center mb-6 w-full flex flex-col items-center">
            <div className="h-7 sm:h-10 w-52 sm:w-72 rounded-xl bg-white/15 animate-pulse" />
            <div className="h-7 sm:h-10 w-60 sm:w-96 rounded-xl bg-blue-400/20 animate-pulse" />
            <div className="h-4 w-48 sm:w-64 rounded-lg bg-white/10 animate-pulse mt-1" />
          </div>

          {/* Service switcher skeleton */}
          <div className="w-full max-w-md h-11 rounded-full bg-white/10 border border-white/15 animate-pulse mb-4" />

          {/* Search card skeleton */}
          <div className="w-full max-w-4xl bg-[#0F1E42]/75 border border-white/15 rounded-3xl p-4 sm:p-6 shadow-2xl space-y-4">
            <div className="flex gap-2">
              <div className="h-7 w-24 rounded-full bg-blue-500/40 animate-pulse" />
              <div className="h-7 w-24 rounded-full bg-white/10 animate-pulse" />
              <div className="h-7 w-24 rounded-full bg-white/10 animate-pulse" />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <div className="h-20 rounded-2xl bg-white/10 animate-pulse sm:col-span-2" />
              <div className="h-20 rounded-2xl bg-white/10 animate-pulse" />
              <div className="h-20 rounded-2xl bg-white/10 animate-pulse" />
            </div>

            <div className="h-12 w-full sm:w-56 sm:mx-auto rounded-2xl bg-gradient-to-r from-[#0EA5E9]/70 to-[#2563EB]/70 animate-pulse" />
          </div>

          {/* Featured cards skeleton row */}
          <div className="w-full mt-6 sm:hidden">
            <div className="h-4 w-48 rounded bg-white/15 animate-pulse mb-3" />
            <div className="flex gap-3 overflow-hidden">
              <div className="w-44 h-16 shrink-0 rounded-2xl bg-white/10 animate-pulse" />
              <div className="w-44 h-16 shrink-0 rounded-2xl bg-white/10 animate-pulse" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Light page skeleton for Search / Dashboard / Profile / Bookings routes
  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col">
      {/* Top Navbar Skeleton */}
      <div className="h-14 sm:h-[72px] bg-white border-b border-slate-200/80 px-4 sm:px-8 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <img
            src="/trippechalo-logo-icon.png"
            alt="TrippeChalo"
            className="w-7 h-7 object-contain animate-pulse"
          />
          <div className="h-4 w-28 rounded-lg bg-slate-200 animate-pulse" />
        </div>
        <div className="flex items-center gap-2">
          <div className="h-8 w-20 rounded-full bg-slate-100 animate-pulse" />
          <div className="h-8 w-8 rounded-full bg-slate-200 animate-pulse" />
        </div>
      </div>

      {/* Main Content Skeleton */}
      <div className="max-w-5xl w-full mx-auto px-4 py-6 space-y-4">
        <div className="h-28 rounded-2xl bg-gradient-to-r from-slate-200/80 via-slate-100 to-slate-200/80 animate-pulse" />
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          <div className="h-10 rounded-xl bg-white border border-slate-200 animate-pulse" />
          <div className="h-10 rounded-xl bg-white border border-slate-200 animate-pulse" />
          <div className="h-10 rounded-xl bg-white border border-slate-200 animate-pulse hidden sm:block" />
          <div className="h-10 rounded-xl bg-white border border-slate-200 animate-pulse hidden sm:block" />
        </div>
        <div className="h-44 rounded-2xl bg-white border border-slate-200/90 shadow-2xs p-4 space-y-3">
          <div className="flex justify-between">
            <div className="h-5 w-32 rounded bg-slate-200 animate-pulse" />
            <div className="h-5 w-20 rounded-full bg-emerald-100/70 animate-pulse" />
          </div>
          <div className="h-16 rounded-xl bg-slate-100 animate-pulse" />
          <div className="h-9 rounded-xl bg-slate-100 animate-pulse" />
        </div>
        <div className="h-44 rounded-2xl bg-white border border-slate-200/90 shadow-2xs p-4 space-y-3">
          <div className="h-5 w-28 rounded bg-slate-200 animate-pulse" />
          <div className="h-16 rounded-xl bg-slate-100 animate-pulse" />
        </div>
      </div>
    </div>
  );
}
