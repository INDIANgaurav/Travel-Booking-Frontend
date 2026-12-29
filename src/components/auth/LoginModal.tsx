import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import { X } from 'lucide-react';
import LoginForm from './LoginForm';
import RegisterForm from './RegisterForm';

interface LoginModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function LoginModal({ isOpen, onClose }: LoginModalProps) {
  const [isLogin, setIsLogin] = useState(true);

  // Body scroll lock & Escape key handler
  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen || typeof document === 'undefined') return null;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
      className="fixed inset-0 z-[500] flex items-center justify-center p-4 sm:p-6 bg-[#030712]/72 backdrop-blur-md animate-in fade-in duration-200"
      onClick={onClose}
    >
      {/* Chrome Autofill Dark-Glass Override */}
      <style>{`
        .tc-auth-input:-webkit-autofill,
        .tc-auth-input:-webkit-autofill:hover,
        .tc-auth-input:-webkit-autofill:focus,
        .tc-auth-input:-webkit-autofill:active {
          -webkit-box-shadow: 0 0 0 1000px #0E1D42 inset !important;
          -webkit-text-fill-color: #ffffff !important;
          caret-color: #ffffff !important;
          transition: background-color 5000s ease-in-out 0s;
        }
      `}</style>

      {/* Subtle Centered Royal-Blue Ambient Glow Behind Modal */}
      <div className="pointer-events-none absolute w-[480px] h-[480px] rounded-full bg-[#2563EB]/20 blur-[120px]" />

      {/* Floating Glass Modal Card */}
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-[400px] sm:max-w-[420px] max-h-[92dvh] overflow-y-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden rounded-[28px] sm:rounded-[32px] p-5 sm:p-7 bg-[#0A1633]/92 backdrop-blur-2xl border border-white/15 shadow-[0_24px_80px_rgba(0,0,0,0.65)] animate-in zoom-in-95 duration-200"
      >
        {/* Specular Top-Edge 1px Highlight */}
        <div className="pointer-events-none absolute top-0 inset-x-8 h-px bg-gradient-to-r from-transparent via-white/35 to-transparent" />

        {/* Subtle Night-Flight Horizon Glow & Geometric Latitude Lines */}
        <svg
          viewBox="0 0 420 180"
          fill="none"
          className="pointer-events-none absolute top-0 inset-x-0 w-full h-44 opacity-25"
          aria-hidden="true"
        >
          <defs>
            <radialGradient id="tcAuthHorizon" cx="50%" cy="62%" r="55%">
              <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.45" />
              <stop offset="60%" stopColor="#2563EB" stopOpacity="0.18" />
              <stop offset="100%" stopColor="#0A1633" stopOpacity="0" />
            </radialGradient>
          </defs>
          <ellipse cx="210" cy="110" rx="200" ry="60" fill="url(#tcAuthHorizon)" />
          <path d="M-20 132Q210 72 440 132" stroke="#60A5FA" strokeWidth="1" strokeOpacity="0.45" />
          <circle cx="210" cy="60" r="110" stroke="#93C5FD" strokeWidth="0.7" strokeOpacity="0.14" />
        </svg>

        {/* Close Button Cleanly Inside Top-Right */}
        <button
          type="button"
          onClick={onClose}
          aria-label="Close modal"
          className="absolute top-4 right-4 z-20 w-9 h-9 rounded-full bg-white/10 hover:bg-white/15 border border-white/15 text-white/80 hover:text-white flex items-center justify-center transition cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Centered Official Icon-Only Logo directly on Dark Glass */}
        <div className="relative z-10 flex justify-center pt-1">
          <div className="relative flex items-center justify-center">
            <div className="pointer-events-none absolute w-20 h-20 rounded-full bg-[#3B82F6]/30 blur-xl" />
            <img
              src="/trippechalo-logo-icon.png"
              alt="TrippeChalo India"
              className="relative w-14 h-14 sm:w-16 sm:h-16 object-contain drop-shadow-[0_6px_18px_rgba(37,99,235,0.45)]"
            />
          </div>
        </div>

        {/* Active Auth Form */}
        <div className="relative z-10">
          {isLogin ? (
            <LoginForm
              onSuccess={onClose}
              onToggleMode={() => setIsLogin(false)}
            />
          ) : (
            <RegisterForm
              onToggleMode={() => setIsLogin(true)}
            />
          )}
        </div>

        {/* Legal Disclaimer */}
        <p className="relative z-10 mt-5 text-center text-[11px] leading-relaxed text-slate-400/90">
          By proceeding, you agree to TrippeChalo India&apos;s{' '}
          <Link to="/page/PrivacyPolicy" onClick={onClose} className="text-slate-300 hover:text-white hover:underline transition">
            Privacy Policy
          </Link>
          ,{' '}
          <Link to="/page/TermsConditions" onClick={onClose} className="text-slate-300 hover:text-white hover:underline transition">
            User Agreement and T&amp;Cs
          </Link>
          .
        </p>
      </div>
    </div>,
    document.body
  );
}
