import React from 'react';
import { useNavigate } from 'react-router-dom';
import TopNavbar from '../../components/layout/TopNavbar';
import { Sparkles, ArrowLeft, Plane, ShieldCheck, Clock } from 'lucide-react';

const FeatureComingSoonPage = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-[#060D21] text-white flex flex-col relative overflow-hidden">
      <div className="hidden sm:block">
        <TopNavbar portalMode={true} />
      </div>

      {/* Subtle Ambient Glows */}
      <div className="pointer-events-none absolute -top-24 right-0 w-[420px] h-[420px] rounded-full bg-blue-600/20 blur-[120px]" />
      <div className="pointer-events-none absolute -bottom-24 left-0 w-[380px] h-[380px] rounded-full bg-sky-500/15 blur-[120px]" />

      <div className="flex-1 flex items-center justify-center p-4 sm:pt-24 pb-24 relative z-10">
        <div className="max-w-lg w-full bg-[#0F1E42]/80 backdrop-blur-2xl border border-white/15 rounded-3xl p-6 sm:p-10 text-center shadow-[0_24px_60px_rgba(0,0,0,0.45)]">
          {/* Official Brand Icon */}
          <div className="w-20 h-20 rounded-3xl bg-white/10 border border-sky-300/30 flex items-center justify-center mx-auto mb-5 shadow-[0_0_28px_rgba(56,189,248,0.25)]">
            <img
              src="/trippechalo-logo-icon.png"
              alt="TrippeChalo"
              className="w-12 h-12 object-contain"
            />
          </div>

          <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-white/10 border border-white/15 text-[#7DD3FC] text-xs font-semibold mb-4">
            <Sparkles className="w-3.5 h-3.5 text-amber-300" />
            <span>Launching Soon • Phase 2</span>
          </span>

          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white mb-2">
            Something Exciting Is Taking Off
          </h1>
          <p className="text-sm text-slate-300/85 leading-relaxed max-w-md mx-auto mb-6">
            We are crafting curated hotels &amp; holiday packages with instant confirmations and transparent pricing. Meanwhile, enjoy live flight bookings across India &amp; abroad.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-left mb-7">
            <div className="bg-white/5 border border-white/10 rounded-2xl p-3.5 flex items-start gap-2.5">
              <ShieldCheck className="w-4 h-4 text-[#38BDF8] shrink-0 mt-0.5" />
              <div>
                <p className="text-xs font-bold text-white">Verified Stays</p>
                <p className="text-[11px] text-slate-400 mt-0.5">Direct hotel inventory &amp; instant vouchers</p>
              </div>
            </div>
            <div className="bg-white/5 border border-white/10 rounded-2xl p-3.5 flex items-start gap-2.5">
              <Clock className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" />
              <div>
                <p className="text-xs font-bold text-white">Quality First</p>
                <p className="text-[11px] text-slate-400 mt-0.5">Rigorous fare &amp; partner checks before launch</p>
              </div>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-3">
            <button
              type="button"
              onClick={() => navigate('/')}
              className="flex-1 h-11 rounded-2xl bg-gradient-to-r from-[#0EA5E9] via-[#2563EB] to-[#1D4ED8] text-white text-sm font-semibold flex items-center justify-center gap-2 shadow-[0_8px_24px_rgba(37,99,235,0.45)] hover:brightness-110 transition cursor-pointer"
            >
              <Plane className="w-4 h-4" />
              <span>Book Flights Instead</span>
            </button>
            <button
              type="button"
              onClick={() => navigate(-1)}
              className="px-5 h-11 rounded-2xl bg-white/10 hover:bg-white/15 border border-white/15 text-slate-200 text-sm font-semibold inline-flex items-center justify-center gap-1.5 transition cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Go Back</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default FeatureComingSoonPage;
