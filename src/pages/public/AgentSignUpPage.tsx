import React, { useState } from 'react';
import { useNavigate, Link, useLocation } from 'react-router-dom';
import { Phone, ArrowRight, Upload, CheckCircle2, ShieldAlert } from 'lucide-react';
import api from '../../services/api';
import Dropdown from '../../components/ui/Dropdown';
import { useFormDraft } from '../../hooks/useFormDraft';
import toast from 'react-hot-toast';

const INDIAN_STATES = [
  'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chhattisgarh',
  'Goa', 'Gujarat', 'Haryana', 'Himachal Pradesh', 'Jharkhand',
  'Karnataka', 'Kerala', 'Madhya Pradesh', 'Maharashtra', 'Manipur',
  'Meghalaya', 'Mizoram', 'Nagaland', 'Odisha', 'Punjab',
  'Rajasthan', 'Sikkim', 'Tamil Nadu', 'Telangana', 'Tripura',
  'Uttar Pradesh', 'Uttarakhand', 'West Bengal', 'Delhi', 'Chandigarh'
];

const stateOptions = INDIAN_STATES.map(s => ({ value: s, label: s }));

const idProofOptions = [
  { value: 'Aadhaar Card', label: 'Aadhaar Card' },
  { value: 'Passport', label: 'Passport' },
  { value: 'Voter ID', label: 'Voter ID' },
  { value: 'Driving License', label: 'Driving License' }
];

