import React, { useState, useEffect } from 'react';
import { 
  Plus, Server, CheckCircle, XCircle, Activity, Key, Copy, Eye, EyeOff, 
  Download, ExternalLink, Edit, Trash2, Printer, FileText,
  Search, Ticket, Calendar, Plane, User as UserIcon, RefreshCw, CheckCheck, Clock, ShieldCheck, ArrowRight,
  Filter, X, ArrowUpDown, Wallet, History, ArrowDownLeft, ArrowUpRight, FileSpreadsheet
} from 'lucide-react';
import api from '../../../services/api';
import toast from 'react-hot-toast';
import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';
import ConfirmModal from '../../../components/ui/ConfirmModal';
import Dropdown from '../../../components/ui/Dropdown';
import DOBCalendar from '../../../components/ui/DOBCalendar';

interface B2BWalletTx {
  _id: string;
  partnerId: string;
  transactionType: 'DEBIT' | 'CREDIT' | 'ADJUSTMENT' | 'REVERSAL';
  amount: number;
  currency: string;
  balanceBefore: number;
  balanceAfter: number;
  referenceId: string;
  bookingRef?: string;
  description?: string;
  performedBy?: string;
  status: 'PENDING' | 'POSTED' | 'VOIDED';
  createdAt: string;
}

interface B2BClient {
  _id: string;
  companyName: string;
  contactName: string;
  email: string;
  username?: string;
  password?: string;
  basicAuthKey?: string;
  auth_channel?: string;
  testApiKey: string;
  liveApiKey: string;
  status: 'Pending' | 'Testing' | 'Live' | 'Suspended';
  isVerified?: boolean;
  apiWalletBalance: number;
  rateLimitPerMinute: number;
  markupPercentage: number;
  allowedIPs?: string[];
  createdAt: string;
  totalBookings?: number;
  testBookings?: number;
  liveBookings?: number;
}

interface PartnerBookingPassenger {
  name: string;
  gender?: string;
  type?: string;
  status?: string;
}

interface PartnerBooking {
  _id: string;
  bookingId: string;
  type: string;
  status: string;
  isTestBooking?: boolean;
  totalAmount: number;
  date: string;
  createdAt: string;
  details?: {
    airline?: string;
    flightNo?: string;
    from?: string;
    to?: string;
    pnr?: string;
    isTestBooking?: boolean;
    travelDate?: string;
    departureTime?: string;
    arrivalTime?: string;
    passengers?: PartnerBookingPassenger[];
    b2bClientId?: string;
    b2bCompanyName?: string;
  };
}

