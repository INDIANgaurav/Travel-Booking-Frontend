import React, { useEffect, useState, useRef } from 'react';
import { User, Users, Smartphone, LogOut, KeyRound, ChevronDown, Building2, Camera, Pencil, ArrowLeft, Settings, Star, Mail, Check } from 'lucide-react';
import api from '../../../services/api';
import { useDispatch, useSelector } from 'react-redux';
import {  setCredentials, logout, logoutUserThunk, selectCurrentUser, updateProfileData } from '../../../store/authSlice';
import toast from 'react-hot-toast';
import { useNavigate } from 'react-router-dom';
import TopNavbar from '../../../components/layout/TopNavbar';
import Loader from '../../../components/common/Loader';
import Dropdown from '../../../components/ui/Dropdown';
import DOBCalendar from '../../../components/ui/DOBCalendar';
import ConfirmModal from '../../../components/ui/ConfirmModal';
interface UserProfile {
  _id: string;
  name: string;
  email: string;
  phone: string;
  firstName?: string;
  lastName?: string;
  gender?: string;
  nationality?: string;
  dob?: string;
  passportNumber?: string;
  passportExpiry?: string;
  issuingCountry?: string;
  panNumber?: string;
}

export default function ProfilePage() {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('profile');
  const [myProperties, setMyProperties] = useState<any[]>([]);
  const [loadingProperties, setLoadingProperties] = useState(false);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const currentUser = useSelector(selectCurrentUser);
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);
  const [isAvatarMenuOpen, setIsAvatarMenuOpen] = useState(false);
  const [isMobileAvatarMenuOpen, setIsMobileAvatarMenuOpen] = useState(false);
  const [isImageViewerOpen, setIsImageViewerOpen] = useState(false);
  const [isEditingMobile, setIsEditingMobile] = useState(false);
  const [isLogoutModalOpen, setIsLogoutModalOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const avatarMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (avatarMenuRef.current && !avatarMenuRef.current.contains(event.target as Node)) {
        setIsAvatarMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const [formState, setFormState] = useState({
    firstName: '',
    lastName: '',
    phone: '',
    email: '',
    gender: '',
    nationality: '',
    dob: '',
    passportNumber: '',
    passportExpiry: '',
    issuingCountry: '',
    panNumber: ''
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setFormState({ ...formState, [e.target.name]: e.target.value });
  };

  const fetchProfile = async () => {
    try {
      setIsLoading(true);
      const { data } = await api.get('/api/users/profile');
      setProfile(data);
      
      const name = data.name || '';
      const nameParts = name.split(' ');
      
      setFormState({
        firstName: data.firstName || nameParts[0] || '',
        lastName: data.lastName || nameParts.slice(1).join(' ') || '',
        phone: data.phone || '',
        email: data.email || '',
        gender: data.gender || '',
        nationality: data.nationality || '',
        dob: data.dob ? data.dob.split('T')[0] : '', // format for input type="date"
        passportNumber: data.passportNumber || '',
        passportExpiry: data.passportExpiry ? data.passportExpiry.split('T')[0] : '',
        issuingCountry: data.issuingCountry || '',
        panNumber: data.panNumber || ''
      });
    } catch (error) {
      console.error('Failed to fetch profile', error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchProfile();
  }, []);

  const fetchMyProperties = async () => {
    try {
      setLoadingProperties(true);
      const token = localStorage.getItem('token');
      const { data } = await api.get('/api/hotels/my-properties', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setMyProperties(data);
    } catch (error) {
      console.error('Failed to fetch properties', error);
    } finally {
      setLoadingProperties(false);
    }
  };

  useEffect(() => {
    if (activeTab === 'properties') {
      fetchMyProperties();
    }
  }, [activeTab]);

  const handleUpdate = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    
    const fullName = `${formState.firstName} ${formState.lastName}`.trim();
    
    const payload = {
      ...formState,
      name: fullName
    };

    const updatePromise = api.put('/api/users/profile', payload)
      .then(({ data }) => {
        setProfile(data);
        const token = localStorage.getItem('token');
        if (token) dispatch(setCredentials({ user: data, token }));
        return data;
      });

    toast.promise(updatePromise, {
      loading: 'Saving changes...',
      success: 'Profile updated successfully! 🎉',
      error: 'Failed to save changes'
    });
  };

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const formData = new FormData();
    formData.append('avatar', file);

    try {
      setIsUploadingAvatar(true);
      const { data } = await api.put('/api/users/profile-picture', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      
      setProfile(prev => prev ? { ...prev, avatar: data.avatar } : null);
      dispatch(updateProfileData(data));
      
      toast.success('Profile picture updated! 📸');
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to upload picture');
    } finally {
      setIsUploadingAvatar(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleDeleteAvatar = async () => {
    if (!currentUser?.avatar) return;
    
    try {
      setIsUploadingAvatar(true);
      setIsAvatarMenuOpen(false);
      const { data } = await api.delete('/api/users/profile-picture');
      
      setProfile(prev => prev ? { ...prev, avatar: '' } : null);
      dispatch(updateProfileData(data));
      
      toast.success('Profile picture deleted! 🗑️');
    } catch (error: any) {
      toast.error('Failed to delete picture');
    } finally {
      setIsUploadingAvatar(false);
    }
  };

  const handleLogout = () => {
    try {
      sessionStorage.setItem('tc_just_logged_out', '1');
    } catch {}
    navigate('/', { replace: true });
    setTimeout(() => {
      dispatch(logoutUserThunk() as any);
    }, 0);
  };

  if (isLoading) {
    return <Loader fullScreen />;
  }

  // Dynamic profile completion calculation across all real profile fields
  const completionFields = [
    { key: 'firstName', label: 'Add Name', filled: Boolean(formState.firstName?.trim()) },
    { key: 'lastName', label: 'Add Last Name', filled: Boolean(formState.lastName?.trim()) },
    { key: 'gender', label: 'Add Gender', filled: Boolean(formState.gender?.trim()) },
    { key: 'phone', label: 'Add Mobile', filled: Boolean(formState.phone?.trim()) },
    { key: 'email', label: 'Add Email', filled: Boolean(formState.email?.trim()) },
    { key: 'dob', label: 'Add Date of Birth', filled: Boolean(formState.dob?.trim()) },
    { key: 'nationality', label: 'Add Nationality', filled: Boolean(formState.nationality?.trim()) },
    { key: 'avatar', label: 'Add Photo', filled: Boolean(currentUser?.avatar) },
    { key: 'passportNumber', label: 'Add Passport', filled: Boolean(formState.passportNumber?.trim()) },
    { key: 'issuingCountry', label: 'Add Country', filled: Boolean(formState.issuingCountry?.trim()) },
    { key: 'panNumber', label: 'Add PAN', filled: Boolean(formState.panNumber?.trim()) },
  ];
  const filledCount = completionFields.filter((f) => f.filled).length;
  const completionPercent = Math.round((filledCount / completionFields.length) * 100);
  const nextMissingField = completionFields.find((f) => !f.filled);
  const perFieldPercent = Math.round(100 / completionFields.length);
  const formatDisplayPhone = (raw?: string) => {
    if (!raw) return 'Add Mobile';
    const trimmed = raw.trim();
    if (trimmed.startsWith('+')) return trimmed;
    return `+91 ${trimmed}`;
  };

  return (
    <div className="min-h-screen font-sans pb-24 md:pb-12 relative bg-[#F8FAFC] sm:bg-[#E9EEF5] antialiased">
      {/* Fullscreen Image Viewer */}
      {isImageViewerOpen && currentUser?.avatar && (
        <div className="fixed inset-0 z-[100] bg-black/90 flex items-center justify-center backdrop-blur-sm" onClick={() => setIsImageViewerOpen(false)}>
          <button 
            className="absolute top-6 right-6 text-white hover:text-gray-300 bg-black/50 p-2 rounded-full transition-colors"
            onClick={() => setIsImageViewerOpen(false)}
          >
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18 6L6 18M6 6l12 12"/></svg>
          </button>
          <img 
            src={currentUser.avatar} 
            alt="Profile" 
            className="max-w-[90%] max-h-[90vh] object-contain rounded-lg shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}

      {/* ==================== MOBILE VIEW (< sm) ==================== */}
      <div className="sm:hidden flex flex-col min-h-screen bg-[#F8FAFC] pb-24">
        {/* 1. Sub-Page Action Header (sits cleanly below TopNavbar) */}
        <header className="bg-white border-b border-[#F1F5F9] h-12 px-4 flex items-center justify-between">
          <div className="flex items-center">
            <h1 className="text-base font-bold text-[#0F172A]">My Profile</h1>
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => {
                setActiveTab('profile');
                setIsEditingMobile(prev => !prev);
              }}
              className="p-1.5 rounded-full text-[#64748B] hover:text-[#0F172A] hover:bg-slate-100 transition cursor-pointer"
              aria-label="Settings"
            >
              <Settings className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={() => setIsLogoutModalOpen(true)}
              className="p-1.5 rounded-full text-[#64748B] hover:text-red-600 hover:bg-red-50 transition cursor-pointer"
              aria-label="Logout"
            >
              <LogOut className="w-5 h-5" />
            </button>
          </div>
        </header>

        {/* 2. Gradient Profile Hero Card */}
        <section className="mx-4 mt-4 rounded-2xl p-4 text-white relative overflow-hidden shadow-md bg-gradient-to-br from-[#0066FF] via-[#1D4ED8] to-[#1E1B4B]">
          {/* Subtle decorative background vectors */}
          <svg
            viewBox="0 0 320 160"
            fill="none"
            className="pointer-events-none absolute inset-0 w-full h-full opacity-15"
            aria-hidden="true"
          >
            <path d="M185 38c38-20 82-12 118 22" stroke="white" strokeWidth="1.5" strokeDasharray="4 5" />
            <g transform="translate(212 12) rotate(18)">
              <path d="M16 0l3 9 10 3-1 3-10-1-2 8 3 3-1 2-4-1-4 1-1-2 3-3-2-8-10 1-1-3 10-3 3-9h2z" fill="white" />
            </g>
            <circle cx="290" cy="96" r="24" stroke="white" strokeWidth="1.2" strokeDasharray="3 4" />
            <path d="M276 34l2 5 5 2-5 2-2 5-2-5-5-2 5-2 2-5z" fill="white" />
            <circle cx="255" cy="118" r="2.5" fill="white" />
          </svg>

          {/* Upper content row */}
          <div className="flex items-center gap-4 relative z-10">
            <div className="relative shrink-0">
              <div
                className="w-16 h-16 rounded-full border-2 border-white bg-[#0f172a] overflow-hidden shadow-sm flex items-center justify-center cursor-pointer"
                onClick={() => setIsMobileAvatarMenuOpen(true)}
              >
                {isUploadingAvatar ? (
                  <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                ) : currentUser?.avatar ? (
                  <img
                    src={currentUser.avatar}
                    alt="Avatar"
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      e.currentTarget.onerror = null;
                      e.currentTarget.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(currentUser?.name || 'User')}&background=2563eb&color=fff&size=200`;
                    }}
                  />
                ) : (
                  <Camera className="w-6 h-6 text-blue-200" />
                )}
              </div>
              <button
                type="button"
                aria-label="Edit photo"
                onClick={() => fileInputRef.current?.click()}
                className="absolute -bottom-0.5 -right-0.5 w-6 h-6 rounded-full bg-[#0066FF] border-2 border-white flex items-center justify-center shadow-sm cursor-pointer"
              >
                <Pencil className="w-3 h-3 text-white" />
              </button>
            </div>

            <div className="min-w-0 flex-1">
              <h2 className="text-lg font-bold leading-tight truncate text-white">
                {profile?.name || `${formState.firstName} ${formState.lastName}`.trim() || 'Traveller'}
              </h2>
              <div className="inline-flex items-center gap-1 mt-1 px-2.5 py-0.5 rounded-full bg-white/15 backdrop-blur-sm border border-white/25 text-[11px] font-semibold text-blue-100">
                <Check className="w-3 h-3 text-emerald-300" />
                <span>
                  {currentUser?.roles?.includes('B2B_AGENT')
                    ? `B2B Agent • ${currentUser.agentStatus === 'APPROVED' ? 'Verified' : (currentUser.agentStatus === 'REJECTED' ? 'Rejected' : 'Pending')}`
                    : currentUser?.roles?.includes('SUPPLIER_AGENT')
                      ? 'Supplier Partner'
                      : 'TrippeChalo Traveller'}
                </span>
              </div>
              <div className="mt-2 space-y-1 text-xs text-white/90">
                <div className="flex items-center gap-1.5">
                  <Smartphone className="w-3.5 h-3.5 shrink-0 text-blue-200" />
                  <span className="truncate">{formatDisplayPhone(formState.phone || profile?.phone)}</span>
                </div>
                <div className="flex items-center gap-1.5 min-w-0">
                  <Mail className="w-3.5 h-3.5 shrink-0 text-blue-200" />
                  <span className="truncate">{formState.email || profile?.email}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Profile Completion Footer */}
          <div className="mt-4 pt-3 border-t border-white/15 relative z-10">
            <div className="flex items-center justify-between gap-2 text-xs mb-2">
              <span className="font-medium text-white whitespace-nowrap">
                Profile Completion: {completionPercent}%
              </span>
              {nextMissingField ? (
                <button
                  type="button"
                  onClick={() => {
                    if (nextMissingField.key === 'avatar') {
                      fileInputRef.current?.click();
                    } else {
                      setActiveTab('profile');
                      setIsEditingMobile(true);
                    }
                  }}
                  className="inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
                >
                  <span className="bg-[#67E8F9] text-[#083344] font-bold px-2 py-0.5 rounded-full text-[10px]">
                    +{perFieldPercent}%
                  </span>
                  <span className="text-white/90 whitespace-nowrap font-medium text-[11px]">
                    {nextMissingField.label}
                  </span>
                </button>
              ) : (
                <span className="inline-flex items-center gap-1 bg-emerald-400/20 border border-emerald-300/30 text-emerald-200 px-2 py-0.5 rounded-full text-[10px] font-semibold">
                  <Check className="w-3 h-3" /> Complete
                </span>
              )}
            </div>
            <div className="w-full h-2 bg-white/20 rounded-full overflow-hidden">
              <div
                className="h-full bg-white rounded-full transition-all duration-300"
                style={{ width: `${Math.max(completionPercent, 10)}%` }}
              />
            </div>
          </div>
        </section>

        {/* 3. Horizontal Scrollable Pill Tabs (Hidden Scrollbar) */}
        <nav className="flex items-center gap-2.5 overflow-x-auto px-4 py-3.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {[
            { id: 'profile', label: 'My Profile', icon: User },
            { id: 'travellers', label: 'Co-Travellers', icon: Users },
            { id: 'devices', label: 'Devices', icon: Smartphone },
            { id: 'properties', label: 'Properties', icon: Building2 },
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`shrink-0 whitespace-nowrap inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-sm font-medium transition cursor-pointer ${
                  isActive
                    ? 'bg-[#0066FF] text-white shadow-sm'
                    : 'bg-[#EEF2F6] text-[#334155] hover:bg-[#E2E8F0]'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </nav>

        {/* 4. Mobile Tab Content */}
        {activeTab === 'profile' && (
          <div className="pb-6">
            {/* Role Upgrade Request Banner for Approved B2B / Supplier Agents */}
            {(currentUser?.roles?.includes('B2B_AGENT') || currentUser?.roles?.includes('SUPPLIER_AGENT')) &&
              currentUser?.agentStatus === 'APPROVED' &&
              !(currentUser?.roles?.includes('B2B_AGENT') && currentUser?.roles?.includes('SUPPLIER_AGENT')) && (
                <div className="mx-4 mb-3">
                  {(profile as any)?.pendingRoleRequest || (currentUser as any)?.pendingRoleRequest ? (
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold px-3 py-2 rounded-xl bg-amber-50 text-amber-700 border border-amber-200 w-full justify-center">
                      ⏳ {((profile as any)?.pendingRoleRequest || (currentUser as any)?.pendingRoleRequest) === 'SUPPLIER_AGENT' ? 'Supplier' : 'B2B Agent'} Access Pending Approval
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={async () => {
                        const requestedRole = currentUser?.roles?.includes('B2B_AGENT') ? 'SUPPLIER_AGENT' : 'B2B_AGENT';
                        try {
                          await api.post('/api/users/request-role-upgrade', { requestedRole });
                          toast.success('Request sent to Admin for approval!');
                          setProfile((prev: any) => prev ? { ...prev, pendingRoleRequest: requestedRole } : prev);
                        } catch (err: any) {
                          toast.error(err.response?.data?.message || 'Failed to send request');
                        }
                      }}
                      className="w-full text-xs font-bold px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm transition cursor-pointer"
                    >
                      {currentUser?.roles?.includes('B2B_AGENT') ? '+ Request Supplier Access' : '+ Request B2B Agent Access'}
                    </button>
                  )}
                </div>
              )}

            <div className="flex items-center justify-between px-4 mt-1 mb-3">
              <div className="flex items-center gap-2">
                <User className="w-5 h-5 text-[#0F172A]" />
                <h2 className="text-base font-bold text-[#0F172A]">General Information</h2>
              </div>
              {isEditingMobile ? (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setIsEditingMobile(false)}
                    className="text-xs font-semibold text-[#64748B] px-2 py-1 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await handleUpdate();
                      setIsEditingMobile(false);
                    }}
                    className="text-xs font-semibold text-white bg-[#0066FF] px-3 py-1 rounded-full cursor-pointer"
                  >
                    Save
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setIsEditingMobile(true)}
                  className="inline-flex items-center gap-1 text-sm font-semibold text-[#0066FF] hover:text-[#0052CC] cursor-pointer"
                >
                  <Pencil className="w-3.5 h-3.5" />
                  <span>Edit</span>
                </button>
              )}
            </div>

            {/* Single Grouped White Card */}
            <div className="mx-4 bg-white rounded-2xl border border-[#E2E8F0]/80 shadow-sm divide-y divide-[#F1F5F9]">
              <div className="px-4 py-3.5">
                <p className="text-[11px] font-semibold tracking-wider text-[#64748B] uppercase">
                  First & Middle Name
                </p>
                {isEditingMobile ? (
                  <input
                    type="text"
                    name="firstName"
                    value={formState.firstName}
                    onChange={handleChange}
                    className="w-full text-[15px] font-semibold text-[#0F172A] mt-1 bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 focus:outline-none focus:border-[#0066FF]"
                  />
                ) : (
                  <p className="text-[15px] font-semibold text-[#0F172A] mt-1">
                    {formState.firstName || '—'}
                  </p>
                )}
              </div>

              <div className="px-4 py-3.5">
                <p className="text-[11px] font-semibold tracking-wider text-[#64748B] uppercase">
                  Last Name
                </p>
                {isEditingMobile ? (
                  <input
                    type="text"
                    name="lastName"
                    value={formState.lastName}
                    onChange={handleChange}
                    className="w-full text-[15px] font-semibold text-[#0F172A] mt-1 bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 focus:outline-none focus:border-[#0066FF]"
                  />
                ) : (
                  <p className="text-[15px] font-semibold text-[#0F172A] mt-1">
                    {formState.lastName || '—'}
                  </p>
                )}
              </div>

              <div className="px-4 py-3.5">
                <p className="text-[11px] font-semibold tracking-wider text-[#64748B] uppercase">
                  Gender
                </p>
                {isEditingMobile ? (
                  <div className="mt-1">
                    <Dropdown
                      value={formState.gender}
                      onChange={(val) => setFormState(prev => ({ ...prev, gender: val }))}
                      options={[
                        { value: 'Male', label: 'Male' },
                        { value: 'Female', label: 'Female' },
                        { value: 'Other', label: 'Other' },
                      ]}
                      placeholder="Select Gender"
                    />
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setIsEditingMobile(true)}
                    className="inline-flex items-center gap-1.5 text-[15px] font-semibold text-[#0F172A] mt-1 cursor-pointer"
                  >
                    <span>
                      {formState.gender || 'Select'}
                      {formState.gender === 'Male' ? ' ♂' : formState.gender === 'Female' ? ' ♀' : ''}
                    </span>
                    <ChevronDown className="w-4 h-4 text-[#64748B]" />
                  </button>
                )}
              </div>

              {isEditingMobile && (
                <div className="px-4 py-3.5">
                  <p className="text-[11px] font-semibold tracking-wider text-[#64748B] uppercase mb-1">
                    Date of Birth
                  </p>
                  <DOBCalendar
                    value={formState.dob}
                    onChange={(val) => setFormState(prev => ({ ...prev, dob: val }))}
                  />
                </div>
              )}

              <div className="px-4 py-3.5">
                <p className="text-[11px] font-semibold tracking-wider text-[#64748B] uppercase">
                  Mobile Number
                </p>
                {isEditingMobile ? (
                  <input
                    type="text"
                    name="phone"
                    value={formState.phone}
                    onChange={handleChange}
                    className="w-full text-[15px] font-semibold text-[#0F172A] mt-1 bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 focus:outline-none focus:border-[#0066FF]"
                  />
                ) : (
                  <div className="flex flex-wrap items-center gap-2 mt-1">
                    <span className="text-[15px] font-semibold text-[#0F172A]">
                      {formatDisplayPhone(formState.phone || profile?.phone)}
                    </span>
                    {(formState.phone || profile?.phone) && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#DCFCE7] text-[#15803D] text-xs font-semibold">
                        <Check className="w-3 h-3" />
                        <span>Verified</span>
                      </span>
                    )}
                  </div>
                )}
              </div>

              <div className="px-4 py-3.5">
                <p className="text-[11px] font-semibold tracking-wider text-[#64748B] uppercase">
                  Email Address
                </p>
                <div className="flex flex-wrap items-center gap-2 mt-1">
                  <span className="text-[15px] font-semibold text-[#0F172A] break-all">
                    {formState.email || profile?.email || '—'}
                  </span>
                  {(formState.email || profile?.email) && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#DCFCE7] text-[#15803D] text-xs font-semibold shrink-0">
                      <Check className="w-3 h-3" />
                      <span>Verified</span>
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Travel & ID Documents Section (All remaining completion fields) */}
            <div className="flex items-center justify-between px-4 mt-6 mb-3">
              <div className="flex items-center gap-2">
                <Building2 className="w-5 h-5 text-[#0F172A]" />
                <h2 className="text-base font-bold text-[#0F172A]">Travel & ID Documents</h2>
              </div>
              {!isEditingMobile && (
                <button
                  type="button"
                  onClick={() => setIsEditingMobile(true)}
                  className="inline-flex items-center gap-1 text-sm font-semibold text-[#0066FF] hover:text-[#0052CC] cursor-pointer"
                >
                  <Pencil className="w-3.5 h-3.5" />
                  <span>Edit</span>
                </button>
              )}
            </div>

            <div className="mx-4 bg-white rounded-2xl border border-[#E2E8F0]/80 shadow-sm divide-y divide-[#F1F5F9]">
              <div className="px-4 py-3.5">
                <p className="text-[11px] font-semibold tracking-wider text-[#64748B] uppercase">
                  Date of Birth
                </p>
                {isEditingMobile ? (
                  <div className="mt-1">
                    <DOBCalendar
                      value={formState.dob}
                      onChange={(val) => setFormState(prev => ({ ...prev, dob: val }))}
                    />
                  </div>
                ) : (
                  <p className={`text-[15px] font-semibold mt-1 ${formState.dob ? 'text-[#0F172A]' : 'text-[#94A3B8]'}`}>
                    {formState.dob || 'Not added yet'}
                  </p>
                )}
              </div>

              <div className="px-4 py-3.5">
                <p className="text-[11px] font-semibold tracking-wider text-[#64748B] uppercase">
                  Nationality
                </p>
                {isEditingMobile ? (
                  <input
                    type="text"
                    name="nationality"
                    value={formState.nationality}
                    onChange={handleChange}
                    placeholder="e.g. Indian"
                    className="w-full text-[15px] font-semibold text-[#0F172A] mt-1 bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 focus:outline-none focus:border-[#0066FF]"
                  />
                ) : (
                  <p className={`text-[15px] font-semibold mt-1 ${formState.nationality ? 'text-[#0F172A]' : 'text-[#94A3B8]'}`}>
                    {formState.nationality || 'Not added yet'}
                  </p>
                )}
              </div>

              <div className="px-4 py-3.5">
                <p className="text-[11px] font-semibold tracking-wider text-[#64748B] uppercase">
                  Passport Number
                </p>
                {isEditingMobile ? (
                  <input
                    type="text"
                    name="passportNumber"
                    value={formState.passportNumber}
                    onChange={handleChange}
                    placeholder="e.g. A1234567"
                    className="w-full text-[15px] font-semibold text-[#0F172A] mt-1 bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 uppercase focus:outline-none focus:border-[#0066FF]"
                  />
                ) : (
                  <p className={`text-[15px] font-semibold mt-1 uppercase ${formState.passportNumber ? 'text-[#0F172A]' : 'text-[#94A3B8]'}`}>
                    {formState.passportNumber || 'Not added yet'}
                  </p>
                )}
              </div>

              <div className="px-4 py-3.5">
                <p className="text-[11px] font-semibold tracking-wider text-[#64748B] uppercase">
                  Issuing Country
                </p>
                {isEditingMobile ? (
                  <input
                    type="text"
                    name="issuingCountry"
                    value={formState.issuingCountry}
                    onChange={handleChange}
                    placeholder="e.g. India"
                    className="w-full text-[15px] font-semibold text-[#0F172A] mt-1 bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 focus:outline-none focus:border-[#0066FF]"
                  />
                ) : (
                  <p className={`text-[15px] font-semibold mt-1 ${formState.issuingCountry ? 'text-[#0F172A]' : 'text-[#94A3B8]'}`}>
                    {formState.issuingCountry || 'Not added yet'}
                  </p>
                )}
              </div>

              <div className="px-4 py-3.5">
                <p className="text-[11px] font-semibold tracking-wider text-[#64748B] uppercase">
                  Passport Expiry
                </p>
                {isEditingMobile ? (
                  <div className="mt-1">
                    <DOBCalendar
                      value={formState.passportExpiry}
                      onChange={(val) => setFormState(prev => ({ ...prev, passportExpiry: val }))}
                      minDate={new Date()}
                    />
                  </div>
                ) : (
                  <p className={`text-[15px] font-semibold mt-1 ${formState.passportExpiry ? 'text-[#0F172A]' : 'text-[#94A3B8]'}`}>
                    {formState.passportExpiry || 'Not added yet'}
                  </p>
                )}
              </div>

              <div className="px-4 py-3.5">
                <p className="text-[11px] font-semibold tracking-wider text-[#64748B] uppercase">
                  PAN Number
                </p>
                {isEditingMobile ? (
                  <input
                    type="text"
                    name="panNumber"
                    value={formState.panNumber}
                    onChange={handleChange}
                    placeholder="e.g. ABCDE1234F"
                    className="w-full text-[15px] font-semibold text-[#0F172A] mt-1 bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 uppercase focus:outline-none focus:border-[#0066FF]"
                  />
                ) : (
                  <p className={`text-[15px] font-semibold mt-1 uppercase ${formState.panNumber ? 'text-[#0F172A]' : 'text-[#94A3B8]'}`}>
                    {formState.panNumber || 'Not added yet'}
                  </p>
                )}
              </div>
            </div>

            {isEditingMobile && (
              <div className="mx-4 mt-4 flex gap-3">
                <button
                  type="button"
                  onClick={() => setIsEditingMobile(false)}
                  className="flex-1 py-3 rounded-xl border border-slate-200 bg-white text-sm font-semibold text-[#64748B] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    await handleUpdate();
                    setIsEditingMobile(false);
                  }}
                  className="flex-1 py-3 rounded-xl bg-[#0066FF] hover:bg-[#0052CC] text-sm font-semibold text-white shadow-sm cursor-pointer"
                >
                  Save Changes
                </button>
              </div>
            )}
          </div>
        )}

        {activeTab === 'travellers' && (
          <div className="mx-4 bg-white rounded-2xl border border-[#E2E8F0]/80 shadow-sm p-8 text-center">
            <Users className="w-12 h-12 text-blue-200 mx-auto mb-3" />
            <h3 className="text-base font-bold text-[#0F172A] mb-1">Co-Travellers</h3>
            <p className="text-xs text-[#64748B] mb-4">Save frequent co-travellers for faster flight checkout.</p>
            <span className="bg-[#EFF6FF] text-[#0066FF] text-xs font-semibold px-4 py-1.5 rounded-full">Coming Soon</span>
          </div>
        )}

        {activeTab === 'devices' && (
          <div className="mx-4 bg-white rounded-2xl border border-[#E2E8F0]/80 shadow-sm p-8 text-center">
            <Smartphone className="w-12 h-12 text-blue-200 mx-auto mb-3" />
            <h3 className="text-base font-bold text-[#0F172A] mb-1">Logged In Devices</h3>
            <p className="text-xs text-[#64748B] mb-4">Manage your active login sessions securely.</p>
            <span className="bg-[#EFF6FF] text-[#0066FF] text-xs font-semibold px-4 py-1.5 rounded-full">Coming Soon</span>
          </div>
        )}

        {activeTab === 'properties' && (
          <div className="mx-4 space-y-3 pb-6">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-[#0F172A]">My Properties</h3>
              <button
                onClick={() => navigate('/partner/connect')}
                className="bg-[#0066FF] text-white px-3.5 py-1.5 rounded-full font-semibold text-xs cursor-pointer"
              >
                + Add
              </button>
            </div>
            {loadingProperties ? (
              <p className="text-sm text-[#64748B]">Loading properties...</p>
            ) : myProperties.length === 0 ? (
              <div className="bg-white rounded-2xl border border-[#E2E8F0]/80 shadow-sm p-8 text-center">
                <Building2 className="w-12 h-12 text-blue-200 mx-auto mb-3" />
                <h4 className="text-sm font-bold text-[#0F172A]">No properties listed yet</h4>
                <p className="text-xs text-[#64748B] mt-1">Start growing your business by listing a property.</p>
              </div>
            ) : (
              myProperties.map((hotel) => (
                <div key={hotel._id} className="bg-white rounded-2xl border border-[#E2E8F0]/80 shadow-sm p-3 flex gap-3">
                  <img src={hotel.images[0] || 'https://via.placeholder.com/150'} alt={hotel.name} className="w-20 h-20 object-cover rounded-xl shrink-0" />
                  <div className="flex-1 min-w-0">
                    <h4 className="text-sm font-bold text-[#0F172A] truncate">{hotel.name}</h4>
                    <p className="text-xs text-[#64748B] truncate mt-0.5">{hotel.city}, {hotel.address}</p>
                    <p className="text-sm font-bold text-[#0066FF] mt-2">₹{hotel.pricePerNight}<span className="text-xs text-[#64748B] font-normal"> / night</span></p>
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </div>

      {/* ==================== DESKTOP VIEW (>= sm) ==================== */}
      <div className="hidden sm:block">

      {/* TrippeChalo Midnight Navy Header Banner */}
      <div className="relative bg-gradient-to-br from-[#070b24] via-[#0b1031] to-[#040717] text-white pt-5 sm:pt-8 pb-12 sm:pb-16 px-4 sm:px-6 border-b border-white/10 shadow-md">
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute top-0 right-0 w-[420px] h-[220px] bg-blue-600/10 blur-[100px] rounded-full"></div>
        </div>

        <div className="max-w-[1200px] mx-auto relative z-10">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3.5 sm:gap-5 min-w-0">
              {/* Avatar */}
              <div 
                className="relative group shrink-0"
                ref={avatarMenuRef}
              >
                <input 
                  type="file" 
                  ref={fileInputRef} 
                  className="hidden" 
                  accept="image/*" 
                  onChange={handleAvatarUpload} 
                />
                <div 
                  className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-[#0f172a] text-white flex flex-col items-center justify-center shadow-lg border-2 border-white/25 overflow-hidden relative z-10 cursor-pointer hover:border-blue-400 transition-colors"
                  onClick={() => setIsAvatarMenuOpen(!isAvatarMenuOpen)}
                >
                  {isUploadingAvatar ? (
                    <div className="flex flex-col items-center justify-center w-full h-full bg-black/50">
                      <div className="w-6 h-6 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                    </div>
                  ) : currentUser?.avatar ? (
                    <img 
                      src={currentUser.avatar} 
                      alt="Avatar" 
                      className="w-full h-full object-cover group-hover:brightness-90 transition" 
                      onError={(e) => {
                        e.currentTarget.onerror = null;
                        e.currentTarget.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(currentUser?.name || 'User')}&background=2563eb&color=fff&size=200`;
                      }}
                    />
                  ) : (
                    <>
                      <Camera size={20} className="text-blue-300" />
                      <span className="text-[9px] font-bold tracking-wide text-blue-200 mt-0.5">Photo</span>
                    </>
                  )}
                </div>
                <button
                  type="button"
                  aria-label="Edit photo"
                  className="absolute -bottom-0.5 -right-0.5 w-6 h-6 sm:w-7 sm:h-7 bg-blue-600 rounded-full flex items-center justify-center text-white border-2 border-[#0b1031] shadow-sm hover:bg-blue-500 transition z-20 cursor-pointer"
                  onClick={() => fileInputRef.current?.click()}
                >
                  <Pencil size={11} className="sm:w-3 sm:h-3" />
                </button>

                {/* Dropdown Menu */}
                {isAvatarMenuOpen && (
                  <div className="absolute top-[74px] sm:top-[90px] left-0 bg-white shadow-xl rounded-xl border border-slate-200 py-1.5 w-40 z-50 animate-in fade-in zoom-in-95 duration-200">
                    {currentUser?.avatar && (
                      <button 
                        onClick={() => {
                          setIsImageViewerOpen(true);
                          setIsAvatarMenuOpen(false);
                        }}
                        className="w-full text-left px-4 py-2 text-xs sm:text-sm font-semibold text-slate-700 hover:bg-slate-50 flex items-center gap-2 cursor-pointer"
                      >
                        View Image
                      </button>
                    )}
                    <button 
                      onClick={() => {
                        fileInputRef.current?.click();
                        setIsAvatarMenuOpen(false);
                      }}
                      className="w-full text-left px-4 py-2 text-xs sm:text-sm font-semibold text-slate-700 hover:bg-slate-50 flex items-center gap-2 cursor-pointer"
                    >
                      Change Image
                    </button>
                    {currentUser?.avatar && (
                      <button 
                        onClick={handleDeleteAvatar}
                        className="w-full text-left px-4 py-2 text-xs sm:text-sm font-semibold text-red-600 hover:bg-red-50 flex items-center gap-2 cursor-pointer"
                      >
                        Delete Image
                      </button>
                    )}
                  </div>
                )}
              </div>

              {/* User Name & Contact */}
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-xl sm:text-2xl font-black tracking-tight text-white truncate">
                    {profile?.name || 'User'}
                  </h1>
                  {currentUser?.roles?.includes('B2B_AGENT') && (
                    <span className={`text-[10px] sm:text-xs px-2 py-0.5 rounded-full font-bold border shrink-0 ${
                      currentUser.agentStatus === 'APPROVED' ? 'bg-emerald-500/15 text-emerald-300 border-emerald-400/30' :
                      currentUser.agentStatus === 'REJECTED' ? 'bg-rose-500/15 text-rose-300 border-rose-400/30' :
                      'bg-amber-500/15 text-amber-300 border-amber-400/30'
                    }`}>
                      {currentUser.agentStatus === 'INCOMPLETE' ? 'PENDING' : (currentUser.agentStatus || 'PENDING')} AGENT
                    </span>
                  )}
                </div>
                <div className="flex flex-col sm:flex-row sm:items-center gap-0.5 sm:gap-4 mt-1 text-xs sm:text-sm font-medium text-blue-100/80">
                  <span className="flex items-center gap-1.5">
                    <Smartphone size={13} className="text-blue-400 shrink-0"/> {profile?.phone || 'Add Phone'}
                  </span>
                  <span className="flex items-center gap-1.5 min-w-0">
                    <User size={13} className="text-blue-400 shrink-0"/> <span className="truncate">{profile?.email}</span>
                  </span>
                </div>
              </div>
            </div>

            {/* Mobile quick logout button */}
            <button
              type="button"
              onClick={() => setIsLogoutModalOpen(true)}
              title="Logout"
              className="lg:hidden shrink-0 inline-flex items-center justify-center w-9 h-9 rounded-xl bg-white/10 hover:bg-red-500/20 border border-white/15 text-blue-100 hover:text-red-300 transition cursor-pointer"
            >
              <LogOut size={16} />
            </button>
          </div>
        </div>
      </div>

      {/* Main Content Card */}
      <div className="max-w-[1200px] mx-auto px-3.5 sm:px-6 -mt-6 sm:-mt-8 relative z-20">
        <div className="bg-white border border-slate-200/90 rounded-2xl shadow-sm flex flex-col lg:flex-row min-h-[540px] items-start overflow-hidden relative">
          
          {/* Navigation — 2x2 grid on mobile (no horizontal scroll), vertical sidebar on desktop */}
          <div className="w-full lg:w-[250px] shrink-0 border-b lg:border-b-0 lg:border-r border-slate-200/80 bg-white lg:bg-slate-50/70 p-2 lg:p-5 flex flex-col lg:sticky lg:top-[80px] lg:self-stretch z-20">
            <div className="px-3 mb-3 hidden lg:block">
              <p className="text-[11px] font-black text-slate-400 uppercase tracking-widest">My Account</p>
            </div>
            
            <nav className="grid grid-cols-2 lg:flex lg:flex-col gap-1.5 lg:gap-1 w-full">
              <button 
                onClick={() => setActiveTab('profile')}
                className={`flex items-center justify-center lg:justify-start gap-2 lg:gap-3 px-3 py-2.5 lg:px-4 lg:py-3 rounded-xl text-xs lg:text-sm font-bold transition-all cursor-pointer ${
                  activeTab === 'profile' 
                    ? 'bg-blue-600 text-white shadow-sm shadow-blue-600/20' 
                    : 'text-slate-600 bg-slate-50 lg:bg-transparent hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <User size={16} className="shrink-0" /> <span>My Profile</span>
              </button>
              <button 
                onClick={() => setActiveTab('travellers')}
                className={`flex items-center justify-center lg:justify-start gap-2 lg:gap-3 px-3 py-2.5 lg:px-4 lg:py-3 rounded-xl text-xs lg:text-sm font-bold transition-all cursor-pointer ${
                  activeTab === 'travellers' 
                    ? 'bg-blue-600 text-white shadow-sm shadow-blue-600/20' 
                    : 'text-slate-600 bg-slate-50 lg:bg-transparent hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <Users size={16} className="shrink-0" /> <span className="truncate">Co-Travellers</span>
              </button>
              <button 
                onClick={() => setActiveTab('devices')}
                className={`flex items-center justify-center lg:justify-start gap-2 lg:gap-3 px-3 py-2.5 lg:px-4 lg:py-3 rounded-xl text-xs lg:text-sm font-bold transition-all cursor-pointer ${
                  activeTab === 'devices' 
                    ? 'bg-blue-600 text-white shadow-sm shadow-blue-600/20' 
                    : 'text-slate-600 bg-slate-50 lg:bg-transparent hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <Smartphone size={16} className="shrink-0" /> <span>Devices</span>
              </button>
              <button 
                onClick={() => setActiveTab('properties')}
                className={`flex items-center justify-center lg:justify-start gap-2 lg:gap-3 px-3 py-2.5 lg:px-4 lg:py-3 rounded-xl text-xs lg:text-sm font-bold transition-all cursor-pointer ${
                  activeTab === 'properties' 
                    ? 'bg-blue-600 text-white shadow-sm shadow-blue-600/20' 
                    : 'text-slate-600 bg-slate-50 lg:bg-transparent hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <Building2 size={16} className="shrink-0" /> <span>Properties</span>
              </button>
            </nav>

            <div className="mt-auto pt-4 space-y-1 shrink-0 hidden lg:block">
              <div className="border-t border-slate-200 my-4"></div>
              <button 
                onClick={() => setIsLogoutModalOpen(true)}
                className="w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-bold text-slate-600 hover:bg-red-50 hover:text-red-600 transition cursor-pointer"
              >
                <LogOut size={17} /> Logout
              </button>
              <button className="w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-bold text-slate-600 hover:bg-slate-100 transition cursor-pointer">
                <KeyRound size={17} /> Reset Password
              </button>
            </div>
          </div>

          {/* Right Content Area */}
          <div className="flex-1 p-4 sm:p-6 lg:p-8 w-full relative z-10">
            
            {activeTab === 'profile' && (
              <>
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6 lg:mb-8 pb-4 lg:pb-6 border-b border-gray-200/60">
                  <h2 className="text-xl lg:text-2xl font-black text-gray-900 tracking-tight">My Profile</h2>
                  {(currentUser?.roles?.includes('B2B_AGENT') || currentUser?.roles?.includes('SUPPLIER_AGENT')) &&
                    currentUser?.agentStatus === 'APPROVED' &&
                    !(currentUser?.roles?.includes('B2B_AGENT') && currentUser?.roles?.includes('SUPPLIER_AGENT')) && (
                      (profile as any)?.pendingRoleRequest || (currentUser as any)?.pendingRoleRequest ? (
                        <span className="text-xs font-bold px-3 py-1.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200">
                          ⏳ {((profile as any)?.pendingRoleRequest || (currentUser as any)?.pendingRoleRequest) === 'SUPPLIER_AGENT' ? 'Supplier' : 'B2B Agent'} Access Pending Approval
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={async () => {
                            const requestedRole = currentUser?.roles?.includes('B2B_AGENT') ? 'SUPPLIER_AGENT' : 'B2B_AGENT';
                            try {
                              await api.post('/api/users/request-role-upgrade', { requestedRole });
                              toast.success('Request sent to Admin for approval!');
                              setProfile((prev: any) => prev ? { ...prev, pendingRoleRequest: requestedRole } : prev);
                            } catch (err: any) {
                              toast.error(err.response?.data?.message || 'Failed to send request');
                            }
                          }}
                          className="text-xs font-bold px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm transition cursor-pointer"
                        >
                          {currentUser?.roles?.includes('B2B_AGENT') ? '+ Request Supplier Access' : '+ Request B2B Agent Access'}
                        </button>
                      )
                  )}
                </div>

            {/* General Information */}
            <div className="mb-8 lg:mb-10">
              <h3 className="font-bold text-base lg:text-lg text-gray-900 mb-4 lg:mb-5 flex items-center gap-2"><User size={20} className="text-blue-600"/> General Information</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 lg:gap-5">
                <div className="bg-gray-50/50 hover:bg-gray-50 focus-within:bg-white border border-gray-200 focus-within:border-blue-500 focus-within:ring-4 focus-within:ring-blue-500/10 transition-all rounded-xl p-3.5">
                  <label className="block text-[11px] font-black text-gray-400 uppercase tracking-widest mb-1">First & Middle Name</label>
                  <input 
                    type="text" 
                    name="firstName"
                    value={formState.firstName}
                    onChange={handleChange}
                    className="w-full bg-transparent font-bold text-gray-900 focus:outline-none text-base"
                  />
                </div>
                <div className="bg-gray-50/50 hover:bg-gray-50 focus-within:bg-white border border-gray-200 focus-within:border-blue-500 focus-within:ring-4 focus-within:ring-blue-500/10 transition-all rounded-xl p-3.5">
                  <label className="block text-[11px] font-black text-gray-400 uppercase tracking-widest mb-1">Last Name</label>
                  <input 
                    type="text" 
                    name="lastName"
                    value={formState.lastName}
                    onChange={handleChange}
                    className="w-full bg-transparent font-bold text-gray-900 focus:outline-none text-base"
                  />
                </div>
                
                <div className="bg-gray-50/50 hover:bg-gray-50 focus-within:bg-white border border-gray-200 focus-within:border-blue-500 focus-within:ring-4 focus-within:ring-blue-500/10 transition-all rounded-xl p-3.5">
                  <div className="w-full">
                    <label className="block text-[11px] font-black text-gray-400 uppercase tracking-widest mb-1.5">Gender</label>
                    <Dropdown 
                      value={formState.gender} 
                      onChange={(val) => setFormState(prev => ({ ...prev, gender: val }))} 
                      options={[
                        { value: 'Male', label: 'Male' },
                        { value: 'Female', label: 'Female' },
                        { value: 'Other', label: 'Other' },
                      ]}
                      placeholder="Select Gender"
                    />
                  </div>
                </div>
                
                <div className="bg-gray-50/50 hover:bg-gray-50 focus-within:bg-white border border-gray-200 focus-within:border-blue-500 focus-within:ring-4 focus-within:ring-blue-500/10 transition-all rounded-xl p-3.5 flex justify-between items-center">
                  <div className="w-full">
                    <label className="block text-[11px] font-black text-gray-400 uppercase tracking-widest mb-1">Nationality</label>
                    <input 
                      type="text"
                      name="nationality"
                      value={formState.nationality}
                      onChange={handleChange}
                      placeholder="e.g. Indian"
                      className="w-full bg-transparent font-bold text-gray-900 focus:outline-none text-base placeholder:font-normal placeholder:text-gray-400"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Contact Details */}
            <div className="mb-10">
              <h3 className="font-bold text-lg text-gray-900 mb-1 flex items-center gap-2"><Smartphone size={20} className="text-blue-600"/> Contact Details</h3>
              <p className="text-sm text-gray-500 mb-5 ml-7">Add contact information to receive booking details & other alerts</p>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 lg:gap-5">
                <div className="bg-gray-50/50 hover:bg-gray-50 focus-within:bg-white border border-gray-200 focus-within:border-blue-500 focus-within:ring-4 focus-within:ring-blue-500/10 transition-all rounded-xl p-3.5 flex justify-between items-center group">
                  <div className="w-full pr-4">
                    <label className="block text-[11px] font-black text-gray-400 uppercase tracking-widest mb-1">Mobile Number</label>
                    <input 
                      type="text" 
                      name="phone"
                      value={formState.phone}
                      onChange={handleChange}
                      className="w-full bg-transparent font-bold text-gray-900 focus:outline-none text-base"
                    />
                  </div>
                  <button className="text-blue-600 font-bold text-xs bg-blue-50 px-3 py-1.5 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity">Edit</button>
                </div>
                <div className="bg-gray-50/50 border border-gray-200 rounded-xl p-3.5 flex justify-between items-center relative overflow-hidden">
                  <div className="absolute top-0 right-0 p-2 text-green-500"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path><polyline points="22 4 12 14.01 9 11.01"></polyline></svg></div>
                  <div className="w-full pr-4 relative z-10">
                    <label className="block text-[11px] font-black text-gray-400 uppercase tracking-widest mb-1">Email ID</label>
                    <input 
                      type="email" 
                      name="email"
                      value={formState.email}
                      disabled
                      className="w-full bg-transparent font-bold text-gray-700 focus:outline-none text-base"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Documents Details */}
            <div>
              <h3 className="font-bold text-lg text-gray-900 mb-1 flex items-center gap-2"><KeyRound size={20} className="text-blue-600"/> Documents Details</h3>
              <p className="text-sm text-gray-500 mb-5 ml-7">Add your documents for seamless international and domestic travel.</p>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 lg:gap-5 mb-4 lg:mb-5">
                <div className="bg-gray-50/50 hover:bg-gray-50 focus-within:bg-white border border-gray-200 focus-within:border-blue-500 focus-within:ring-4 focus-within:ring-blue-500/10 transition-all rounded-xl p-3.5">
                  <label className="block text-[11px] font-black text-gray-400 uppercase tracking-widest mb-1">Passport Number</label>
                  <input 
                    type="text" 
                    name="passportNumber"
                    value={formState.passportNumber}
                    onChange={handleChange}
                    className="w-full bg-transparent font-bold text-gray-900 focus:outline-none text-base"
                  />
                </div>
                <div className="bg-gray-50/50 hover:bg-gray-50 focus-within:bg-white border border-gray-200 focus-within:border-blue-500 focus-within:ring-4 focus-within:ring-blue-500/10 transition-all rounded-xl p-3.5">
                  <label className="block text-[11px] font-black text-gray-400 uppercase tracking-widest mb-1">Issuing Country</label>
                  <input 
                    type="text" 
                    name="issuingCountry"
                    value={formState.issuingCountry}
                    onChange={handleChange}
                    className="w-full bg-transparent font-bold text-gray-900 focus:outline-none text-base"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 lg:gap-5">
                <div className="bg-gray-50/50 hover:bg-gray-50 focus-within:bg-white border border-gray-200 focus-within:border-blue-500 focus-within:ring-4 focus-within:ring-blue-500/10 transition-all rounded-xl p-3.5">
                  <label className="block text-[11px] font-black text-gray-400 uppercase tracking-widest mb-1">Passport Expiry Date</label>
                  <DOBCalendar 
                    value={formState.passportExpiry}
                    onChange={(val) => setFormState(prev => ({ ...prev, passportExpiry: val }))}
                    placeholder="dd-mm-yyyy"
                    dropdownPosition="top"
                  />
                </div>
                <div className="bg-gray-50/50 hover:bg-gray-50 focus-within:bg-white border border-gray-200 focus-within:border-blue-500 focus-within:ring-4 focus-within:ring-blue-500/10 transition-all rounded-xl p-3.5">
                  <label className="block text-[11px] font-black text-gray-400 uppercase tracking-widest mb-1">PAN Card Number</label>
                  <input 
                    type="text" 
                    name="panNumber"
                    value={formState.panNumber}
                    onChange={handleChange}
                    className="w-full bg-transparent font-bold text-gray-900 focus:outline-none uppercase text-base"
                  />
                </div>
                </div>
              </div>

              <div className="mt-8 flex justify-end">
                <button 
                  onClick={() => handleUpdate()}
                  className="w-full sm:w-auto bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white shadow-lg shadow-blue-500/30 px-6 lg:px-8 py-2.5 rounded-xl font-bold text-sm transition-all hover:scale-105 active:scale-95"
                >
                  SAVE CHANGES
                </button>
              </div>
            </>
          )}

            {activeTab === 'travellers' && (
              <div className="flex flex-col items-center justify-center h-full py-24 text-center">
                <Users size={80} className="text-gray-200 mb-6" />
                <h2 className="text-3xl font-black text-gray-900 mb-3">Co-Travellers</h2>
                <p className="text-gray-500 font-medium max-w-md mx-auto mb-8">This feature is currently under development. Soon you'll be able to manage your frequent co-travellers here.</p>
                <span className="bg-blue-100 text-blue-700 text-sm font-black px-6 py-2 rounded-full uppercase tracking-widest shadow-sm">Coming Soon</span>
              </div>
            )}

            {activeTab === 'devices' && (
              <div className="flex flex-col items-center justify-center h-full py-24 text-center">
                <Smartphone size={80} className="text-gray-200 mb-6" />
                <h2 className="text-3xl font-black text-gray-900 mb-3">Logged In Devices</h2>
                <p className="text-gray-500 font-medium max-w-md mx-auto mb-8">This feature is currently under development. Soon you'll be able to manage your logged-in sessions and devices securely.</p>
                <span className="bg-blue-100 text-blue-700 text-sm font-black px-6 py-2 rounded-full uppercase tracking-widest shadow-sm">Coming Soon</span>
              </div>
            )}

            {activeTab === 'properties' && (
              <div>
                <div className="flex justify-between items-center mb-8">
                  <h2 className="text-2xl font-black text-gray-900">My Registered Properties</h2>
                  <button onClick={() => navigate('/partner/connect')} className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2 rounded font-bold text-sm transition">
                    + Add New Property
                  </button>
                </div>

                {loadingProperties ? (
                  <p className="text-gray-500 font-medium">Loading properties...</p>
                ) : myProperties.length === 0 ? (
                  <div className="text-center py-12 bg-gray-50 rounded-xl border border-gray-200">
                    <Building2 size={48} className="mx-auto text-gray-300 mb-4" />
                    <h3 className="text-lg font-bold text-gray-900">No properties listed yet</h3>
                    <p className="text-gray-500 text-sm mt-1">Start growing your business by listing a property.</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {myProperties.map((hotel) => (
                      <div key={hotel._id} className="border border-gray-200 rounded-xl p-4 flex gap-4 hover:shadow-md transition bg-white">
                        <img src={hotel.images[0] || 'https://via.placeholder.com/150'} alt={hotel.name} className="w-32 h-32 object-cover rounded-lg" />
                        <div className="flex-1 flex flex-col">
                          <div className="flex justify-between">
                            <h3 className="text-lg font-black text-gray-900">{hotel.name}</h3>
                            <span className="font-bold text-gray-900">₹{hotel.pricePerNight} <span className="text-xs text-gray-500 font-normal">/ night</span></span>
                          </div>
                          <p className="text-sm text-gray-500 mt-1">{hotel.city}, {hotel.address}</p>
                          <div className="mt-auto flex gap-2">
                            <span className="bg-green-100 text-green-700 text-xs font-bold px-2 py-1 rounded">Active</span>
                            <span className="bg-gray-100 text-gray-700 text-xs font-bold px-2 py-1 rounded">{hotel.amenities.length} Amenities</span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            </div>
          </div>
        </div>
      </div>

      {/* Mobile Avatar Action Sheet */}
      {isMobileAvatarMenuOpen && (
        <div
          className="sm:hidden fixed inset-0 z-[250] bg-black/50 backdrop-blur-[1px] flex items-end justify-center"
          onClick={() => setIsMobileAvatarMenuOpen(false)}
        >
          <div
            className="w-full bg-white rounded-t-2xl p-4 pb-8 space-y-1.5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-10 h-1 bg-slate-200 rounded-full mx-auto mb-3" />
            {currentUser?.avatar && (
              <button
                type="button"
                onClick={() => {
                  setIsMobileAvatarMenuOpen(false);
                  setIsImageViewerOpen(true);
                }}
                className="w-full text-left px-4 py-3 rounded-xl text-sm font-semibold text-[#0F172A] hover:bg-slate-50 cursor-pointer"
              >
                View Photo
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setIsMobileAvatarMenuOpen(false);
                fileInputRef.current?.click();
              }}
              className="w-full text-left px-4 py-3 rounded-xl text-sm font-semibold text-[#0066FF] hover:bg-blue-50 cursor-pointer"
            >
              {currentUser?.avatar ? 'Change Photo' : 'Upload Photo'}
            </button>
            {currentUser?.avatar && (
              <button
                type="button"
                onClick={() => {
                  setIsMobileAvatarMenuOpen(false);
                  handleDeleteAvatar();
                }}
                className="w-full text-left px-4 py-3 rounded-xl text-sm font-semibold text-red-600 hover:bg-red-50 cursor-pointer"
              >
                Remove Photo
              </button>
            )}
            <button
              type="button"
              onClick={() => setIsMobileAvatarMenuOpen(false)}
              className="w-full text-center px-4 py-2.5 mt-2 rounded-xl text-sm font-semibold text-[#64748B] bg-slate-100 cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Logout Confirmation Modal */}
      <ConfirmModal
        isOpen={isLogoutModalOpen}
        title="Log out?"
        message="Are you sure you want to log out of your TrippeChalo account?"
        confirmText="Log Out"
        cancelText="Stay Logged In"
        isDestructive={true}
        onCancel={() => setIsLogoutModalOpen(false)}
        onConfirm={() => {
          setIsLogoutModalOpen(false);
          handleLogout();
        }}
      />
    </div>
  );
}
