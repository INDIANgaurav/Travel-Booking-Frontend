import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  Eye,
  EyeOff,
  ArrowLeft,
  ArrowRight,
  Plane,
  Layers,
  Wallet,
  Globe,
  Mail,
  Lock,
  Phone,
  ShieldCheck,
  ExternalLink,
  CheckCircle2,
  Headphones,
} from 'lucide-react';
import api from '../../services/api';
import { useDispatch } from 'react-redux';
import { setCredentials } from '../../store/authSlice';

const SupplierLoginPage: React.FC = () => {
  const navigate = useNavigate();
  const dispatch = useDispatch();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const response = await api.post('/api/auth/login', {
        email: email.trim(),
        password,
        portal: 'supplier',
      });
      const user = response.data;

      if (
        !user.roles?.includes('SUPPLIER_AGENT') &&
        !user.roles?.includes('SUPPLIER_STAFF')
      ) {
        if (
          user.roles?.includes('SUPER_ADMIN') ||
          user.roles?.includes('SUB_ADMIN')
        ) {
          throw new Error(
            'Admin login is not allowed in the Supplier Portal. Please use the Admin Portal.'
          );
        }
        throw new Error(
          'This portal is restricted to Suppliers and their Staff only.'
        );
      }

      dispatch(setCredentials({ user, token: user.token }));
      navigate('/supplier-portal/dashboard');
    } catch (err: any) {
      setError(
        err.response?.data?.message ||
          err.message ||
          'Login failed. Invalid credentials.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full overflow-x-hidden bg-[#081433] font-sans text-slate-900 flex flex-col">
      {/* Top Navigation Bar */}
      <header className="bg-[#0b1031]/95 backdrop-blur-md border-b border-white/10 px-3 sm:px-8 lg:px-14 py-3 sm:py-3.5 flex items-center justify-between gap-2 sticky top-0 z-50">
        <Link to="/" className="flex items-center gap-2 sm:gap-2.5 min-w-0 group">
          <div className="bg-white p-1 sm:p-1.5 rounded-xl shadow-sm group-hover:scale-105 transition-transform shrink-0">
            <img
              src="/tg-favicon.svg"
              alt="TrippeChalo India"
              className="w-6 h-6 sm:w-8 sm:h-8 block"
              crossOrigin="anonymous"
            />
          </div>
          <div className="min-w-0">
            <span className="text-sm sm:text-xl font-black text-white tracking-tight uppercase flex items-center gap-1 sm:gap-1.5 whitespace-nowrap">
              TRIPPE<span className="text-blue-400">CHALO</span>
              <span className="text-[9px] sm:text-[10px] bg-orange-500 text-white font-black px-1 sm:px-1.5 py-0.5 rounded tracking-wide">
                INDIA
              </span>
            </span>
            <span className="block text-[7.5px] sm:text-[9px] text-blue-200/80 font-bold tracking-[0.14em] sm:tracking-[0.18em] uppercase -mt-0.5 truncate">
              SUPPLIER INVENTORY HUB
            </span>
          </div>
        </Link>

        <div className="flex items-center gap-1.5 sm:gap-4 shrink-0">
          <a
            href="tel:+919555934205"
            className="hidden md:flex items-center gap-2 bg-white/5 border border-white/10 px-3 py-1.5 rounded-full text-xs font-bold text-blue-200 hover:bg-white/10 transition"
          >
            <Phone size={13} className="text-orange-400" />
            <span>+91 9555934205</span>
          </a>

          <Link
            to="/b2b/login"
            className="border border-white/20 hover:border-white/40 text-white font-bold text-[11px] sm:text-xs px-2.5 sm:px-4 py-1.5 sm:py-2 rounded-full transition flex items-center gap-1 sm:gap-1.5 bg-white/5 whitespace-nowrap"
          >
            <span className="hidden sm:inline">B2B Agent Login</span>
            <span className="sm:hidden">Agent</span>
            <ExternalLink size={11} className="sm:w-3 sm:h-3" />
          </Link>

          <Link
            to="/b2b/signup?portal=supplier"
            className="bg-blue-600 hover:bg-blue-500 text-white font-bold text-[11px] sm:text-xs px-3 sm:px-5 py-1.5 sm:py-2 rounded-full transition shadow-lg shadow-blue-600/30 flex items-center gap-1 sm:gap-1.5 whitespace-nowrap"
          >
            <span>Register</span>
            <ArrowRight size={12} className="sm:w-[13px] sm:h-[13px]" />
          </Link>
        </div>
      </header>

      {/* Main Split-Screen Supplier Portal (Aligned Left Card + Right 2x2 Grid) */}
      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-8 py-8 sm:py-12 lg:py-16 flex flex-col justify-center">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          {/* Left Column: Supplier Sign-In Card */}
          <div className="lg:col-span-5 w-full max-w-md mx-auto">
            <div className="bg-white rounded-3xl shadow-[0_25px_70px_rgba(0,0,0,0.45)] border border-slate-100 p-6 sm:p-8">
              <div className="flex items-center justify-between mb-4">
                <Link
                  to="/"
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-blue-600 transition"
                >
                  <ArrowLeft size={14} />
                  <span>Home</span>
                </Link>
                <span className="bg-indigo-50 text-indigo-700 border border-indigo-200 text-[10px] font-black uppercase tracking-wider px-2.5 py-1 rounded-full">
                  Supplier &amp; Staff
                </span>
              </div>

              <div className="mb-6">
                <span className="text-[11px] font-black uppercase tracking-widest text-blue-600">
                  Inventory Distribution
                </span>
                <h1 className="text-2xl font-black text-[#0c1a40] mt-1">
                  Supplier Portal Login
                </h1>
                <p className="text-xs sm:text-sm text-slate-500 mt-1">
                  Manage your Series Fares, seat blocks, and settlements
                </p>
              </div>

              {error ? (
                <div className="mb-5 p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-bold">
                  {error}
                </div>
              ) : null}

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Email or Mobile Number
                  </label>
                  <div className="relative">
                    <Mail
                      size={16}
                      className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                    />
                    <input
                      type="text"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                      placeholder="supplier@company.com"
                      className="w-full h-12 pl-10 pr-4 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15 outline-none text-sm font-semibold text-slate-900 transition"
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-xs font-bold text-slate-700">
                      Password
                    </label>
                    <Link
                      to="/forgot-password?portal=supplier"
                      state={{ email: email.trim() }}
                      className="text-xs font-bold text-blue-600 hover:underline"
                    >
                      Forgot Password?
                    </Link>
                  </div>
                  <div className="relative">
                    <Lock
                      size={16}
                      className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                    />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                      placeholder="Enter your password"
                      className="w-full h-12 pl-10 pr-11 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15 outline-none text-sm font-semibold text-slate-900 transition"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                      aria-label="Toggle password visibility"
                    >
                      {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full h-12 rounded-xl bg-gradient-to-r from-[#0b1031] via-[#1d4ed8] to-[#2563eb] hover:opacity-95 disabled:opacity-60 text-white font-extrabold text-sm flex items-center justify-center gap-2 shadow-lg shadow-blue-600/25 transition cursor-pointer mt-2"
                >
                  <span>
                    {loading ? 'Verifying...' : 'Access Supplier Portal'}
                  </span>
                  {!loading ? <ArrowRight size={16} /> : null}
                </button>
              </form>

              <div className="mt-6 pt-5 border-t border-slate-100 space-y-3 text-center">
                <p className="text-xs text-slate-600 font-medium">
                  Want to distribute your FD inventory?{' '}
                  <Link
                    to="/b2b/signup?portal=supplier"
                    className="text-blue-600 font-extrabold hover:underline"
                  >
                    New Supplier? Register →
                  </Link>
                </p>

                <div className="flex items-center justify-center gap-4 text-[11px] font-bold text-slate-400 pt-1">
                  <span className="flex items-center gap-1">
                    <CheckCircle2 size={12} className="text-emerald-500" />
                    24/7 Support
                  </span>
                  <span className="flex items-center gap-1">
                    <Headphones size={12} className="text-blue-500" />
                    +91 9555934205
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Right Column: Aligned 2x2 Grid Matching TrippeChalo Navy Theme */}
          <div className="lg:col-span-7 text-white space-y-6">
            <div className="inline-flex items-center gap-2 bg-indigo-500/15 border border-indigo-400/30 text-indigo-300 px-3.5 py-1.5 rounded-full text-xs font-extrabold uppercase tracking-wider">
              <ShieldCheck size={14} className="text-orange-400" />
              <span>Direct Airline Seat Distribution</span>
            </div>

            <h2 className="text-3xl sm:text-4xl lg:text-5xl font-black tracking-tight leading-[1.12]">
              Monetize Your Inventory Across{' '}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-sky-300 via-blue-300 to-orange-300">
                1,000+ Agents &amp; APIs
              </span>
            </h2>

            <p className="text-sm sm:text-base text-slate-300 max-w-xl leading-relaxed">
              Upload Series Fares in seconds, control seat blocks and pricing in
              real time, and track every PNR &amp; wallet payout from one clean
              dashboard.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-2">
              {[
                {
                  icon: <Layers size={18} className="text-blue-400" />,
                  title: 'Bulk Excel & Seat Controls',
                  desc: 'Upload FD sectors & block/release seats anytime',
                },
                {
                  icon: <Globe size={18} className="text-sky-400" />,
                  title: 'Multi-Channel Reach',
                  desc: 'Sell across B2C, B2B Agents & Partner APIs',
                },
                {
                  icon: <Wallet size={18} className="text-emerald-400" />,
                  title: 'Instant Payout Ledger',
                  desc: 'Automated settlement & cancellation tracking',
                },
                {
                  icon: <Plane size={18} className="text-orange-400" />,
                  title: 'Dedicated Staff Access',
                  desc: 'Role-based staff logins for ops & inventory',
                },
              ].map((item) => (
                <div
                  key={item.title}
                  className="bg-white/[0.05] border border-white/10 rounded-2xl p-4 flex items-start gap-3.5"
                >
                  <div className="w-9 h-9 rounded-xl bg-white/10 flex items-center justify-center shrink-0">
                    {item.icon}
                  </div>
                  <div>
                    <h3 className="text-sm font-extrabold text-white">
                      {item.title}
                    </h3>
                    <p className="text-xs text-slate-400 mt-0.5 leading-snug">
                      {item.desc}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </main>

      <footer className="border-t border-white/10 py-4 px-4 text-center text-xs text-slate-400">
        © {new Date().getFullYear()} TrippeChalo India Pvt Ltd • Supplier
        Inventory Hub
      </footer>
    </div>
  );
};

export default SupplierLoginPage;
