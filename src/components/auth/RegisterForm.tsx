import React, { useState } from 'react';
import { Mail, Lock, Eye, EyeOff, User, ArrowLeft, ArrowRight, Smartphone } from 'lucide-react';
import api from '../../services/api';
import { auth } from '../../config/firebase';
import { GoogleAuthProvider, signInWithPopup } from 'firebase/auth';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';

interface RegisterFormProps {
  onToggleMode: () => void;
}

export default function RegisterForm({ onToggleMode }: RegisterFormProps) {
  const [step, setStep] = useState<1 | 2>(1);
  const [showPassword, setShowPassword] = useState(false);

  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [userId, setUserId] = useState('');
  const [otp, setOtp] = useState('');

  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [isExistingAccountError, setIsExistingAccountError] = useState(false);

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsExistingAccountError(false);

    if (password !== confirmPassword) {
      return setError('Passwords do not match');
    }

    setIsLoading(true);

    try {
      const payload = {
        name: `${firstName} ${lastName}`.trim(),
        email: email.trim().toLowerCase(),
        phone,
        password,
        role: 'USER',
      };

      const response = await api.post('/api/auth/register', payload);

      setUserId(response.data._id);
      toast.success('Account created! A welcome OTP has been sent to your email.');
      setStep(2);
    } catch (err: any) {
      const code = err.response?.data?.code;
      const msg = err.response?.data?.message || 'Failed to create account.';
      if (code === 'USER_ALREADY_EXISTS' || err.response?.status === 409 || /already exists/i.test(msg)) {
        setIsExistingAccountError(true);
        setError('Account already exists with this email. Please log in.');
        toast.error('Account already exists! Please log in.');
      } else {
        setError(msg);
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleOtpSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!otp || otp.length !== 6) {
      return setError('Please enter a valid 6-digit OTP');
    }

    setIsLoading(true);
    try {
      const response = await api.post('/api/auth/verify-registration', { userId, otp });

      localStorage.setItem('token', response.data.token);
      localStorage.setItem('user', JSON.stringify(response.data));

      toast.success('Registration successful! Logging you in...');
      window.dispatchEvent(new Event('storage'));

      setTimeout(() => {
        window.location.reload();
      }, 1000);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Invalid or expired OTP');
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

      const response = await api.post('/api/auth/google', { token: idToken, role: 'USER' });

      localStorage.setItem('token', response.data.token);
      localStorage.setItem('user', JSON.stringify(response.data));

      if (response.data.isNewUser === false) {
        toast('Account already exists! Logging you in...', { icon: 'ℹ️' });
      } else {
        toast.success('Account created successfully! Logging you in...');
      }
      window.dispatchEvent(new Event('storage'));

      setTimeout(() => {
        window.location.reload();
      }, 1000);
    } catch (err: any) {
      setError(err.response?.data?.message || err.message || 'Google sign-in failed.');
    } finally {
      setIsLoading(false);
    }
  };

  if (step === 2) {
    return (
      <div className="animate-in fade-in duration-200">
        <button
          type="button"
          onClick={() => setStep(1)}
          className="text-slate-300 hover:text-white flex items-center text-xs font-semibold mb-4 transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4 mr-1" /> Back
        </button>

        <div className="text-center">
          <h2 id="auth-modal-title" className="text-2xl sm:text-[26px] font-bold tracking-tight text-white">
            Verify Email
          </h2>
          <p className="text-sm text-slate-300/85 mt-1">
            We&apos;ve sent a 6-digit code to <span className="font-semibold text-white">{email}</span>
          </p>
        </div>

        {error && (
          <div className="mt-4 bg-rose-500/10 border border-rose-400/25 text-rose-200 rounded-xl px-3.5 py-2.5 text-xs">
            {error}
          </div>
        )}

        <form onSubmit={handleOtpSubmit} className="mt-5 space-y-5">
          <div>
            <label htmlFor="otp" className="block text-[13px] font-medium text-slate-200 mb-2 text-center">
              Enter Verification Code
            </label>
            <input
              id="otp"
              type="text"
              required
              maxLength={6}
              value={otp}
              onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
              placeholder="------"
              className="tc-auth-input h-14 w-full rounded-2xl bg-[#12234B]/65 border border-white/15 text-white placeholder:text-slate-400/60 text-center tracking-[0.5em] font-bold text-2xl focus:outline-none focus:border-[#38BDF8]/70 focus:ring-2 focus:ring-[#38BDF8]/20 transition"
            />
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="h-[52px] w-full rounded-2xl bg-gradient-to-r from-[#0EA5E9] via-[#2563EB] to-[#1D4ED8] hover:brightness-110 active:scale-[0.99] text-white text-sm font-semibold shadow-[0_10px_30px_rgba(37,99,235,0.42)] flex items-center justify-center gap-2 transition disabled:opacity-60 cursor-pointer"
          >
            {isLoading ? (
              <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            ) : (
              <>
                <span>Verify &amp; Create Account</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>

          <p className="text-center text-xs text-slate-400">
            Didn&apos;t receive the code? Check your spam folder.
          </p>
        </form>
      </div>
    );
  }

  return (
    <div className="animate-in fade-in duration-200">
      <div className="text-center">
        <h2 id="auth-modal-title" className="text-xl sm:text-2xl font-bold tracking-tight text-white mt-2">
          Create Account
        </h2>
        <p className="text-xs sm:text-sm text-slate-300/85 mt-0.5">
          Sign up and start your adventure
        </p>
      </div>

      {error && (
        <div className="mt-3 bg-rose-500/10 border border-rose-400/25 text-rose-200 rounded-xl px-3.5 py-2.5 text-xs flex items-center justify-between gap-2">
          <span>{error}</span>
          {isExistingAccountError && (
            <button
              type="button"
              onClick={onToggleMode}
              className="shrink-0 font-semibold text-[#60A5FA] hover:text-[#93C5FD] underline cursor-pointer"
            >
              Log In →
            </button>
          )}
        </div>
      )}

      {/* 1-Tap Google Sign-Up First */}
      <button
        type="button"
        onClick={handleGoogleSignIn}
        disabled={isLoading}
        className="mt-4 h-11 w-full rounded-2xl bg-white hover:bg-slate-100 active:scale-[0.99] text-[#0B1528] text-sm font-semibold shadow-sm flex items-center justify-center gap-2.5 transition disabled:opacity-60 cursor-pointer"
      >
        <img src="https://www.svgrepo.com/show/475656/google-color.svg" alt="Google" className="w-5 h-5" />
        <span>Continue with Google</span>
      </button>

      {/* Divider */}
      <div className="my-3.5 flex items-center gap-3">
        <div className="h-px flex-1 bg-white/10" />
        <span className="text-[11px] font-medium tracking-widest uppercase text-slate-400">
          or with email
        </span>
        <div className="h-px flex-1 bg-white/10" />
      </div>

      <form onSubmit={handleRegisterSubmit} className="space-y-3">
        <div className="grid grid-cols-2 gap-2.5">
          <div>
            <label className="block text-[12px] font-medium text-slate-200 mb-1">First Name</label>
            <div className="relative">
              <User className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="text"
                placeholder="First name"
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                required
                className="tc-auth-input h-11 w-full rounded-2xl bg-[#12234B]/65 border border-white/15 text-sm text-white placeholder:text-slate-400/80 pl-9 pr-3 focus:outline-none focus:border-[#38BDF8]/70 focus:ring-2 focus:ring-[#38BDF8]/20 transition"
              />
            </div>
          </div>
          <div>
            <label className="block text-[12px] font-medium text-slate-200 mb-1">Last Name</label>
            <input
              type="text"
              placeholder="Last name"
              value={lastName}
              onChange={(e) => setLastName(e.target.value)}
              required
              className="tc-auth-input h-11 w-full rounded-2xl bg-[#12234B]/65 border border-white/15 text-sm text-white placeholder:text-slate-400/80 px-3.5 focus:outline-none focus:border-[#38BDF8]/70 focus:ring-2 focus:ring-[#38BDF8]/20 transition"
            />
          </div>
        </div>

        <div>
          <label className="block text-[12px] font-medium text-slate-200 mb-1">Email Address</label>
          <div className="relative">
            <Mail className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="email"
              placeholder="Enter your email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="tc-auth-input h-11 w-full rounded-2xl bg-[#12234B]/65 border border-white/15 text-sm text-white placeholder:text-slate-400/80 pl-10 pr-4 focus:outline-none focus:border-[#38BDF8]/70 focus:ring-2 focus:ring-[#38BDF8]/20 transition"
            />
          </div>
        </div>

        <div>
          <label className="block text-[12px] font-medium text-slate-200 mb-1">Phone Number</label>
          <div className="flex gap-2">
            <div className="h-11 px-3 rounded-2xl bg-[#12234B]/65 border border-white/15 text-xs text-slate-200 font-semibold flex items-center shrink-0">
              🇮🇳 +91
            </div>
            <div className="relative flex-1">
              <Smartphone className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="tel"
                placeholder="Enter phone number"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                required
                className="tc-auth-input h-11 w-full rounded-2xl bg-[#12234B]/65 border border-white/15 text-sm text-white placeholder:text-slate-400/80 pl-10 pr-4 focus:outline-none focus:border-[#38BDF8]/70 focus:ring-2 focus:ring-[#38BDF8]/20 transition"
              />
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <div>
            <label className="block text-[12px] font-medium text-slate-200 mb-1">Password</label>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type={showPassword ? 'text' : 'password'}
                placeholder="Password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                className="tc-auth-input h-11 w-full rounded-2xl bg-[#12234B]/65 border border-white/15 text-sm text-white placeholder:text-slate-400/80 pl-9 pr-9 focus:outline-none focus:border-[#38BDF8]/70 focus:ring-2 focus:ring-[#38BDF8]/20 transition"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white cursor-pointer"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div>
            <label className="block text-[12px] font-medium text-slate-200 mb-1">Confirm</label>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type={showPassword ? 'text' : 'password'}
                placeholder="Confirm"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
                className="tc-auth-input h-11 w-full rounded-2xl bg-[#12234B]/65 border border-white/15 text-sm text-white placeholder:text-slate-400/80 pl-9 pr-3 focus:outline-none focus:border-[#38BDF8]/70 focus:ring-2 focus:ring-[#38BDF8]/20 transition"
              />
            </div>
          </div>
        </div>

        <label htmlFor="terms" className="flex items-start gap-2 pt-1 text-[11px] text-slate-300 leading-snug cursor-pointer">
          <input
            type="checkbox"
            id="terms"
            className="mt-0.5 rounded border-white/30 bg-white/10 text-[#2563EB] focus:ring-[#38BDF8] cursor-pointer"
            required
          />
          <span>
            I agree to the{' '}
            <Link to="/page/TermsConditions" target="_blank" className="text-[#60A5FA] font-semibold hover:underline">
              Terms &amp; Conditions
            </Link>{' '}
            and{' '}
            <Link to="/page/PrivacyPolicy" target="_blank" className="text-[#60A5FA] font-semibold hover:underline">
              Privacy Policy
            </Link>
          </span>
        </label>

        <button
          type="submit"
          disabled={isLoading}
          className="mt-2 h-[50px] w-full rounded-2xl bg-gradient-to-r from-[#0EA5E9] via-[#2563EB] to-[#1D4ED8] hover:brightness-110 active:scale-[0.99] text-white text-sm font-semibold shadow-[0_10px_30px_rgba(37,99,235,0.42)] flex items-center justify-center gap-2 transition disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
        >
          {isLoading ? (
            <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
          ) : (
            <>
              <span>Sign Up</span>
              <ArrowRight className="w-4 h-4" />
            </>
          )}
        </button>
      </form>

      <p className="mt-4 text-center text-sm text-slate-300">
        Already have an account?{' '}
        <button
          type="button"
          onClick={onToggleMode}
          className="font-semibold text-[#60A5FA] hover:text-[#93C5FD] transition cursor-pointer"
        >
          Log In
        </button>
      </p>
    </div>
  );
}
