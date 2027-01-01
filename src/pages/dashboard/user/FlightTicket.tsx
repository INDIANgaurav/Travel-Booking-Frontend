import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../../../services/api';
import {
  ArrowLeft,
  Plane,
  Download,
  FileText,
  CheckCircle2,
  Users,
  MapPin,
  Phone,
  Mail,
  Briefcase,
  ArrowRight,
  X,
  AlertTriangle,
  Calendar,
  Utensils,
  Headphones,
  Info,
  Armchair,
} from 'lucide-react';
import toast from 'react-hot-toast';
import Loader from '../../../components/common/Loader';
import { useSelector } from 'react-redux';
import { selectCurrentUser } from '../../../store/authSlice';
import { getCityName } from '../../../utils/airportCities';
import * as htmlToImage from 'html-to-image';
import { jsPDF } from 'jspdf';

export default function FlightTicket() {
  const { id } = useParams();
  const navigate = useNavigate();
  const user = useSelector(selectCurrentUser);
  const [booking, setBooking] = useState<any>(null);
  const [platformInfo, setPlatformInfo] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  // Interactive Modals State
  const [seatModalPaxIdx, setSeatModalPaxIdx] = useState<number | null>(null);
  const [selectedSeatDraft, setSelectedSeatDraft] = useState<string>('');
  const [savingSeat, setSavingSeat] = useState(false);

  const [showAddonsModal, setShowAddonsModal] = useState(false);
  const [mealDraft, setMealDraft] = useState<string>('');
  const [baggageDraft, setBaggageDraft] = useState<string>('');
  const [savingAddons, setSavingAddons] = useState(false);

  const [showCancelModal, setShowCancelModal] = useState(false);
  const [cancelTab, setCancelTab] = useState<'CANCEL' | 'RESCHEDULE'>('CANCEL');
  const [cancelPreview, setCancelPreview] = useState<any>(null);
  const [loadingPreview, setLoadingPreview] = useState(false);
  const [cancelReason, setCancelReason] = useState('');
  const [submittingCancel, setSubmittingCancel] = useState(false);
  const [rescheduleDate, setRescheduleDate] = useState('');
  const [rescheduleNote, setRescheduleNote] = useState('');
  const [submittingReschedule, setSubmittingReschedule] = useState(false);

  useEffect(() => {
    const fetchBookingAndPlatformInfo = async () => {
      if (!id) return;
      try {
        const [bookingRes, platformRes] = await Promise.all([
          api.get(`/api/bookings/${id}`),
          api.get('/api/admin/platform-info').catch(() => ({ data: null }))
        ]);
        setBooking(bookingRes.data);
        if (platformRes.data) setPlatformInfo(platformRes.data);
      } catch (error) {
        console.error('Error fetching data:', error);
        toast.error('Failed to load ticket');
      } finally {
        setLoading(false);
      }
    };
    if (id) fetchBookingAndPlatformInfo();
  }, [id]);

  if (loading) {
    return <Loader fullScreen={false} />;
  }

  if (!booking) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-50">
        <p className="text-gray-500">Booking not found.</p>
      </div>
    );
  }

  const handleDownloadPDF = async () => {
    const element = document.getElementById('ticket-content');
    if (!element) return;
    
    const toastId = toast.loading('Generating A4 PDF...');
    
    try {
      const originalTitle = document.title;
      document.title = `Ticket_${displayPnr}`;
      
      const dataUrl = await htmlToImage.toPng(element, {
        pixelRatio: 2,
        backgroundColor: '#ffffff',
        width: 820,
        style: {
          width: '820px',
          maxWidth: '820px',
          minWidth: '820px',
          margin: '0',
          transform: 'none',
          left: '0',
          top: '0',
          position: 'static',
          boxShadow: 'none',
          borderRadius: '0px',
          border: '1px solid #cbd5e1',
          padding: '24px'
        }
      });
      
      const img = new Image();
      img.src = dataUrl;
      await new Promise((resolve, reject) => {
        img.onload = resolve;
        img.onerror = reject;
      });
      
      const pdf = new jsPDF('p', 'mm', 'a4');
      const pageWidth = 210;
      const pageHeight = 297;
      const margin = 5; // Clean 5mm print margin
      const contentWidth = pageWidth - (margin * 2); // 200mm
      const contentHeight = (img.height * contentWidth) / img.width;
      
      pdf.addImage(dataUrl, 'PNG', margin, margin, contentWidth, Math.min(contentHeight, pageHeight - (margin * 2)), undefined, 'FAST');
      pdf.save(`Ticket_${displayPnr || pnr}.pdf`);
      
      document.title = originalTitle;
      toast.success('PDF downloaded successfully!', { id: toastId });
    } catch (err) {
      console.error(err);
      toast.error('Failed to generate PDF', { id: toastId });
    }
  };

  // Helper functions for mock/formatted data
  const passengers = booking.details?.passengers?.length > 0 
    ? booking.details.passengers 
    : [{ name: booking.user?.name || 'PASSENGER' }];
    
  const nexusData = booking.details?.nexus_response?._data;
  
  const flight = nexusData?.booking_items?.[0]?.flight;
  const leg = flight?.legs?.[0];
  const gapiSector = booking.details?.gapi_booking_details?.FlightBookingSecotorDetails?.[0] || booking.details?.gapi_booking_details;
  
  const flightNo = leg 
    ? `${leg.airline} ${leg.flight_number}` 
    : (booking.details?.flightNo || (gapiSector?.airlines && gapiSector?.flightnumber ? `${gapiSector.airlines}-${gapiSector.flightnumber}` : '6E-333'));
  const airline = leg?.airline_name || booking.details?.airline || gapiSector?.airlines || 'IndiGo';
  const cabinClass = flight?.cabin_class?.toUpperCase() || booking.details?.cabinClass || 'ECONOMY';
  
  // Create a 3-letter code from city name (mock logic)
  const getAirportCode = (city: string) => city ? city.substring(0, 3).toUpperCase() : 'XXX';
  const flatSegs = Array.isArray(booking.details?.segments) ? booking.details.segments.flat(2).filter(Boolean) : [];
  const firstSeg = flatSegs[0];
  const lastSeg = flatSegs[flatSegs.length - 1];
  const originCode = booking.type === 'FLIGHT' ? (leg?.origin || booking.details?.fromCode || booking.details?.origin || booking.details?.departureAirportCode || firstSeg?.origin || getAirportCode(booking.details?.from || booking.details?.departureCity)) : '';
  const destCode = booking.type === 'FLIGHT' ? (leg?.destination || booking.details?.toCode || booking.details?.destination || booking.details?.arrivalAirportCode || lastSeg?.destination || getAirportCode(booking.details?.to || booking.details?.arrivalCity)) : '';
  const issueDate = new Date(booking.createdAt);
  const dateStr = issueDate.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
  
  const rawDepTime = 
    booking.date ||
    booking.details?.departureTime || 
    booking.details?.date || 
    gapiSector?.departuredate || 
    leg?.departure_time || 
    nexusData?.travel_date;

  const rawArrTime = 
    booking.details?.arrivalTime || 
    gapiSector?.arrivaldate || 
    leg?.arrival_time;

  const travelDateObj = rawDepTime ? new Date(rawDepTime) : issueDate;
  const arrDateObj = rawArrTime ? new Date(rawArrTime) : travelDateObj;

  const travelDateStr = travelDateObj.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
  const arrDateStr = arrDateObj.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
  
  const depTime = rawDepTime 
    ? new Date(rawDepTime).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }) 
    : '13:00';
  const arrTime = rawArrTime 
    ? new Date(rawArrTime).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }) 
    : '15:00';

  const isNonRefundable = Boolean(
    booking.details?.isSeriesFare ||
    booking.details?.refundable === 'Non Refundable' ||
    gapiSector?.refundable === 'Non Refundable' ||
    booking.details?.refundable === false
  );
  
  const handBaggage = flight?.cabin_baggage || (booking.details as any)?.cabinBaggage || (gapiSector?.bookingSegment?.[0]?.cabinBaggage) || '7kg (1 piece)';
  const checkinBaggage = flight?.checkin_baggage || (booking.details as any)?.checkinBaggage || (gapiSector?.bookingSegment?.[0]?.baggage) || '15kg (1 piece)';
  
  const pnr = nexusData?.booking_reference || booking.details?.pnr || booking.bookingId;
  const displayPnr = pnr ? pnr.toUpperCase() : 'N/A';
  const agentRef = nexusData?.agent_reference || booking.bookingId;

  // Normalize segments to support 1D arrays, 2D arrays (GAPI), and nested structures
  const rawSegments = booking.details?.segments || [];
  const flattenedSegments = Array.isArray(rawSegments) ? rawSegments.flat(2).filter(Boolean) : [];
  const normalizedSegments = flattenedSegments.map((s: any) => {
    const airlineName = typeof s.airline === 'object' 
      ? (s.airline?.airlineName || s.airline?.airlineCode || booking.details?.airline || '')
      : (s.airline || booking.details?.airline || '');
    
    const flightNum = typeof s.airline === 'object'
      ? ((s.airline?.airlineCode ? s.airline.airlineCode + '-' : '') + (s.airline?.flightNumber || ''))
      : (s.flightNo || s.flightNumber || booking.details?.flightNo || '');

    const originCode = s.origin?.airport?.airportCode || s.origin?.airportCode || (typeof s.origin === 'string' ? s.origin : booking.details?.from || '');
    const destCode = s.destination?.airport?.airportCode || s.destination?.airportCode || (typeof s.destination === 'string' ? s.destination : booking.details?.to || '');

    const depTimeVal = s.origin?.depTime || s.origin?.departuredate || s.departureTime || booking.details?.departureTime;
    const arrTimeVal = s.destination?.arrTime || s.destination?.arrivaldate || s.arrivalTime || booking.details?.arrivalTime;

    const durationVal = Number(s.duration || booking.details?.duration || 0);

    return {
      airline: airlineName.trim(),
      flightNo: flightNum.trim(),
      origin: originCode,
      destination: destCode,
      departureTime: depTimeVal,
      arrivalTime: arrTimeVal,
      duration: durationVal,
      departureTerminal: s.departureTerminal || s.origin?.terminal || s.origin?.airport?.terminal || '1',
      arrivalTerminal: s.arrivalTerminal || s.destination?.terminal || s.destination?.airport?.terminal || '1'
    };
  }).filter((s: any) => s.origin && s.destination && s.departureTime && !isNaN(new Date(s.departureTime).getTime()));

  const handleWebCheckIn = () => {
    toast.success('Redirecting to Airline Web Check-in portal...');
    setTimeout(() => {
      window.open('https://www.google.com/search?q=web+check+in+' + (booking.details?.airline || airline), '_blank');
    }, 1000);
  };

  const openSeatModal = (paxIdx: number, currentSeat: string) => {
    setSeatModalPaxIdx(paxIdx);
    setSelectedSeatDraft(currentSeat !== 'Unassigned' ? currentSeat : '');
  };

  const handleSaveSeat = async () => {
    if (seatModalPaxIdx === null || !selectedSeatDraft) {
      toast.error('Please select a seat first');
      return;
    }
    try {
      setSavingSeat(true);
      const { data } = await api.patch(`/api/bookings/${booking._id}/seats`, {
        passengerIndex: seatModalPaxIdx,
        seat: selectedSeatDraft,
      });
      setBooking(data.booking);
      toast.success(`Seat ${selectedSeatDraft} assigned!`);
      setSeatModalPaxIdx(null);
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to save seat');
    } finally {
      setSavingSeat(false);
    }
  };

  const openAddonsModal = () => {
    setMealDraft(booking.details?.addons?.meal || '');
    setBaggageDraft(booking.details?.addons?.extraBaggage || '');
    setShowAddonsModal(true);
  };

  const handleSaveAddons = async () => {
    try {
      setSavingAddons(true);
      const { data } = await api.patch(`/api/bookings/${booking._id}/addons`, {
        meal: mealDraft,
        extraBaggage: baggageDraft,
      });
      setBooking(data.booking);
      toast.success('Meals & baggage preferences saved!');
      setShowAddonsModal(false);
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to save preferences');
    } finally {
      setSavingAddons(false);
    }
  };

  const openCancelModal = async (tab: 'CANCEL' | 'RESCHEDULE' = 'CANCEL') => {
    setCancelTab(tab);
    setShowCancelModal(true);
    setCancelPreview(null);
    if (tab === 'CANCEL') {
      try {
        setLoadingPreview(true);
        const { data } = await api.get(`/api/bookings/${booking._id}/cancellation-preview`);
        setCancelPreview(data);
      } catch (err: any) {
        setCancelPreview({ error: err.response?.data?.message || 'Cancellation preview unavailable' });
      } finally {
        setLoadingPreview(false);
      }
    }
  };

  const handleConfirmCancel = async () => {
    try {
      setSubmittingCancel(true);
      const { data } = await api.post(`/api/bookings/${booking._id}/cancel`, {
        reason: cancelReason || 'User requested cancellation from E-Ticket',
      });
      setBooking(data.booking);
      toast.success('Booking cancelled successfully');
      setShowCancelModal(false);
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to cancel booking');
    } finally {
      setSubmittingCancel(false);
    }
  };

  const handleConfirmReschedule = async () => {
    if (!rescheduleDate) {
      toast.error('Please select a preferred new travel date');
      return;
    }
    try {
      setSubmittingReschedule(true);
      const { data } = await api.post(`/api/bookings/${booking._id}/reschedule-request`, {
        preferredDate: rescheduleDate,
        note: rescheduleNote,
      });
      setBooking(data.booking);
      toast.success('Reschedule request submitted!');
      setShowCancelModal(false);
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to submit reschedule request');
    } finally {
      setSubmittingReschedule(false);
    }
  };

  const isConfirmed = booking.status === 'CONFIRMED';
  const isCancelled = booking.status === 'CANCELLED' || booking.status === 'CANCELLATION_IN_PROGRESS';
  const originCityName = getCityName(originCode) || booking.details?.from || originCode;
  const destCityName = getCityName(destCode) || booking.details?.to || destCode;
  const firstDepTerminal = normalizedSegments?.[0]?.departureTerminal || booking.details?.departureTerminal || '1';
  const firstArrTerminal = normalizedSegments?.[normalizedSegments.length - 1]?.arrivalTerminal || booking.details?.arrivalTerminal || '1';
  const durationDisplay = flight?.duration
    ? `${Math.floor(flight.duration / 60)}h ${flight.duration % 60}m`
    : booking.details?.duration
      ? `${Math.floor(booking.details.duration / 60)}h ${booking.details.duration % 60}m`
      : '2h 00m';

  return (
    <>
      <div className="min-h-[calc(100vh-80px)] bg-[#f4f7fb] pb-12 font-sans print:bg-white print:py-0 print:px-0">
      <style>{`
        @media print {
          * {
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
        }
      `}</style>
      
      {/* Top Action Header */}
      <div className="w-full max-w-[1160px] mx-auto px-4 sm:px-6 pt-5 pb-5 flex flex-wrap justify-between items-center gap-3 print:hidden">
        <div className="flex flex-wrap items-center gap-3.5">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="flex items-center gap-1.5 text-slate-700 hover:text-[#08142c] bg-white px-3.5 py-2 rounded-xl shadow-2xs border border-slate-200 text-xs font-semibold transition cursor-pointer"
          >
            <ArrowLeft size={15} />
            <span>Back to Bookings</span>
          </button>

          <div>
            <h1 className="text-base sm:text-lg font-extrabold text-[#08142c] leading-tight">
              Booking Confirmation • E-Ticket Voucher
            </h1>
            <div className="flex items-center gap-2 mt-1">
              <span
                className={`inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${
                  isConfirmed
                    ? 'bg-[#EFF6FF] text-[#2563eb] border-[#BFDBFE]'
                    : isCancelled
                      ? 'bg-rose-50 text-rose-600 border-rose-200'
                      : 'bg-amber-50 text-amber-700 border-amber-200'
                }`}
              >
                <CheckCircle2 size={12} />
                {isConfirmed ? 'Confirmed' : booking.status} • PNR: {displayPnr}
              </span>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => navigate(`/dashboard/invoice/${booking._id || id}`)}
            className="flex items-center gap-1.5 bg-[#2563eb] hover:bg-[#1d4ed8] text-white px-4 py-2 rounded-xl font-bold shadow-sm transition text-xs cursor-pointer"
          >
            <FileText size={15} />
            <span>Tax Invoice</span>
          </button>
          
          <button
            type="button"
            onClick={handleDownloadPDF}
            className="flex items-center gap-1.5 bg-[#0f172a] hover:bg-[#1e293b] text-white px-4 py-2 rounded-xl font-bold shadow-sm transition text-xs cursor-pointer"
          >
            <Download size={15} />
            <span>Download PDF</span>
          </button>
          
          {booking.type === 'FLIGHT' && isConfirmed && (
            <button
              type="button"
              onClick={handleWebCheckIn}
              className="flex items-center gap-1.5 bg-[#2563eb] hover:bg-[#1d4ed8] text-white px-4 py-2 rounded-xl font-bold shadow-sm transition text-xs cursor-pointer"
            >
              <Plane size={15} />
              <span>Web Check-in</span>
            </button>
          )}
        </div>
      </div>

      {booking.type === 'HOTEL' ? (
        <div id="ticket-content" className="w-full max-w-4xl bg-white p-6 md:p-10 shadow-xl border-2 border-slate-300 rounded-2xl print:shadow-none print:border print:border-slate-400 print:p-6 print:rounded-none mx-auto relative overflow-hidden">
          <div className="h-2 bg-gradient-to-r from-blue-700 via-indigo-600 to-orange-500 -mx-6 -mt-6 md:-mx-10 md:-mt-10 mb-6 print:hidden"></div>
          
          <div className="flex flex-col md:flex-row justify-between items-start mb-8 border-b-2 border-blue-500 pb-6 gap-4">
            <div>
              <div className="inline-block bg-blue-50 text-blue-800 text-[11px] font-black uppercase px-2.5 py-1 rounded tracking-wider border border-blue-200 mb-2">HOTEL BOOKING VOUCHER</div>
              <h1 className="text-2xl font-black text-slate-900 mb-2">{booking.details?.hotelName || 'Hotel Booking'}</h1>
              <div className="text-sm text-gray-600 space-y-1">
                <p>Booking Ref: <span className="font-bold text-gray-900">{booking.bookingId}</span></p>
                <p>Booking Date: {new Date(booking.createdAt).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}</p>
                <p>Status: <span className="font-bold text-green-600 uppercase bg-green-50 px-2 py-0.5 rounded border border-green-200 text-xs">{booking.status}</span></p>
              </div>
            </div>
            <div className="flex flex-col items-start md:items-end text-left md:text-right">
              <img src="/trippechalo-logo-full.png" alt="TrippeChalo India" className="h-10 md:h-12 object-contain mb-2" />
              <div className="text-[11px] text-gray-600">
                <p className="font-black text-gray-900 uppercase text-[12px]">{platformInfo?.companyName || 'TRIPPECHALO INDIA PRIVATE LIMITED'}</p>
                <p>{platformInfo?.officeAddress || 'First Floor, D 42, Greater Noida Expressway, Sector 108, Noida, UP - 201304'}</p>
                <p className="font-bold text-gray-800 mt-0.5">GSTIN: {platformInfo?.gstn || '09AAMCT8505A1ZB'}</p>
                <p>Phone: +91 {platformInfo?.officePhone || '95559 34205'} | Email: {platformInfo?.email || 'trippechaloindia@gmail.com'}</p>
              </div>
            </div>
          </div>

          <div className="mb-6 border border-gray-200 rounded-xl overflow-hidden">
            <div className="bg-gray-50 p-4 border-b border-gray-200">
              <h3 className="text-lg font-bold text-gray-800">{booking.details?.hotelName || 'Hotel Name'}</h3>
              <p className="text-sm text-gray-500 mt-1">{booking.details?.address || 'Hotel Address'}</p>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 divide-y md:divide-y-0 md:divide-x divide-gray-200 text-sm">
              <div className="p-4 border-r md:border-r-0 border-gray-200">
                <p className="text-xs font-bold text-gray-400 uppercase mb-1">Check In</p>
                <p className="font-bold text-gray-800">{booking.details?.checkIn || 'N/A'}</p>
              </div>
              <div className="p-4">
                <p className="text-xs font-bold text-gray-400 uppercase mb-1">Check Out</p>
                <p className="font-bold text-gray-800">{booking.details?.checkOut || 'N/A'}</p>
              </div>
              <div className="p-4">
                <p className="text-xs font-bold text-gray-400 uppercase mb-1">Guests</p>
                <p className="font-bold text-gray-800">{booking.details?.guests || 1} Guests</p>
              </div>
              <div className="p-4">
                <p className="text-xs font-bold text-gray-400 uppercase mb-1">Room Type</p>
                <p className="font-bold text-gray-800">{booking.details?.roomType || 'Standard Room'}</p>
              </div>
            </div>
          </div>

          <div className="mb-6">
            <h3 className="text-sm font-bold text-blue-600 mb-2">Primary Guest</h3>
            <div className="border border-gray-200 p-4 rounded-xl text-sm">
              <p className="font-bold text-gray-800 uppercase">{booking.user?.name}</p>
              <p className="text-gray-500">{booking.user?.email}</p>
            </div>
          </div>

          <div className="mb-6">
            <h3 className="text-sm font-bold text-blue-600 mb-2">Payment Details</h3>
            <div className="border border-gray-200 rounded-xl p-4 flex justify-between items-center bg-gray-50">
              <span className="font-bold text-gray-800">Total Amount Paid</span>
              <span className="text-xl font-black text-gray-900">₹ {booking.totalAmount.toLocaleString()}</span>
            </div>
          </div>
          
          <div className="mt-8 pt-4 border-t border-slate-200 flex flex-col sm:flex-row justify-between items-center text-xs text-gray-500 gap-2">
            <div className="flex items-center gap-2">
              <img src="/trippechalo-logo-full.png" alt="TrippeChalo India" className="h-6 object-contain" />
              <span>© {new Date().getFullYear()} TrippeChalo India Private Limited. All rights reserved.</span>
            </div>
            <span className="font-bold text-blue-600">support@trippechalo.com | www.trippechalo.com</span>
          </div>
        </div>
      ) : (
        <>
          <div
            id="ticket-content"
            className="w-full max-w-[1160px] mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-5 items-start"
          >
            {/* Left Main Column */}
            <div className="space-y-4 min-w-0">
              {/* 1. Booking Confirmed Card */}
              <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs">
                <div className="flex items-center gap-2.5">
                  <CheckCircle2
                    size={20}
                    className={
                      isCancelled
                        ? 'text-rose-500 shrink-0'
                        : 'text-[#2563eb] shrink-0'
                    }
                  />
                  <h2 className="text-sm sm:text-base font-extrabold text-[#08142c]">
                    {isConfirmed
                      ? 'Booking Confirmed • E-Ticket Voucher Issued'
                      : isCancelled
                        ? `Booking ${booking.status === 'CANCELLED' ? 'Cancelled' : 'Cancellation In Progress'}`
                        : `Booking Status: ${booking.status}`}
                  </h2>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-4">
                  <div className="bg-slate-50/80 border border-slate-200/70 rounded-xl px-4 py-3">
                    <p className="text-[11px] font-medium text-slate-500">Agency Booking ID</p>
                    <p className="text-xs sm:text-sm font-extrabold text-[#08142c] mt-0.5 truncate">
                      {agentRef}
                    </p>
                  </div>
                  <div className="bg-slate-50/80 border border-slate-200/70 rounded-xl px-4 py-3">
                    <p className="text-[11px] font-medium text-slate-500">Booking Reference (PNR)</p>
                    <p className="text-xs sm:text-sm font-extrabold text-[#08142c] mt-0.5">
                      {displayPnr}
                    </p>
                  </div>
                  <div className="bg-slate-50/80 border border-slate-200/70 rounded-xl px-4 py-3">
                    <p className="text-[11px] font-medium text-slate-500">Issued On</p>
                    <p className="text-xs sm:text-sm font-extrabold text-[#08142c] mt-0.5 tabular-nums">
                      {dateStr} • {issueDate.toLocaleTimeString('en-GB')}
                    </p>
                  </div>
                </div>
              </div>

              {/* 2. FLIGHT DETAILS Card */}
              <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                  <div className="flex items-center gap-2">
                    <Plane size={16} className="text-slate-700" />
                    <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#08142c]">
                      FLIGHT DETAILS
                    </h3>
                  </div>
                  <span className="text-[11px] text-slate-400 font-medium">
                    All timings in 24-hour format • Local airport time
                  </span>
                </div>

                {normalizedSegments && normalizedSegments.length > 0 ? (
                  <div className="space-y-3">
                    {normalizedSegments.map((segment: any, idx: number) => {
                      const segAirline = (() => {
                        const GAPI_MAP: Record<string, string> = {
                          AI: 'Air India',
                          '6E': 'IndiGo',
                          SG: 'SpiceJet',
                          IX: 'Air India Express',
                          UK: 'Vistara',
                          QP: 'Akasa Air',
                        };
                        const airRaw = (segment.airline || '').trim();
                        const airName = GAPI_MAP[airRaw.toUpperCase()] || airRaw;
                        const flNo = segment.flightNo || '';
                        return flNo.startsWith(airName) ? flNo : `${airName} ${flNo}`;
                      })();
                      const segDepDate = new Date(segment.departureTime);
                      const segArrDate = new Date(segment.arrivalTime);
                      const segDur = `${Math.floor(segment.duration / 60)}h ${segment.duration % 60}m`;

                      return (
                        <React.Fragment key={idx}>
                          {idx > 0 && (() => {
                            const prevSeg = normalizedSegments[idx - 1];
                            const arr = new Date(prevSeg.arrivalTime).getTime();
                            const dep = segDepDate.getTime();
                            const mins = Math.floor((dep - arr) / 60000);
                            const isReturnFlight = mins > 18 * 60;
                            return (
                              <div className="flex justify-center">
                                <span className="bg-[#EFF6FF] text-[#2563eb] border border-[#BFDBFE] px-3 py-1 rounded-full text-[11px] font-bold">
                                  {isReturnFlight
                                    ? `Return Journey: ${segment.origin} → ${normalizedSegments[normalizedSegments.length - 1]?.destination || segment.destination} • ${segDepDate.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}`
                                    : `Layover at ${prevSeg.destination}: ${Math.floor(mins / 60)}h ${mins % 60}m`}
                                </span>
                              </div>
                            );
                          })()}

                          <div className="bg-slate-50/70 border border-slate-200/80 rounded-2xl p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
                            {/* Airline Block */}
                            <div className="md:w-[190px] shrink-0 md:pr-4 md:border-r md:border-dashed md:border-slate-300">
                              <div className="flex items-center gap-2">
                                <Plane size={15} className="text-[#2563eb] shrink-0" />
                                <p className="text-sm font-extrabold text-[#08142c] truncate">{segAirline}</p>
                              </div>
                              <p className="text-[11px] font-semibold text-slate-600 mt-1">
                                {cabinClass} • {isNonRefundable ? 'Non-Refundable' : 'Refundable'}
                              </p>
                              <p className="text-[11px] text-slate-400 mt-0.5">
                                Aircraft: Airbus A320 (Type-32Y)
                              </p>
                            </div>

                            {/* Timeline Block */}
                            <div className="flex-1 flex items-center justify-between gap-3">
                              <div className="text-left">
                                <p className="text-xl sm:text-2xl font-extrabold text-[#08142c] tabular-nums leading-none">
                                  {segDepDate.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false })}
                                </p>
                                <p className="text-xs font-extrabold text-[#08142c] uppercase mt-1.5">
                                  {getCityName(segment.origin) || segment.origin} ({segment.origin})
                                </p>
                                <p className="text-[11px] text-slate-500 mt-0.5">
                                  {segDepDate.toLocaleDateString('en-GB', { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' })}
                                </p>
                                <p className="text-[11px] text-slate-400">
                                  Terminal {segment.departureTerminal || '1'}
                                </p>
                              </div>

                              <div className="flex flex-col items-center min-w-[90px] max-w-[160px] flex-1 mx-2">
                                <span className="bg-[#EFF6FF] text-[#2563eb] text-[10px] font-bold px-2.5 py-0.5 rounded-full tabular-nums mb-1.5">
                                  {segDur}
                                </span>
                                <div className="w-full relative flex items-center">
                                  <span className="w-1.5 h-1.5 rounded-full bg-[#2563eb] shrink-0" />
                                  <div className="flex-1 border-t border-dashed border-slate-300" />
                                  <Plane size={13} className="text-[#2563eb] bg-slate-50 px-0.5 shrink-0" />
                                  <div className="flex-1 border-t border-dashed border-slate-300" />
                                  <span className="w-1.5 h-1.5 rounded-full bg-[#2563eb] shrink-0" />
                                </div>
                                <span className="bg-white border border-slate-200 text-slate-700 text-[10px] font-bold px-2.5 py-0.5 rounded-full mt-1.5">
                                  Non-Stop
                                </span>
                              </div>

                              <div className="text-right">
                                <div className="flex items-center justify-end gap-2">
                                  <p className="text-xl sm:text-2xl font-extrabold text-[#08142c] tabular-nums leading-none">
                                    {segArrDate.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false })}
                                  </p>
                                  <span
                                    className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full hidden sm:inline-flex items-center gap-1 ${
                                      isConfirmed
                                        ? 'bg-[#2563eb] text-white'
                                        : isCancelled
                                          ? 'bg-rose-500 text-white'
                                          : 'bg-amber-500 text-white'
                                    }`}
                                  >
                                    <CheckCircle2 size={11} />
                                    {isConfirmed ? 'Confirmed' : booking.status}
                                  </span>
                                </div>
                                <p className="text-xs font-extrabold text-[#08142c] uppercase mt-1.5">
                                  {getCityName(segment.destination) || segment.destination} ({segment.destination})
                                </p>
                                <p className="text-[11px] text-slate-500 mt-0.5">
                                  {segArrDate.toLocaleDateString('en-GB', { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' })}
                                </p>
                                <p className="text-[11px] text-slate-400">
                                  Terminal {segment.arrivalTerminal || '1'}
                                </p>
                              </div>
                            </div>
                          </div>
                        </React.Fragment>
                      );
                    })}
                  </div>
                ) : (
                  <div className="bg-slate-50/70 border border-slate-200/80 rounded-2xl p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
                    {/* Airline Block */}
                    <div className="md:w-[190px] shrink-0 md:pr-4 md:border-r md:border-dashed md:border-slate-300">
                      <div className="flex items-center gap-2">
                        <Plane size={15} className="text-[#2563eb] shrink-0" />
                        <p className="text-sm font-extrabold text-[#08142c] truncate">
                          {airline} {flightNo}
                        </p>
                      </div>
                      <p className="text-[11px] font-semibold text-slate-600 mt-1">
                        {cabinClass} • {isNonRefundable ? 'Non-Refundable' : 'Refundable'}
                      </p>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        Aircraft: Airbus A320 (Type-32Y)
                      </p>
                    </div>

                    {/* Timeline Block */}
                    <div className="flex-1 flex items-center justify-between gap-3">
                      <div className="text-left">
                        <p className="text-xl sm:text-2xl font-extrabold text-[#08142c] tabular-nums leading-none">
                          {depTime}
                        </p>
                        <p className="text-xs font-extrabold text-[#08142c] uppercase mt-1.5">
                          {originCityName} ({originCode})
                        </p>
                        <p className="text-[11px] text-slate-500 mt-0.5">
                          {travelDateObj.toLocaleDateString('en-GB', { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' })}
                        </p>
                        <p className="text-[11px] text-slate-400">
                          Terminal {firstDepTerminal}
                        </p>
                      </div>

                      <div className="flex flex-col items-center min-w-[90px] max-w-[160px] flex-1 mx-2">
                        <span className="bg-[#EFF6FF] text-[#2563eb] text-[10px] font-bold px-2.5 py-0.5 rounded-full tabular-nums mb-1.5">
                          {durationDisplay}
                        </span>
                        <div className="w-full relative flex items-center">
                          <span className="w-1.5 h-1.5 rounded-full bg-[#2563eb] shrink-0" />
                          <div className="flex-1 border-t border-dashed border-slate-300" />
                          <Plane size={13} className="text-[#2563eb] bg-slate-50 px-0.5 shrink-0" />
                          <div className="flex-1 border-t border-dashed border-slate-300" />
                          <span className="w-1.5 h-1.5 rounded-full bg-[#2563eb] shrink-0" />
                        </div>
                        <span className="bg-white border border-slate-200 text-slate-700 text-[10px] font-bold px-2.5 py-0.5 rounded-full mt-1.5">
                          {booking.details?.stops > 0 ? `${booking.details.stops} Stop(s)` : 'Non-Stop'}
                        </span>
                      </div>

                      <div className="text-right">
                        <div className="flex items-center justify-end gap-2">
                          <p className="text-xl sm:text-2xl font-extrabold text-[#08142c] tabular-nums leading-none">
                            {arrTime}
                          </p>
                          <span
                            className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full hidden sm:inline-flex items-center gap-1 ${
                              isConfirmed
                                ? 'bg-[#2563eb] text-white'
                                : isCancelled
                                  ? 'bg-rose-500 text-white'
                                  : 'bg-amber-500 text-white'
                            }`}
                          >
                            <CheckCircle2 size={11} />
                            {isConfirmed ? 'Confirmed' : booking.status}
                          </span>
                        </div>
                        <p className="text-xs font-extrabold text-[#08142c] uppercase mt-1.5">
                          {destCityName} ({destCode})
                        </p>
                        <p className="text-[11px] text-slate-500 mt-0.5">
                          {arrDateObj.toLocaleDateString('en-GB', { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' })}
                        </p>
                        <p className="text-[11px] text-slate-400">
                          Terminal {firstArrTerminal}
                        </p>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* 3. PASSENGER DETAILS Card */}
              <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                  <div className="flex items-center gap-2">
                    <Users size={16} className="text-slate-700" />
                    <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#08142c]">
                      PASSENGER DETAILS
                    </h3>
                  </div>
                  <span className="text-[11px] text-slate-500 font-medium">
                    Support: +91 {platformInfo?.officePhone || '9555934205'} | {platformInfo?.email || 'trippechaloindia@gmail.com'}
                  </span>
                </div>

                <div className="overflow-x-auto border border-slate-200/80 rounded-xl">
                  <table className="w-full min-w-[540px] text-left text-xs">
                    <thead className="bg-slate-50 border-b border-slate-200 text-[11px] text-slate-500 font-semibold">
                      <tr>
                        <th className="py-2.5 px-3.5">PNR</th>
                        <th className="py-2.5 px-3.5">Passenger Name</th>
                        <th className="py-2.5 px-3.5">Seat</th>
                        <th className="py-2.5 px-3.5">Baggage Allowance</th>
                        <th className="py-2.5 px-3.5 text-right">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 bg-white">
                      {passengers.map((pax: any, i: number) => {
                        const paxConfirmation = nexusData?.booking_items?.[0]?.confirmations?.find(
                          (c: any) => c.pax_id === pax.id || c.pax_id === i
                        );
                        const tktNo = paxConfirmation?.pnr || pax.airlinepnr || pax.pnr || displayPnr;
                        const seatNo = booking.details?.seats?.[i] || pax.seat || 'Unassigned';
                        const paxType =
                          pax.type ||
                          pax.passengerType ||
                          (pax.name?.toLowerCase().includes('child')
                            ? 'Child'
                            : pax.name?.toLowerCase().includes('infant')
                              ? 'Infant'
                              : 'Adult');

                        return (
                          <tr key={i}>
                            <td className="py-3.5 px-3.5 font-extrabold text-[#08142c] whitespace-nowrap">
                              {tktNo}
                            </td>
                            <td className="py-3.5 px-3.5">
                              <p className="font-extrabold text-[#08142c] uppercase">
                                {pax.gender === 'Male' ? 'MR ' : pax.gender === 'Female' ? 'MRS ' : ''}
                                {pax.name || `${pax.first_name || ''} ${pax.last_name || ''}`}
                              </p>
                              <p className="text-[11px] text-slate-500 mt-0.5">{paxType}</p>
                            </td>
                            <td className="py-3.5 px-3.5">
                              <p className="font-bold text-[#08142c]">{seatNo}</p>
                              {!isCancelled && (
                                <button
                                  type="button"
                                  onClick={() => openSeatModal(i, seatNo)}
                                  className="text-[11px] font-semibold text-[#2563eb] hover:underline mt-0.5 cursor-pointer print:hidden"
                                >
                                  {seatNo === 'Unassigned' ? '+ Select Seat' : 'Change Seat'}
                                </button>
                              )}
                            </td>
                            <td className="py-3.5 px-3.5 text-slate-700">
                              <div className="flex items-center gap-1.5">
                                <Briefcase size={13} className="text-slate-400 shrink-0" />
                                <span>
                                  Hand: <strong className="text-[#08142c]">{handBaggage}</strong> • Check-in:{' '}
                                  <strong className="text-[#08142c]">{checkinBaggage}</strong>
                                </span>
                              </div>
                              {(booking.details?.addons?.meal || booking.details?.addons?.extraBaggage) && (
                                <p className="text-[10px] text-[#2563eb] font-semibold mt-1">
                                  {[
                                    booking.details?.addons?.meal && `Meal: ${booking.details.addons.meal}`,
                                    booking.details?.addons?.extraBaggage && `Extra Bag: ${booking.details.addons.extraBaggage}`,
                                  ]
                                    .filter(Boolean)
                                    .join(' • ')}
                                </p>
                              )}
                            </td>
                            <td className="py-3.5 px-3.5 text-right">
                              <span
                                className={`inline-block text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${
                                  isConfirmed
                                    ? 'bg-[#EFF6FF] text-[#2563eb] border-[#BFDBFE]'
                                    : isCancelled
                                      ? 'bg-rose-50 text-rose-600 border-rose-200'
                                      : 'bg-amber-50 text-amber-700 border-amber-200'
                                }`}
                              >
                                {isConfirmed ? 'Confirmed' : booking.status}
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* 4. Important Notice Banner */}
              <div className="bg-[#EFF6FF] border border-[#BFDBFE]/80 rounded-2xl px-4 py-3 text-xs text-slate-700 flex items-start gap-2.5">
                <Info size={16} className="text-[#2563eb] shrink-0 mt-0.5" />
                <p>
                  <strong className="text-[#08142c]">Important Notice:</strong> Web Check-in opens 48 hours prior to departure. Reporting time at {originCityName} Terminal {firstDepTerminal} is 2 hours before flight. Please carry valid Govt-issued photo ID.
                </p>
              </div>
            </div>

            {/* Right Sidebar */}
            <div className="space-y-4">
              <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs space-y-4">
                {/* Brand & Company Details */}
                <div>
                  <img
                    src="/trippechalo-logo-full.png"
                    alt="TrippeChalo India"
                    className="h-9 object-contain mb-3"
                  />
                  <p className="text-xs font-extrabold text-[#08142c] uppercase tracking-wide">
                    {platformInfo?.companyName || 'TRIPPECHALO INDIA PRIVATE LIMITED'}
                  </p>
                  <div className="mt-2.5 space-y-1.5 text-[11px] text-slate-600">
                    <p className="flex items-start gap-2">
                      <MapPin size={13} className="text-slate-400 shrink-0 mt-0.5" />
                      <span>{platformInfo?.officeAddress || 'D 42 Sector 108, Noida, 201304'}</span>
                    </p>
                    <p className="flex items-center gap-2">
                      <FileText size={13} className="text-slate-400 shrink-0" />
                      <span>GSTIN: {platformInfo?.gstn || '09AAMCT8505A1ZB'}</span>
                    </p>
                    <p className="flex items-center gap-2">
                      <Phone size={13} className="text-slate-400 shrink-0" />
                      <span>+91 {platformInfo?.officePhone || '9555934205'}</span>
                    </p>
                    <p className="flex items-center gap-2">
                      <Mail size={13} className="text-slate-400 shrink-0" />
                      <span>{platformInfo?.email || 'trippechaloindia@gmail.com'}</span>
                    </p>
                  </div>
                </div>

                {/* Travel Summary */}
                <div className="pt-4 border-t border-slate-100">
                  <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#08142c] mb-2">
                    <Plane size={14} className="text-[#2563eb]" />
                    <span>Travel Summary</span>
                  </div>
                  <p className="text-xs font-semibold text-slate-700">
                    {originCode} → {destCode} • {originCityName} to {destCityName}
                  </p>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    {travelDateObj.toLocaleDateString('en-GB', { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' })}
                  </p>
                  <p className={`text-xs font-bold mt-1.5 ${isCancelled ? 'text-rose-600' : 'text-[#2563eb]'}`}>
                    {isConfirmed ? 'Confirmed ✓' : booking.status}
                  </p>
                  {booking.details?.rescheduleRequest?.preferredDate && (
                    <p className="text-[11px] text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1.5 mt-2 font-medium">
                      Reschedule Requested: {booking.details.rescheduleRequest.preferredDate}
                    </p>
                  )}
                </div>

                {/* Interactive Quick Actions */}
                <div className="pt-3 border-t border-slate-100 space-y-2.5 print:hidden">
                  <button
                    type="button"
                    disabled={isCancelled}
                    onClick={() => openCancelModal('CANCEL')}
                    className={`w-full flex items-center justify-between text-xs font-bold transition py-1 ${
                      isCancelled
                        ? 'text-slate-400 cursor-not-allowed'
                        : 'text-[#08142c] hover:text-[#2563eb] cursor-pointer'
                    }`}
                  >
                    <span>Cancel / Reschedule Flights</span>
                    <ArrowRight size={14} />
                  </button>

                  <button
                    type="button"
                    disabled={isCancelled}
                    onClick={openAddonsModal}
                    className={`w-full flex items-center justify-between text-xs font-bold transition py-1 ${
                      isCancelled
                        ? 'text-slate-400 cursor-not-allowed'
                        : 'text-[#08142c] hover:text-[#2563eb] cursor-pointer'
                    }`}
                  >
                    <span>Add Meals &amp; Excess Baggage</span>
                    <ArrowRight size={14} />
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      navigate('/dashboard/helpdesk', {
                        state: { bookingId: booking.bookingId, pnr: displayPnr },
                      })
                    }
                    className="w-full flex items-center justify-between text-xs font-bold text-[#08142c] hover:text-[#2563eb] transition py-1 cursor-pointer"
                  >
                    <span>24/7 Customer Support</span>
                    <ArrowRight size={14} />
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* 1. Seat Selection Modal */}
          {seatModalPaxIdx !== null && (
            <div
              className="fixed inset-0 z-[120] bg-[#030712]/70 backdrop-blur-sm flex items-center justify-center p-4 print:hidden"
              onClick={() => setSeatModalPaxIdx(null)}
            >
              <div
                onClick={(e) => e.stopPropagation()}
                className="bg-white rounded-2xl w-full max-w-md overflow-hidden shadow-2xl border border-slate-200 animate-in zoom-in-95 duration-200"
              >
                <div className="px-5 py-4 bg-[#08142c] text-white flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Armchair size={18} className="text-[#38BDF8]" />
                    <h3 className="font-bold text-sm">
                      Select Seat — {passengers[seatModalPaxIdx]?.name || `Passenger ${seatModalPaxIdx + 1}`}
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSeatModalPaxIdx(null)}
                    className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
                  >
                    <X size={15} />
                  </button>
                </div>

                <div className="p-5">
                  <p className="text-xs text-slate-500 mb-3">
                    Pick a preferred seat for {originCode} → {destCode}
                  </p>
                  <div className="grid grid-cols-6 gap-2 max-h-60 overflow-y-auto p-1">
                    {Array.from({ length: 12 }, (_, r) => r + 1).flatMap((row) =>
                      ['A', 'B', 'C', 'D', 'E', 'F'].map((col) => {
                        const code = `${row}${col}`;
                        const isPicked = selectedSeatDraft === code;
                        return (
                          <button
                            key={code}
                            type="button"
                            onClick={() => setSelectedSeatDraft(code)}
                            className={`py-2 rounded-lg text-xs font-bold border transition cursor-pointer ${
                              isPicked
                                ? 'bg-[#2563eb] text-white border-[#2563eb] shadow-sm'
                                : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-[#2563eb]'
                            }`}
                          >
                            {code}
                          </button>
                        );
                      })
                    )}
                  </div>

                  <div className="mt-5 flex items-center justify-end gap-2.5">
                    <button
                      type="button"
                      onClick={() => setSeatModalPaxIdx(null)}
                      className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50 cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      disabled={savingSeat || !selectedSeatDraft}
                      onClick={handleSaveSeat}
                      className="px-5 py-2 rounded-xl bg-[#2563eb] hover:bg-[#1d4ed8] text-white text-xs font-bold disabled:opacity-50 cursor-pointer"
                    >
                      {savingSeat ? 'Saving...' : `Confirm Seat ${selectedSeatDraft || ''}`}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* 2. Meals & Excess Baggage Modal */}
          {showAddonsModal && (
            <div
              className="fixed inset-0 z-[120] bg-[#030712]/70 backdrop-blur-sm flex items-center justify-center p-4 print:hidden"
              onClick={() => setShowAddonsModal(false)}
            >
              <div
                onClick={(e) => e.stopPropagation()}
                className="bg-white rounded-2xl w-full max-w-md overflow-hidden shadow-2xl border border-slate-200 animate-in zoom-in-95 duration-200"
              >
                <div className="px-5 py-4 bg-[#08142c] text-white flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Utensils size={17} className="text-[#38BDF8]" />
                    <h3 className="font-bold text-sm">Meals &amp; Excess Baggage</h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowAddonsModal(false)}
                    className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
                  >
                    <X size={15} />
                  </button>
                </div>

                <div className="p-5 space-y-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-2">
                      In-Flight Meal Preference
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      {['Veg Meal', 'Non-Veg Meal', 'Jain Meal', 'Fruit Platter'].map((m) => (
                        <button
                          key={m}
                          type="button"
                          onClick={() => setMealDraft(mealDraft === m ? '' : m)}
                          className={`py-2 px-3 rounded-xl text-xs font-semibold border transition cursor-pointer ${
                            mealDraft === m
                              ? 'bg-[#EFF6FF] border-[#2563eb] text-[#2563eb]'
                              : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                          }`}
                        >
                          {m}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-2">
                      Extra Check-in Baggage
                    </label>
                    <div className="grid grid-cols-3 gap-2">
                      {['+5 Kg', '+10 Kg', '+15 Kg'].map((b) => (
                        <button
                          key={b}
                          type="button"
                          onClick={() => setBaggageDraft(baggageDraft === b ? '' : b)}
                          className={`py-2 px-3 rounded-xl text-xs font-semibold border transition cursor-pointer ${
                            baggageDraft === b
                              ? 'bg-[#EFF6FF] border-[#2563eb] text-[#2563eb]'
                              : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                          }`}
                        >
                          {b}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="pt-2 flex justify-end gap-2.5">
                    <button
                      type="button"
                      onClick={() => setShowAddonsModal(false)}
                      className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50 cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      disabled={savingAddons}
                      onClick={handleSaveAddons}
                      className="px-5 py-2 rounded-xl bg-[#2563eb] hover:bg-[#1d4ed8] text-white text-xs font-bold disabled:opacity-50 cursor-pointer"
                    >
                      {savingAddons ? 'Saving...' : 'Save Preferences'}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* 3. Cancel / Reschedule Modal */}
          {showCancelModal && (
            <div
              className="fixed inset-0 z-[120] bg-[#030712]/70 backdrop-blur-sm flex items-center justify-center p-4 print:hidden"
              onClick={() => setShowCancelModal(false)}
            >
              <div
                onClick={(e) => e.stopPropagation()}
                className="bg-white rounded-2xl w-full max-w-md overflow-hidden shadow-2xl border border-slate-200 animate-in zoom-in-95 duration-200"
              >
                <div className="px-5 py-4 bg-[#08142c] text-white flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <AlertTriangle size={17} className="text-amber-400" />
                    <h3 className="font-bold text-sm">Manage Booking ({displayPnr})</h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowCancelModal(false)}
                    className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
                  >
                    <X size={15} />
                  </button>
                </div>

                {/* Tabs */}
                <div className="grid grid-cols-2 border-b border-slate-200 text-xs font-bold">
                  <button
                    type="button"
                    onClick={() => openCancelModal('CANCEL')}
                    className={`py-3 transition cursor-pointer ${
                      cancelTab === 'CANCEL'
                        ? 'text-[#2563eb] border-b-2 border-[#2563eb] bg-[#EFF6FF]/50'
                        : 'text-slate-500 hover:bg-slate-50'
                    }`}
                  >
                    Cancel Booking
                  </button>
                  <button
                    type="button"
                    onClick={() => setCancelTab('RESCHEDULE')}
                    className={`py-3 transition cursor-pointer ${
                      cancelTab === 'RESCHEDULE'
                        ? 'text-[#2563eb] border-b-2 border-[#2563eb] bg-[#EFF6FF]/50'
                        : 'text-slate-500 hover:bg-slate-50'
                    }`}
                  >
                    Reschedule Flight
                  </button>
                </div>

                {cancelTab === 'CANCEL' ? (
                  <div className="p-5 space-y-4">
                    {loadingPreview ? (
                      <div className="py-6 text-center text-xs text-slate-500">
                        Calculating refund &amp; cancellation charges...
                      </div>
                    ) : cancelPreview?.error ? (
                      <div className="bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-xl p-3">
                        {cancelPreview.error}
                      </div>
                    ) : cancelPreview ? (
                      <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-2 text-xs">
                        <div className="flex justify-between">
                          <span className="text-slate-600">Paid Amount</span>
                          <span className="font-bold text-[#08142c] tabular-nums">
                            ₹{Number(cancelPreview.originalAmount || 0).toLocaleString('en-IN')}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-600">Cancellation Fee</span>
                          <span className="font-bold text-rose-600 tabular-nums">
                            - ₹{Number(cancelPreview.deductionAmount || 0).toLocaleString('en-IN')}
                          </span>
                        </div>
                        <div className="flex justify-between pt-2 border-t border-slate-200 font-extrabold text-sm">
                          <span className="text-[#08142c]">Estimated Refund</span>
                          <span className="text-[#2563eb] tabular-nums">
                            ₹{Number(cancelPreview.refundAmount || 0).toLocaleString('en-IN')}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-500 pt-1">{cancelPreview.policy}</p>
                      </div>
                    ) : null}

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1.5">
                        Cancellation Reason
                      </label>
                      <input
                        type="text"
                        value={cancelReason}
                        onChange={(e) => setCancelReason(e.target.value)}
                        placeholder="e.g., Change in travel plans"
                        className="w-full border border-slate-200 rounded-xl px-3.5 py-2 text-xs focus:outline-none focus:border-[#2563eb]"
                      />
                    </div>

                    <div className="flex justify-end gap-2.5">
                      <button
                        type="button"
                        onClick={() => setShowCancelModal(false)}
                        className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50 cursor-pointer"
                      >
                        Keep Booking
                      </button>
                      <button
                        type="button"
                        disabled={submittingCancel || Boolean(cancelPreview?.error)}
                        onClick={handleConfirmCancel}
                        className="px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold disabled:opacity-50 cursor-pointer"
                      >
                        {submittingCancel ? 'Cancelling...' : 'Confirm Cancellation'}
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="p-5 space-y-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1.5">
                        Preferred New Travel Date
                      </label>
                      <div className="relative">
                        <input
                          type="date"
                          value={rescheduleDate}
                          min={new Date().toISOString().split('T')[0]}
                          onChange={(e) => setRescheduleDate(e.target.value)}
                          className="w-full border border-slate-200 rounded-xl px-3.5 py-2 text-xs focus:outline-none focus:border-[#2563eb]"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1.5">
                        Notes / Preferred Flight Time (Optional)
                      </label>
                      <textarea
                        rows={3}
                        value={rescheduleNote}
                        onChange={(e) => setRescheduleNote(e.target.value)}
                        placeholder="e.g., Morning flight preferred"
                        className="w-full border border-slate-200 rounded-xl px-3.5 py-2 text-xs focus:outline-none focus:border-[#2563eb]"
                      />
                    </div>

                    <div className="flex justify-end gap-2.5">
                      <button
                        type="button"
                        onClick={() => setShowCancelModal(false)}
                        className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50 cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        disabled={submittingReschedule || !rescheduleDate}
                        onClick={handleConfirmReschedule}
                        className="px-5 py-2 rounded-xl bg-[#2563eb] hover:bg-[#1d4ed8] text-white text-xs font-bold disabled:opacity-50 cursor-pointer"
                      >
                        {submittingReschedule ? 'Submitting...' : 'Submit Reschedule Request'}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </>
      )}
    </div>
    </>
  );
}
