import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { Mail, Lock, Eye, EyeOff, ArrowRight } from 'lucide-react';
import { setCredentials } from '../../store/authSlice';
import api from '../../services/api';
import { auth } from '../../config/firebase';
import { GoogleAuthProvider, signInWithPopup } from 'firebase/auth';

interface LoginFormProps {
  onSuccess?: () => void;
  onToggleMode: () => void;
}

export default function LoginForm({ onSuccess, onToggleMode }: LoginFormProps) {
  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  const navigate = useNavigate();
  const dispatch = useDispatch();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    try {
      const response = await api.post('/api/auth/login', { email, password });
      const { token, ...user } = response.data;

      dispatch(setCredentials({ user, token }));

      if (user.roles?.includes('SUPER_ADMIN')) navigate('/admin');
      else if (user.roles?.includes('SUB_ADMIN')) navigate('/sub-admin');
      else if (user.roles?.includes('B2B_AGENT') || user.roles?.includes('SELLER')) navigate('/b2b/home');
      else if (user.roles?.includes('SUPPLIER_AGENT') || user.roles?.includes('SUPPLIER_STAFF')) navigate('/supplier-portal/dashboard');
      else navigate('/dashboard');

      if (onSuccess) onSuccess();
    } catch (err: any) {
      if (err.response?.data?.status === 'INACTIVE') {
        navigate('/inactive-account');
      } else if (err.response?.data?.status === 'PENDING') {
        navigate('/pending-approval');
      } else {
        setError(err.response?.data?.message || err.message || 'Failed to log in. Please check your credentials.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setError('');
    setIsLoading(true);
    try {
      const provider = new GoogleAuthProvider();
      const result = await signInWithPopup(auth, provider);
      const idToken = await result.user.getIdToken();

      const response = await api.post('/api/auth/google', { token: idToken });
      const { token, ...user } = response.data;

      dispatch(setCredentials({ user, token }));

      if (user.roles?.includes('SUPER_ADMIN')) navigate('/admin');
      else if (user.roles?.includes('SUB_ADMIN')) navigate('/sub-admin');
      else if (user.roles?.includes('B2B_AGENT') || user.roles?.includes('SELLER')) navigate('/b2b/home');
      else if (user.roles?.includes('SUPPLIER_AGENT') || user.roles?.includes('SUPPLIER_STAFF')) navigate('/supplier-portal/dashboard');
      else navigate('/dashboard');

      if (onSuccess) onSuccess();
    } catch (err: any) {
      if (err.response?.data?.status === 'INACTIVE') {
        navigate('/inactive-account');
      } else if (err.response?.data?.status === 'PENDING') {
        navigate('/pending-approval');
      } else {
        setError(err.response?.data?.message || err.message || 'Google sign-in failed.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="animate-in fade-in duration-200">
      <div className="text-center">
        <h2 id="auth-modal-title" className="text-2xl sm:text-[26px] font-bold tracking-tight text-white mt-3">
          Welcome Back
        </h2>
        <p className="text-sm text-slate-300/85 mt-1">
          Log in to your Traveller account
        </p>
      </div>

      {error && (
        <div className="mt-4 bg-rose-500/10 border border-rose-400/25 text-rose-200 rounded-xl px-3.5 py-2.5 text-xs">
          {error}
        </div>
      )}

      {/* 1-Tap Google Sign-In First */}
      <button
        type="button"
        onClick={handleGoogleSignIn}
        disabled={isLoading}
        className="mt-6 h-12 w-full rounded-2xl bg-white hover:bg-slate-100 active:scale-[0.99] text-[#0B1528] text-sm font-semibold shadow-sm flex items-center justify-center gap-2.5 transition disabled:opacity-60 cursor-pointer"
      >
        <img src="https://www.svgrepo.com/show/475656/google-color.svg" alt="Google" className="w-5 h-5" />
        <span>Continue with Google</span>
      </button>

      {/* Divider */}
      <div className="my-5 flex items-center gap-3">
        <div className="h-px flex-1 bg-white/10" />
        <span className="text-[11px] font-medium tracking-widest uppercase text-slate-400">
          or with email
        </span>
        <div className="h-px flex-1 bg-white/10" />
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-[13px] font-medium text-slate-200 mb-1.5">
            Email Address
          </label>
          <div className="relative">
            <Mail className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 w-[18px] h-[18px] text-slate-400" />
            <input
              type="email"
              placeholder="Enter your email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="tc-auth-input h-12 w-full rounded-2xl bg-[#12234B]/65 border border-white/15 text-sm text-white placeholder:text-slate-400/80 pl-11 pr-4 focus:outline-none focus:border-[#38BDF8]/70 focus:ring-2 focus:ring-[#38BDF8]/20 transition"
            />
          </div>
        </div>

        <div>
          <label className="block text-[13px] font-medium text-slate-200 mb-1.5">
            Password
          </label>
          <div className="relative">
            <Lock className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 w-[18px] h-[18px] text-slate-400" />
            <input
              type={showPassword ? 'text' : 'password'}
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              className="tc-auth-input h-12 w-full rounded-2xl bg-[#12234B]/65 border border-white/15 text-sm text-white placeholder:text-slate-400/80 pl-11 pr-11 focus:outline-none focus:border-[#38BDF8]/70 focus:ring-2 focus:ring-[#38BDF8]/20 transition"
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white transition cursor-pointer"
            >
              {showPassword ? <EyeOff className="w-[18px] h-[18px]" /> : <Eye className="w-[18px] h-[18px]" />}
            </button>
          </div>
        </div>

        <div className="flex justify-end -mt-1">
          <Link
            to="/forgot-password"
            state={{ email: email.trim() }}
            onClick={onSuccess}
            className="text-[13px] font-medium text-[#60A5FA] hover:text-[#93C5FD] transition"
          >
            Forgot Password?
          </Link>
        </div>

        <button
          type="submit"
          disabled={isLoading}
          className="mt-2 h-[52px] w-full rounded-2xl bg-gradient-to-r from-[#0EA5E9] via-[#2563EB] to-[#1D4ED8] hover:brightness-110 active:scale-[0.99] text-white text-sm font-semibold shadow-[0_10px_30px_rgba(37,99,235,0.42)] flex items-center justify-center gap-2 transition disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
        >
          {isLoading ? (
            <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
          ) : (
            <>
              <span>Log In</span>
              <ArrowRight className="w-4 h-4" />
            </>
          )}
        </button>
      </form>

      <p className="mt-5 text-center text-sm text-slate-300">
        Don&apos;t have an account?{' '}
        <button
          type="button"
          onClick={onToggleMode}
          className="font-semibold text-[#60A5FA] hover:text-[#93C5FD] transition cursor-pointer"
        >
          Sign Up
        </button>
      </p>
    </div>
  );
}