export default function AdminB2BPartners() {
  const [partners, setPartners] = useState<B2BClient[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Modal states
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingPartner, setEditingPartner] = useState<B2BClient | null>(null);
  const [isDocsModalOpen, setIsDocsModalOpen] = useState(false);
  const [selectedPartner, setSelectedPartner] = useState<B2BClient | null>(null);
  const [isDocViewerOpen, setIsDocViewerOpen] = useState(false);
  const [docViewerPartner, setDocViewerPartner] = useState<B2BClient | null>(null);
  const [docViewerEnv, setDocViewerEnv] = useState<'test' | 'live'>('test');
  const [partnerToDelete, setPartnerToDelete] = useState<B2BClient | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // Search, Filter & Sort states for partners list
  const [partnerSearch, setPartnerSearch] = useState('');
  const [partnerStatusFilter, setPartnerStatusFilter] = useState<'ALL' | 'Testing' | 'Live' | 'Pending' | 'Suspended'>('ALL');
  const [partnerSortBy, setPartnerSortBy] = useState<'newest' | 'name' | 'bookings' | 'wallet'>('newest');

  // Partner Bookings verification modal states
  const [isBookingsModalOpen, setIsBookingsModalOpen] = useState(false);
  const [partnerForBookings, setPartnerForBookings] = useState<B2BClient | null>(null);
  const [partnerBookings, setPartnerBookings] = useState<PartnerBooking[]>([]);
  const [bookingsLoading, setBookingsLoading] = useState(false);
  const [bookingSearchQuery, setBookingSearchQuery] = useState('');
  const [bookingFilterTab, setBookingFilterTab] = useState<'TEST' | 'LIVE'>('TEST');
  const [bookingDateFilter, setBookingDateFilter] = useState('');
  const [bookingMonthFilter, setBookingMonthFilter] = useState('');
  const [bookingYearFilter, setBookingYearFilter] = useState('');
  const [isPromotingPartner, setIsPromotingPartner] = useState(false);
  const [envSwitchConfirm, setEnvSwitchConfirm] = useState<{ partner: B2BClient; targetEnv: 'Live' | 'Testing' } | null>(null);
  
  // Form state
  const [formData, setFormData] = useState({
    companyName: '',
    contactName: '',
    email: '',
    username: '',
    password: '',
    status: 'Testing' as 'Pending' | 'Testing' | 'Live' | 'Suspended',
    isVerified: false,
    rateLimitPerMinute: 60,
    markupPercentage: 0,
    apiWalletBalance: 0,
    allowedIPs: ''
  });

  // UI state
  const [showTestKey, setShowTestKey] = useState(false);
  const [showLiveKey, setShowLiveKey] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  // Holds one-time plaintext credentials returned on create or password reset (never fetched from DB)
  const [ephemeralCredentials, setEphemeralCredentials] = useState<
    Record<string, { username: string; password: string; basicAuthKey: string; portalEmail?: string; portalPassword?: string }>
  >({});
  const [isResettingPassword, setIsResettingPassword] = useState(false);
  const [sandboxFlights, setSandboxFlights] = useState<any[]>([]);

  // Partner Wallet Ledger Modal state
  const [isWalletModalOpen, setIsWalletModalOpen] = useState(false);
  const [walletPartner, setWalletPartner] = useState<B2BClient | null>(null);
  const [walletTransactions, setWalletTransactions] = useState<B2BWalletTx[]>([]);
  const [walletLoading, setWalletLoading] = useState(false);
  const [walletFilterTab, setWalletFilterTab] = useState<'ALL' | 'DEBIT' | 'CREDIT' | 'ADJUSTMENT'>('ALL');
  const [isTopUpOpen, setIsTopUpOpen] = useState(false);
  const [adjustAmount, setAdjustAmount] = useState('');
  const [adjustType, setAdjustType] = useState<'CREDIT' | 'DEBIT' | 'SET'>('CREDIT');
  const [adjustReason, setAdjustReason] = useState('');
  const [isSubmittingAdjust, setIsSubmittingAdjust] = useState(false);

  const fetchWalletTransactions = async (partnerId: string) => {
    try {
      setWalletLoading(true);
      const res = await api.get(`/api/admin/b2b-clients/${partnerId}/wallet-transactions?limit=100`);
      if (res.data.success) {
        setWalletTransactions(res.data.data || []);
      }
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Failed to fetch wallet transactions');
    } finally {
      setWalletLoading(false);
    }
  };

  const openWalletModal = (partner: B2BClient) => {
    setWalletPartner(partner);
    setIsWalletModalOpen(true);
    setIsTopUpOpen(false);
    setAdjustAmount('');
    setAdjustReason('');
    fetchWalletTransactions(partner._id);
  };

  const handleWalletAdjustment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!walletPartner) return;
    const num = Number(adjustAmount);
    if (isNaN(num) || num <= 0) {
      toast.error('Please enter a valid positive amount');
      return;
    }
    let targetBalance = walletPartner.apiWalletBalance;
    if (adjustType === 'CREDIT') {
      targetBalance += num;
    } else if (adjustType === 'DEBIT') {
      if (targetBalance < num) {
        toast.error(`Insufficient balance. Current: ₹${targetBalance}, Debit: ₹${num}`);
        return;
      }
      targetBalance -= num;
    } else if (adjustType === 'SET') {
      targetBalance = num;
    }

    try {
      setIsSubmittingAdjust(true);
      const res = await api.put(`/api/admin/b2b-clients/${walletPartner._id}`, {
        apiWalletBalance: targetBalance,
      });
      if (res.data.success) {
        const updated = res.data.data;
        if (res.data.portalCredentials) {
          setEphemeralCredentials((prev: any) => ({
            ...prev,
            [updated._id]: {
              ...(prev[updated._id] || {}),
              portalEmail: res.data.portalCredentials.email,
              portalPassword: res.data.portalCredentials.password,
            },
          }));
        }
        toast.success(`Wallet updated! New balance: ₹${updated.apiWalletBalance.toLocaleString('en-IN')}`);
        setWalletPartner(updated);
        setPartners((prev) => prev.map((p) => (p._id === updated._id ? updated : p)));
        setIsTopUpOpen(false);
        setAdjustAmount('');
        setAdjustReason('');
        await fetchWalletTransactions(updated._id);
      }
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Failed to adjust wallet');
    } finally {
      setIsSubmittingAdjust(false);
    }
  };

  const exportWalletTransactionsToCSV = () => {
    if (!walletPartner || walletTransactions.length === 0) return;
    const headers = ['Date', 'Type', 'Amount (INR)', 'Balance Before', 'Balance After', 'Reference ID', 'Description', 'Status'];
    const rows = walletTransactions.map(tx => [
      new Date(tx.createdAt).toLocaleString('en-IN'),
      tx.transactionType,
      tx.amount,
      tx.balanceBefore,
      tx.balanceAfter,
      `"${tx.referenceId}"`,
      `"${(tx.description || '').replace(/"/g, '""')}"`,
      tx.status
    ]);
    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `Wallet_Ledger_${walletPartner.companyName.replace(/\s+/g, '_')}_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const fetchPartners = async () => {
    try {
      setLoading(true);
      const res = await api.get('/api/admin/b2b-clients');
      if (res.data.success) {
        setPartners(res.data.data);
      }
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Failed to fetch partners');
    } finally {
      setLoading(false);
    }
  };

  const fetchSandboxFlights = async () => {
    try {
      const res = await api.get('/api/series-fares?isTestFlight=true&status=Active');
      const list = Array.isArray(res.data) ? res.data : (res.data?.data || []);
      setSandboxFlights(list.filter((f: any) => (f.availableSeats ?? 0) > 0 && !f.isArchived));
    } catch {
      // silent fallback
    }
  };

  useEffect(() => {
    fetchPartners();
    fetchSandboxFlights();
  }, []);

  const fetchPartnerBookings = async (partnerId: string) => {
    try {
      setBookingsLoading(true);
      const res = await api.get(`/api/admin/b2b-clients/${partnerId}/bookings`);
      if (res.data.success) {
        setPartnerBookings(res.data.data || []);
      }
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Failed to fetch partner bookings');
    } finally {
      setBookingsLoading(false);
    }
  };

  const openBookingsModal = (partner: B2BClient) => {
    setPartnerForBookings(partner);
    setBookingSearchQuery('');
    setBookingFilterTab(partner.status === 'Live' ? 'LIVE' : 'TEST');
    setIsBookingsModalOpen(true);
    fetchPartnerBookings(partner._id);
  };

  const handleUpdatePartnerEnv = async (partner: B2BClient, targetStatus: 'Live' | 'Testing') => {
    try {
      setIsPromotingPartner(true);
      const res = await api.put(`/api/admin/b2b-clients/${partner._id}`, {
        status: targetStatus,
        isVerified: targetStatus === 'Live',
      });
      if (res.data.success) {
        toast.success(
          targetStatus === 'Live'
            ? `Partner "${partner.companyName}" upgraded to LIVE PRODUCTION!`
            : `Partner "${partner.companyName}" switched back to TESTING (Sandbox) mode.`
        );
        const updated = res.data.data;
        if (res.data.portalCredentials) {
          setEphemeralCredentials((prev: any) => ({
            ...prev,
            [updated._id]: {
              ...(prev[updated._id] || {}),
              portalEmail: res.data.portalCredentials.email,
              portalPassword: res.data.portalCredentials.password,
            },
          }));
        }
        setPartners((prev) => prev.map((p) => (p._id === updated._id ? { ...p, ...updated } : p)));
        setPartnerForBookings((prev) => (prev ? { ...prev, ...updated } : null));
      }
    } catch (error: any) {
      toast.error(error.response?.data?.error || `Failed to switch partner to ${targetStatus}`);
    } finally {
      setIsPromotingPartner(false);
    }
  };

  const handlePromoteToLive = (partner: B2BClient) => handleUpdatePartnerEnv(partner, 'Live');

  const copyVerificationSnippet = (booking: PartnerBooking) => {
    const isTest = booking.isTestBooking || booking.details?.isTestBooking;
    const pnr = booking.details?.pnr || 'N/A';
    const sector = `${booking.details?.from || 'DEL'} ➔ ${booking.details?.to || 'BOM'}`;
    const flight = `${booking.details?.airline || 'Airline'} ${booking.details?.flightNo || ''}`.trim();
    const paxList = booking.details?.passengers?.map(p => p.name).join(', ') || 'N/A';
    const bookingDate = new Date(booking.createdAt || booking.date).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
    const text = `✅ TrippeChalo India B2B API Booking Verified:\n• Partner: ${partnerForBookings?.companyName || 'B2B Partner'}\n• Environment: ${isTest ? 'Sandbox / Testing' : 'Live Production'}\n• PNR: ${pnr}\n• Booking ID: ${booking.bookingId}\n• Sector: ${sector}\n• Flight: ${flight}\n• Booking Date: ${bookingDate}\n• Passengers: ${paxList}\n• Status: CONFIRMED in Database`;

    navigator.clipboard.writeText(text);
    toast.success('Verification report copied to clipboard!');
  };

  const formatDateGroupHeading = (dateStr: string) => {
    if (!dateStr) return 'Unknown Date';
    const targetDate = new Date(dateStr);
    const today = new Date();
    const yesterday = new Date();
    yesterday.setDate(today.getDate() - 1);

    const isToday = targetDate.toDateString() === today.toDateString();
    const isYesterday = targetDate.toDateString() === yesterday.toDateString();

    const formatted = targetDate.toLocaleDateString('en-GB', {
      weekday: 'short',
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    });

    if (isToday) return `Today • ${formatted}`;
    if (isYesterday) return `Yesterday • ${formatted}`;
    return formatted;
  };

  const handleOpenAddModal = () => {
    setEditingPartner(null);
    setFormData({
      companyName: '',
      contactName: '',
      email: '',
      username: '',
      password: '',
      status: 'Testing',
      isVerified: false,
      rateLimitPerMinute: 60,
      markupPercentage: 0,
      apiWalletBalance: 0,
      allowedIPs: ''
    });
    setIsAddModalOpen(true);
  };

  const handleOpenEditModal = (partner: B2BClient) => {
    setEditingPartner(partner);
    setFormData({
      companyName: partner.companyName || '',
      contactName: partner.contactName || '',
      email: partner.email || '',
      username: partner.username || '',
      password: '',
      status: partner.status || 'Testing',
      isVerified: partner.isVerified ?? (partner.status === 'Live'),
      rateLimitPerMinute: partner.rateLimitPerMinute || 60,
      markupPercentage: partner.markupPercentage || 0,
      apiWalletBalance: partner.apiWalletBalance || 0,
      allowedIPs: Array.isArray(partner.allowedIPs) ? partner.allowedIPs.join(', ') : ''
    });
    setIsAddModalOpen(true);
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const parsedIPs = formData.allowedIPs
        ? formData.allowedIPs.split(',').map((s) => s.trim()).filter(Boolean)
        : [];

      if (editingPartner) {
        // UPDATE EXISTING PARTNER (omit empty password so existing hash stays untouched)
        const payload: any = { ...formData, allowedIPs: parsedIPs };
        if (!payload.password || !payload.password.trim()) {
          delete payload.password;
        }
        const res = await api.put(`/api/admin/b2b-clients/${editingPartner._id}`, payload);
        if (res.data.success) {
          const updated = res.data.data;
        if (res.data.portalCredentials) {
          setEphemeralCredentials((prev: any) => ({
            ...prev,
            [updated._id]: {
              ...(prev[updated._id] || {}),
              portalEmail: res.data.portalCredentials.email,
              portalPassword: res.data.portalCredentials.password,
            },
          }));
        }
          if (res.data.issuedCredentials) {
            setEphemeralCredentials((prev) => ({ ...prev, [updated._id]: res.data.issuedCredentials }));
            toast.success(`Partner "${updated.companyName}" updated & password rotated (one-time view ready)!`);
          } else {
            toast.success(`Partner "${updated.companyName}" updated successfully!`);
          }
          setPartners(prev => prev.map(p => p._id === updated._id ? updated : p));
          setIsAddModalOpen(false);
          setEditingPartner(null);
          if (selectedPartner?._id === updated._id) {
            setSelectedPartner(updated);
          }
        }
      } else {
        // CREATE NEW PARTNER
        const payload: any = { ...formData, allowedIPs: parsedIPs };
        const res = await api.post('/api/admin/b2b-clients', payload);
        if (res.data.success) {
          const created = res.data.data;
          if (res.data.issuedCredentials) {
            setEphemeralCredentials((prev) => ({ ...prev, [created._id]: res.data.issuedCredentials }));
          }
          toast.success(`B2B Partner "${created.companyName}" onboarded! Save one-time password now.`);
          setPartners(prev => [created, ...prev]);
          setIsAddModalOpen(false);
          openDocs(created);
        }
      }
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Failed to save partner');
    }
  };

  const handleResetPartnerPassword = async (partner: B2BClient) => {
    try {
      setIsResettingPassword(true);
      const res = await api.post(`/api/admin/b2b-clients/${partner._id}/reset-password`);
      if (res.data.success && res.data.issuedCredentials) {
        setEphemeralCredentials((prev) => ({ ...prev, [partner._id]: res.data.issuedCredentials }));
        setShowPassword(true);
        toast.success('New one-time password generated! Copy it now — old tokens were revoked.');
      }
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Failed to reset partner password');
    } finally {
      setIsResettingPassword(false);
    }
  };

  const handleDeletePartner = (partner: B2BClient) => {
    setPartnerToDelete(partner);
  };

  const confirmDeletePartner = async () => {
    if (!partnerToDelete) return;
    try {
      setIsDeleting(true);
      const res = await api.delete(`/api/admin/b2b-clients/${partnerToDelete._id}`);
      if (res.data.success) {
        toast.success(`Partner "${partnerToDelete.companyName}" deleted and all API access revoked.`);
        setPartners(prev => prev.filter(p => p._id !== partnerToDelete._id));
      }
    } catch (error: any) {
      console.error('Failed to delete partner', error);
      toast.error(error.response?.data?.error || 'Failed to delete partner');
    } finally {
      setIsDeleting(false);
      setPartnerToDelete(null);
    }
  };

  const copyToClipboard = (text: string) => {

    navigator.clipboard.writeText(text);
    toast.success('Copied to clipboard!');
  };

  const copyWelcomeKit = (partner: B2BClient) => {
    const oneTime = ephemeralCredentials[partner._id];
    const displayPass = oneTime?.password || '<HASHED - RESET PASSWORD IN ADMIN TO ISSUE NEW>';
    const text = `=========================================
TrippeChalo India B2B Flight API - Access Details
=========================================
Company: ${partner.companyName}
Contact: ${partner.contactName} (${partner.email})

── STEP 1: GET YOUR TOKEN ──
URL:  POST /api/v1/b2b/oauth2/tokens

Send this in body (JSON):
{
  "username": "${partner.username || 'N/A'}",
  "password": "${displayPass}"
}

You will receive a "tokenId" in response.
This token is valid for 24 hours.

── STEP 2: USE TOKEN TO SEARCH & BOOK ──
Add this header in every request:
  Authorization: Bearer <your_tokenId>

Available APIs:
  GET  /api/v1/b2b/flights/sectors    → See available routes
  POST /api/v1/b2b/flights/search     → Search flights
  POST /api/v1/b2b/flights/book       → Book a flight

── YOUR CREDENTIALS ──
Username:  ${partner.username || 'N/A'}
Password:  ${displayPass}
API Key:   ${partner.testApiKey}

Note: Keep these credentials safe. Do not share publicly.
=========================================`;
    navigator.clipboard.writeText(text);
    toast.success('Partner Access Details copied to clipboard!');
  };


  const getServerUrl = () => {
    if (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') {
      return `${window.location.protocol}//${window.location.hostname}:5000`;
    }
    return import.meta.env.VITE_API_URL || 'https://api.yatramandi.com';
  };

  const generateDocumentHtml = (partner: B2BClient, env: 'test' | 'live' = 'test', isDocDownload: boolean = false, isPreviewInModal: boolean = false) => {
    const serverUrl = getServerUrl();
    const isLive = env === 'live';
    const apiKey = isLive ? partner.liveApiKey : partner.testApiKey;
    const oneTimePassword = ephemeralCredentials[partner._id]?.password;
    const docPasswordText = oneTimePassword || '&lt;HASHED_SECRET_USE_ISSUED_OR_RESET&gt;';
    const envBadge = isLive ? 'PRODUCTION (LIVE)' : 'SANDBOX (TESTING & UAT)';

    if (isLive) {
      return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<title>TrippeChalo India - Production Go-Live Credentials (${partner.companyName})</title>
<style>
  body { font-family: 'Segoe UI', Arial, sans-serif; color: #0f172a; margin: 0; padding: 32px; background: #fff; line-height: 1.6; font-size: 13px; }
  .header { background: #081433; color: #fff; padding: 24px 28px; border-radius: 10px; margin-bottom: 22px; }
  .brand { font-size: 11px; font-weight: 700; letter-spacing: 1.5px; color: #93c5fd; text-transform: uppercase; }
  .title { font-size: 22px; font-weight: 800; margin: 6px 0 4px; }
  .sub { font-size: 12.5px; color: #cbd5e1; }
  .badge { display: inline-block; background: #10b981; color: #fff; font-size: 11px; font-weight: 800; padding: 3px 10px; border-radius: 999px; margin-top: 10px; }
  table { width: 100%; border-collapse: collapse; margin: 16px 0; }
  th, td { border: 1px solid #cbd5e1; padding: 10px 12px; text-align: left; }
  th { background: #0f172a; color: #fff; font-size: 12px; text-transform: uppercase; }
  code { background: #f1f5f9; padding: 2px 6px; border-radius: 4px; font-family: Consolas, monospace; font-size: 12px; color: #0f172a; word-break: break-all; }
  .box { background: #ecfdf5; border: 1.5px solid #10b981; border-left: 5px solid #059669; border-radius: 8px; padding: 14px 18px; margin: 18px 0; }
  .box-title { font-weight: 800; color: #065f46; font-size: 13px; text-transform: uppercase; margin-bottom: 6px; }
  .footer { margin-top: 24px; padding-top: 12px; border-top: 1px solid #e2e8f0; font-size: 12px; color: #64748b; }
</style>
</head>
<body>
  <div class="header">
    <div class="brand">TRIPPECHALO INDIA PRIVATE LIMITED • B2B FLIGHT DISTRIBUTION</div>
    <div class="title">Production Go-Live Credentials</div>
    <div class="sub">Partner: <strong>${partner.companyName}</strong> (${partner.email}) • 23 Dec 2026</div>
    <span class="badge">PRODUCTION (LIVE)</span>
  </div>

  <p>Your Sandbox UAT is complete. All endpoints, request/response schemas, and error codes remain <strong>100% identical</strong> to the Sandbox specification. Simply switch your credentials to the Live values below:</p>

  <table>
    <tr><th style="width:28%;">Setting</th><th>Production Value</th></tr>
    <tr><td><strong>Gateway Base URL</strong></td><td><code>${serverUrl}</code> (API base: <code>${serverUrl}/api/v1/b2b</code>)</td></tr>
    <tr><td><strong>Username / Client ID</strong></td><td><code>${partner.username || partner.companyName.toLowerCase().replace(/[^a-z0-9]/g, '')}</code></td></tr>
    <tr><td><strong>Password (Secret)</strong></td><td><code>${docPasswordText}</code></td></tr>
    <tr><td><strong>Live API Key (<code>x-api-key</code>)</strong></td><td><code>${apiKey}</code></td></tr>
    <tr><td><strong>B2B Web Portal URL</strong></td><td><code>${typeof window !== 'undefined' ? window.location.origin : 'https://yatramandi.com'}/b2b/login</code></td></tr>
    <tr><td><strong>Web Portal Agent Email</strong></td><td><code>${ephemeralCredentials[partner._id]?.portalEmail || partner.email}</code></td></tr>
    <tr><td><strong>Web Portal Agent Password</strong></td><td><code>${ephemeralCredentials[partner._id]?.portalPassword || '&lt;USE_ISSUED_PORTAL_PASSWORD&gt;'}</code></td></tr>
  </table>

  <div class="box">
    <div class="box-title">Quick Go-Live Checklist</div>
    <ul style="margin:0; padding-left:18px; line-height:1.75;">
      <li>Replace your Sandbox key (<code>test_tc_...</code>) with the <strong>Live API Key</strong> above in your environment config.</li>
      <li>Ensure every <code>POST /flights/book</code> request includes a unique <code>Idempotency-Key</code> header (mandatory in Live).</li>
      <li>Confirm your <strong>Live API Wallet</strong> is funded and your server's static IP is whitelisted with our support desk.</li>
    </ul>
  </div>

  <div class="footer">
    <strong>Support &amp; Escalation:</strong> TrippeChalo India B2B Technical Integration Cell • Critical P1 SLA: Within 15 Minutes.
  </div>
</body>
</html>`;
    }
    const envColor = isLive ? '#15803d' : '#b45309';
    const formattedDate = new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });

    return `<!DOCTYPE html>
<html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/TR/REC-html40'>
<head>
  <meta charset='utf-8'>
  <title>TrippeChalo India B2B Flight API Specification - ${partner.companyName}</title>
  <!--[if gte mso 9]>
  <xml>
    <w:WordDocument>
      <w:View>Print</w:View>
      <w:Zoom>100</w:Zoom>
      <w:DoNotOptimizeForBrowser/>
    </w:WordDocument>
  </xml>
  <![endif]-->
  <style>
    @page WordSection1 {
      size: 595.3pt 841.9pt;
      margin: 36pt 40pt 36pt 40pt;
    }
    div.WordSection1 {
      page: WordSection1;
    }
    @media print {
      * {
        -webkit-print-color-adjust: exact !important;
        print-color-adjust: exact !important;
      }
      body { margin: 0; padding: 20px; }
      .no-print { display: none !important; }
    }
    body {
      font-family: 'Segoe UI', Calibri, Arial, Helvetica, sans-serif;
      font-size: 11pt;
      line-height: 1.6;
      color: #0f172a;
      margin: 20px;
      background-color: #ffffff;
    }
    h2 {
      color: #0f2b48;
      font-size: 14pt;
      font-weight: 800;
      border-bottom: 2.5px solid #1e3a8a;
      padding-bottom: 6px;
      margin-top: 32px;
      margin-bottom: 14px;
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }
    h3 {
      color: #1e40af;
      font-size: 12.5pt;
      font-weight: 700;
      margin-top: 22px;
      margin-bottom: 8px;
    }
    .alert-box {
      padding: 14px 18px;
      border-radius: 6px;
      margin: 18px 0;
      border-left: 5px solid ${envColor};
      background-color: ${isLive ? '#f0fdf4' : '#fffbeb'};
      color: ${isLive ? '#14532d' : '#854d0e'};
      font-size: 10.5pt;
      line-height: 1.55;
    }
    pre.code-box {
      background-color: #f8fafc;
      color: #0f172a;
      padding: 12px 16px;
      border-radius: 6px;
      font-family: 'Consolas', 'Courier New', monospace;
      font-size: 9.5pt;
      white-space: pre;
      margin: 10px 0 16px 0;
      line-height: 1.45;
      border: 1.5px solid #cbd5e1;
      font-weight: 500;
    }
    table.data-table {
      width: 100%;
      border-collapse: collapse;
      margin: 14px 0 20px 0;
      font-size: 10.5pt;
    }
    table.data-table th {
      background-color: #0f2b48;
      color: #ffffff;
      border: 1px solid #0f2b48;
      padding: 10px 12px;
      font-weight: 700;
      text-align: left;
    }
    table.data-table td {
      border: 1px solid #cbd5e1;
      padding: 9px 12px;
      vertical-align: top;
      color: #1e293b;
    }
    table.data-table tr:nth-child(even) td {
      background-color: #f8fafc;
    }
    .badge {
      display: inline-block;
      padding: 3px 8px;
      border-radius: 4px;
      font-size: 9pt;
      font-weight: 700;
    }
    .badge-post { background-color: #dbeafe; color: #1e40af; border: 1px solid #bfdbfe; }
    .badge-get { background-color: #dcfce7; color: #15803d; border: 1px solid #bbf7d0; }
    .badge-env { background-color: ${isLive ? '#dcfce7' : '#fef3c7'}; color: ${isLive ? '#15803d' : '#92400e'}; border: 1px solid ${isLive ? '#bbf7d0' : '#fde68a'}; }
    .badge-req { background-color: #fee2e2; color: #b91c1c; font-size: 8.5pt; padding: 2px 6px; border-radius: 3px; font-weight: bold; }
    .badge-opt { background-color: #f1f5f9; color: #64748b; font-size: 8.5pt; padding: 2px 6px; border-radius: 3px; font-weight: 600; }
    .footer-note {
      margin-top: 40px;
      padding-top: 18px;
      border-top: 1.5px solid #cbd5e1;
      font-size: 9.5pt;
      color: #475569;
      text-align: center;
      line-height: 1.6;
    }
  </style>
</head>
<body>
<div class="WordSection1">
  ${!isDocDownload && !isPreviewInModal ? `
  <div class="no-print" style="margin-bottom: 22px; padding: 14px 20px; background-color: #0f2b48; color: #ffffff; border-radius: 8px; display: flex; justify-content: space-between; align-items: center; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.1);">
    <div>
      <strong style="color: #60a5fa; font-size: 15px;">TrippeChalo India B2B Flight API Specification (${envBadge})</strong>
      <div style="font-size: 12px; color: #cbd5e1; margin-top: 3px;">In the browser print preview dialog, select "Save as PDF" under Destination to export.</div>
    </div>
    <div style="display: flex; gap: 10px;">
      <button onclick="window.print()" style="background-color: #2563eb; color: #ffffff; border: none; padding: 8px 18px; border-radius: 6px; font-weight: bold; font-size: 13px; cursor: pointer;">Print / Save as PDF</button>
      <button onclick="window.close()" style="background-color: #334155; color: #ffffff; border: none; padding: 8px 14px; border-radius: 6px; font-weight: bold; font-size: 13px; cursor: pointer;">Close Preview</button>
    </div>
  </div>
  ` : ''}

  <!-- Corporate Header Table (100% Word & Web Compatible) -->
  <table style="width: 100%; border-collapse: collapse; margin-bottom: 18px; background-color: #0f2b48; border-bottom: 4px solid #2563eb;" bgcolor="#0f2b48">
    <tr>
      <td style="padding: 26px 30px; background-color: #0f2b48; color: #ffffff;" bgcolor="#0f2b48">
        <div style="font-size: 11pt; letter-spacing: 2px; text-transform: uppercase; color: #93c5fd; font-weight: 700; margin-bottom: 6px;">
          TRIPPECHALO INDIA PRIVATE LIMITED &bull; B2B AIRLINE DISTRIBUTION & GDS GATEWAY
        </div>
        <div style="font-size: 23pt; font-weight: 800; color: #ffffff; margin: 0 0 6px 0; line-height: 1.2;">
          B2B FLIGHT DISTRIBUTION API
        </div>
        <div style="font-size: 12pt; color: #e2e8f0; margin: 0; font-weight: 500;">
          Enterprise Technical Interface Specification & UAT Certification Guide (${isLive ? 'COMMERCIAL PRODUCTION ENVIRONMENT' : 'SANDBOX SIMULATION ENVIRONMENT'})
        </div>
        <table style="width: 100%; margin-top: 18px; border-top: 1px solid #334155; padding-top: 14px; font-size: 10.5pt; color: #e2e8f0;">
          <tr>
            <td style="width: 160px; font-weight: bold; color: #cbd5e1;">Partner Organization:</td>
            <td style="color: #ffffff; font-weight: bold;">${partner.companyName}</td>
            <td style="width: 140px; font-weight: bold; color: #cbd5e1;">Environment:</td>
            <td><strong style="color: ${isLive ? '#86efac' : '#fde047'}; font-size: 11pt;">${envBadge}</strong></td>
          </tr>
          <tr>
            <td style="font-weight: bold; color: #cbd5e1;">Technical Contact:</td>
            <td style="color: #ffffff;">${partner.contactName} (${partner.email})</td>
            <td style="font-weight: bold; color: #cbd5e1;">Interface Protocol:</td>
            <td style="color: #ffffff;">REST API (JSON over HTTPS / TLS 1.3)</td>
          </tr>
          <tr>
            <td style="font-weight: bold; color: #cbd5e1;">Assigned Client ID:</td>
            <td style="color: #93c5fd; font-weight: bold;">${partner.username || 'N/A'}</td>
            <td style="font-weight: bold; color: #cbd5e1;">Document Version:</td>
            <td style="color: #ffffff;">2.6.0 (Enterprise Release) &bull; ${formattedDate}</td>
          </tr>
        </table>
      </td>
    </tr>
  </table>

  <h2>1. INTEGRATION CREDENTIALS & HOST CONFIGURATION</h2>
  <p>The following pre-configured credentials have been provisioned for <strong>${partner.companyName}</strong>. All requests must be dispatched over secure TLS 1.3 / HTTPS.</p>

  <div class="alert-box">
    <strong style="font-size: 11pt;">[BASE GATEWAY URL &bull; {{URL}} VARIABLE]</strong><br/>
    Throughout this specification, the variable <code style="font-weight: bold; color: #1e40af; font-size: 11pt;">{{URL}}</code> represents your assigned TrippeChalo India API Gateway URL:<br/><br/>
    &bull; <strong>Company Gateway URL:</strong> <code style="font-weight: bold; color: #15803d; font-size: 11pt;">${serverUrl}</code><br/><br/>
    <em>Set the variable <code>{{URL}}</code> in Postman or your code to <code>${serverUrl}</code>. All API endpoints start with <code>{{URL}}/api/v1/b2b/...</code></em>
  </div>

  <table class="data-table">
    <thead>
      <tr>
        <th style="width: 25%;">Setting</th>
        <th style="width: 35%;">Your Configured Value</th>
        <th style="width: 40%;">Description & Usage</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td><strong>Gateway Base Variable</strong></td>
        <td><code style="color: #1e40af; font-weight: bold; font-size: 11pt;">{{URL}}</code></td>
        <td>Resolves to <code>${serverUrl}</code></td>
      </tr>
      <tr>
        <td><strong>Username (Client ID)</strong></td>
        <td><code style="font-weight: bold; font-size: 11pt;">${partner.username || 'N/A'}</code></td>
        <td>Used in Step 1 session authentication</td>
      </tr>
      <tr>
        <td><strong>Password (Secret)</strong></td>
        <td><code style="font-weight: bold; font-size: 11pt;">${docPasswordText}</code></td>
        <td>Used in Step 1 session authentication (hashed in DB; shown once on creation/reset)</td>
      </tr>
      <tr>
        <td><strong>API Key (${isLive ? 'Production Key' : 'Sandbox Test Key'})</strong></td>
        <td><code style="color: #b45309; font-weight: bold; font-size: 10.5pt;">${apiKey}</code></td>
        <td>Supplied as <code>x-api-key</code> in HTTP request headers</td>
      </tr>
    </tbody>
  </table>

  <div class="alert-box">
    ${isLive ? `
      <strong>[LIVE PRODUCTION ENVIRONMENT]</strong><br/>
      You are connected to the <strong>LIVE PRODUCTION ENVIRONMENT</strong>. All booking calls submitted here reserve real seats from airlines and deduct actual funds from your TrippeChalo India API Wallet. Ensure your wallet has sufficient balance before issuing tickets.
    ` : `
      <strong>[SANDBOX TEST ENVIRONMENT]</strong><br/>
      You are connected to the <strong>SANDBOX TEST ENVIRONMENT</strong>. All flight search and booking calls simulate inventory confirmation without deducting real funds or blocking real airline seats.
    `}
  </div>

  <div class="alert-box" style="border-left-color: #0284c7; background-color: #f0f9ff; color: #0369a1;">
    <strong style="font-size: 11pt;">[MACHINE-READABLE SPECIFICATIONS & DOWNLOADS]</strong><br/>
    &bull; <strong>OpenAPI 3.1.0 JSON Contract:</strong> <a href="${serverUrl}/api/v1/b2b/docs/openapi.json" target="_blank" style="color: #0284c7; font-weight: bold;">Download OpenAPI 3.1 Spec</a> (Import directly into Swagger / SDK Generators).<br/>
    &bull; <strong>Ready Postman Collection v2.1:</strong> <a href="${serverUrl}/api/v1/b2b/docs/postman.json?env=${env}" target="_blank" style="color: #d97706; font-weight: bold;">Download Postman v2.1 Collection</a> (Includes pre-configured auth scripts).
  </div>

  ${!isLive ? `
  <div style="background:#fffbeb; border:1.5px solid #f59e0b; border-left:5px solid #d97706; border-radius:8px; padding:14px 18px; margin:16px 0;">
    <div style="font-size:13px; font-weight:800; color:#92400e; letter-spacing:0.4px; text-transform:uppercase; margin-bottom:6px;">
      ★ UAT CERTIFICATION CHECKLIST (MANDATORY BEFORE LIVE ACCESS)
    </div>
    <div style="background:#fef2f2; border:1px solid #fca5a5; border-left:4px solid #dc2626; border-radius:6px; padding:8px 12px; margin-bottom:10px; color:#7f1d1d; font-size:12px; line-height:1.5;">
      <strong>IMPORTANT TESTING GUIDELINES:</strong> Please read this document carefully before making any booking. Always <strong>re-verify your request body</strong> (<code>sfId</code>, passenger types, DOBs, and passport fields for International) before sending. <strong>Do NOT spam</strong> the Sandbox with fake, duplicate, or automated loop bookings — execute only clean test bookings strictly according to the 4 conditions below.
    </div>
    <p style="margin:0 0 8px 0; color:#451a03; font-size:12.5px;">Before requesting <strong>Live Production API Keys</strong>, your engineering team must complete and share Booking IDs / PNRs for all <strong>4 Sandbox test cases</strong>:</p>
    <ul style="margin:0; padding-left:18px; line-height:1.75; color:#1e293b; font-size:12.5px;">
      <li><strong>Test Case 1 — Domestic Multi-Pax Direct Booking:</strong> Book at least 1 Domestic direct flight with multiple passengers (e.g. 2 Adults + 1 Child + 1 Infant) without passport fields.</li>
      <li><strong>Test Case 2 — Domestic Connecting Flight:</strong> Search and book at least 1 Domestic connecting (multi-segment) flight and verify all leg details in the booking response.</li>
      <li><strong>Test Case 3 — International Multi-Pax Direct Booking:</strong> Book at least 1 International direct flight with multiple passengers (e.g. 2 Adults + 1 Child + 1 Infant) and valid <code>dob</code>, <code>passportNo</code>, and <code>passportExpiry</code> for every passenger.</li>
      <li><strong>Test Case 4 — International Connecting Flight:</strong> Search and book at least 1 International connecting (multi-segment) flight with valid passport &amp; DOB details for every passenger.</li>
    </ul>
  </div>
  ` : ''}

  <h2>2. API FLOW OVERVIEW</h2>
  <p>The TrippeChalo India B2B engine follows a standard 6-step lifecycle:</p>

  <table class="data-table">
    <thead>
      <tr>
        <th style="width: 10%;">Step</th>
        <th style="width: 38%;">Method & Full URL</th>
        <th style="width: 27%;">What It Does</th>
        <th style="width: 25%;">Response Speed & Notes</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td><strong>Step 1</strong></td>
        <td><span class="badge badge-post">POST</span> <code>{{URL}}/api/v1/b2b/oauth2/tokens</code></td>
        <td>Login to get 24-hour Session Token</td>
        <td>Token valid for 24 hours. Fast response (&lt; 150ms)</td>
      </tr>
      <tr>
        <td><strong>Step 2</strong></td>
        <td><span class="badge badge-get">GET</span> <code>{{URL}}/api/v1/b2b/flights/sectors</code></td>
        <td>Get list of available flight routes and dates</td>
        <td>Returns active cities, dates, and lowest fares</td>
      </tr>
      <tr>
        <td><strong>Step 3</strong></td>
        <td><span class="badge badge-post">POST</span> <code>{{URL}}/api/v1/b2b/flights/search</code></td>
        <td>Search available flights, seats, and net fares</td>
        <td>Real-time flight search with 15-minute price lock</td>
      </tr>
      <tr>
        <td><strong>Step 4</strong></td>
        <td><span class="badge badge-post">POST</span> <code>{{URL}}/api/v1/b2b/flights/book</code></td>
        <td>Confirm flight booking &amp; issue PNR</td>
        <td>Instant confirmation (HTTP 201)</td>
      </tr>
      <tr>
        <td><strong>Step 5</strong></td>
        <td><span class="badge badge-get">GET</span> <code>{{URL}}/api/v1/b2b/flights/booking/:id</code></td>
        <td>Retrieve booking by BookingId or PNR</td>
        <td>Fetch ticket confirmation if network drop occurs</td>
      </tr>
      <tr>
        <td><strong>Step 6</strong></td>
        <td><span class="badge badge-get">GET</span> <code>{{URL}}/api/v1/b2b/flights/cancellation-policy</code></td>
        <td>Query fare rules & cancellation terms</td>
        <td>Explicit legal confirmation: 100% Non-Refundable</td>
      </tr>
    </tbody>
  </table>

  <div class="alert-box" style="border-left-color: #2563eb; background-color: #eff6ff; color: #1e3a8a;">
    <strong>Note:</strong> Mandatory <code>Idempotency-Key: &lt;UUID&gt;</code> header (or <code>clientBookingRef</code> in body) must be passed in Step 4 to prevent duplicate charges on retries (missing key returns <code>400 IDEMPOTENCY_KEY_REQUIRED</code>).
  </div>

  ${isLive ? `
  <h3>2.1 Production Guidelines & Wallet Operations</h3>
  <table class="data-table">
    <thead>
      <tr>
        <th style="width: 25%;">Topic</th>
        <th style="width: 35%;">Rule</th>
        <th style="width: 40%;">Description</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td><strong>Wallet Balance</strong></td>
        <td>Maintain Sufficient Balance</td>
        <td>Before issuing bookings, your TrippeChalo India API Wallet must have enough balance. Bookings without sufficient balance return HTTP 402 Payment Required.</td>
      </tr>
      <tr>
        <td><strong>Real-Time Booking</strong></td>
        <td>Live Airline PNR Generated</td>
        <td>Every confirmed booking request reserves real airline seats and generates an authentic airline PNR instantly.</td>
      </tr>
      <tr>
        <td><strong>No Testing in Production</strong></td>
        <td>Live Passengers Only</td>
        <td>Do not send dummy or test passenger names to Live endpoints. Real ticket fares will be charged. Use the Sandbox environment for all testing.</td>
      </tr>
      <tr>
        <td><strong>Cancellations & Refunds</strong></td>
        <td>100% Non-Refundable Policy</td>
        <td>Fixed Departure Series Fares are bulk wholesale charter contracts and strictly 100% Non-Refundable once confirmed.</td>
      </tr>
      <tr>
        <td><strong>Help & Support</strong></td>
        <td>Dedicated Support Desk</td>
        <td>Priority support for flight schedules, booking issues, and inquiries through your Account Manager.</td>
      </tr>
    </tbody>
  </table>
  ` : `
  <h3>2.1 Sandbox Test Sectors (Live Inventory)</h3>
  <p>Use any of the active test flights below for <strong>${partner.companyName}</strong> in Sandbox mode (automatically synced from DB; no real wallet balance is deducted):</p>

  <table class="data-table">
    <thead>
      <tr>
        <th style="width: 19%;">sfId</th>
        <th style="width: 18%;">Sector</th>
        <th style="width: 14%;">Travel Date</th>
        <th style="width: 28%;">Flight &amp; Type</th>
        <th style="width: 21%;">Net Fare &amp; Seats</th>
      </tr>
    </thead>
    <tbody>
      ${sandboxFlights.length > 0 ? sandboxFlights.map((f: any) => {
        const travelDateStr = f.travelDate ? new Date(f.travelDate).toISOString().split('T')[0] : 'N/A';
        const stopCount = Array.isArray(f.segments) && f.segments.length > 1 ? f.segments.length - 1 : 0;
        const viaNote = stopCount > 0 && f.segments?.[0]?.destination ? ` (via ${f.segments[0].destination})` : '';
        const typeLabel = stopCount > 0 ? `${stopCount}-Stop` : 'Non-Stop';
        return `
      <tr>
        <td><code>${f.sfId}</code></td>
        <td><strong>${f.origin} &rarr; ${f.destination}</strong>${viaNote}</td>
        <td><code>${travelDateStr}</code></td>
        <td>${f.airline} ${f.flightNo} (${typeLabel})</td>
        <td>&#8377;${Number(f.adtFare || 0).toLocaleString('en-IN')} &bull; ${f.availableSeats} seats</td>
      </tr>`;
      }).join('') : `
      <tr>
        <td colspan="5" style="text-align: center; color: #64748b; padding: 14px;">
          No active sandbox test flights found in DB. Add a Test Flight in FD Maker to populate this table automatically.
        </td>
      </tr>`}
    </tbody>
  </table>

  <h4 style="color: #0f2b48; font-size: 11.5pt; font-weight: 700; margin: 18px 0 8px 0;">4 Test Passengers (Use for all Sandbox Testing):</h4>
  <table class="data-table">
    <thead>
      <tr>
        <th style="width: 8%;">Pax #</th>
        <th style="width: 14%;">Type</th>
        <th style="width: 22%;">Name & Gender</th>
        <th style="width: 14%;">Date of Birth</th>
        <th style="width: 14%;">Passport Number</th>
        <th style="width: 14%;">Passport Expiry</th>
        <th style="width: 14%;">Domestic Rule</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td><strong>Pax 1</strong></td>
        <td><span class="badge-req">ADULT</span> (Lead)</td>
        <td><strong>Mr. Rohan Sharma</strong><br/><span style="font-size: 8.5pt; color: #64748b;">Male</span></td>
        <td><code>1990-05-15</code></td>
        <td><code style="font-weight: bold; color: #1e40af;">TC8892101</code></td>
        <td><code>2032-08-31</code></td>
        <td><span style="color: #059669; font-weight: bold;">Omit Passport & DOB</span></td>
      </tr>
      <tr>
        <td><strong>Pax 2</strong></td>
        <td><span class="badge-req">ADULT</span></td>
        <td><strong>Mrs. Priya Sharma</strong><br/><span style="font-size: 8.5pt; color: #64748b;">Female</span></td>
        <td><code>1992-08-22</code></td>
        <td><code style="font-weight: bold; color: #1e40af;">TC8892102</code></td>
        <td><code>2032-08-31</code></td>
        <td><span style="color: #059669; font-weight: bold;">Omit Passport & DOB</span></td>
      </tr>
      <tr>
        <td><strong>Pax 3</strong></td>
        <td><span class="badge-opt">CHILD</span> (Age 7)</td>
        <td><strong>Mstr. Aarav Sharma</strong><br/><span style="font-size: 8.5pt; color: #64748b;">Male</span></td>
        <td><code>2018-03-10</code></td>
        <td><code style="font-weight: bold; color: #1e40af;">TC8892103</code></td>
        <td><code>2032-08-31</code></td>
        <td><span style="color: #b45309; font-weight: bold;">DOB Required (Omit Passport)</span></td>
      </tr>
      <tr>
        <td><strong>Pax 4</strong></td>
        <td><span class="badge-opt">INFANT</span> (Age 1)</td>
        <td><strong>Miss Anaya Sharma</strong><br/><span style="font-size: 8.5pt; color: #64748b;">Female</span></td>
        <td><code>2025-06-14</code></td>
        <td><code style="font-weight: bold; color: #1e40af;">TC8892104</code></td>
        <td><code>2032-08-31</code></td>
        <td><span style="color: #b45309; font-weight: bold;">DOB Required (Omit Passport)</span></td>
      </tr>
    </tbody>
  </table>

  <div style="background-color: #f8fafc; border: 1.5px solid #cbd5e1; border-radius: 6px; padding: 14px 18px; margin: 14px 0;">
    <strong style="color: #1e3a8a; font-size: 11pt;">How to Submit Test Results for Live Production Activation:</strong><br/>
    <span style="font-size: 10.5pt; color: #334155; line-height: 1.6;">
      1. Run the test calls using your sandbox credentials.<br/>
      2. Keep a note of the generated <strong>PNR numbers</strong> (Domestic: <code>TESTDOM...</code>, International: <code>TESTINT...</code>).<br/>
      3. Share your generated PNRs with your TrippeChalo India Account Manager.<br/>
      4. Once verified, your partner account will be promoted to <strong>Live Production</strong>!
    </span>
  </div>
  `}

  <h2>3. API ENDPOINTS DETAILED SPECIFICATION</h2>

  <h3>3.1 Step 1: Authentication & Token Generation</h3>
  <table class="data-table">
    <tr>
      <td style="width: 25%; font-weight: bold; background-color: #f1f5f9;">Endpoint URL</td>
      <td><code>{{URL}}/api/v1/b2b/oauth2/tokens</code></td>
    </tr>
    <tr>
      <td style="font-weight: bold; background-color: #f1f5f9;">HTTP Method</td>
      <td><span class="badge badge-post">POST</span></td>
    </tr>
    <tr>
      <td style="font-weight: bold; background-color: #f1f5f9;">Content-Type</td>
      <td><code>application/json</code></td>
    </tr>
    <tr>
      <td style="font-weight: bold; background-color: #f1f5f9;">Authentication</td>
      <td>None (Public Token Issuer)</td>
    </tr>
    <tr>
      <td style="font-weight: bold; background-color: #f1f5f9;">API Key Header</td>
      <td><code>x-api-key: ${isLive ? partner.liveApiKey : partner.testApiKey}</code> (Optional alternative to body credentials)</td>
    </tr>
  </table>

  <p><strong>Request Body Parameters:</strong></p>
  <table class="data-table">
    <thead>
      <tr>
        <th style="width: 20%;">Field</th>
        <th style="width: 15%;">Type</th>
        <th style="width: 15%;">Requirement</th>
        <th>Description</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td><code>username</code></td>
        <td>String</td>
        <td><span class="badge-req">Mandatory*</span></td>
        <td>Assigned Client ID (e.g. <code>${partner.username || 'YOUR_CLIENT_ID'}</code>)</td>
      </tr>
      <tr>
        <td><code>password</code></td>
        <td>String</td>
        <td><span class="badge-req">Mandatory*</span></td>
        <td>Assigned partner password secret</td>
      </tr>
      <tr>
        <td><code>apiKey</code></td>
        <td>String</td>
        <td><span class="badge-opt">Alternative</span></td>
        <td>Partner API Key (<code>${isLive ? partner.liveApiKey : partner.testApiKey}</code>). Can be provided instead of username/password.</td>
      </tr>
    </tbody>
  </table>

  <p><strong>Sample Request Payload (Option 1: Username & Password):</strong></p>
  <pre class="code-box">{
  "username": "${partner.username || 'YOUR_USERNAME'}",
  "password": "${docPasswordText}"
}</pre>

  <p><strong>Sample Request Payload (Option 2: API Key):</strong></p>
  <pre class="code-box">{
  "apiKey": "${isLive ? partner.liveApiKey : partner.testApiKey}"
}</pre>

  <p><strong>Sample Response Payload (HTTP 200 OK):</strong></p>
  <pre class="code-box">{
  "success": true,
  "status": "SUCCESS",
  "tokenId": "&lt;DYNAMIC_24H_JWT_TOKEN_GENERATED_ON_REQUEST&gt;",
  "data": {
    "tokenId": "&lt;DYNAMIC_24H_JWT_TOKEN_GENERATED_ON_REQUEST&gt;",
    "tokenType": "Bearer",
    "expiresIn": 86400,
    "environment": "${isLive ? 'PRODUCTION' : 'SANDBOX'}"
  }
}</pre>
  <p style="font-size: 10pt; color: #475569;">
    <strong>Token Usage Rule:</strong> Pass the dynamically returned <code>tokenId</code> in all subsequent requests within the HTTP Header as:<br/>
    <code style="color: #0f172a; font-weight: bold; font-size: 10.5pt;">Authorization: Bearer &lt;tokenId&gt;</code> &nbsp;(or &nbsp;<code style="color: #0f172a; font-weight: bold; font-size: 10.5pt;">tokenId: &lt;tokenId&gt;</code>). Token validity is <strong>24 hours</strong>.
  </p>

  <h3>3.2 Step 2: Route & Sector Discovery Method</h3>
  <table class="data-table">
    <tr>
      <td style="width: 25%; font-weight: bold; background-color: #f1f5f9;">Endpoint URL</td>
      <td><code>{{URL}}/api/v1/b2b/flights/sectors</code></td>
    </tr>
    <tr>
      <td style="font-weight: bold; background-color: #f1f5f9;">HTTP Method</td>
      <td><span class="badge badge-get">GET</span></td>
    </tr>
    <tr>
      <td style="font-weight: bold; background-color: #f1f5f9;">Request Headers</td>
      <td><code>Authorization: Bearer &lt;tokenId&gt;</code> &nbsp;(Mandatory session token from Step 1)</td>
    </tr>
  </table>

  <p><strong>Sample Response Payload (HTTP 200 OK):</strong></p>
  <pre class="code-box">{
  "success": true,
  "status": "SUCCESS",
  "count": 4,
  "data": [
    {
      "origin": "DEL",
      "destination": "BOM",
      "airline": "IndiGo",
      "availableDates": [
        "2026-12-10",
        "2026-12-11",
        "2026-12-12"
      ],
      "minFare": 4200,
      "totalFlights": 12
    },
    {
      "origin": "DEL",
      "destination": "BLR",
      "airline": "Air India",
      "availableDates": [
        "2026-12-15",
        "2026-12-16"
      ],
      "minFare": 4800,
      "totalFlights": 8
    }
  ]
}</pre>

  <h3>3.3 Step 3: Flight Inventory Search Method</h3>
  <table class="data-table">
    <tr>
      <td style="width: 25%; font-weight: bold; background-color: #f1f5f9;">Endpoint URL</td>
      <td><code>{{URL}}/api/v1/b2b/flights/search</code></td>
    </tr>
    <tr>
      <td style="font-weight: bold; background-color: #f1f5f9;">HTTP Method</td>
      <td><span class="badge badge-post">POST</span></td>
    </tr>
    <tr>
      <td style="font-weight: bold; background-color: #f1f5f9;">Request Headers</td>
      <td>
        <code>Content-Type: application/json</code><br/>
        <code>Authorization: Bearer &lt;tokenId&gt;</code> &nbsp;(Mandatory session token from Step 1)
      </td>
    </tr>
  </table>

  <p><strong>Search Request Parameters:</strong></p>
  <table class="data-table">
    <thead>
      <tr>
        <th style="width: 20%;">Field</th>
        <th style="width: 15%;">Type</th>
        <th style="width: 15%;">Requirement</th>
        <th>Description & Allowed Values</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td><code>origin</code></td>
        <td>String</td>
        <td><span class="badge-req">Mandatory</span></td>
        <td>3-letter IATA Airport origin code (e.g. <code>"DEL"</code>)</td>
      </tr>
      <tr>
        <td><code>destination</code></td>
        <td>String</td>
        <td><span class="badge-req">Mandatory</span></td>
        <td>3-letter IATA Airport destination code (e.g. <code>"BOM"</code>)</td>
      </tr>
      <tr>
        <td><code>travelDate</code></td>
        <td>String</td>
        <td><span class="badge-req">Mandatory</span></td>
        <td>Date of departure in <code>YYYY-MM-DD</code> format</td>
      </tr>
      <tr>
        <td><code>adults</code></td>
        <td>Number</td>
        <td><span class="badge-req">Mandatory</span></td>
        <td>Number of Adult passengers (min: 1)</td>
      </tr>
      <tr>
        <td><code>children</code></td>
        <td>Number</td>
        <td><span class="badge-opt">Optional</span></td>
        <td>Number of Children passengers (ages 2 to 11)</td>
      </tr>
      <tr>
        <td><code>infants</code></td>
        <td>Number</td>
        <td><span class="badge-opt">Optional</span></td>
        <td>Number of Infant passengers (ages under 2)</td>
      </tr>
    </tbody>
  </table>

  <p><strong>Sample Search Request Payload:</strong></p>
  <pre class="code-box">{
  "origin": "DEL",
  "destination": "BOM",
  "travelDate": "2026-12-10",
  "adults": 2,
  "children": 1,
  "infants": 1
}</pre>

  <p><strong>Sample Search Response Payload (HTTP 200 OK):</strong></p>
  <pre class="code-box">{
  "success": true,
  "count": 1,
  "data": [
    {
      "sfId": "SF-TC-C1A-20261210",
      "airline": "IndiGo",
      "flightNo": "6E-2045",
      "origin": "DEL",
      "destination": "BOM",
      "departureTime": "07:00",
      "arrivalTime": "09:15",
      "travelDate": "2026-12-10T00:00:00.000Z",
      "fare": 4200,
      "availableSeats": ${isLive ? '18' : '999'},
      "bookingType": "ONE_WAY",
      "checkinBaggage": "15 KG",
      "cabinBaggage": "7 KG",
      "isRefundable": false
    }
  ]
}</pre>

  <h3>3.4 Step 4: Flight Booking & PNR Creation Method</h3>
  <table class="data-table">
    <tr>
      <td style="width: 25%; font-weight: bold; background-color: #f1f5f9;">Endpoint URL</td>
      <td><code>{{URL}}/api/v1/b2b/flights/book</code></td>
    </tr>
    <tr>
      <td style="font-weight: bold; background-color: #f1f5f9;">HTTP Method</td>
      <td><span class="badge badge-post">POST</span></td>
    </tr>
    <tr>
      <td style="font-weight: bold; background-color: #f1f5f9;">Request Headers</td>
      <td>
        <code>Content-Type: application/json</code><br/>
        <code>Authorization: Bearer &lt;tokenId&gt;</code> &nbsp;(Mandatory session token from Step 1)
      </td>
    </tr>
  </table>

  <p><strong>Booking Request Parameters:</strong></p>
  <table class="data-table">
    <thead>
      <tr>
        <th style="width: 20%;">Field</th>
        <th style="width: 15%;">Type</th>
        <th style="width: 15%;">Requirement</th>
        <th>Description</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td><code>sfId</code></td>
        <td>String</td>
        <td><span class="badge-req">Mandatory</span></td>
        <td>Unique Series Flight identifier retrieved from Flight Search (Step 3)</td>
      </tr>
      <tr>
        <td><code>passengers</code></td>
        <td>Array</td>
        <td><span class="badge-req">Mandatory</span></td>
        <td>Array of Passenger Objects matching passenger categories (min 1 passenger)</td>
      </tr>
      <tr>
        <td><code>contactEmail</code></td>
        <td>String</td>
        <td><span class="badge-req">Mandatory</span></td>
        <td>Partner agent operational email for flight schedule updates</td>
      </tr>
      <tr>
        <td><code>contactPhone</code></td>
        <td>String</td>
        <td><span class="badge-req">Mandatory</span></td>
        <td>10-digit agent / guest mobile phone number</td>
      </tr>
    </tbody>
  </table>

  <h2>4. PASSENGER DETAILS & SAMPLE BOOKING</h2>
  
  <div class="alert-box">
    <strong style="font-size: 11pt;">[DOMESTIC VS INTERNATIONAL FLIGHT RULES]</strong><br/>
    &bull; <strong>Domestic Flights (e.g. DEL-BOM, BOM-BLR, DEL-GOI):</strong><br/>
    Passport details (<code>passportNo</code>, <code>passportExpiry</code>) are <strong>NOT REQUIRED (Omit)</strong>. Adult Date of Birth (<code>dob</code>) is also optional. You only need: <code>title</code>, <code>firstName</code>, <code>lastName</code>, <code>type</code>, <code>gender</code>, and <code>dob</code> (only for Child and Infant).<br/><br/>
    &bull; <strong>International Flights (e.g. DEL-DXB, DEL-DPS):</strong><br/>
    Passport details (<code>passportNo</code>, <code>passportExpiry</code>) and Date of Birth (<code>dob</code>) are <strong>MANDATORY FOR ALL PASSENGERS</strong>.
  </div>

  <h3>4.1 Passenger Field Guide</h3>
  <table class="data-table">
    <thead>
      <tr>
        <th style="width: 15%;">Field</th>
        <th style="width: 12%;">Type</th>
        <th style="width: 22%;">Domestic Flights</th>
        <th style="width: 22%;">International Flights</th>
        <th>Description</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td><code>title</code></td>
        <td>String</td>
        <td><span class="badge-req">Mandatory</span></td>
        <td><span class="badge-req">Mandatory</span></td>
        <td><code>"Mr"</code>, <code>"Mrs"</code>, <code>"Ms"</code>, <code>"Mstr"</code>, <code>"Miss"</code></td>
      </tr>
      <tr>
        <td><code>firstName</code></td>
        <td>String</td>
        <td><span class="badge-req">Mandatory</span></td>
        <td><span class="badge-req">Mandatory</span></td>
        <td>Passenger first name (as per Govt ID / Passport)</td>
      </tr>
      <tr>
        <td><code>lastName</code></td>
        <td>String</td>
        <td><span class="badge-req">Mandatory</span></td>
        <td><span class="badge-req">Mandatory</span></td>
        <td>Passenger last name (as per Govt ID / Passport)</td>
      </tr>
      <tr>
        <td><code>type</code></td>
        <td>String</td>
        <td><span class="badge-req">Mandatory</span></td>
        <td><span class="badge-req">Mandatory</span></td>
        <td><code>"ADULT"</code> (12+ yrs), <code>"CHILD"</code> (2-11 yrs), <code>"INFANT"</code> (&lt;2 yrs)</td>
      </tr>
      <tr>
        <td><code>gender</code></td>
        <td>String</td>
        <td><span class="badge-req">Mandatory</span></td>
        <td><span class="badge-req">Mandatory</span></td>
        <td><code>"Male"</code>, <code>"Female"</code></td>
      </tr>
      <tr>
        <td><code>dob</code></td>
        <td>String</td>
        <td><span class="badge-opt">Required for Child & Infant</span><br/><span style="font-size: 8.5pt; color: #64748b;">(Omit for Adults)</span></td>
        <td><span class="badge-req">Mandatory for ALL</span></td>
        <td>Date of birth (<code>YYYY-MM-DD</code>)</td>
      </tr>
      <tr>
        <td><code>passportNo</code></td>
        <td>String</td>
        <td><span style="background-color: #fee2e2; color: #991b1b; padding: 2px 6px; border-radius: 4px; font-weight: bold; font-size: 8.5pt;">NOT REQUIRED (Omit)</span></td>
        <td><span class="badge-req">Mandatory for ALL</span></td>
        <td>Passport number (required for international sectors)</td>
      </tr>
      <tr>
        <td><code>passportExpiry</code></td>
        <td>String</td>
        <td><span style="background-color: #fee2e2; color: #991b1b; padding: 2px 6px; border-radius: 4px; font-weight: bold; font-size: 8.5pt;">NOT REQUIRED (Omit)</span></td>
        <td><span class="badge-req">Mandatory for ALL</span></td>
        <td>Passport expiry date (<code>YYYY-MM-DD</code>, must have 6+ months validity)</td>
      </tr>
    </tbody>
  </table>

  <h3>4.2 Domestic Booking Request Payload (4 Passengers: 2 Adults + 1 Child + 1 Infant)</h3>
  <p style="font-size: 10pt; color: #475569;">
    For domestic flights, no passport fields are sent, and <code>dob</code> is only provided for Child and Infant:
  </p>
  <pre class="code-box">{
  "sfId": "SF-TC-C1A-20261210",
  "passengers": [
    {
      "title": "Mr",
      "firstName": "Rohan",
      "lastName": "Sharma",
      "type": "ADULT",
      "gender": "Male"
    },
    {
      "title": "Mrs",
      "firstName": "Priya",
      "lastName": "Sharma",
      "type": "ADULT",
      "gender": "Female"
    },
    {
      "title": "Mstr",
      "firstName": "Aarav",
      "lastName": "Sharma",
      "type": "CHILD",
      "gender": "Male",
      "dob": "2018-03-10"
    },
    {
      "title": "Miss",
      "firstName": "Anaya",
      "lastName": "Sharma",
      "type": "INFANT",
      "gender": "Female",
      "dob": "2025-06-14"
    }
  ],
  "contactEmail": "${partner.email}",
  "contactPhone": "9876543210"
}</pre>

  <h3>4.3 International Booking Request Payload (All 4 Passengers with Passports & DOBs)</h3>
  <p style="font-size: 10pt; color: #475569;">
    When booking international flights, complete passport details and dates of birth are required for all passengers:
  </p>
  <pre class="code-box">{
  "sfId": "SF-TC-INT-20261210",
  "passengers": [
    {
      "title": "Mr",
      "firstName": "Rohan",
      "lastName": "Sharma",
      "type": "ADULT",
      "gender": "Male",
      "dob": "1990-05-15",
      "passportNo": "TC8892101",
      "passportExpiry": "2032-08-31"
    },
    {
      "title": "Mrs",
      "firstName": "Priya",
      "lastName": "Sharma",
      "type": "ADULT",
      "gender": "Female",
      "dob": "1992-08-22",
      "passportNo": "TC8892102",
      "passportExpiry": "2032-08-31"
    },
    {
      "title": "Mstr",
      "firstName": "Aarav",
      "lastName": "Sharma",
      "type": "CHILD",
      "gender": "Male",
      "dob": "2018-03-10",
      "passportNo": "TC8892103",
      "passportExpiry": "2032-08-31"
    },
    {
      "title": "Miss",
      "firstName": "Anaya",
      "lastName": "Sharma",
      "type": "INFANT",
      "gender": "Female",
      "dob": "2025-06-14",
      "passportNo": "TC8892104",
      "passportExpiry": "2032-08-31"
    }
  ],
  "contactEmail": "${partner.email}",
  "contactPhone": "9876543210"
}</pre>

  <h3>4.4 Sample Booking Confirmation Response (HTTP 201 Created)</h3>
  <p style="font-size: 10pt; color: #475569;">
    Structured booking confirmation response with confirmed PNR, per-passenger fare breakdown, and seat allocation:
  </p>
  <pre class="code-box">{
  "success": true,
  "statusCode": 201,
  "data": {
    "bookingId": "BK-B2B-${Math.floor(100000 + Math.random() * 900000)}",
    "pnr": "${isLive ? 'TC8921' : 'TESTDOM' + Math.floor(100000 + Math.random() * 900000)}",
    "status": "CONFIRMED",
    "idempotencyReplay": false,
    "clientBookingRef": "MMT-BK-2026-9921",
    "totalAmount": 14100,
    "currency": "INR",
    "seatsAllocated": 4,
    "pricingBreakdown": {
      "adultCount": 2,
      "unitAdultFare": 4200,
      "childCount": 1,
      "unitChildFare": 4200,
      "infantCount": 1,
      "unitInfantFare": 1500,
      "totalFare": 14100
    },
    "flight": {
      "sfId": "SF-TC-C1A-20261210",
      "airline": "IndiGo",
      "flightNo": "6E-2045",
      "origin": "DEL",
      "destination": "BOM",
      "travelDate": "2026-12-10",
      "departureTime": "07:00 (IST)",
      "arrivalTime": "09:15 (IST)"
    },
    "passengers": [
      { "name": "MR ROHAN SHARMA", "type": "ADULT", "status": "CONFIRMED" },
      { "name": "MRS PRIYA SHARMA", "type": "ADULT", "status": "CONFIRMED" },
      { "name": "MSTR AARAV SHARMA", "type": "CHILD", "status": "CONFIRMED" },
      { "name": "MISS ANAYA SHARMA", "type": "INFANT", "status": "CONFIRMED" }
    ]
  },
  "meta": {
    "timestamp": "${new Date().toISOString()}",
    "timezone": "Asia/Kolkata (IST)",
    "environment": "${isLive ? 'PRODUCTION' : 'SANDBOX'}"
  }
}</pre>
  <p style="font-size: 10pt; color: #475569;">
    <strong>PNR Prefix Rule:</strong><br/>
    &bull; All <strong>Domestic bookings</strong> generate PNR starting with <strong><code>TESTDOM</code></strong> (e.g. <code>TESTDOM108293</code>).<br/>
    &bull; All <strong>International bookings</strong> generate PNR starting with <strong><code>TESTINT</code></strong> (e.g. <code>TESTINT729104</code>).
  </p>

  <h2>5. STANDARD HTTP STATUS CODES & EXCEPTION DICTIONARY</h2>
  <table class="data-table">
    <thead>
      <tr>
        <th style="width: 15%;">HTTP Code</th>
        <th style="width: 25%;">Error Code / Reason</th>
        <th>Description & Corrective Action</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td><code>200 OK</code></td>
        <td><code>SUCCESS / IDEMPOTENCY_REPLAY</code></td>
        <td>Query retrieved successfully, or duplicate booking replayed via Idempotency-Key.</td>
      </tr>
      <tr>
        <td><code>201 Created</code></td>
        <td><code>BOOKING_CONFIRMED</code></td>
        <td>Transaction committed and flight booking confirmed in database.</td>
      </tr>
      <tr>
        <td><code>400 Bad Request</code></td>
        <td><code>VALIDATION_ERROR / IDEMPOTENCY_KEY_REQUIRED</code></td>
        <td>Missing required fields (e.g. <code>sfId</code>, missing airport codes, invalid date, or missing <code>Idempotency-Key</code> on <code>/flights/book</code>). Verify JSON format and headers.</td>
      </tr>
      <tr>
        <td><code>401 Unauthorized</code></td>
        <td><code>UNAUTHORIZED / INVALID_TOKEN / TOKEN_REVOKED / QUERY_CREDENTIALS_NOT_ALLOWED</code></td>
        <td>Token has expired, credentials are invalid, session was revoked, or credentials were inadvertently passed via URL query parameters. Re-authenticate via Step 1.</td>
      </tr>
      <tr>
        <td><code>402 Payment Required</code></td>
        <td><code>INSUFFICIENT_FUNDS</code></td>
        <td>(Production Mode) Partner API Wallet has insufficient funds. Top up wallet via TrippeChalo India Admin or transfer funds.</td>
      </tr>
      <tr>
        <td><code>403 Forbidden</code></td>
        <td><code>ENVIRONMENT_MISMATCH / IP_NOT_WHITELISTED / LIVE_FLIGHT_IN_SANDBOX / PARTNER_NOT_ACTIVE</code></td>
        <td>Attempted cross-environment operation, request originated from an IP outside the approved whitelist, or partner account is suspended/pending.</td>
      </tr>
      <tr>
        <td><code>404 Not Found</code></td>
        <td><code>FLIGHT_NOT_FOUND / BOOKING_NOT_FOUND</code></td>
        <td>The requested <code>sfId</code> or booking reference does not exist or has been archived.</td>
      </tr>
      <tr>
        <td><code>409 Conflict</code></td>
        <td><code>SEATS_NOT_AVAILABLE / IDEMPOTENCY_KEY_REUSED</code></td>
        <td>Inventory exhausted (all seats booked by concurrent caller), or an existing <code>Idempotency-Key</code> was reused with different flight/passenger payload.</td>
      </tr>
      <tr>
        <td><code>422 Unprocessable</code></td>
        <td><code>PASSENGER_LIMIT_EXCEEDED / INFANT_COUNT_EXCEEDED / AGE_CATEGORY_MISMATCH / PASSPORT_EXPIRED</code></td>
        <td>Aviation rule violation: total passengers &gt; 9, infants &gt; adults, traveler DOB mismatch with category, or expired passport on international routes.</td>
      </tr>
      <tr>
        <td><code>429 Too Many Requests</code></td>
        <td><code>RATE_LIMIT_EXCEEDED</code></td>
        <td>Partner request quota exceeded (60 req/min). Throttle requests using <code>Retry-After</code> header.</td>
      </tr>
      <tr>
        <td><code>500 Internal Server Error</code></td>
        <td><code>INTERNAL_SERVER_ERROR</code></td>
        <td>Unexpected gateway condition. Contact technical operations team immediately with timestamp.</td>
      </tr>
    </tbody>
  </table>

  <h2>6. TECHNICAL SUPPORT, SLA & OPERATIONS DESK</h2>
  <table class="data-table">
    <tr>
      <td style="width: 30%; font-weight: bold; background-color: #f1f5f9;">Technical Support Desk</td>
      <td>TrippeChalo India Dedicated Account Manager & Operations Desk</td>
    </tr>
    <tr>
      <td style="font-weight: bold; background-color: #f1f5f9;">Account Technical Manager</td>
      <td>TrippeChalo India B2B Technical Integration Cell</td>
    </tr>
    <tr>
      <td style="font-weight: bold; background-color: #f1f5f9;">Production Escalation SLA</td>
      <td>${isLive ? 'Critical Production P1 Incidents: Within 15 Minutes' : 'Sandbox UAT Verification: Within 2 Business Hours'}</td>
    </tr>
    <tr>
      <td style="font-weight: bold; background-color: #f1f5f9;">Uptime SLA Guarantee</td>
      <td>99.95% Availability across Tier-3 Cloud Infrastructure</td>
    </tr>
  </table>

  <div class="footer-note">
    <strong>TRIPPECHALO INDIA PRIVATE LIMITED</strong> &bull; AIRLINE DISTRIBUTION & API GATEWAY<br/>
    This technical document is prepared exclusively for <strong>${partner.companyName}</strong>. Distribution or disclosure to unauthorized third parties is strictly prohibited.
  </div>
</div>
</body>
</html>`;
  };

  const downloadCustomizedDoc = (partner: B2BClient, env: 'test' | 'live' = 'test') => {
    const isLive = env === 'live';
    const htmlContent = generateDocumentHtml(partner, env, true);
    const blob = new Blob(['\ufeff', htmlContent], {
      type: 'application/msword;charset=utf-8;'
    });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `TrippeChalo_India_${isLive ? 'LIVE' : 'SANDBOX'}_API_${partner.companyName.replace(/[^a-zA-Z0-9]/g, '_')}.doc`;
    link.click();
    toast.success(`${isLive ? 'Live Production' : 'Sandbox Test'} Word Document (.doc) downloaded for ${partner.companyName}!`);
  };

  const docIframeRef = React.useRef<HTMLIFrameElement>(null);
  const [isDownloadingPdf, setIsDownloadingPdf] = useState(false);

  const printOrDownloadPdf = async (partner: B2BClient, env: 'test' | 'live' = 'test') => {
    const isLive = env === 'live';
    const toastId = toast.loading('Generating styled PDF...');
    setIsDownloadingPdf(true);

    let tempContainer: HTMLDivElement | null = null;
    try {
      const fullHtml = generateDocumentHtml(partner, env, false);
      const parsed = new DOMParser().parseFromString(fullHtml, 'text/html');

      const containerWidthPx = 880;
      const pdf = new jsPDF('p', 'mm', 'a4');
      const pageWidth = pdf.internal.pageSize.getWidth();   // 210mm
      const pageHeight = pdf.internal.pageSize.getHeight(); // 297mm
      const marginX = 12;
      const marginY = 12;
      const contentWidth = pageWidth - marginX * 2;   // 186mm
      const contentHeight = pageHeight - marginY * 2; // 273mm
      const pageHeightCssPx = Math.floor((contentHeight / contentWidth) * containerWidthPx);

      tempContainer = document.createElement('div');
      tempContainer.style.position = 'fixed';
      tempContainer.style.left = '-99999px';
      tempContainer.style.top = '0';
      tempContainer.style.width = `${containerWidthPx}px`;
      tempContainer.style.padding = '16px 24px';
      tempContainer.style.boxSizing = 'border-box';
      tempContainer.style.background = '#ffffff';
      tempContainer.style.color = '#0f172a';
      tempContainer.style.zIndex = '-1';

      const styleTags = Array.from(parsed.head.querySelectorAll('style'))
        .map((s) => s.outerHTML)
        .join('\n');
      tempContainer.innerHTML = `${styleTags}${parsed.body.innerHTML}`;
      document.body.appendChild(tempContainer);

      // Wait one frame for layout, then push blocks that cross A4 page boundaries onto the next page
      await new Promise((r) => setTimeout(r, 80));

      const containerTop = tempContainer.getBoundingClientRect().top;
      const blocks = Array.from(
        tempContainer.querySelectorAll('pre, table, tr, .callout, .endpoint-card, .section-header, h1, h2, h3, p')
      ) as HTMLElement[];

      for (const el of blocks) {
        const rect = el.getBoundingClientRect();
        const elTop = rect.top - containerTop;
        const elHeight = rect.height;
        if (elHeight <= 0 || elHeight > pageHeightCssPx * 0.85) continue;

        const pageIndex = Math.floor(elTop / pageHeightCssPx);
        const pageBottom = (pageIndex + 1) * pageHeightCssPx;
        if (elTop + elHeight > pageBottom - 10) {
          const pushDown = pageBottom - elTop + 8;
          const prevMargin = parseFloat(getComputedStyle(el).marginTop) || 0;
          el.style.marginTop = `${prevMargin + pushDown}px`;
        }
      }

      await new Promise((r) => setTimeout(r, 40));

      const scale = 1.25;
      const fullCanvas = await Promise.race([
        html2canvas(tempContainer, {
          scale,
          useCORS: true,
          logging: false,
          backgroundColor: '#ffffff',
          width: containerWidthPx,
          windowWidth: containerWidthPx,
        }),
        new Promise<never>((_, reject) =>
          setTimeout(() => reject(new Error('PDF render timed out')), 15000)
        ),
      ]);

      const pageSlicePx = Math.floor((contentHeight / contentWidth) * fullCanvas.width);
      let srcY = 0;
      let pageNum = 0;

      while (srcY < fullCanvas.height) {
        const sliceH = Math.min(pageSlicePx, fullCanvas.height - srcY);
        const pageCanvas = document.createElement('canvas');
        pageCanvas.width = fullCanvas.width;
        pageCanvas.height = sliceH;
        const ctx = pageCanvas.getContext('2d');
        if (ctx) {
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, pageCanvas.width, pageCanvas.height);
          ctx.drawImage(fullCanvas, 0, srcY, fullCanvas.width, sliceH, 0, 0, fullCanvas.width, sliceH);
        }

        if (pageNum > 0) pdf.addPage();
        const sliceHeightMm = (sliceH * contentWidth) / fullCanvas.width;
        pdf.addImage(pageCanvas.toDataURL('image/jpeg', 0.92), 'JPEG', marginX, marginY, contentWidth, sliceHeightMm);

        srcY += sliceH;
        pageNum++;
      }

      const safeName = (partner.companyName || partner.username || 'Partner').replace(/[^a-z0-9]+/gi, '_');
      pdf.save(`${safeName}_TrippeChalo_B2B_API_${isLive ? 'LIVE' : 'SANDBOX'}.pdf`);
      toast.success('PDF downloaded!', { id: toastId });
    } catch (err) {
      console.error('Direct PDF generation failed:', err);
      toast.error('Direct PDF failed, opening print fallback...', { id: toastId });
      const html = generateDocumentHtml(partner, env, false);
      const printWindow = window.open('', '_blank');
      if (printWindow) {
        printWindow.document.write(html);
        printWindow.document.close();
        printWindow.focus();
        setTimeout(() => printWindow.print(), 500);
      }
    } finally {
      if (tempContainer && tempContainer.parentNode) {
        tempContainer.parentNode.removeChild(tempContainer);
      }
      setIsDownloadingPdf(false);
    }
  };

  const downloadCustomizedPostman = (partner: B2BClient, env: 'test' | 'live' = 'test') => {
    const serverUrl = getServerUrl();
    const isLive = env === 'live';
    const apiKey = isLive ? partner.liveApiKey : partner.testApiKey;
    const oneTimePassword = ephemeralCredentials[partner._id]?.password;
    const docPasswordText = oneTimePassword || '&lt;HASHED_SECRET_USE_ISSUED_OR_RESET&gt;';
    const collection = {
      info: {
        name: `TrippeChalo India B2B Flight API (${isLive ? 'LIVE' : 'SANDBOX'}) - ${partner.companyName}`,
        _postman_id: `tc-b2b-${isLive ? 'live' : 'test'}-${partner._id}`,
        description: `Official TrippeChalo India B2B API Postman Collection (${isLive ? 'LIVE PRODUCTION' : 'SANDBOX TESTING'}) customized for ${partner.companyName}.`,
        schema: "https://schema.getpostman.com/json/collection/v2.1.0/collection.json"
      },
      variable: [
        { key: "URL", value: serverUrl, type: "string", description: "Company Gateway Host URL" },
        { key: "baseUrl", value: "{{URL}}/api/v1/b2b", type: "string", description: "B2B Root Gateway Endpoint" },
        { key: "username", value: partner.username || "", type: "string" },
        { key: "password", value: partner.password || "", type: "string" },
        { key: "apiKey", value: apiKey || "", type: "string" },
        { key: "environment", value: isLive ? "PRODUCTION" : "SANDBOX", type: "string" },
        { key: "tokenId", value: "", type: "string" }
      ],
      item: [
        {
          name: "1. Authenticate Method (POST /oauth2/tokens)",
          event: [{
            listen: "test",
            script: {
              exec: [
                "var jsonData = pm.response.json();",
                "var token = jsonData.tokenId || (jsonData.data && jsonData.data.tokenId);",
                "if (token) {",
                "    pm.collectionVariables.set('tokenId', token);",
                "    console.log('Session TokenId saved successfully: ' + token);",
                "}"
              ],
              type: "text/javascript"
            }
          }],
          request: {
            method: "POST",
            header: [{ key: "Content-Type", value: "application/json", type: "text" }],
            body: { mode: "raw", raw: "{\n  \"apiKey\": \"{{apiKey}}\"\n}" },
            url: { raw: "{{baseUrl}}/oauth2/tokens", host: ["{{baseUrl}}"], path: ["oauth2", "tokens"] }
          }
        },
        {
          name: "2. Flight Sector Method (GET /flights/sectors)",
          request: {
            method: "GET",
            header: [
              { key: "Authorization", value: "Bearer {{tokenId}}", type: "text", description: "Standard OAuth Bearer session token" },
              { key: "x-api-key", value: "{{apiKey}}", type: "text", disabled: true, description: "Alternative: Direct API Key" }
            ],
            url: { raw: "{{baseUrl}}/flights/sectors", host: ["{{baseUrl}}"], path: ["flights", "sectors"] }
          }
        },
        {
          name: "3. Flight Search Method (POST /flights/search)",
          request: {
            method: "POST",
            header: [
              { key: "Authorization", value: "Bearer {{tokenId}}", type: "text", description: "Standard OAuth Bearer session token" },
              { key: "x-api-key", value: "{{apiKey}}", type: "text", disabled: true, description: "Alternative: Direct API Key" },
              { key: "Content-Type", value: "application/json", type: "text" }
            ],
            body: {
              mode: "raw",
              raw: "{\n  \"origin\": \"DEL\",\n  \"destination\": \"BOM\",\n  \"travelDate\": \"2027-03-10\",\n  \"adults\": 1,\n  \"children\": 0,\n  \"infants\": 0\n}"
            },
            url: { raw: "{{baseUrl}}/flights/search", host: ["{{baseUrl}}"], path: ["flights", "search"] }
          }
        },
        {
          name: "4. Flight Booking Method (Domestic - No Passports)",
          request: {
            method: "POST",
            header: [
              { key: "Authorization", value: "Bearer {{tokenId}}", type: "text", description: "Standard OAuth Bearer session token" },
              { key: "x-api-key", value: "{{apiKey}}", type: "text", disabled: true, description: "Alternative: Direct API Key" },
              { key: "Idempotency-Key", value: "idemp-{{$timestamp}}", type: "text", description: "UUID to prevent double charge" },
              { key: "Content-Type", value: "application/json", type: "text" }
            ],
            body: {
              mode: "raw",
              raw: "{\n  \"sfId\": \"<PASTE_SFID_FROM_SEARCH>\",\n  \"clientBookingRef\": \"MMT-BK-{{$timestamp}}\",\n  \"passengers\": [\n    {\n      \"title\": \"Mr\",\n      \"firstName\": \"Rohan\",\n      \"lastName\": \"Sharma\",\n      \"type\": \"ADULT\",\n      \"gender\": \"MALE\"\n    },\n    {\n      \"title\": \"Mrs\",\n      \"firstName\": \"Priya\",\n      \"lastName\": \"Sharma\",\n      \"type\": \"ADULT\",\n      \"gender\": \"FEMALE\"\n    },\n    {\n      \"title\": \"Mstr\",\n      \"firstName\": \"Aarav\",\n      \"lastName\": \"Sharma\",\n      \"type\": \"CHILD\",\n      \"gender\": \"MALE\",\n      \"dob\": \"2018-03-10\"\n    },\n    {\n      \"title\": \"Miss\",\n      \"firstName\": \"Anaya\",\n      \"lastName\": \"Sharma\",\n      \"type\": \"INFANT\",\n      \"gender\": \"FEMALE\",\n      \"dob\": \"2025-06-14\"\n    }\n  ],\n  \"contactEmail\": \"" + partner.email + "\",\n  \"contactPhone\": \"9876543210\"\n}"
            },
            url: { raw: "{{baseUrl}}/flights/book", host: ["{{baseUrl}}"], path: ["flights", "book"] }
          }
        },
        {
          name: "5. Flight Booking Method (International - 4 Passports & DOBs)",
          request: {
            method: "POST",
            header: [
              { key: "Authorization", value: "Bearer {{tokenId}}", type: "text", description: "Standard OAuth Bearer session token" },
              { key: "x-api-key", value: "{{apiKey}}", type: "text", disabled: true, description: "Alternative: Direct API Key" },
              { key: "Idempotency-Key", value: "idemp-intl-{{$timestamp}}", type: "text", description: "UUID to prevent double charge" },
              { key: "Content-Type", value: "application/json", type: "text" }
            ],
            body: {
              mode: "raw",
              raw: "{\n  \"sfId\": \"<PASTE_SFID_FROM_SEARCH>\",\n  \"clientBookingRef\": \"MMT-INT-{{$timestamp}}\",\n  \"passengers\": [\n    {\n      \"title\": \"Mr\",\n      \"firstName\": \"Rohan\",\n      \"lastName\": \"Sharma\",\n      \"type\": \"ADULT\",\n      \"gender\": \"MALE\",\n      \"dob\": \"1990-05-15\",\n      \"passportNo\": \"TC8892101\",\n      \"passportExpiry\": \"2032-08-31\"\n    },\n    {\n      \"title\": \"Mrs\",\n      \"firstName\": \"Priya\",\n      \"lastName\": \"Sharma\",\n      \"type\": \"ADULT\",\n      \"gender\": \"FEMALE\",\n      \"dob\": \"1992-08-22\",\n      \"passportNo\": \"TC8892102\",\n      \"passportExpiry\": \"2032-08-31\"\n    }\n  ],\n  \"contactEmail\": \"" + partner.email + "\",\n  \"contactPhone\": \"9876543210\"\n}"
            },
            url: { raw: "{{baseUrl}}/flights/book", host: ["{{baseUrl}}"], path: ["flights", "book"] }
          }
        },
        {
          name: "6. Retrieve Booking Details (GET /flights/booking/:id)",
          request: {
            method: "GET",
            header: [
              { key: "Authorization", value: "Bearer {{tokenId}}", type: "text" },
              { key: "x-api-key", value: "{{apiKey}}", type: "text", disabled: true }
            ],
            url: { raw: "{{baseUrl}}/flights/booking/BK-B2B-SAMPLE", host: ["{{baseUrl}}"], path: ["flights", "booking", "BK-B2B-SAMPLE"] }
          }
        },
        {
          name: "7. Series Fare Cancellation Policy (GET /flights/cancellation-policy)",
          request: {
            method: "GET",
            header: [
              { key: "Authorization", value: "Bearer {{tokenId}}", type: "text" },
              { key: "x-api-key", value: "{{apiKey}}", type: "text", disabled: true }
            ],
            url: { raw: "{{baseUrl}}/flights/cancellation-policy", host: ["{{baseUrl}}"], path: ["flights", "cancellation-policy"] }
          }
        },
        {
          name: "8. List All Bookings (GET /flights/bookings)",
          request: {
            method: "GET",
            header: [
              { key: "Authorization", value: "Bearer {{tokenId}}", type: "text" },
              { key: "x-api-key", value: "{{apiKey}}", type: "text", disabled: true }
            ],
            url: { raw: "{{baseUrl}}/flights/bookings", host: ["{{baseUrl}}"], path: ["flights", "bookings"] }
          }
        }
      ]
    };

    const blob = new Blob([JSON.stringify(collection, null, 2)], { type: 'application/json' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `TrippeChalo_India_Postman_${isLive ? 'LIVE' : 'SANDBOX'}_${partner.companyName.replace(/[^a-zA-Z0-9]/g, '_')}.json`;
    link.click();
    toast.success(`${isLive ? 'Live Production' : 'Sandbox Test'} Postman Collection downloaded for ${partner.companyName}!`);
  };

  const downloadOpenApiSpec = () => {
    const serverUrl = getServerUrl();
    window.open(`${serverUrl}/api/v1/b2b/docs/openapi.json`, '_blank');
  };

  const openDocs = (partner: B2BClient) => {
    setSelectedPartner(partner);
    setShowTestKey(false);
    setShowLiveKey(false);
    setShowPassword(false);
    setIsDocsModalOpen(true);
  };

  const openDocViewer = (partner: B2BClient, env: 'test' | 'live' = 'test') => {
    setDocViewerPartner(partner);
    setDocViewerEnv(env);
    setIsDocViewerOpen(true);
  };

  const openDocInNewTab = (partner: B2BClient, env: 'test' | 'live' = 'test') => {
    const html = generateDocumentHtml(partner, env, false, false);
    const newTab = window.open('', '_blank');
    if (!newTab) {
      toast.error('Please allow popups to view documentation in a new tab');
      return;
    }
    newTab.document.write(html);
    newTab.document.close();
    newTab.focus();
  };

  const openFullDocs = (env: 'test' | 'live') => {
    if (!selectedPartner) return;
    openDocViewer(selectedPartner, env);
  };

  // Filter partner bookings for verification modal
  const filteredBookings = partnerBookings.filter(b => {
    const isTest = b.isTestBooking || b.details?.isTestBooking;
    if (bookingFilterTab === 'TEST' && !isTest) return false;
    if (bookingFilterTab === 'LIVE' && isTest) return false;

    if (bookingFilterTab === 'LIVE' && (bookingDateFilter || bookingMonthFilter || bookingYearFilter)) {
      const dt = b.createdAt ? new Date(b.createdAt) : null;
      if (!dt || isNaN(dt.getTime())) return false;
      const y = String(dt.getFullYear());
      const m = String(dt.getMonth() + 1).padStart(2, '0');
      const dStr = `${y}-${m}-${String(dt.getDate()).padStart(2, '0')}`;
      if (bookingDateFilter && dStr !== bookingDateFilter) return false;
      if (bookingMonthFilter && m !== bookingMonthFilter) return false;
      if (bookingYearFilter && y !== bookingYearFilter) return false;
    }

    if (!bookingSearchQuery.trim()) return true;
    const query = bookingSearchQuery.toLowerCase().trim();
    const pnr = (b.details?.pnr || '').toLowerCase();
    const id = (b.bookingId || '').toLowerCase();
    const airline = (b.details?.airline || '').toLowerCase();
    const flightNo = (b.details?.flightNo || '').toLowerCase();
    const from = (b.details?.from || '').toLowerCase();
    const to = (b.details?.to || '').toLowerCase();
    const passengersMatch = b.details?.passengers?.some(p => p.name?.toLowerCase().includes(query));

    return pnr.includes(query) || id.includes(query) || airline.includes(query) || flightNo.includes(query) || from.includes(query) || to.includes(query) || Boolean(passengersMatch);
  });

  // Group by Date (Latest Date first)
  const groupedBookings = filteredBookings.reduce((acc, booking) => {
    const rawDate = booking.createdAt || booking.date || new Date().toISOString();
    const dateKey = new Date(rawDate).toISOString().split('T')[0];
    if (!acc[dateKey]) {
      acc[dateKey] = [];
    }
    acc[dateKey].push(booking);
    return acc;
  }, {} as Record<string, PartnerBooking[]>);

  // Sort dates descending (latest date on top)
  const sortedDateKeys = Object.keys(groupedBookings).sort((a, b) => new Date(b).getTime() - new Date(a).getTime());

  // Partner stats for quick filter tabs
  const partnerCounts = {
    total: partners.length,
    testing: partners.filter(p => p.status === 'Testing').length,
    live: partners.filter(p => p.status === 'Live').length,
    pending: partners.filter(p => p.status === 'Pending').length,
    suspended: partners.filter(p => p.status === 'Suspended').length,
  };

  // Filtered & Sorted partners list
  const filteredPartners = partners
    .filter(partner => {
      // Status filter
      if (partnerStatusFilter !== 'ALL' && partner.status !== partnerStatusFilter) {
        return false;
      }
      // Search query filter
      if (partnerSearch.trim()) {
        const q = partnerSearch.toLowerCase().trim();
        const matchCompany = partner.companyName?.toLowerCase().includes(q);
        const matchContact = partner.contactName?.toLowerCase().includes(q);
        const matchEmail = partner.email?.toLowerCase().includes(q);
        const matchUsername = partner.username?.toLowerCase().includes(q);
        const matchKey = partner.testApiKey?.toLowerCase().includes(q) || partner.liveApiKey?.toLowerCase().includes(q);
        return Boolean(matchCompany || matchContact || matchEmail || matchUsername || matchKey);
      }
      return true;
    })
    .sort((a, b) => {
      if (partnerSortBy === 'name') {
        return (a.companyName || '').localeCompare(b.companyName || '');
      }
      if (partnerSortBy === 'bookings') {
        return (b.totalBookings ?? 0) - (a.totalBookings ?? 0);
      }
      if (partnerSortBy === 'wallet') {
        return (b.apiWalletBalance ?? 0) - (a.apiWalletBalance ?? 0);
      }
      // 'newest' default
      return new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime();
    });

  return (
    <div className="p-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <Server className="text-blue-600" /> B2B API Partners
          </h1>
          <p className="text-gray-500">Manage external companies consuming TrippeChalo India APIs</p>
        </div>
        <button 
          onClick={handleOpenAddModal}
          className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2.5 rounded-xl flex items-center gap-2 font-semibold shadow-xs hover:shadow transition cursor-pointer"
        >
          <Plus size={18} />
          Add New Partner
        </button>
      </div>

      {/* Modern Search, Filter & Controls Bar */}
      <div className="bg-white p-4 rounded-2xl shadow-xs border border-gray-200 mb-6 space-y-3.5">
        <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
          {/* Search Field */}
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" size={17} />
            <input 
              type="text" 
              placeholder="Search by company name, contact, email, username or API key..."
              value={partnerSearch}
              onChange={(e) => setPartnerSearch(e.target.value)}
              className="w-full pl-10 pr-10 py-2.5 bg-gray-50/70 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition"
            />
            {partnerSearch && (
              <button 
                onClick={() => setPartnerSearch('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 p-0.5 rounded-full hover:bg-gray-200 transition cursor-pointer"
                title="Clear search"
              >
                <X size={15} />
              </button>
            )}
          </div>

          {/* Sort By Custom Dropdown */}
          <div className="flex items-center gap-2 shrink-0">
            <span className="text-xs font-semibold text-gray-500 flex items-center gap-1">
              <ArrowUpDown size={13} /> Sort:
            </span>
            <div className="w-48">
              <Dropdown
                value={partnerSortBy}
                onChange={(val) => setPartnerSortBy(val as any)}
                direction="bottom"
                options={[
                  { 
                    value: 'newest', 
                    label: 'Newest First',
                    icon: <Clock size={13} className="text-blue-500" />
                  },
                  { 
                    value: 'name', 
                    label: 'Company Name (A-Z)',
                    icon: <FileText size={13} className="text-gray-500" />
                  },
                  { 
                    value: 'bookings', 
                    label: 'Total Bookings',
                    icon: <Ticket size={13} className="text-indigo-500" />
                  },
                  { 
                    value: 'wallet', 
                    label: 'API Wallet Balance',
                    icon: <Activity size={13} className="text-emerald-500" />
                  }
                ]}
              />
            </div>
          </div>
        </div>

        {/* Status Filter Chips */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-gray-100">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs font-semibold text-gray-400 mr-1 flex items-center gap-1">
              <Filter size={12} /> Status:
            </span>
            <button
              onClick={() => setPartnerStatusFilter('ALL')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition flex items-center gap-1.5 cursor-pointer ${
                partnerStatusFilter === 'ALL'
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'bg-gray-100 hover:bg-gray-200 text-gray-700'
              }`}
            >
              All
              <span className={`px-1.5 py-0.2 rounded-md text-[10px] ${
                partnerStatusFilter === 'ALL' ? 'bg-white/20 text-white' : 'bg-gray-200 text-gray-600'
              }`}>
                {partnerCounts.total}
              </span>
            </button>

            <button
              onClick={() => setPartnerStatusFilter('Testing')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition flex items-center gap-1.5 cursor-pointer ${
                partnerStatusFilter === 'Testing'
                  ? 'bg-orange-600 text-white shadow-xs'
                  : 'bg-orange-50 hover:bg-orange-100/80 text-orange-700 border border-orange-200/60'
              }`}
            >
              Testing / Sandbox
              <span className={`px-1.5 py-0.2 rounded-md text-[10px] ${
                partnerStatusFilter === 'Testing' ? 'bg-white/20 text-white' : 'bg-orange-200/70 text-orange-800'
              }`}>
                {partnerCounts.testing}
              </span>
            </button>

            <button
              onClick={() => setPartnerStatusFilter('Live')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition flex items-center gap-1.5 cursor-pointer ${
                partnerStatusFilter === 'Live'
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'bg-emerald-50 hover:bg-emerald-100/80 text-emerald-700 border border-emerald-200/60'
              }`}
            >
              Live Production
              <span className={`px-1.5 py-0.2 rounded-md text-[10px] ${
                partnerStatusFilter === 'Live' ? 'bg-white/20 text-white' : 'bg-emerald-200/70 text-emerald-800'
              }`}>
                {partnerCounts.live}
              </span>
            </button>

            {partnerCounts.pending > 0 && (
              <button
                onClick={() => setPartnerStatusFilter('Pending')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition flex items-center gap-1.5 cursor-pointer ${
                  partnerStatusFilter === 'Pending'
                    ? 'bg-gray-800 text-white shadow-xs'
                    : 'bg-gray-100 hover:bg-gray-200 text-gray-700'
                }`}
              >
                Pending
                <span className={`px-1.5 py-0.2 rounded-md text-[10px] ${
                  partnerStatusFilter === 'Pending' ? 'bg-white/20 text-white' : 'bg-gray-200 text-gray-600'
                }`}>
                  {partnerCounts.pending}
                </span>
              </button>
            )}

            {partnerCounts.suspended > 0 && (
              <button
                onClick={() => setPartnerStatusFilter('Suspended')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition flex items-center gap-1.5 cursor-pointer ${
                  partnerStatusFilter === 'Suspended'
                    ? 'bg-red-600 text-white shadow-xs'
                    : 'bg-red-50 hover:bg-red-100 text-red-700 border border-red-200/60'
                }`}
              >
                Suspended
                <span className={`px-1.5 py-0.2 rounded-md text-[10px] ${
                  partnerStatusFilter === 'Suspended' ? 'bg-white/20 text-white' : 'bg-red-200/70 text-red-800'
                }`}>
                  {partnerCounts.suspended}
                </span>
              </button>
            )}
          </div>

          {/* Results Summary / Clear */}
          <div className="flex items-center gap-2 text-xs text-gray-500">
            <span>
              Showing <strong className="text-gray-900">{filteredPartners.length}</strong> of {partners.length} partners
            </span>
            {(partnerSearch || partnerStatusFilter !== 'ALL') && (
              <button
                onClick={() => {
                  setPartnerSearch('');
                  setPartnerStatusFilter('ALL');
                }}
                className="text-blue-600 hover:text-blue-700 font-semibold underline underline-offset-2 ml-1 cursor-pointer"
              >
                Reset filters
              </button>
            )}
          </div>
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center p-12"><Activity className="animate-spin text-blue-600" size={32} /></div>
      ) : partners.length === 0 ? (
        <div className="text-center p-12 bg-white rounded-xl shadow-sm border border-gray-100">
          <Server className="mx-auto text-gray-300 mb-4" size={48} />
          <h3 className="text-lg font-medium text-gray-900">No B2B Partners yet</h3>
          <p className="text-gray-500 mt-2">Add your first partner to generate their API keys.</p>
        </div>
      ) : filteredPartners.length === 0 ? (
        <div className="text-center p-12 bg-white rounded-2xl shadow-xs border border-gray-200">
          <Search className="mx-auto text-gray-300 mb-3" size={40} />
          <h3 className="text-base font-bold text-gray-800">No matching partners found</h3>
          <p className="text-sm text-gray-500 mt-1 max-w-md mx-auto">
            No B2B partners matched your search query &ldquo;{partnerSearch}&rdquo; or selected status filter.
          </p>
          <button
            onClick={() => {
              setPartnerSearch('');
              setPartnerStatusFilter('ALL');
            }}
            className="mt-4 px-4 py-2 bg-blue-50 text-blue-600 hover:bg-blue-100 rounded-xl text-xs font-bold transition cursor-pointer"
          >
            Clear Search & Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredPartners.map(partner => (
            <div key={partner._id} className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden hover:shadow-md transition flex flex-col justify-between h-full">
              <div className="p-5 border-b border-gray-100 flex justify-between items-start bg-gray-50/50 min-h-[92px]">
                <div className="flex-1 pr-3 min-w-0">
                  <h3 className="font-bold text-lg text-gray-900 truncate" title={partner.companyName}>{partner.companyName}</h3>
                  <p className="text-sm text-gray-500 truncate mt-0.5" title={`${partner.contactName} • ${partner.email}`}>{partner.contactName} • {partner.email}</p>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold border flex items-center gap-1 ${
                    partner.status === 'Live' ? 'bg-green-100 text-green-700 border-green-200' :
                    partner.status === 'Testing' ? 'bg-orange-100 text-orange-700 border-orange-200' :
                    partner.status === 'Suspended' ? 'bg-red-100 text-red-700 border-red-200' :
                    'bg-gray-100 text-gray-700 border-gray-200'
                  }`}>
                    {(partner.isVerified || partner.status === 'Live') && (
                      <span title="Verified / Approved Partner" className="inline-flex items-center">
                        <CheckCircle size={11} className="text-emerald-600 shrink-0" />
                      </span>
                    )}
                    {partner.status}
                  </span>
                  <button 
                    onClick={() => handleOpenEditModal(partner)}
                    className="p-1.5 text-gray-400 hover:text-blue-600 rounded-lg hover:bg-gray-100 transition"
                    title="Edit Partner & Status"
                  >
                    <Edit size={16} />
                  </button>
                  <button 
                    onClick={() => handleDeletePartner(partner)}
                    className="p-1.5 text-gray-400 hover:text-red-600 rounded-lg hover:bg-red-50 transition"
                    title="Delete Partner & Revoke Access"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
              
              <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                <div className="space-y-3">
                  <div className="grid grid-cols-2 gap-3">
                    <div 
                      onClick={() => openWalletModal(partner)}
                      className="bg-gray-50 hover:bg-emerald-50/80 p-3 rounded-xl border border-gray-100 hover:border-emerald-200 transition cursor-pointer group"
                      title="Click to view detailed immutable wallet ledger & adjust balance"
                    >
                      <div className="flex items-center justify-between mb-0.5">
                        <p className="text-[11px] text-gray-500 group-hover:text-emerald-700 font-semibold flex items-center gap-1">
                          <Wallet size={12} className="text-gray-400 group-hover:text-emerald-600" />
                          API Wallet
                        </p>
                        <History size={12} className="text-gray-400 group-hover:text-emerald-600 transition" />
                      </div>
                      <p className="font-extrabold text-gray-900 group-hover:text-emerald-900 text-sm">₹{partner.apiWalletBalance.toLocaleString('en-IN')}</p>
                    </div>
                    <div className="bg-gray-50 p-3 rounded-xl border border-gray-100">
                      <p className="text-[11px] text-gray-500 font-semibold mb-0.5">Added Markup</p>
                      <p className="font-extrabold text-gray-900 text-sm">{partner.markupPercentage}%</p>
                    </div>
                  </div>

                  {/* Partner Bookings Stat Pill */}
                  <div className="bg-blue-50/70 border border-blue-100/90 rounded-xl p-3 flex items-center justify-between">
                    <div className="flex items-center gap-2 text-xs text-blue-900 font-semibold">
                      <Ticket size={15} className="text-blue-600" />
                      <span>Partner Bookings</span>
                    </div>
                    <div className="flex items-center gap-2 text-xs">
                      <span className="font-extrabold text-blue-950">{(partner.totalBookings ?? 0)} Total</span>
                      {(partner.testBookings ?? 0) > 0 && (
                        <span className="bg-amber-100 text-amber-800 text-[10px] font-bold px-2 py-0.5 rounded-md border border-amber-200">
                          {partner.testBookings} Test
                        </span>
                      )}
                    </div>
                  </div>

                  {/* IP Whitelist Pill */}
                  <div className="bg-slate-50 border border-slate-200/80 rounded-xl px-3 py-2 flex items-center justify-between text-xs">
                    <div className="flex items-center gap-1.5 text-slate-600 font-medium">
                      <ShieldCheck size={14} className={partner.allowedIPs && partner.allowedIPs.length > 0 ? 'text-emerald-600' : 'text-slate-400'} />
                      <span>Allowed IPs</span>
                    </div>
                    <div className="text-[11px] font-mono text-slate-700 truncate max-w-[170px]" title={partner.allowedIPs?.join(', ') || 'Any IP allowed'}>
                      {partner.allowedIPs && partner.allowedIPs.length > 0 ? (
                        <span className="font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-md">
                          {partner.allowedIPs.length} {partner.allowedIPs.length === 1 ? 'IP' : 'IPs'}
                        </span>
                      ) : (
                        <span className="text-slate-400 italic">All allowed</span>
                      )}
                    </div>
                  </div>
                </div>
                
                <div className="pt-2 mt-auto space-y-2.5">
                  {/* Primary View Bookings & Verify Button */}
                  <button 
                    onClick={() => openBookingsModal(partner)}
                    className="w-full flex items-center justify-center gap-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white py-2.5 px-3 rounded-xl transition text-xs font-bold shadow-xs hover:shadow-sm cursor-pointer"
                  >
                    <Ticket size={14} /> View Bookings & Verify
                    {(partner.totalBookings ?? 0) > 0 && (
                      <span className="ml-1 px-2 py-0.5 rounded-full text-[10px] bg-white/25 text-white font-black">
                        {partner.totalBookings}
                      </span>
                    )}
                  </button>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <button 
                      onClick={() => openWalletModal(partner)}
                      className="w-full flex items-center justify-center gap-1 bg-emerald-600 hover:bg-emerald-700 text-white py-2 px-1.5 rounded-xl transition text-xs font-bold shadow-xs cursor-pointer"
                      title="View immutable wallet ledger audit trail & adjust balance"
                    >
                      <Wallet size={13} /> Ledger
                    </button>
                    <button 
                      onClick={() => openDocs(partner)}
                      className="w-full flex items-center justify-center gap-1 bg-gray-900 hover:bg-gray-800 text-white py-2 px-1.5 rounded-xl transition text-xs font-semibold shadow-xs cursor-pointer"
                      title="View API Keys & Authentication Credentials"
                    >
                      <Key size={13} /> Keys
                    </button>
                    <button 
                      onClick={() => openDocViewer(partner, partner.status === 'Live' ? 'live' : 'test')}
                      className="w-full flex items-center justify-center gap-1 bg-indigo-600 hover:bg-indigo-700 text-white py-2 px-1.5 rounded-xl transition text-xs font-bold shadow-xs cursor-pointer"
                      title="View & Read Full API Specification"
                    >
                      <Eye size={13} /> Docs
                    </button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <button 
                      onClick={() => downloadCustomizedDoc(partner, partner.status === 'Live' ? 'live' : 'test')}
                      className="flex items-center justify-center gap-1.5 bg-blue-50/80 hover:bg-blue-100 text-blue-700 border border-blue-200/80 py-2 px-2 rounded-xl transition text-xs font-semibold cursor-pointer"
                      title="Download Microsoft Word (.doc) specification"
                    >
                      <FileText size={13} /> Word (.doc)
                    </button>
                    <button 
                      onClick={() => openDocViewer(partner, partner.status === 'Live' ? 'live' : 'test')}
                      className="flex items-center justify-center gap-1.5 bg-purple-50/80 hover:bg-purple-100 text-purple-700 border border-purple-200/80 py-2 px-2 rounded-xl transition text-xs font-semibold cursor-pointer"
                      title="View / Print PDF specification"
                    >
                      <Printer size={13} /> PDF
                    </button>
                    <button 
                      onClick={() => downloadCustomizedPostman(partner, partner.status === 'Live' ? 'live' : 'test')}
                      className="flex items-center justify-center gap-1.5 bg-amber-50/80 hover:bg-amber-100 text-amber-700 border border-amber-200/80 py-2 px-2 rounded-xl transition text-xs font-semibold cursor-pointer"
                      title="Download pre-configured Postman JSON collection"
                    >
                      <Download size={13} /> Postman
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add / Edit Partner Modal */}
      {isAddModalOpen && (
        <div className="fixed inset-0 bg-black/60 z-[200] flex items-center justify-center p-3 sm:p-4 pb-20 sm:pb-4 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[88vh] flex flex-col overflow-hidden my-auto border border-gray-100">
            <div className="p-4 border-b border-gray-100 flex justify-between items-center bg-gray-50 rounded-t-2xl shrink-0">
              <div>
                <h2 className="font-bold text-lg text-gray-900">
                  {editingPartner ? `Edit Partner: ${editingPartner.companyName}` : 'Onboard New B2B Partner'}
                </h2>
                <p className="text-xs text-gray-500">
                  {editingPartner ? 'Update partner credentials, verification status, and environment settings.' : 'Generate live & sandbox credentials for external integration.'}
                </p>
              </div>
              <button type="button" onClick={() => setIsAddModalOpen(false)} className="text-gray-400 hover:text-red-500 transition-colors">
                <XCircle size={22} />
              </button>
            </div>
            
            <form onSubmit={handleFormSubmit} className="flex flex-col flex-1 min-h-0">
              <div className="p-5 sm:p-6 overflow-y-auto space-y-4 flex-1">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">Company Name</label>
                    <input placeholder="e.g. Skyline Travels" type="text" className="w-full p-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500" value={formData.companyName} onChange={e => setFormData({...formData, companyName: e.target.value})} />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">Contact Name</label>
                    <input placeholder="Full Name" type="text" className="w-full p-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500" value={formData.contactName} onChange={e => setFormData({...formData, contactName: e.target.value})} />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">Contact Email</label>
                    <input placeholder="agent@company.com" type="email" className="w-full p-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500" value={formData.email} onChange={e => setFormData({...formData, email: e.target.value})} />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">Partner Status</label>
                    <Dropdown 
                      value={formData.status}
                      onChange={(val) => {
                        const newStatus = val as any;
                        setFormData({
                          ...formData, 
                          status: newStatus,
                          isVerified: newStatus === 'Live' ? true : formData.isVerified
                        });
                      }}
                      direction="bottom"
                      options={[
                        { 
                          value: 'Testing', 
                          label: 'Testing (Sandbox Mode)',
                          icon: <span className="w-2 h-2 rounded-full bg-amber-500 shrink-0 inline-block"/>
                        },
                        { 
                          value: 'Live', 
                          label: 'Live (Production Active)',
                          icon: <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0 inline-block"/>
                        },
                        { 
                          value: 'Suspended', 
                          label: 'Suspended (Access Blocked)',
                          icon: <span className="w-2 h-2 rounded-full bg-red-500 shrink-0 inline-block"/>
                        }
                      ]}
                    />
                  </div>
                </div>

                <div className="pt-2 border-t border-gray-100">
                  <p className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">Partner API Credentials</p>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-gray-600 mb-1">Username (Client ID)</label>
                      <input placeholder="Auto-generated if empty" type="text" className="w-full p-2 border border-gray-300 rounded-lg text-sm font-mono focus:ring-2 focus:ring-blue-500" value={formData.username} onChange={e => setFormData({...formData, username: e.target.value})} />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-600 mb-1">
                        {editingPartner ? 'Reset Password (Optional)' : 'Password'}
                      </label>
                      <input
                        placeholder={editingPartner ? 'Leave blank to keep existing' : 'Auto-generated if empty'}
                        type="text"
                        className="w-full p-2 border border-gray-300 rounded-lg text-sm font-mono focus:ring-2 focus:ring-blue-500"
                        value={formData.password}
                        onChange={e => setFormData({...formData, password: e.target.value})}
                      />
                    </div>
                  </div>
                </div>

                {/* SECURITY & ALLOWED STATIC IPS (WHITELIST) */}
                <div className="pt-2 border-t border-gray-100">
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-xs font-bold text-gray-700 uppercase tracking-wider flex items-center gap-1.5">
                      <ShieldCheck size={14} className="text-blue-600" />
                      Allowed Static IPs (Whitelist)
                    </label>
                    <span className="text-[10px] text-gray-400 font-medium">Comma-separated</span>
                  </div>
                  <input
                    placeholder="e.g. 49.36.12.84, 13.233.15.20 (leave blank to allow all in Sandbox)"
                    type="text"
                    className="w-full p-2 border border-gray-300 rounded-lg text-sm font-mono focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    value={formData.allowedIPs}
                    onChange={e => setFormData({ ...formData, allowedIPs: e.target.value })}
                  />
                  <p className="text-[11px] text-gray-500 mt-1">
                    Partner can only hit the API from these IPs. All other IPs will receive <span className="font-mono text-red-600 font-semibold">403 IP_NOT_WHITELISTED</span>.
                  </p>
                </div>
                
                <div className="pt-2 border-t border-gray-100">
                  <p className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">Financials & Rate Limits</p>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-gray-600 mb-1">Added Markup (%)</label>
                      <input type="number" min="0" className="w-full p-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500" value={formData.markupPercentage} onChange={e => setFormData({...formData, markupPercentage: Number(e.target.value)})} />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-600 mb-1">Rate Limit (Req / Min)</label>
                      <input type="number" min="1" className="w-full p-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500" value={formData.rateLimitPerMinute} onChange={e => setFormData({...formData, rateLimitPerMinute: Number(e.target.value)})} />
                    </div>
                  </div>
                </div>

                {editingPartner && (
                  <div className="pt-2 border-t border-gray-100 grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-gray-700 mb-1">API Wallet Balance (₹)</label>
                      <input 
                        type="number" 
                        min="0" 
                        className="w-full p-2 border border-gray-300 rounded-lg text-sm font-bold text-gray-900 focus:ring-2 focus:ring-blue-500" 
                        value={formData.apiWalletBalance} 
                        onChange={e => setFormData({...formData, apiWalletBalance: Number(e.target.value)})} 
                      />
                    </div>
                    <div className="flex flex-col justify-end">
                      <label className="flex items-center gap-2.5 text-xs font-semibold text-gray-800 cursor-pointer p-2 rounded-lg border border-gray-200 bg-gray-50 hover:bg-gray-100 transition">
                        <input 
                          type="checkbox" 
                          checked={formData.isVerified} 
                          onChange={e => setFormData({ ...formData, isVerified: e.target.checked })}
                          className="w-4 h-4 text-emerald-600 rounded focus:ring-emerald-500 cursor-pointer"
                        />
                        <span className="flex items-center gap-1.5">
                          <CheckCircle size={14} className="text-emerald-600"/> Verified & Approved
                        </span>
                      </label>
                    </div>
                  </div>
                )}
              </div>

              {/* Sticky Modal Action Buttons */}
              <div className="p-4 bg-gray-50 border-t border-gray-200 flex gap-3 justify-end rounded-b-2xl shrink-0">
                <button type="button" onClick={() => setIsAddModalOpen(false)} className="px-4 py-2 text-gray-600 hover:bg-gray-200 rounded-lg font-medium text-sm transition">
                  Cancel
                </button>
                <button type="submit" className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-semibold text-sm shadow transition">
                  {editingPartner ? 'Update Partner' : 'Generate Keys & Save'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Docs Modal */}
      {isDocsModalOpen && selectedPartner && (
        <div className="fixed inset-0 bg-black/60 z-[200] flex items-center justify-center p-3 sm:p-4 pb-20 sm:pb-4 overflow-y-auto">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-4xl overflow-hidden max-h-[90vh] flex flex-col my-auto">
            <div className="p-4 border-b border-gray-100 flex justify-between items-center bg-gray-50">
              <div>
                <h2 className="font-bold text-lg flex items-center gap-2 text-gray-900">
                  <Key className="text-blue-600"/> API Credentials: {selectedPartner.companyName}
                </h2>
                <p className="text-xs text-gray-500">{selectedPartner.contactName} ({selectedPartner.email})</p>
              </div>
              <button onClick={() => setIsDocsModalOpen(false)} className="text-gray-500 hover:text-red-500"><XCircle size={20}/></button>
            </div>
            
            <div className="p-6 overflow-y-auto space-y-5 flex-1 bg-gray-50">
              
              {/* Partner Onboarding Kits Banner */}
              <div className="bg-gradient-to-r from-blue-50/80 via-indigo-50/40 to-emerald-50/70 border border-blue-200 rounded-xl p-4 space-y-3.5">
                <div className="flex justify-between items-center gap-4">
                  <div className="min-w-0">
                    <div className="font-bold text-sm text-gray-900 flex items-center gap-2">
                      <span>Partner Integration Kits</span>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-100 text-blue-800">1-Click Downloads</span>
                    </div>
                    <div className="text-xs text-gray-500 mt-0.5 truncate">
                      Pre-configured with credentials, endpoints, and standard passenger manifest payloads.
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1 border-t border-gray-200/60">
                  {/* Sandbox Kit Card */}
                  <div className="bg-white/90 p-3.5 rounded-lg border border-amber-200 shadow-2xs space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-black text-amber-800 flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-amber-500 inline-block"/> Sandbox / Testing Kit
                      </span>
                      <span className="text-[9px] text-amber-700 bg-amber-50 border border-amber-200 px-1.5 py-0.2 rounded font-bold">999 Seats</span>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                      <button
                        onClick={() => openDocViewer(selectedPartner, 'test')}
                        className="flex items-center justify-center gap-1 bg-amber-600 hover:bg-amber-700 text-white py-1.5 px-1.5 rounded-lg text-xs font-bold transition shadow-2xs cursor-pointer"
                        title="View Sandbox Spec in Interactive Viewer"
                      >
                        <Eye size={12} className="shrink-0"/> View Spec
                      </button>
                      <button
                        onClick={() => downloadCustomizedDoc(selectedPartner, 'test')}
                        className="flex items-center justify-center gap-1 bg-white hover:bg-amber-50 text-amber-900 border border-amber-300 py-1.5 px-1 rounded-lg text-xs font-bold transition shadow-2xs cursor-pointer"
                        title="Download Sandbox Word Doc (.doc)"
                      >
                        <FileText size={12} className="text-amber-600 shrink-0"/> Word
                      </button>
                      <button
                        onClick={() => openDocViewer(selectedPartner, 'test')}
                        className="flex items-center justify-center gap-1 bg-white hover:bg-amber-50 text-amber-900 border border-amber-300 py-1.5 px-1 rounded-lg text-xs font-bold transition shadow-2xs cursor-pointer"
                        title="View / Print Sandbox Spec as PDF"
                      >
                        <Printer size={12} className="text-amber-600 shrink-0"/> PDF
                      </button>
                      <button
                        onClick={() => downloadCustomizedPostman(selectedPartner, 'test')}
                        className="flex items-center justify-center gap-1 bg-white hover:bg-amber-50 text-amber-900 border border-amber-300 py-1.5 px-1 rounded-lg text-xs font-bold transition shadow-2xs cursor-pointer"
                        title="Download Sandbox Postman Collection"
                      >
                        <Download size={12} className="text-amber-600 shrink-0"/> Postman
                      </button>
                    </div>
                  </div>

                  {/* Live Kit Card */}
                  <div className="bg-white/90 p-3.5 rounded-lg border border-emerald-200 shadow-2xs space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-black text-emerald-800 flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block"/> Live / Production Kit
                      </span>
                      <span className="text-[9px] text-emerald-700 bg-emerald-50 border border-emerald-200 px-1.5 py-0.2 rounded font-bold">Real Flights</span>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                      <button
                        onClick={() => openDocViewer(selectedPartner, 'live')}
                        className="flex items-center justify-center gap-1 bg-emerald-600 hover:bg-emerald-700 text-white py-1.5 px-1.5 rounded-lg text-xs font-bold transition shadow-2xs cursor-pointer"
                        title="View Live Production Spec in Interactive Viewer"
                      >
                        <Eye size={12} className="shrink-0"/> View Spec
                      </button>
                      <button
                        onClick={() => downloadCustomizedDoc(selectedPartner, 'live')}
                        className="flex items-center justify-center gap-1 bg-white hover:bg-emerald-50 text-emerald-900 border border-emerald-300 py-1.5 px-1 rounded-lg text-xs font-bold transition shadow-2xs cursor-pointer"
                        title="Download Live Production Word Doc (.doc)"
                      >
                        <FileText size={12} className="text-emerald-600 shrink-0"/> Word
                      </button>
                      <button
                        onClick={() => openDocViewer(selectedPartner, 'live')}
                        className="flex items-center justify-center gap-1 bg-white hover:bg-emerald-50 text-emerald-900 border border-emerald-300 py-1.5 px-1 rounded-lg text-xs font-bold transition shadow-2xs cursor-pointer"
                        title="View / Print Live Spec as PDF"
                      >
                        <Printer size={12} className="text-emerald-600 shrink-0"/> PDF
                      </button>
                      <button
                        onClick={() => downloadCustomizedPostman(selectedPartner, 'live')}
                        className="flex items-center justify-center gap-1 bg-white hover:bg-emerald-50 text-emerald-900 border border-emerald-300 py-1.5 px-1 rounded-lg text-xs font-bold transition shadow-2xs cursor-pointer"
                        title="Download Live Production Postman Collection"
                      >
                        <Download size={12} className="text-emerald-600 shrink-0"/> Postman
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* GAPI / Basic Auth Credentials Card */}
              <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm space-y-3.5">
                <div className="flex justify-between items-center border-b border-gray-100 pb-2">
                  <h3 className="font-bold text-gray-900 text-sm flex items-center gap-2">
                    <Activity size={16} className="text-emerald-600"/> API Session Authentication
                  </h3>
                  <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded">
                    POST /oauth2/tokens
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div>
                    <label className="block text-gray-500 font-semibold mb-1">Username / Client ID</label>
                    <div className="flex">
                      <input 
                        type="text" 
                        readOnly 
                        value={selectedPartner.username || 'N/A'}
                        className="flex-1 p-2 bg-gray-50 border border-gray-200 rounded-l-lg font-mono text-gray-900 select-all"
                      />
                      <button onClick={() => copyToClipboard(selectedPartner.username || '')} className="px-2.5 bg-gray-100 border border-l-0 border-gray-200 rounded-r-lg hover:bg-gray-200 text-gray-600">
                        <Copy size={12}/>
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="flex items-center justify-between text-gray-500 font-semibold mb-1">
                      <span>Password {ephemeralCredentials[selectedPartner._id] ? '(One-Time View)' : '(Hashed)'}</span>
                      <button
                        type="button"
                        disabled={isResettingPassword}
                        onClick={() => handleResetPartnerPassword(selectedPartner)}
                        className="text-[11px] text-blue-600 hover:text-blue-700 font-semibold disabled:opacity-50"
                      >
                        {isResettingPassword ? 'Rotating...' : 'Reset Password'}
                      </button>
                    </label>
                    {ephemeralCredentials[selectedPartner._id] ? (
                      <div className="flex">
                        <input
                          type={showPassword ? 'text' : 'password'}
                          readOnly
                          value={ephemeralCredentials[selectedPartner._id].password}
                          className="flex-1 p-2 bg-amber-50 border border-amber-300 rounded-l-lg font-mono text-gray-900 select-all"
                        />
                        <button onClick={() => setShowPassword(!showPassword)} className="px-2 bg-gray-100 border border-l-0 border-gray-200 hover:bg-gray-200 text-gray-600">
                          {showPassword ? <EyeOff size={12}/> : <Eye size={12}/>}
                        </button>
                        <button onClick={() => copyToClipboard(ephemeralCredentials[selectedPartner._id].password)} className="px-2.5 bg-gray-100 border border-l-0 border-gray-200 rounded-r-lg hover:bg-gray-200 text-gray-600">
                          <Copy size={12}/>
                        </button>
                      </div>
                    ) : (
                      <input
                        type="text"
                        readOnly
                        value="Hashed in DB (hidden — click Reset Password to issue new)"
                        className="w-full p-2 bg-gray-50 border border-gray-200 rounded-lg font-mono text-[11px] text-gray-500"
                      />
                    )}
                  </div>
                </div>

                {ephemeralCredentials[selectedPartner._id] && (
                  <div>
                    <label className="block text-gray-500 text-xs font-semibold mb-1">Basic Auth Header (One-Time View — Save Now)</label>
                    <div className="flex">
                      <input
                        type="text"
                        readOnly
                        value={`Basic ${ephemeralCredentials[selectedPartner._id].basicAuthKey}`}
                        className="flex-1 p-2 bg-amber-50 border border-amber-300 rounded-l-lg font-mono text-xs text-gray-900 select-all"
                      />
                      <button onClick={() => copyToClipboard(`Basic ${ephemeralCredentials[selectedPartner._id].basicAuthKey}`)} className="px-3 bg-emerald-50 border border-l-0 border-emerald-200 rounded-r-lg hover:bg-emerald-100 text-emerald-700 font-semibold text-xs flex items-center gap-1">
                        <Copy size={12}/> Copy Header
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Direct API Keys Card */}
              <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm space-y-4">
                <h3 className="font-bold text-gray-900 border-b border-gray-100 pb-2">Direct API Keys</h3>
                
                <div>
                  <label className="flex justify-between items-center text-xs font-bold text-gray-500 mb-1 uppercase tracking-wider">
                    <div className="flex items-center gap-2">
                      <span>Test API Key</span>
                      <span className="text-orange-500 lowercase normal-case text-[10px]">(Doesn't deduct real balance)</span>
                    </div>
                    <button onClick={() => openDocViewer(selectedPartner, 'test')} className="text-blue-600 hover:text-blue-700 flex items-center gap-1 normal-case bg-blue-50 px-2 py-0.5 rounded cursor-pointer font-semibold">
                      View Test Docs <Eye size={12}/>
                    </button>
                  </label>
                  <div className="flex">
                    <input 
                      type={showTestKey ? "text" : "password"} 
                      readOnly 
                      value={selectedPartner.testApiKey}
                      className="flex-1 p-2 bg-gray-50 border border-gray-200 rounded-l-lg text-sm font-mono focus:outline-none"
                    />
                    <button onClick={() => setShowTestKey(!showTestKey)} className="px-3 bg-gray-100 border-y border-gray-200 text-gray-600 hover:bg-gray-200 transition">
                      {showTestKey ? <EyeOff size={16}/> : <Eye size={16}/>}
                    </button>
                    <button onClick={() => copyToClipboard(selectedPartner.testApiKey)} className="px-4 bg-blue-50 border border-blue-200 border-l-0 rounded-r-lg text-blue-700 hover:bg-blue-100 transition flex items-center gap-1 font-medium text-sm">
                      <Copy size={14}/> Copy
                    </button>
                  </div>
                </div>

                <div>
                  <label className="flex justify-between items-center text-xs font-bold text-gray-500 mb-1 uppercase tracking-wider mt-4">
                    <div className="flex items-center gap-2">
                      <span>Live Production Key</span>
                      <span className="text-green-600 lowercase normal-case text-[10px]">(Deducts real balance)</span>
                    </div>
                    <button onClick={() => openDocViewer(selectedPartner, 'live')} className="text-green-600 hover:text-green-700 flex items-center gap-1 normal-case bg-green-50 px-2 py-0.5 rounded cursor-pointer font-semibold">
                      View Live Docs <Eye size={12}/>
                    </button>
                  </label>
                  <div className="flex">
                    <input 
                      type={showLiveKey ? "text" : "password"} 
                      readOnly 
                      value={selectedPartner.liveApiKey}
                      className="flex-1 p-2 bg-gray-50 border border-gray-200 rounded-l-lg text-sm font-mono focus:outline-none"
                    />
                    <button onClick={() => setShowLiveKey(!showLiveKey)} className="px-3 bg-gray-100 border-y border-gray-200 text-gray-600 hover:bg-gray-200 transition">
                      {showLiveKey ? <EyeOff size={16}/> : <Eye size={16}/>}
                    </button>
                    <button onClick={() => copyToClipboard(selectedPartner.liveApiKey)} className="px-4 bg-red-50 border border-red-200 border-l-0 rounded-r-lg text-red-700 hover:bg-red-100 transition flex items-center gap-1 font-medium text-sm">
                      <Copy size={14}/> Copy
                    </button>
                  </div>
                </div>
              </div>

              {/* Endpoints Doc */}
              <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm space-y-4">
                <div className="flex justify-between items-center border-b border-gray-100 pb-2">
                  <h3 className="font-bold text-gray-900">API Interface Reference</h3>
                  <span className="text-xs font-medium text-blue-600 bg-blue-50 px-2 py-0.5 rounded-full border border-blue-200">Dual Authentication Supported</span>
                </div>
                
                <div className="bg-gray-900 rounded-lg p-4 font-mono text-xs overflow-x-auto text-green-400">
                  <div className="text-gray-400 mb-1">// Gateway Base URL</div>
                  <div className="mb-3 text-emerald-300 font-bold">{getServerUrl()}/api/v1/b2b</div>
                  
                  <div className="text-gray-400 mb-1">// Supported Headers (Choose either Method A or Method B):</div>
                  <div className="mb-3 text-gray-300 bg-gray-800/80 p-2.5 rounded border border-gray-700">
                    <div><span className="text-amber-400 font-bold">Method A (Direct Key):</span> <span className="text-pink-400">x-api-key:</span> {'<YOUR_API_KEY>'}</div>
                    <div className="mt-1"><span className="text-blue-400 font-bold">Method B (OAuth Session):</span> <span className="text-pink-400">Authorization:</span> Bearer {'<YOUR_TOKEN_ID>'} <span className="text-gray-400">(or <span className="text-pink-400">tokenId:</span> {'<YOUR_TOKEN_ID>'})</span></div>
                  </div>

                  <div className="text-gray-400 mb-1">// 1. Search Flights</div>
                  <div className="text-blue-400 mb-3 font-semibold">GET /flights/search?origin=DEL&destination=BOM&date=2026-11-15</div>

                  <div className="text-gray-400 mb-1">// 2. Book Flight (Domestic Passenger Manifest)</div>
                  <div className="text-yellow-400 mb-1 font-semibold">POST /flights/book</div>
                  <div className="mb-2 text-gray-300">
                    <span className="text-pink-400">Content-Type:</span> application/json
                  </div>
                  <div className="text-gray-300 whitespace-pre">
{`Body:
{
  "sfId": "SF-TC-C1A-20261115",
  "passengers": [
    {
      "title": "Mr",
      "firstName": "Rohan",
      "lastName": "Sharma",
      "type": "ADULT",
      "gender": "MALE"
    }
  ],
  "contactEmail": "${selectedPartner.email}",
  "contactPhone": "9876543210"
}`}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Partner Bookings Verification Modal */}
      {isBookingsModalOpen && partnerForBookings && (
        <div className="fixed inset-0 bg-black/60 z-[200] flex items-center justify-center p-3 sm:p-4 pb-20 sm:pb-4 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl overflow-hidden max-h-[92vh] flex flex-col my-auto">
            {/* Modal Header */}
            <div className="p-5 border-b border-gray-100 flex justify-between items-center bg-gray-50/80">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center font-bold">
                  <Ticket size={22} />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="font-bold text-lg text-gray-900">
                      Bookings & UAT Verification
                    </h2>
                    <span className="text-gray-400">•</span>
                    <span className="font-bold text-blue-600">{partnerForBookings.companyName}</span>
                    <span className={`px-2 py-0.5 rounded-full text-xs font-bold border ${
                      partnerForBookings.status === 'Live' ? 'bg-green-100 text-green-700 border-green-200' :
                      partnerForBookings.status === 'Testing' ? 'bg-orange-100 text-orange-700 border-orange-200' :
                      'bg-gray-100 text-gray-700 border-gray-200'
                    }`}>
                      {partnerForBookings.status}
                    </span>
                  </div>
                  <p className="text-xs text-gray-500 mt-0.5">
                    Verify test and live bookings executed by {partnerForBookings.companyName} ({partnerForBookings.email})
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button 
                  onClick={() => fetchPartnerBookings(partnerForBookings._id)}
                  title="Refresh Bookings"
                  className="p-2 text-gray-500 hover:text-blue-600 rounded-lg hover:bg-gray-100 transition cursor-pointer"
                >
                  <RefreshCw size={17} className={bookingsLoading ? 'animate-spin text-blue-600' : ''} />
                </button>
                <button 
                  onClick={() => setIsBookingsModalOpen(false)} 
                  className="p-1.5 text-gray-400 hover:text-red-500 rounded-lg hover:bg-red-50 transition cursor-pointer"
                >
                  <XCircle size={22} />
                </button>
              </div>
            </div>

            {/* Sub-header Banner: Sandbox Testing & Verification Notice */}
            {partnerForBookings.status === 'Testing' && (
              <div className="bg-amber-50 border-b border-amber-200/80 px-5 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-start gap-2.5">
                  <span className="w-2 h-2 rounded-full bg-amber-500 mt-1.5 shrink-0" />
                  <div className="text-xs text-amber-900">
                    <strong className="font-bold">Sandbox Testing Verification Mode:</strong> Cross-check the PNRs and passenger manifests that the partner shared with you against the database records below. When verified, upgrade them to Live Production.
                  </div>
                </div>
                <button
                  onClick={() => setEnvSwitchConfirm({ partner: partnerForBookings, targetEnv: 'Live' })}
                  disabled={isPromotingPartner}
                  className="shrink-0 bg-emerald-600 hover:bg-emerald-700 text-white px-3.5 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5 shadow-xs disabled:opacity-50 cursor-pointer"
                >
                  <ShieldCheck size={14} />
                  {isPromotingPartner ? 'Upgrading...' : 'Verify & Promote to Live'}
                </button>
              </div>
            )}

            {/* Filter and Search Bar */}
            <div className="p-4 bg-gray-50/50 border-b border-gray-100 flex flex-col sm:flex-row gap-3 items-center justify-between">
              {/* Search input */}
              <div className="relative w-full sm:w-80">
                <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                <input 
                  type="text"
                  placeholder="Search by PNR, Passenger, Sector..."
                  value={bookingSearchQuery}
                  onChange={(e) => setBookingSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-4 py-1.5 text-xs bg-white border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                {bookingSearchQuery && (
                  <button 
                    onClick={() => setBookingSearchQuery('')}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 text-xs"
                  >
                    ×
                  </button>
                )}
              </div>

              {/* Date / Month / Year Filter (Only on Live tab) */}
              {bookingFilterTab === 'LIVE' && (
                <div className="flex items-center gap-2 shrink-0">
                  <div className="w-36">
                    <DOBCalendar
                      value={bookingDateFilter}
                      onChange={setBookingDateFilter}
                      placeholder="Select Date"
                    />
                  </div>
                  <div className="w-28">
                    <Dropdown
                      value={bookingMonthFilter}
                      onChange={setBookingMonthFilter}
                      placeholder="Month"
                      options={[
                        { value: '', label: 'All Months' },
                        { value: '01', label: 'Jan' },
                        { value: '02', label: 'Feb' },
                        { value: '03', label: 'Mar' },
                        { value: '04', label: 'Apr' },
                        { value: '05', label: 'May' },
                        { value: '06', label: 'Jun' },
                        { value: '07', label: 'Jul' },
                        { value: '08', label: 'Aug' },
                        { value: '09', label: 'Sep' },
                        { value: '10', label: 'Oct' },
                        { value: '11', label: 'Nov' },
                        { value: '12', label: 'Dec' },
                      ]}
                    />
                  </div>
                  <div className="w-28">
                    <Dropdown
                      value={bookingYearFilter}
                      onChange={setBookingYearFilter}
                      placeholder="Year"
                      options={[
                        { value: '', label: 'All Years' },
                        ...Array.from(
                          { length: Math.max(1, new Date().getFullYear() - 2026 + 1) },
                          (_, idx) => {
                            const y = String(2026 + idx);
                            return { value: y, label: y };
                          }
                        ),
                      ]}
                    />
                  </div>
                  {(bookingDateFilter || bookingMonthFilter || bookingYearFilter) && (
                    <button
                      type="button"
                      onClick={() => { setBookingDateFilter(''); setBookingMonthFilter(''); setBookingYearFilter(''); }}
                      className="px-2 py-1 text-[11px] font-semibold text-red-600 hover:bg-red-50 rounded-lg transition cursor-pointer shrink-0"
                    >
                      Clear
                    </button>
                  )}
                </div>
              )}

              {/* Tabs (Test / Live only) */}
              <div className="flex items-center gap-1.5 bg-gray-200/70 p-1 rounded-lg text-xs font-medium shrink-0">
                <button
                  onClick={() => setBookingFilterTab('TEST')}
                  className={`px-3 py-1 rounded-md transition flex items-center gap-1 cursor-pointer ${bookingFilterTab === 'TEST' ? 'bg-white text-amber-900 shadow-xs font-bold' : 'text-gray-600 hover:text-gray-900'}`}
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-500 inline-block"/>
                  Test ({partnerBookings.filter(b => b.isTestBooking || b.details?.isTestBooking).length})
                </button>
                <button
                  onClick={() => setBookingFilterTab('LIVE')}
                  className={`px-3 py-1 rounded-md transition flex items-center gap-1 cursor-pointer ${bookingFilterTab === 'LIVE' ? 'bg-white text-emerald-900 shadow-xs font-bold' : 'text-gray-600 hover:text-gray-900'}`}
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 inline-block"/>
                  Live ({partnerBookings.filter(b => !b.isTestBooking && !b.details?.isTestBooking).length})
                </button>
              </div>
            </div>

            {/* Main Bookings Body: Date-wise grouping (Latest date on top) */}
            <div className="flex-1 overflow-y-auto p-5 space-y-6 bg-slate-50/50">
              {bookingsLoading ? (
                <div className="py-16 text-center">
                  <Activity className="animate-spin text-blue-600 mx-auto mb-3" size={32} />
                  <p className="text-sm text-gray-600 font-medium">Fetching partner bookings from database...</p>
                </div>
              ) : filteredBookings.length === 0 ? (
                <div className="py-16 text-center bg-white rounded-xl border border-dashed border-gray-200 p-8">
                  <Ticket size={40} className="text-gray-300 mx-auto mb-3" />
                  <h4 className="font-bold text-gray-800 text-sm">No Bookings Found</h4>
                  <p className="text-xs text-gray-500 mt-1 max-w-sm mx-auto">
                    {bookingSearchQuery 
                      ? `No bookings match your search term "${bookingSearchQuery}".`
                      : `This partner has not executed any ${bookingFilterTab === 'TEST' ? 'test' : bookingFilterTab === 'LIVE' ? 'live' : ''} flight bookings yet.`}
                  </p>
                </div>
              ) : (
                // DATE WISE LIST (Sorted descending, latest on top!)
                sortedDateKeys.map(dateKey => {
                  const dayBookings = groupedBookings[dateKey];
                  const totalDayAmount = dayBookings.reduce((sum, b) => sum + (b.totalAmount || 0), 0);

                  return (
                    <div key={dateKey} className="space-y-3">
                      {/* Date Group Sticky Header */}
                      <div className="sticky top-0 z-10 bg-slate-100/90 backdrop-blur-xs px-3.5 py-1.5 rounded-lg border border-slate-200/80 flex items-center justify-between text-xs shadow-2xs">
                        <div className="flex items-center gap-2 font-bold text-gray-800">
                          <Calendar size={14} className="text-blue-600" />
                          <span>{formatDateGroupHeading(dateKey)}</span>
                        </div>
                        <div className="flex items-center gap-3 text-gray-500 font-medium text-[11px]">
                          <span className="bg-white px-2 py-0.5 rounded border border-gray-200 text-gray-700 font-semibold">
                            {dayBookings.length} {dayBookings.length === 1 ? 'Booking' : 'Bookings'}
                          </span>
                          <span className="font-bold text-gray-900">
                            ₹{totalDayAmount.toLocaleString('en-IN')}
                          </span>
                        </div>
                      </div>

                      {/* Day Bookings Cards */}
                      <div className="space-y-3">
                        {dayBookings.map(booking => {
                          const isTest = booking.isTestBooking || booking.details?.isTestBooking;
                          const pnr = booking.details?.pnr || 'N/A';
                          const createdTime = booking.createdAt 
                            ? new Date(booking.createdAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true })
                            : '';
                          const passengers = booking.details?.passengers || [];

                          return (
                            <div 
                              key={booking._id || booking.bookingId}
                              className={`bg-white rounded-xl border transition shadow-xs hover:shadow-md ${
                                isTest ? 'border-amber-200 hover:border-amber-300' : 'border-emerald-200 hover:border-emerald-300'
                              }`}
                            >
                              {/* Booking Top Info Row */}
                              <div className="p-4 border-b border-gray-100 flex flex-wrap items-center justify-between gap-2 bg-gray-50/40 rounded-t-xl">
                                <div className="flex items-center gap-2">
                                  {/* PNR with Click to Copy */}
                                  <div className="flex items-center gap-1.5 bg-blue-50 text-blue-900 border border-blue-200 px-2.5 py-1 rounded-md font-mono text-xs font-bold">
                                    <span>PNR: {pnr}</span>
                                    <button 
                                      onClick={() => copyToClipboard(pnr)}
                                      className="text-blue-500 hover:text-blue-700 transition cursor-pointer"
                                      title="Copy PNR"
                                    >
                                      <Copy size={11} />
                                    </button>
                                  </div>

                                  {/* Test vs Live Pill */}
                                  <span className={`px-2 py-0.5 rounded-md text-[10px] font-black uppercase tracking-wider border ${
                                    isTest ? 'bg-amber-100 text-amber-800 border-amber-300' : 'bg-emerald-100 text-emerald-800 border-emerald-300'
                                  }`}>
                                    {isTest ? '🧪 Sandbox Test' : '🟢 Live Production'}
                                  </span>
                                </div>

                                <div className="flex items-center gap-3 text-xs text-gray-500">
                                  <span className="font-mono text-gray-600 bg-gray-100 px-2 py-0.5 rounded">
                                    {booking.bookingId}
                                  </span>
                                  {createdTime && (
                                    <span className="flex items-center gap-1 text-gray-400">
                                      <Clock size={12} /> {createdTime}
                                    </span>
                                  )}
                                  <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-green-100 text-green-700">
                                    {booking.status || 'CONFIRMED'}
                                  </span>
                                </div>
                              </div>

                              {/* Flight & Passenger Body */}
                              <div className="p-4 space-y-3">
                                {/* Route & Fare Row */}
                                <div className="flex flex-wrap items-center justify-between gap-4">
                                  <div className="flex items-center gap-3">
                                    <div className="w-9 h-9 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center font-bold">
                                      <Plane size={18} />
                                    </div>
                                    <div>
                                      <div className="flex items-center gap-2 text-base font-extrabold text-gray-900">
                                        <span>{booking.details?.from || 'DEL'}</span>
                                        <ArrowRight size={14} className="text-gray-400" />
                                        <span>{booking.details?.to || 'BOM'}</span>
                                      </div>
                                      <div className="text-xs text-gray-500 flex items-center gap-2">
                                        <span className="font-semibold text-gray-700">
                                          {booking.details?.airline || 'Airline'} {booking.details?.flightNo || ''}
                                        </span>
                                        {booking.details?.travelDate && (
                                          <>
                                            <span>•</span>
                                            <span>Travel: {new Date(booking.details.travelDate).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}</span>
                                          </>
                                        )}
                                      </div>
                                      {Array.isArray((booking.details as any)?.segments) && (booking.details as any).segments.length > 1 && (
                                        <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px] font-semibold text-amber-800 bg-amber-50 border border-amber-200 rounded-md px-2 py-0.5 w-fit">
                                          <span>{(booking.details as any).segments.length - 1} Stop:</span>
                                          {(booking.details as any).segments.map((seg: any, sIdx: number) => (
                                            <span key={sIdx} className="inline-flex items-center gap-1">
                                              {sIdx > 0 && <span className="text-amber-400">•</span>}
                                              <span>{seg.origin}→{seg.destination}</span>
                                              {seg.flightNo && <span className="text-amber-600">({seg.flightNo})</span>}
                                            </span>
                                          ))}
                                        </div>
                                      )}
                                    </div>
                                  </div>

                                  <div className="text-right">
                                    <p className="text-[11px] text-gray-400 font-medium">Total Booking Amount</p>
                                    <p className="text-base font-extrabold text-gray-900">
                                      ₹{(booking.totalAmount || 0).toLocaleString('en-IN')}
                                    </p>
                                  </div>
                                </div>

                                {/* Passenger Manifest List */}
                                <div className="bg-gray-50/80 rounded-lg p-3 border border-gray-100">
                                  <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                                    <UserIcon size={12} /> Passengers Manifest ({passengers.length})
                                  </p>
                                  {passengers.length === 0 ? (
                                    <p className="text-xs text-gray-500 italic">No passenger details recorded.</p>
                                  ) : (
                                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
                                      {passengers.map((pax, idx) => (
                                        <div key={idx} className="bg-white p-2 rounded border border-gray-200/80 flex items-center justify-between text-xs">
                                          <div className="font-semibold text-gray-800 truncate" title={pax.name}>
                                            {pax.name}
                                          </div>
                                          <div className="flex items-center gap-1 shrink-0 text-[10px] text-gray-500 font-medium">
                                            <span>{pax.type || 'ADULT'}</span>
                                            {pax.gender && <span>• {pax.gender}</span>}
                                          </div>
                                        </div>
                                      ))}
                                    </div>
                                  )}
                                </div>

                                {/* Action Row */}
                                <div className="pt-2 border-t border-gray-100 flex items-center justify-end">
                                  <button
                                    onClick={() => copyVerificationSnippet(booking)}
                                    className="px-2.5 py-1 text-gray-500 hover:text-blue-600 hover:bg-blue-50 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer"
                                    title="Copy booking details to clipboard"
                                  >
                                    <Copy size={12} /> Copy Details
                                  </button>
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Modal Footer */}
            <div className="p-4 bg-gray-50 border-t border-gray-100 flex flex-wrap items-center justify-between gap-3 text-xs text-gray-500">
              <div className="flex items-center gap-2">
                <span>Showing <strong>{filteredBookings.length}</strong> of {partnerBookings.length} bookings</span>
              </div>
              <div className="flex items-center gap-2">
                {partnerForBookings?.status === 'Live' ? (
                  <button
                    type="button"
                    disabled={isPromotingPartner}
                    onClick={() => setEnvSwitchConfirm({ partner: partnerForBookings, targetEnv: 'Testing' })}
                    className="px-4 py-2 bg-amber-50 hover:bg-amber-100 text-amber-700 border border-amber-200 font-bold rounded-lg text-xs transition cursor-pointer disabled:opacity-60"
                  >
                    {isPromotingPartner ? 'Switching...' : 'Switch Back to Testing'}
                  </button>
                ) : (
                  partnerForBookings && (
                    <button
                      type="button"
                      disabled={isPromotingPartner}
                      onClick={() => setEnvSwitchConfirm({ partner: partnerForBookings, targetEnv: 'Live' })}
                      className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-lg text-xs transition cursor-pointer disabled:opacity-60"
                    >
                      {isPromotingPartner ? 'Upgrading...' : 'Promote to Live'}
                    </button>
                  )
                )}
                <button 
                  onClick={() => setIsBookingsModalOpen(false)}
                  className="px-4 py-2 bg-gray-900 hover:bg-gray-800 text-white font-semibold rounded-lg text-xs transition cursor-pointer"
                >
                  Close Audit View
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <ConfirmModal
        isOpen={Boolean(envSwitchConfirm)}
        title={envSwitchConfirm?.targetEnv === 'Live' ? 'Promote Partner to Live?' : 'Switch Partner Back to Testing?'}
        message={
          envSwitchConfirm?.targetEnv === 'Live'
            ? `Are you sure you want to promote "${envSwitchConfirm?.partner.companyName}" to Live Production? They will be able to issue real airline tickets.`
            : `Are you sure you want to switch "${envSwitchConfirm?.partner.companyName}" back to Sandbox Testing mode?`
        }
        confirmText={envSwitchConfirm?.targetEnv === 'Live' ? 'Yes, Promote to Live' : 'Yes, Switch to Testing'}
        onConfirm={async () => {
          if (!envSwitchConfirm) return;
          const { partner, targetEnv } = envSwitchConfirm;
          setEnvSwitchConfirm(null);
          await handleUpdatePartnerEnv(partner, targetEnv);
        }}
        onCancel={() => setEnvSwitchConfirm(null)}
      />

      {/* Full Interactive Document Viewer Modal */}
      {isDocViewerOpen && docViewerPartner && (
        <div className="fixed inset-0 bg-black/75 backdrop-blur-xs z-[200] flex items-center justify-center p-2 sm:p-4 pb-20 sm:pb-4 animate-fade-in overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-6xl h-[94vh] flex flex-col overflow-hidden border border-gray-200 my-auto">
            {/* Modal Header */}
            <div className="px-5 py-3.5 bg-gray-900 text-white flex flex-wrap items-center justify-between gap-3 border-b border-gray-800">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-blue-600/30 text-blue-400 border border-blue-500/40 flex items-center justify-center shrink-0">
                  <FileText size={18} />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <h2 className="font-bold text-sm sm:text-base text-white truncate">
                      B2B Flight API Specification
                    </h2>
                    <span className="text-gray-400 hidden sm:inline">•</span>
                    <span className="text-blue-400 font-semibold text-xs sm:text-sm truncate hidden sm:inline">
                      {docViewerPartner.companyName}
                    </span>
                  </div>
                  <p className="text-[11px] text-gray-400 truncate">
                    Interactive technical interface & UAT specification viewer
                  </p>
                </div>
              </div>

              {/* Center / Right Controls */}
              <div className="flex items-center flex-wrap gap-2">
                {/* Environment Toggle */}
                <div className="bg-gray-800 p-0.5 rounded-lg flex items-center border border-gray-700">
                  <button
                    onClick={() => setDocViewerEnv('test')}
                    className={`px-3 py-1 rounded-md text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
                      docViewerEnv === 'test'
                        ? 'bg-amber-500 text-gray-950 shadow-xs'
                        : 'text-gray-300 hover:text-white'
                    }`}
                  >
                    <span className={`w-1.5 h-1.5 rounded-full ${docViewerEnv === 'test' ? 'bg-gray-950' : 'bg-amber-400'}`} />
                    Sandbox Spec
                  </button>
                  <button
                    onClick={() => setDocViewerEnv('live')}
                    className={`px-3 py-1 rounded-md text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
                      docViewerEnv === 'live'
                        ? 'bg-emerald-500 text-gray-950 shadow-xs'
                        : 'text-gray-300 hover:text-white'
                    }`}
                  >
                    <span className={`w-1.5 h-1.5 rounded-full ${docViewerEnv === 'live' ? 'bg-gray-950' : 'bg-emerald-400'}`} />
                    Live Spec
                  </button>
                </div>

                {/* Direct Download PDF */}
                <button
                  onClick={() => printOrDownloadPdf(docViewerPartner, docViewerEnv)}
                  disabled={isDownloadingPdf}
                  className="flex items-center gap-1.5 bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer shadow-xs"
                  title="Download styled PDF directly"
                >
                  <Download size={13} />
                  <span className="hidden md:inline">{isDownloadingPdf ? 'Generating...' : 'Download PDF'}</span>
                </button>

                {/* Download Word */}
                <button
                  onClick={() => downloadCustomizedDoc(docViewerPartner, docViewerEnv)}
                  className="flex items-center gap-1.5 bg-gray-800 hover:bg-gray-700 text-gray-200 border border-gray-700 px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer"
                  title="Download Microsoft Word .doc"
                >
                  <FileText size={13} className="text-blue-400" />
                  <span className="hidden md:inline">Word</span>
                </button>

                {/* Download Postman */}
                <button
                  onClick={() => downloadCustomizedPostman(docViewerPartner, docViewerEnv)}
                  className="flex items-center gap-1.5 bg-gray-800 hover:bg-gray-700 text-gray-200 border border-gray-700 px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer"
                  title="Download Postman JSON Collection"
                >
                  <Download size={13} className="text-amber-400" />
                  <span className="hidden md:inline">Postman</span>
                </button>

                {/* Open in New Tab */}
                <button
                  onClick={() => openDocInNewTab(docViewerPartner, docViewerEnv)}
                  className="flex items-center gap-1.5 bg-gray-800 hover:bg-gray-700 text-gray-200 border border-gray-700 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer"
                  title="Open full document in new tab"
                >
                  <ExternalLink size={13} />
                </button>

                {/* Close */}
                <button
                  onClick={() => setIsDocViewerOpen(false)}
                  className="p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-gray-800 transition cursor-pointer ml-1"
                  title="Close Documentation Viewer"
                >
                  <X size={18} />
                </button>
              </div>
            </div>

            {/* Document Render Body */}
            <div className="flex-1 bg-white overflow-hidden relative">
              <iframe
                ref={docIframeRef}
                title="TrippeChalo India API Specification"
                srcDoc={generateDocumentHtml(docViewerPartner, docViewerEnv, false, true)}
                className="w-full h-full border-0"
              />
            </div>
          </div>
        </div>
      )}

      {/* Partner Wallet Ledger Audit Modal */}
      {isWalletModalOpen && walletPartner && (
        <div className="fixed inset-0 bg-black/60 z-[200] flex items-center justify-center p-3 sm:p-4 pb-20 sm:pb-4 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-5xl overflow-hidden max-h-[92vh] flex flex-col my-auto border border-gray-100">
            {/* Modal Header */}
            <div className="p-4 sm:p-5 border-b border-gray-100 flex flex-wrap justify-between items-center bg-gray-50/80 gap-3 shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold">
                  <Wallet size={22} />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="font-bold text-lg text-gray-900">
                      Wallet Ledger: {walletPartner.companyName}
                    </h2>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-100 text-emerald-800 border border-emerald-200">
                      Immutable Audit Trail
                    </span>
                  </div>
                  <p className="text-xs text-gray-500">
                    Live balance, transaction logs, CAS debit records, and administrative ledger adjustments.
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsTopUpOpen(!isTopUpOpen)}
                  className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold transition flex items-center gap-1.5 shadow-xs cursor-pointer"
                >
                  <Plus size={14} /> {isTopUpOpen ? 'Close Adjustment' : 'Top-Up / Adjust Balance'}
                </button>
                <button
                  type="button"
                  onClick={exportWalletTransactionsToCSV}
                  disabled={walletTransactions.length === 0}
                  className="px-3 py-1.5 bg-white border border-gray-200 hover:bg-gray-50 text-gray-700 rounded-lg text-xs font-semibold transition flex items-center gap-1.5 disabled:opacity-40 cursor-pointer shadow-xs"
                  title="Export ledger entries to CSV"
                >
                  <FileSpreadsheet size={14} className="text-emerald-600" /> Export CSV
                </button>
                <button
                  type="button"
                  onClick={() => fetchWalletTransactions(walletPartner._id)}
                  className="p-2 text-gray-400 hover:text-gray-700 hover:bg-gray-100 rounded-lg transition"
                  title="Refresh transactions"
                >
                  <RefreshCw size={16} className={walletLoading ? 'animate-spin' : ''} />
                </button>
                <button
                  type="button"
                  onClick={() => setIsWalletModalOpen(false)}
                  className="text-gray-400 hover:text-red-500 transition-colors ml-1"
                >
                  <XCircle size={22} />
                </button>
              </div>
            </div>

            {/* Top-up / Adjustment Drawer (Collapsible) */}
            {isTopUpOpen && (
              <form onSubmit={handleWalletAdjustment} className="p-4 bg-emerald-50/60 border-b border-emerald-100 shrink-0">
                <div className="max-w-3xl space-y-3">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-bold text-emerald-950 uppercase tracking-wider flex items-center gap-1.5">
                      <Wallet size={14} className="text-emerald-700" /> Administrative Wallet Adjustment
                    </p>
                    <span className="text-xs text-emerald-800">
                      Current: <strong>₹{walletPartner.apiWalletBalance.toLocaleString('en-IN')}</strong>
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-gray-700 mb-1">Adjustment Type</label>
                      <select
                        value={adjustType}
                        onChange={(e: any) => setAdjustType(e.target.value)}
                        className="w-full p-2 border border-emerald-200 rounded-lg text-xs font-semibold bg-white focus:ring-2 focus:ring-emerald-500"
                      >
                        <option value="CREDIT">+ Credit / Top-Up Funds</option>
                        <option value="DEBIT">- Debit / Penalty / Deduction</option>
                        <option value="SET">= Set Exact New Balance</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-gray-700 mb-1">
                        {adjustType === 'SET' ? 'Target Balance (₹)' : 'Amount (₹)'}
                      </label>
                      <input
                        type="number"
                        min="1"
                        placeholder="e.g. 50000"
                        value={adjustAmount}
                        onChange={(e) => setAdjustAmount(e.target.value)}
                        className="w-full p-2 border border-emerald-200 rounded-lg text-xs font-bold bg-white focus:ring-2 focus:ring-emerald-500"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-gray-700 mb-1">Reference / Note</label>
                      <input
                        type="text"
                        placeholder="e.g. Bank IMPS / NEFT ref 998811"
                        value={adjustReason}
                        onChange={(e) => setAdjustReason(e.target.value)}
                        className="w-full p-2 border border-emerald-200 rounded-lg text-xs bg-white focus:ring-2 focus:ring-emerald-500"
                      />
                    </div>
                  </div>
                  <div className="flex justify-end gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setIsTopUpOpen(false)}
                      className="px-3 py-1.5 text-xs text-gray-600 hover:bg-gray-200 rounded-lg transition"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={isSubmittingAdjust}
                      className="px-4 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold rounded-lg shadow-xs transition disabled:opacity-50"
                    >
                      {isSubmittingAdjust ? 'Processing...' : 'Apply Transaction & Log to Ledger'}
                    </button>
                  </div>
                </div>
              </form>
            )}

            {/* Quick Summary Strip */}
            <div className="p-4 bg-gray-50/50 border-b border-gray-100 grid grid-cols-2 sm:grid-cols-4 gap-3 shrink-0">
              <div className="bg-white p-3 rounded-xl border border-gray-200/80 shadow-2xs">
                <span className="text-[11px] text-gray-500 font-semibold block">Active API Wallet</span>
                <span className="text-base font-extrabold text-emerald-700">
                  ₹{walletPartner.apiWalletBalance.toLocaleString('en-IN')}
                </span>
              </div>
              <div className="bg-white p-3 rounded-xl border border-gray-200/80 shadow-2xs">
                <span className="text-[11px] text-gray-500 font-semibold block">Ledger Records</span>
                <span className="text-base font-extrabold text-gray-900">
                  {walletTransactions.length} Total
                </span>
              </div>
              <div className="bg-white p-3 rounded-xl border border-gray-200/80 shadow-2xs">
                <span className="text-[11px] text-gray-500 font-semibold block">Total Debited (Bookings)</span>
                <span className="text-base font-extrabold text-rose-600">
                  ₹{walletTransactions
                    .filter((t) => t.transactionType === 'DEBIT')
                    .reduce((sum, t) => sum + (Number(t.amount) || 0), 0)
                    .toLocaleString('en-IN')}
                </span>
              </div>
              <div className="bg-white p-3 rounded-xl border border-gray-200/80 shadow-2xs">
                <span className="text-[11px] text-gray-500 font-semibold block">Total Credits / Top-Ups</span>
                <span className="text-base font-extrabold text-emerald-600">
                  ₹{walletTransactions
                    .filter((t) => t.transactionType === 'CREDIT' || t.transactionType === 'ADJUSTMENT')
                    .reduce((sum, t) => sum + (Number(t.amount) || 0), 0)
                    .toLocaleString('en-IN')}
                </span>
              </div>
            </div>

            {/* Filter Tabs */}
            <div className="px-5 pt-3 border-b border-gray-100 flex items-center justify-between bg-white shrink-0">
              <div className="flex gap-2">
                {(['ALL', 'DEBIT', 'CREDIT', 'ADJUSTMENT'] as const).map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setWalletFilterTab(tab)}
                    className={`pb-2.5 px-3 text-xs font-bold border-b-2 transition ${
                      walletFilterTab === tab
                        ? 'border-emerald-600 text-emerald-700'
                        : 'border-transparent text-gray-500 hover:text-gray-900'
                    }`}
                  >
                    {tab === 'ALL' ? 'All Transactions' : tab}
                  </button>
                ))}
              </div>
            </div>

            {/* Table Content */}
            <div className="p-4 sm:p-5 overflow-y-auto flex-1 min-h-[300px]">
              {walletLoading ? (
                <div className="py-16 text-center text-gray-400 flex flex-col items-center justify-center">
                  <RefreshCw size={28} className="animate-spin text-emerald-600 mb-2" />
                  <p className="text-sm font-semibold">Loading ledger transactions...</p>
                </div>
              ) : walletTransactions.length === 0 ? (
                <div className="py-16 text-center text-gray-400">
                  <History size={36} className="mx-auto mb-2 text-gray-300" />
                  <p className="font-semibold text-gray-700">No transactions recorded yet.</p>
                  <p className="text-xs text-gray-400 mt-1">
                    Bookings and administrative adjustments will generate immutable ledger records here.
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto border border-gray-200 rounded-xl shadow-2xs">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-gray-50 text-gray-600 font-bold border-b border-gray-200 uppercase tracking-wider text-[11px]">
                      <tr>
                        <th className="p-3">Date / Time</th>
                        <th className="p-3">Type</th>
                        <th className="p-3 text-right">Amount</th>
                        <th className="p-3 text-center">Balance Flow</th>
                        <th className="p-3">Reference ID</th>
                        <th className="p-3">Description</th>
                        <th className="p-3 text-center">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {walletTransactions
                        .filter((tx) => walletFilterTab === 'ALL' || tx.transactionType === walletFilterTab)
                        .map((tx) => {
                          const isDebit = tx.transactionType === 'DEBIT';
                          return (
                            <tr key={tx._id} className="hover:bg-gray-50/70 transition">
                              <td className="p-3 font-medium text-gray-700 whitespace-nowrap">
                                {new Date(tx.createdAt).toLocaleDateString('en-IN', {
                                  day: '2-digit',
                                  month: 'short',
                                  year: 'numeric',
                                })}
                                <span className="block text-[10px] text-gray-400">
                                  {new Date(tx.createdAt).toLocaleTimeString('en-IN', {
                                    hour: '2-digit',
                                    minute: '2-digit',
                                    hour12: true,
                                  })}
                                </span>
                              </td>
                              <td className="p-3 whitespace-nowrap">
                                <span
                                  className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold border ${
                                    isDebit
                                      ? 'bg-rose-50 text-rose-700 border-rose-200'
                                      : tx.transactionType === 'CREDIT'
                                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                      : 'bg-indigo-50 text-indigo-700 border-indigo-200'
                                  }`}
                                >
                                  {isDebit ? <ArrowDownLeft size={11} /> : <ArrowUpRight size={11} />}
                                  {tx.transactionType}
                                </span>
                              </td>
                              <td
                                className={`p-3 text-right font-extrabold whitespace-nowrap ${
                                  isDebit ? 'text-rose-600' : 'text-emerald-700'
                                }`}
                              >
                                {isDebit ? '-' : '+'}₹{Number(tx.amount || 0).toLocaleString('en-IN')}
                              </td>
                              <td className="p-3 text-center font-mono text-[11px] text-gray-600 whitespace-nowrap">
                                <span>₹{Number(tx.balanceBefore || 0).toLocaleString('en-IN')}</span>
                                <span className="mx-1 text-gray-400">➔</span>
                                <span className="font-bold text-gray-900">
                                  ₹{Number(tx.balanceAfter || 0).toLocaleString('en-IN')}
                                </span>
                              </td>
                              <td className="p-3 font-mono text-[11px] text-blue-700 font-semibold whitespace-nowrap">
                                <span
                                  onClick={() => {
                                    navigator.clipboard.writeText(tx.referenceId);
                                    toast.success('Copied Reference ID');
                                  }}
                                  className="cursor-pointer hover:underline"
                                  title="Click to copy Reference ID"
                                >
                                  {tx.referenceId}
                                </span>
                              </td>
                              <td className="p-3 text-gray-600 max-w-[240px] truncate" title={tx.description || ''}>
                                {tx.description || 'N/A'}
                              </td>
                              <td className="p-3 text-center whitespace-nowrap">
                                <span className="px-2 py-0.5 bg-gray-100 text-gray-700 rounded text-[10px] font-bold">
                                  {tx.status}
                                </span>
                              </td>
                            </tr>
                          );
                        })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="p-4 bg-gray-50 border-t border-gray-200 flex justify-between items-center rounded-b-2xl shrink-0">
              <span className="text-xs text-gray-500 font-mono">
                Partner ID: {walletPartner._id}
              </span>
              <button
                type="button"
                onClick={() => setIsWalletModalOpen(false)}
                className="px-4 py-2 bg-gray-900 hover:bg-gray-800 text-white rounded-lg text-xs font-semibold transition"
              >
                Close Ledger
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Custom Delete Confirmation Modal */}
      <ConfirmModal
        isOpen={!!partnerToDelete}
        title={`Delete "${partnerToDelete?.companyName || 'Partner'}"?`}
        message={`Are you sure you want to permanently delete this B2B partner? This action will immediately revoke all API keys, active tokens, and permanently terminate their access to TrippeChalo India APIs.`}
        confirmText={isDeleting ? 'Deleting...' : 'Permanently Delete'}
        cancelText="Cancel"
        isDestructive={true}
        onConfirm={confirmDeletePartner}
        onCancel={() => {
          if (!isDeleting) setPartnerToDelete(null);
        }}
      />
    </div>
  );
}
