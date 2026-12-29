import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { KeyRound, ArrowLeft, CheckCircle2, Mail, Lock, Eye, EyeOff, ShieldCheck, ArrowRight, Loader2 } from 'lucide-react';
import api from '../../services/api';
import toast from 'react-hot-toast';

export default function ForgotPasswordPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const prefilledEmail = ((location.state as { email?: string } | null)?.email || searchParams.get('email') || '').trim();
  const [step, setStep] = useState<1 | 2 | 3>(1); // 1: Email, 2: OTP & New Password, 3: Success
  const [email, setEmail] = useState(prefilledEmail);
  const [otp, setOtp] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [countdown, setCountdown] = useState(5);
  const portal = searchParams.get('portal');

  const loginPath =
    portal === 'admin'
      ? '/admin/login'
      : portal === 'supplier'
      ? '/supplier/login'
      : '/?login=true';

  useEffect(() => {
    if (step !== 3) return;
    setCountdown(5);

    const interval = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          navigate(loginPath, { replace: true });
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [step, navigate, loginPath]);

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) return;

    setIsLoading(true);
    try {
      const response = await api.post('/api/auth/forgot-password', { email, portal });
      setStep(2);
      toast.success(response.data.message || 'OTP sent to your email!');
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to send OTP');
    } finally {
      setIsLoading(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!otp || !password) return;

    setIsLoading(true);
    try {
      await api.post('/api/auth/reset-password', { email, otp, password });
      setStep(3);
      toast.success('Password reset successfully!');
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to reset password');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-[#0a1d42] to-slate-900 flex flex-col justify-center items-center px-4 py-10 relative overflow-hidden">
      {/* Ambient Background Glow */}
      <div className="pointer-events-none absolute -top-24 -left-24 w-96 h-96 bg-blue-600/20 rounded-full blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 -right-24 w-96 h-96 bg-indigo-500/20 rounded-full blur-3xl" />

      <div className="relative w-full max-w-md">
        {/* Brand Header */}
        <div className="text-center mb-6">
          <Link to="/" className="inline-flex items-center gap-2.5 text-white font-black text-2xl tracking-tight">
            <img
              src="/trippechalo-logo-icon.png"
              alt="TrippeChalo"
              className="w-8 h-8 object-contain shrink-0"
            />
            <span>Trippe<span className="text-blue-400">Chalo</span> <span className="text-orange-400 font-extrabold">India</span></span>
          </Link>
          <p className="text-xs text-slate-300 mt-1 font-medium">Secure Account Recovery</p>
        </div>

        {/* Main Card */}
        <div className="bg-white rounded-3xl shadow-2xl border border-white/10 overflow-hidden">
          {/* Top Step Progress Strip */}
          <div className="bg-slate-50 border-b border-slate-100 px-6 py-4 flex items-center justify-between text-xs font-bold">
            {[
              { num: 1, label: 'Email' },
              { num: 2, label: 'Verify & Reset' },
              { num: 3, label: 'Complete' },
            ].map((item, idx) => {
              const isActive = step === item.num;
              const isDone = step > item.num;
              return (
                <React.Fragment key={item.num}>
                  <div className="flex items-center gap-1.5">
                    <span
                      className={`w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-black transition-colors ${
                        isDone
                          ? 'bg-emerald-500 text-white'
                          : isActive
                          ? 'bg-blue-600 text-white shadow-sm'
                          : 'bg-slate-200 text-slate-500'
                      }`}
                    >
                      {isDone ? '✓' : item.num}
                    </span>
                    <span className={isActive || isDone ? 'text-slate-800' : 'text-slate-400'}>{item.label}</span>
                  </div>
                  {idx < 2 && <div className={`flex-1 h-0.5 mx-2 rounded ${step > item.num ? 'bg-emerald-400' : 'bg-slate-200'}`} />}
                </React.Fragment>
              );
            })}
          </div>

          <div className="p-6 sm:p-8">
            {/* Icon & Title */}
            <div className="text-center mb-6">
              <div
                className={`w-14 h-14 mx-auto rounded-2xl flex items-center justify-center mb-4 shadow-sm ${
                  step === 3
                    ? 'bg-emerald-50 text-emerald-600 border border-emerald-100'
                    : 'bg-blue-50 text-blue-600 border border-blue-100'
                }`}
              >
                {step === 3 ? <CheckCircle2 size={28} /> : step === 2 ? <ShieldCheck size={28} /> : <KeyRound size={28} />}
              </div>
              <h2 className="text-2xl font-black text-slate-900 tracking-tight">
                {step === 1 && 'Forgot your password?'}
                {step === 2 && 'Verify OTP & Reset'}
                {step === 3 && 'Password Reset Complete!'}
              </h2>
              <p className="mt-1.5 text-sm text-slate-500">
                {step === 1 && "Enter your registered email and we'll send a 6-digit OTP."}
                {step === 2 && (
                  <>
                    We sent a 6-digit code to <span className="font-semibold text-slate-700">{email}</span>
                  </>
                )}
                {step === 3 && 'Your password has been updated securely.'}
              </p>
            </div>

            {step === 1 && (
              <form className="space-y-5" onSubmit={handleSendOtp}>
                <div>
                  <label htmlFor="email" className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-1.5">
                    Email Address
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      id="email"
                      name="email"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium text-slate-900 placeholder-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 transition-all"
                      placeholder="you@example.com"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-sm font-bold text-white bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 shadow-md shadow-blue-600/20 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-70 transition-all"
                >
                  {isLoading ? (
                    <>
                      <Loader2 size={16} className="animate-spin" /> Sending OTP...
                    </>
                  ) : (
                    <>
                      Send Verification OTP <ArrowRight size={16} />
                    </>
                  )}
                </button>

                <div className="pt-2 text-center">
                  <Link
                    to={loginPath}
                    className="inline-flex items-center justify-center gap-1.5 text-sm font-semibold text-slate-500 hover:text-slate-900 transition-colors"
                  >
                    <ArrowLeft size={15} /> Back to Log In
                  </Link>
                </div>
              </form>
            )}

            {step === 2 && (
              <form className="space-y-5" onSubmit={handleResetPassword}>
                <div>
                  <label htmlFor="otp" className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-1.5">
                    6-Digit OTP
                  </label>
                  <input
                    id="otp"
                    name="otp"
                    type="text"
                    inputMode="numeric"
                    required
                    maxLength={6}
                    value={otp}
                    onChange={(e) => setOtp(e.target.value)}
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-center tracking-[0.55em] font-black text-xl text-slate-900 placeholder-slate-300 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 transition-all"
                    placeholder="••••••"
                  />
                </div>

                <div>
                  <label htmlFor="password" className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-1.5">
                    New Password
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      id="password"
                      name="password"
                      type={showPassword ? 'text' : 'password'}
                      required
                      minLength={6}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full pl-10 pr-10 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium text-slate-900 placeholder-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 transition-all"
                      placeholder="Enter new password"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1"
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                    >
                      {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-sm font-bold text-white bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 shadow-md shadow-blue-600/20 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-70 transition-all"
                >
                  {isLoading ? (
                    <>
                      <Loader2 size={16} className="animate-spin" /> Updating Password...
                    </>
                  ) : (
                    <>
                      Reset Password <CheckCircle2 size={16} />
                    </>
                  )}
                </button>

                <div className="pt-2 flex items-center justify-between text-xs font-semibold">
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className="inline-flex items-center gap-1 text-slate-500 hover:text-slate-900 transition-colors"
                  >
                    <ArrowLeft size={14} /> Change Email
                  </button>
                  <button
                    type="button"
                    disabled={isLoading}
                    onClick={handleSendOtp}
                    className="text-blue-600 hover:text-blue-700 disabled:opacity-50 transition-colors"
                  >
                    Resend OTP
                  </button>
                </div>
              </form>
            )}

            {step === 3 && (
              <div className="text-center space-y-5">
                <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 space-y-2">
                  <p className="text-sm font-semibold text-emerald-800">
                    Your password has been reset successfully.
                  </p>
                  <p className="text-xs font-medium text-emerald-700">
                    Redirecting to login in <span className="font-black text-emerald-900">{countdown}s</span>...
                  </p>
                  <div className="w-full h-1.5 bg-emerald-200/70 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-emerald-600 transition-all duration-1000 ease-linear rounded-full"
                      style={{ width: `${(countdown / 5) * 100}%` }}
                    />
                  </div>
                </div>

                <Link
                  to={loginPath}
                  className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-sm font-bold text-white bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 shadow-md shadow-blue-600/20 transition-all"
                >
                  Go to Login Now <ArrowRight size={16} />
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