const AgentSignUpPage: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const isSupplierSignup = new URLSearchParams(location.search).get('portal') === 'supplier';

  const [formData, setFormData, clearSignupDraft] = useFormDraft(
    `draft_partner_signup_${isSupplierSignup ? 'supplier' : 'b2b'}`,
    {
      companyName: '',
      firstName: '',
      lastName: '',
      phone: '',
      email: '',
      password: '',
      officeAddress: '',
      state: '',
      city: '',
      pincode: '',
      panNumber: '',
      panCardImage: '',
      idProofType: 'Aadhaar Card',
      idProofImage: '',
      gstn: '',
      gstImage: '',
      remarks: '',
    },
    (val) => {
      const { password, panCardImage, idProofImage, gstImage, ...safe } = val;
      return safe;
    }
  );

  const [fileNameMap, setFileNameMap] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successModal, setSuccessModal] = useState(false);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>, fieldName: string) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 2 * 1024 * 1024) {
        toast.error('File size must be under 2MB');
        return;
      }
      setFileNameMap(prev => ({ ...prev, [fieldName]: file.name }));
      const reader = new FileReader();
      reader.onloadend = () => {
        setFormData(prev => ({ ...prev, [fieldName]: reader.result as string }));
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!formData.companyName || !formData.firstName || !formData.phone || !formData.email || !formData.state || !formData.city || !formData.panNumber) {
      setError('Please fill in all mandatory fields marked with *');
      return;
    }

    setLoading(true);
    try {
      const response = await api.post('/api/auth/register-agent', {
        ...formData,
        portal: isSupplierSignup ? 'supplier' : 'b2b'
      });
      if (response.status === 201) {
        clearSignupDraft();
        setSuccessModal(true);
      }
    } catch (err: any) {
      setError(err.response?.data?.message || 'Agent registration failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full overflow-x-hidden bg-[#081433] font-sans text-slate-900 flex flex-col">
      {/* Dark Midnight Header Bar matching Login Portals */}
      <header className="bg-[#0b1031]/95 backdrop-blur-md border-b border-white/10 px-3 sm:px-8 lg:px-14 py-3 sm:py-3.5 flex justify-between items-center gap-2 sticky top-0 z-50">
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
              <span className="text-[9px] sm:text-[10px] bg-orange-500 text-white font-black px-1 sm:px-1.5 py-0.5 rounded tracking-wide">INDIA</span>
            </span>
            <span className="block text-[7.5px] sm:text-[9px] text-blue-200/80 font-bold tracking-[0.14em] sm:tracking-[0.18em] uppercase -mt-0.5 truncate">
              {isSupplierSignup ? 'SUPPLIER INVENTORY HUB' : 'B2B AGENT ENGINE'}
            </span>
          </div>
        </Link>

        <div className="flex items-center gap-2 sm:gap-4 shrink-0">
          <a
            href="tel:+919555934205"
            className="hidden md:flex items-center gap-2 bg-white/5 border border-white/10 px-3 py-1.5 rounded-full text-xs font-bold text-blue-200 hover:bg-white/10 transition"
          >
            <Phone size={13} className="text-orange-400" />
            <span>+91 9555934205</span>
          </a>

          <Link
            to="/b2b/login"
            className="bg-blue-600 hover:bg-blue-500 text-white px-3.5 sm:px-5 py-2 rounded-full font-bold text-[11px] sm:text-xs flex items-center gap-1.5 transition-all shadow-lg shadow-blue-600/30 whitespace-nowrap"
          >
            <span><span className="hidden sm:inline">Agent </span>Login</span>
            <ArrowRight size={13} />
          </Link>

          <Link
            to="/supplier/login"
            className="border border-white/20 hover:border-white/40 text-white px-3 sm:px-4 py-2 rounded-full font-bold text-[11px] sm:text-xs transition-all whitespace-nowrap bg-white/5"
          >
            Supplier<span className="hidden sm:inline"> Login</span> ↗
          </Link>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-6 md:py-10">
        <div className="text-center mb-6 md:mb-8 text-white">
          <span className="inline-block bg-blue-500/15 border border-blue-400/30 text-blue-300 px-3.5 py-1 rounded-full text-[10px] font-black uppercase tracking-widest mb-2">
            Partner Onboarding
          </span>
          <h1 className="text-2xl md:text-4xl font-black tracking-tight uppercase">
            {isSupplierSignup ? 'Supplier Sign Up' : 'Agent Sign Up'}
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 mt-1.5 max-w-xl mx-auto">
            {isSupplierSignup
              ? 'Register as a Supplier to upload & manage fixed-departure / series fare inventory'
              : 'Register your travel agency to get access to B2B published & series fares'}
          </p>
        </div>

        <div className="bg-white rounded-3xl shadow-[0_25px_70px_rgba(0,0,0,0.45)] border border-slate-100 p-6 md:p-10">

          {error && (
            <div className="mb-6 bg-red-50 border-l-4 border-red-500 p-4 rounded-r-lg flex items-center gap-3 text-red-700 text-sm">
              <ShieldAlert size={20} className="shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Row 1: Company, First Name, Last Name */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Company Name *</label>
                <input 
                  type="text" 
                  name="companyName" 
                  value={formData.companyName} 
                  onChange={handleInputChange} 
                  required
                  placeholder="Your Agency Name" 
                  className="w-full text-xs px-3 py-2.5 rounded-lg border border-gray-300 focus:ring-2 focus:ring-blue-500 outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">First Name *</label>
                <input 
                  type="text" 
                  name="firstName" 
                  value={formData.firstName} 
                  onChange={handleInputChange} 
                  required
                  placeholder="First Name" 
                  className="w-full text-xs px-3 py-2.5 rounded-lg border border-gray-300 focus:ring-2 focus:ring-blue-500 outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Last Name *</label>
                <input 
                  type="text" 
                  name="lastName" 
                  value={formData.lastName} 
                  onChange={handleInputChange} 
                  required
                  placeholder="Last Name" 
                  className="w-full text-xs px-3 py-2.5 rounded-lg border border-gray-300 focus:ring-2 focus:ring-blue-500 outline-none"
                />
              </div>
            </div>

            {/* Row 2: Mobile, Email, Office Address */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Mobile Number *</label>
                <input 
                  type="tel" 
                  name="phone" 
                  value={formData.phone} 
                  onChange={handleInputChange} 
                  required
                  placeholder="10-digit phone number" 
                  className="w-full text-xs px-3 py-2.5 rounded-lg border border-gray-300 focus:ring-2 focus:ring-blue-500 outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Email Id *</label>
                <input 
                  type="email" 
                  name="email" 
                  value={formData.email} 
                  onChange={handleInputChange} 
                  required
                  placeholder="official@agency.com" 
                  className="w-full text-xs px-3 py-2.5 rounded-lg border border-gray-300 focus:ring-2 focus:ring-blue-500 outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Password *</label>
                <input 
                  type="password" 
                  name="password" 
                  value={formData.password} 
                  onChange={handleInputChange} 
                  required
                  placeholder="Account Password" 
                  className="w-full text-xs px-3 py-2.5 rounded-lg border border-gray-300 focus:ring-2 focus:ring-blue-500 outline-none"
                />
              </div>
            </div>

            {/* Row 3: Office Address, State, City, Pincode */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
              <div className="md:col-span-2">
                <label className="block text-xs font-bold text-gray-700 mb-1">Office Address *</label>
                <input 
                  type="text" 
                  name="officeAddress" 
                  value={formData.officeAddress} 
                  onChange={handleInputChange} 
                  required
                  placeholder="Full Office Address" 
                  className="w-full text-xs px-3 py-2.5 rounded-lg border border-gray-300 focus:ring-2 focus:ring-blue-500 outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">State *</label>
                <Dropdown 
                  value={formData.state}
                  onChange={(val) => setFormData(prev => ({ ...prev, state: val }))}
                  options={stateOptions}
                  placeholder="-- Select State --"
                  className="w-full text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">City *</label>
                <input 
                  type="text" 
                  name="city" 
                  value={formData.city} 
                  onChange={handleInputChange} 
                  required
                  placeholder="City" 
                  className="w-full text-xs px-3 py-2.5 rounded-lg border border-gray-300 focus:ring-2 focus:ring-blue-500 outline-none"
                />
              </div>
            </div>

            {/* Row 4: Pincode, PAN Number, PAN Copy */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Pincode *</label>
                <input 
                  type="text" 
                  name="pincode" 
                  value={formData.pincode} 
                  onChange={handleInputChange} 
                  required
                  placeholder="Pincode" 
                  className="w-full text-xs px-3 py-2.5 rounded-lg border border-gray-300 focus:ring-2 focus:ring-blue-500 outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">PAN Card Number *</label>
                <input 
                  type="text" 
                  name="panNumber" 
                  value={formData.panNumber} 
                  onChange={handleInputChange} 
                  required
                  placeholder="10-character PAN" 
                  className="w-full text-xs px-3 py-2.5 rounded-lg border border-gray-300 focus:ring-2 focus:ring-blue-500 outline-none uppercase"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">PAN Card Image *</label>
                <div className="flex items-center border border-gray-300 rounded-lg overflow-hidden bg-white">
                  <label className="bg-blue-50 text-blue-700 px-4 py-2.5 text-xs font-bold cursor-pointer hover:bg-blue-100 shrink-0 border-r border-gray-200 flex items-center gap-1.5">
                    <Upload size={14} />
                    Choose File
                    <input type="file" accept="image/*,.pdf" onChange={e => handleFileUpload(e, 'panCardImage')} className="hidden" />
                  </label>
                  <span className="text-xs text-gray-500 px-3 truncate">{fileNameMap['panCardImage'] || 'No file chosen'}</span>
                </div>
                <span className="text-[10px] text-gray-400 mt-1 block">Max 2 MB - JPG / PNG / PDF</span>
              </div>
            </div>

            {/* Row 5: ID Proof Type, ID Copy, GST Number */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Address / Identity Proof *</label>
                <Dropdown 
                  value={formData.idProofType}
                  onChange={(val) => setFormData(prev => ({ ...prev, idProofType: val }))}
                  options={idProofOptions}
                  placeholder="Select ID Proof Type"
                  className="w-full text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Address / Identity Proof Copy *</label>
                <div className="flex items-center border border-gray-300 rounded-lg overflow-hidden bg-white">
                  <label className="bg-blue-50 text-blue-700 px-4 py-2.5 text-xs font-bold cursor-pointer hover:bg-blue-100 shrink-0 border-r border-gray-200 flex items-center gap-1.5">
                    <Upload size={14} />
                    Choose File
                    <input type="file" accept="image/*,.pdf" onChange={e => handleFileUpload(e, 'idProofImage')} className="hidden" />
                  </label>
                  <span className="text-xs text-gray-500 px-3 truncate">{fileNameMap['idProofImage'] || 'No file chosen'}</span>
                </div>
                <span className="text-[10px] text-gray-400 mt-1 block">Max 2 MB - JPG / PNG / PDF</span>
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">GST Number (Optional)</label>
                <input 
                  type="text" 
                  name="gstn" 
                  value={formData.gstn} 
                  onChange={handleInputChange} 
                  placeholder="GSTIN" 
                  className="w-full text-xs px-3 py-2.5 rounded-lg border border-gray-300 focus:ring-2 focus:ring-blue-500 outline-none uppercase"
                />
              </div>
            </div>

            {/* Row 6: GST Copy, Remarks */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">GST Copy Image (Optional)</label>
                <div className="flex items-center border border-gray-300 rounded-lg overflow-hidden bg-white">
                  <label className="bg-blue-50 text-blue-700 px-4 py-2.5 text-xs font-bold cursor-pointer hover:bg-blue-100 shrink-0 border-r border-gray-200 flex items-center gap-1.5">
                    <Upload size={14} />
                    Choose File
                    <input type="file" accept="image/*,.pdf" onChange={e => handleFileUpload(e, 'gstImage')} className="hidden" />
                  </label>
                  <span className="text-xs text-gray-500 px-3 truncate">{fileNameMap['gstImage'] || 'No file chosen'}</span>
                </div>
                <span className="text-[10px] text-gray-400 mt-1 block">Max 2 MB - JPG / PNG / PDF</span>
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Remarks</label>
                <input 
                  type="text" 
                  name="remarks" 
                  value={formData.remarks} 
                  onChange={handleInputChange} 
                  placeholder="Any additional notes" 
                  className="w-full text-xs px-3 py-2.5 rounded-lg border border-gray-300 focus:ring-2 focus:ring-blue-500 outline-none"
                />
              </div>
            </div>

            {/* Form Actions */}
            <div className="flex justify-center items-center gap-4 pt-6 border-t border-gray-100">
              <button 
                type="button" 
                onClick={() => navigate('/')} 
                className="bg-gray-400 hover:bg-gray-500 text-white font-bold text-sm px-10 py-2.5 rounded-full transition-all shadow-sm"
              >
                BACK
              </button>
              <button 
                type="submit" 
                disabled={loading}
                className="bg-[#0b1338] hover:bg-blue-900 text-white font-bold text-sm px-12 py-2.5 rounded-full transition-all shadow-md flex items-center gap-2"
              >
                {loading ? 'SUBMITTING...' : 'SIGN UP'}
              </button>
            </div>
          </form>
        </div>
      </main>

      {/* Approval Pending Success Modal */}
      {successModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-fadeIn">
          <div className="bg-white rounded-2xl p-8 max-w-md w-full text-center shadow-2xl border border-gray-100">
            <div className="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto mb-4">
              <CheckCircle2 size={36} />
            </div>
            <h3 className="text-xl font-black text-[#0c1a40] mb-2">Registration Submitted!</h3>
            <p className="text-xs text-gray-600 leading-relaxed mb-6">
              Your agent application has been received and is currently <span className="font-bold text-amber-600">Pending Approval</span> from the Super Admin. You will receive an email once your account is verified and activated.
            </p>
            <button 
              onClick={() => navigate('/b2b/login')} 
              className="w-full bg-[#0b1338] hover:bg-blue-900 text-white font-bold text-xs py-3 rounded-xl transition-all shadow-md"
            >
              Back to Agent Login
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default AgentSignUpPage;
