import React, { useState, useEffect, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { selectCurrentUser, selectIsAuthenticated, updateProfileData } from '../../store/authSlice';
import { Calendar, User, Search, MapPin, CheckCircle, ChevronDown, Check, Briefcase, Plus, ArrowRight, Plane, Coffee, Shield, Armchair, ArrowLeft, Clock, X, Tag } from 'lucide-react';
import Dropdown from '../../components/ui/Dropdown';
import DOBCalendar from '../../components/ui/DOBCalendar';
import api from '../../services/api';
import { settingsApi } from '../../api/settingsApi';
import toast from 'react-hot-toast';
import { INDIAN_AIRPORTS, getCityName } from '../../utils/airportCities';

export default function FlightBookingPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const isAuthenticated = useSelector(selectIsAuthenticated);
  const user = useSelector(selectCurrentUser);
  const isAgentDiscount = user?.roles?.includes('B2B_AGENT');

  const { selectedOutbound: rawSelectedOutbound, selectedReturn, selectedLegs = [], tripType, adults: initialAdults = 1, children: initialChildren = 0, infants: initialInfants = 0 } = location.state || {};
  const [verifiedOutbound, setVerifiedOutbound] = useState<any>(rawSelectedOutbound);
  const selectedOutbound = verifiedOutbound || rawSelectedOutbound;

  useEffect(() => {
    if (!rawSelectedOutbound) return;
    let active = true;
    api.post('/api/searches/flights/check', { flight: rawSelectedOutbound })
      .then((res) => {
        if (!active || !res.data) return;
        setVerifiedOutbound((prev: any) => ({
          ...(prev || rawSelectedOutbound),
          ...(res.data.flight || {}),
          ...(res.data.price ? { price: res.data.price } : {}),
          ...(res.data.adultPrice ? { adultPrice: res.data.adultPrice } : {}),
          ...(res.data.resultSessionId ? { resultSessionId: res.data.resultSessionId } : {}),
          ...(res.data.searchSessionId ? { searchSessionId: res.data.searchSessionId } : {}),
        }));
      })
      .catch(() => {});
    return () => { active = false; };
  }, [rawSelectedOutbound?._id]);

  const b2cDraftKey = `b2c_checkout_draft_${selectedOutbound?._id || 'new'}`;
  const savedB2cDraft = (() => {
    try {
      const raw = localStorage.getItem(b2cDraftKey);
      return raw ? JSON.parse(raw) : null;
    } catch { return null; }
  })();

  const [bookingStep, setBookingStep] = useState(() => savedB2cDraft?.bookingStep || 1); 
  const [maxStepReached, setMaxStepReached] = useState(() => savedB2cDraft?.bookingStep || 1); 
  const [contactEmail, setContactEmail] = useState<string>(() => savedB2cDraft?.contactEmail ?? (user?.email || ''));
  const [contactPhone, setContactPhone] = useState<string>(() => savedB2cDraft?.contactPhone ?? (user?.phone || ''));

  useEffect(() => {
    if (user) {
      if (!contactEmail && user.email) setContactEmail(user.email);
      if (!contactPhone && user.phone) setContactPhone(user.phone);
    }
  }, [user]);
  
  const [showQuickTopup, setShowQuickTopup] = useState(false);
  const [topupAmount, setTopupAmount] = useState('');
  const [isToppingUp, setIsToppingUp] = useState(false);
  const [showFareRulesModal, setShowFareRulesModal] = useState(false);

  // Refundable & Fare Rules detection from API
  const isNonRefundable = Boolean(
    selectedOutbound?.isSeriesFare ||
    selectedOutbound?.refundable === false ||
    selectedOutbound?.refundable === 'Non Refundable' ||
    selectedOutbound?.refundable === 'NON_REFUNDABLE' ||
    selectedOutbound?.refundable === 'No' ||
    (typeof selectedOutbound?.refundable === 'string' && selectedOutbound?.refundable.toLowerCase().includes('non'))
  );

  const isRefundable = Boolean(
    selectedOutbound?.refundable === true ||
    selectedOutbound?.refundable === 'Refundable' ||
    selectedOutbound?.refundable === 'REFUNDABLE' ||
    selectedOutbound?.refundable === 'Yes' ||
    (typeof selectedOutbound?.refundable === 'string' && selectedOutbound?.refundable.toLowerCase() === 'refundable')
  );

  const hasFareRules = Boolean(
    (selectedOutbound?.fareRules && selectedOutbound.fareRules.length > 0) ||
    selectedOutbound?.refundable !== undefined ||
    selectedOutbound?.isSeriesFare ||
    selectedOutbound?.isGapiFare
  );

  const storageKey = `bookingTimer_${selectedOutbound?._id || 'new'}_${location.key || 'default'}`;
  const [timeLeft, setTimeLeft] = useState(() => {
    const saved = sessionStorage.getItem(storageKey);
    if (saved) {
      const expiresAt = parseInt(saved, 10);
      const remaining = Math.floor((expiresAt - Date.now()) / 1000);
      return remaining > 0 ? remaining : 0;
    }
    return 10 * 60; // Temporary default
  });

  useEffect(() => {
    const initializeTimer = async () => {
      if (sessionStorage.getItem(storageKey)) return;
      
      let timerMinutes = 10;
      try {
        const res = await settingsApi.getGeneralSettings();
        if (res.success && res.data) {
          timerMinutes = res.data.bookingSessionTimerMinutes || 10;
        }
      } catch (err) {
        console.error('Failed to load session timer settings:', err);
      }
      
      if (!sessionStorage.getItem(storageKey)) {
        sessionStorage.setItem(storageKey, (Date.now() + timerMinutes * 60 * 1000).toString());
        setTimeLeft(timerMinutes * 60);
      }
    };
    
    initializeTimer();

    return () => {
      sessionStorage.removeItem(storageKey);
    };
  }, [storageKey]);
  const [holdError, setHoldError] = useState('');
  
  const initialPassengers: any[] = [];
  for (let i = 0; i < initialAdults; i++) initialPassengers.push({ title: '', firstName: '', lastName: '', type: 'Adult', nationality: 'IN' });
  for (let i = 0; i < initialChildren; i++) initialPassengers.push({ title: '', firstName: '', lastName: '', type: 'Child', nationality: 'IN' });
  for (let i = 0; i < initialInfants; i++) initialPassengers.push({ title: '', firstName: '', lastName: '', type: 'Infant', nationality: 'IN' });
  const [passengers, setPassengers] = useState<any[]>(() => {
    if (savedB2cDraft?.passengers && Array.isArray(savedB2cDraft.passengers) && savedB2cDraft.passengers.length > 0) {
      return savedB2cDraft.passengers;
    }
    return initialPassengers;
  });

  useEffect(() => {
    try {
      localStorage.setItem(b2cDraftKey, JSON.stringify({ passengers, contactEmail, contactPhone, bookingStep }));
    } catch {}
  }, [b2cDraftKey, passengers, contactEmail, contactPhone, bookingStep]);

  // List of major Indian airport codes to determine domestic vs international
  const isInternational = selectedOutbound && (!INDIAN_AIRPORTS.has((selectedOutbound.departureAirportCode || '').toUpperCase()) || !INDIAN_AIRPORTS.has((selectedOutbound.arrivalAirportCode || '').toUpperCase()));

  const requireDob = true; // Required for all domestic & international passengers
  const requirePassport = selectedOutbound?.inputRequirements?.passport?.required || isInternational;
  const [showErrors, setShowErrors] = useState(false);

  const adultsCount = passengers.filter(p => p.type === 'Adult').length;
  const childrenCount = passengers.filter(p => p.type === 'Child').length;
  const infantsCount = passengers.filter(p => p.type === 'Infant').length;
  const infantsWithSeatCount = passengers.filter(p => p.type === 'Infant' && p.requiresSeat).length;
  const infantsWithoutSeatCount = passengers.filter(p => p.type === 'Infant' && !p.requiresSeat).length;
  const totalSeatFareCount = adultsCount + childrenCount + infantsWithSeatCount;

  const [selectedSeats, setSelectedSeats] = useState<string[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isIssuingTicket, setIsIssuingTicket] = useState(false);
  const [issuingStage, setIssuingStage] = useState<'verifying' | 'securing' | 'finalizing'>('verifying');
  const [paymentMethod, setPaymentMethod] = useState<'CASHFREE' | 'RAZORPAY' | 'WALLET'>('CASHFREE');
  const [showWalletConfirm, setShowWalletConfirm] = useState(false);
  const isSubmittingRef = useRef(false);
  const checkoutStorageKey = `tc_checkout_key_${selectedOutbound?._id || 'flight'}`;
  const idempotencyKeyRef = useRef<string>(
    sessionStorage.getItem(checkoutStorageKey) ||
    (() => {
      const generated = `TC-FL-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`.toUpperCase();
      sessionStorage.setItem(checkoutStorageKey, generated);
      return generated;
    })()
  );

  // Fare summary states
  const [showBaseFare, setShowBaseFare] = useState(false);
  const [showTaxes, setShowTaxes] = useState(false);
  
  // Promo states
  const [promoCode, setPromoCode] = useState('');
  const [appliedPromo, setAppliedPromo] = useState<any>(null);
  const [promoError, setPromoError] = useState('');
  const [isApplyingPromo, setIsApplyingPromo] = useState(false);
  const [availablePromos, setAvailablePromos] = useState<any[]>([]);

  // Calculate Unified Cart Totals
  const calculateBaseFare = (flight: any) => {
    if (!flight) return 0;
    if (flight.adultPrice !== undefined) {
      return (flight.adultPrice * adultsCount) + 
             (flight.childPrice ? flight.childPrice * childrenCount : 0) + 
             (flight.infantPrice ? flight.infantPrice * infantsCount : 0);
    }
    return flight.price;
  };
  
  const cartBaseAmount = (tripType === 'Multi City' && Array.isArray(selectedLegs) && selectedLegs.length > 0)
    ? selectedLegs.reduce((sum: number, leg: any) => sum + calculateBaseFare(leg), 0)
    : calculateBaseFare(selectedOutbound) + (tripType === 'Round Trip' ? calculateBaseFare(selectedReturn) : 0);
  const cartTotalAmount = appliedPromo ? Math.max(0, cartBaseAmount - (appliedPromo.discountAmount || 0)) : cartBaseAmount;

  useEffect(() => {
    const fetchPromos = async () => {
      try {
        const pnr = selectedOutbound?.pnr || selectedOutbound?.airlinePnr;
        const pnrParam = pnr ? `&pnr=${pnr}` : '';
        const supplierParam = selectedOutbound?.supplierId ? `&supplierId=${selectedOutbound.supplierId}` : '';
        const res = await api.get(`/api/promos/available?module=FLIGHT${pnrParam}${supplierParam}`);
        setAvailablePromos(res.data);
      } catch (err) {
        console.error('Failed to fetch available promos');
      }
    };
    if (selectedOutbound) {
      fetchPromos();
    }
  }, [selectedOutbound]);

  // ── Seat Inventory ──────────────────────────────────────────────────────────
  const [seatData, setSeatData] = useState<{
    totalSeats: number;
    availableSeats: number;
    bookedSeats: string[];
    isLoading: boolean;
  }>({ totalSeats: 30, availableSeats: 30, bookedSeats: [], isLoading: false });

  useEffect(() => {
    if (bookingStep !== 3) return;
    const fetchSeats = async () => {
      setSeatData(prev => ({ ...prev, isLoading: true }));
      try {
        if (selectedOutbound?.isSeriesFare) {
          // Series Fare: get real inventory using sfId (e.g. "SF5123")
          const sfId = selectedOutbound.seriesFareId || selectedOutbound._id || '';
          const res = await api.get(`/api/series-fares/${sfId}/seats`);
          setSeatData({
            totalSeats: res.data.totalSeats || 30,
            availableSeats: res.data.availableSeats,
            bookedSeats: res.data.bookedSeats || [],
            isLoading: false,
          });
        } else {
          // API flight (Nexus etc.) — no real seat map, show generic
          setSeatData({ totalSeats: 30, availableSeats: 30, bookedSeats: [], isLoading: false });
        }
      } catch (e) {
        setSeatData(prev => ({ ...prev, isLoading: false }));
      }
    };
    fetchSeats();
  }, [bookingStep, selectedOutbound]);

  useEffect(() => {
    let timer: any;
    
    const initHold = async () => {
      if (selectedOutbound?.isSeriesFare && isAuthenticated) {
        try {
          // The _id comes from search as "SF_123456789...", we need the Mongo ObjectId part
          const sfId = (selectedOutbound._id || '').replace('SF_', '');
          const count = adultsCount + childrenCount + infantsWithSeatCount;
          const paxCount = count > 0 ? count : (initialAdults + initialChildren);
          const res = await api.post(`/api/series-fare/${sfId}/hold`, { paxCount });
          if (res.data.hold && res.data.hold.expiresAt) {
             const expiresAt = new Date(res.data.hold.expiresAt).getTime();
             sessionStorage.setItem(storageKey, expiresAt.toString());
             const now = new Date().getTime();
             const diffSeconds = Math.floor((expiresAt - now) / 1000);
             setTimeLeft(diffSeconds > 0 ? diffSeconds : 0);
          }
        } catch (error: any) {
          console.error("Hold failed", error);
          setHoldError(error.response?.data?.message || 'Failed to hold seats. They might be sold out.');
          setTimeLeft(0);
        }
      }
    };
    
    initHold();

    timer = setInterval(() => {
      setTimeLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [selectedOutbound, adultsCount, childrenCount, initialAdults, initialChildren]);

  useEffect(() => {
    if (timeLeft === 0) {
      toast.error('Booking session expired. Please search again.', { duration: 5000 });
      navigate('/');
    }
  }, [timeLeft, navigate]);

  const applyPromoCode = async () => {
    if (!promoCode) return;
    setIsApplyingPromo(true);
    setPromoError('');
    try {
      const response = await api.post('/api/promos/validate', { 
        code: promoCode, 
        module: 'FLIGHT',
        flightDetails: { pnr: selectedOutbound?.pnr || selectedOutbound?.airlinePnr }
      });
      setAppliedPromo(response.data.promo);
      toast.success('Promo Code Applied!');
    } catch (error: any) {
      setPromoError(error.response?.data?.message || 'Invalid Promo Code');
      setAppliedPromo(null);
    } finally {
      setIsApplyingPromo(false);
    }
  };

  const removePromoCode = () => {
    setPromoCode('');
    setAppliedPromo(null);
    setPromoError('');
  };
  
  useEffect(() => {
    if (!selectedOutbound) {
      toast.error('No flight selected!');
      navigate('/flights/search');
    }
  }, [selectedOutbound, navigate]);

  useEffect(() => {
    if (isAuthenticated && user) {
      setContactEmail(user.email || '');
      setContactPhone('9876543210');
    }
  }, [isAuthenticated, user]);

  const loadRazorpayScript = () => {
    return new Promise((resolve) => {
      if (document.getElementById('razorpay-script')) {
        resolve(true);
        return;
      }
      const script = document.createElement('script');
      script.id = 'razorpay-script';
      script.src = 'https://checkout.razorpay.com/v1/checkout.js';
      script.onload = () => resolve(true);
      script.onerror = () => resolve(false);
      document.body.appendChild(script);
    });
  };

  const handleQuickTopup = async () => {
    const amountToRecharge = Number(topupAmount);
    if (!amountToRecharge || amountToRecharge <= 0) {
      toast.error('Please enter a valid amount');
      return;
    }

    setIsToppingUp(true);
    try {
      const { data: orderData } = await api.post('/api/wallet/create-order', {
        amount: amountToRecharge,
        paymentMethod: 'UPI'
      });

      const res = await loadRazorpayScript();
      if (!res) {
        toast.error('Razorpay failed to load');
        setIsToppingUp(false);
        return;
      }

      const rzpKey = orderData?.keyId || import.meta.env.VITE_RAZORPAY_KEY_ID || '';
      if (!rzpKey) {
        toast.error('Payment gateway configuration is missing. Please contact support.');
        setIsToppingUp(false);
        return;
      }

      const options = {
        key: rzpKey,
        amount: orderData.amount * 100,
        currency: orderData.currency,
        name: 'TrippeChalo India Wallet',
        description: 'Instant Wallet Top-up',
        order_id: orderData.orderId,
        handler: async function (response: any) {
          try {
            toast.loading('Verifying payment...', { id: 'topup-verify' });
            const verifyRes = await api.post('/api/wallet/verify-payment', {
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
              baseAmount: orderData.baseAmount,
              surcharge: orderData.surcharge,
              paymentMethod: 'UPI'
            });
            
            const profileRes = await api.get('/api/users/profile');
            const updatedBalance = profileRes.data?.walletBalance ?? verifyRes.data?.balance;
            dispatch(updateProfileData({ walletBalance: updatedBalance }));
            toast.success('Wallet recharged successfully!', { id: 'topup-verify' });
            setShowQuickTopup(false);
            setIsToppingUp(false);
          } catch (err: any) {
            console.error('Quick topup verification error:', err);
            toast.error(err.response?.data?.message || err.message || 'Payment verification failed', { id: 'topup-verify' });
            setIsToppingUp(false);
          }
        },
        modal: {
          ondismiss: function () {
            setIsToppingUp(false);
          }
        }
      };

      const rzp = new (window as any).Razorpay(options);
      rzp.on('payment.failed', function (response: any) {
        toast.error('Payment failed: ' + response.error.description);
        setIsToppingUp(false);
      });
      rzp.open();
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to initiate top-up');
      setIsToppingUp(false);
    }
  };

  const validateAndContinueToPayment = () => {
    setShowErrors(true);
    const isValid = passengers.every((p: any) => {
      const hasName = p.title !== '' && p.firstName && p.lastName;
      const dobValid = (p.type === 'Child' || p.type === 'Infant' || requireDob) ? !!p.dob : true;
      const passportValid = requirePassport ? (!!p.passportNumber && !!p.passportExpiry) : true;
      
      let ageValid = true;
      if (p.dob && selectedOutbound?.departureTime) {
        const flightDate = new Date(selectedOutbound.departureTime);
        const dobDate = new Date(p.dob);
        let age = flightDate.getFullYear() - dobDate.getFullYear();
        const m = flightDate.getMonth() - dobDate.getMonth();
        if (m < 0 || (m === 0 && flightDate.getDate() < dobDate.getDate())) {
          age--;
        }
        const paxType = (p.type || '').toUpperCase();
        if (paxType === 'ADULT' && age < 12) ageValid = false;
        if (paxType === 'CHILD' && (age < 2 || age >= 12)) ageValid = false;
        if (paxType === 'INFANT' && age >= 2) ageValid = false;
      }

      return hasName && dobValid && passportValid && ageValid;
    });

    if (!isValid) {
      toast.error('Please fill in all required passenger details.');
      return;
    }

    if (!contactPhone || !contactEmail) {
      toast.error('Please provide contact details (Phone & Email).');
      return;
    }

    setBookingStep(3);
    if (maxStepReached < 3) setMaxStepReached(3);
  };

  const handlePassengerChange = (index: number, field: string, value: any) => {
    const newPaxList = [...passengers];
    newPaxList[index] = { ...newPaxList[index], [field]: value };
    setPassengers(newPaxList);
  };

  const handlePaymentSubmit = () => {
    if (isSubmittingRef.current || isProcessing) {
      return;
    }
    if (timeLeft <= 0) {
      toast.error('Session expired. Please search again.');
      return;
    }
    if (holdError) {
      toast.error(holdError);
      return;
    }
    if (paymentMethod === 'WALLET') {
      setShowWalletConfirm(true);
    } else {
      processPayment();
    }
  };

  const processPayment = async () => {
    // 1. Synchronous Frontend Click Lock (guarantees 0ms window duplicate requests)
    if (isSubmittingRef.current) return;
    isSubmittingRef.current = true;

    try {
      setIsProcessing(true);
      setShowWalletConfirm(false);

      if (paymentMethod === 'RAZORPAY') {
        const res = await loadRazorpayScript();
        
        if (!res) {
          toast.error('Razorpay SDK failed to load. Are you online?');
          setIsProcessing(false);
          isSubmittingRef.current = false;
          return;
        }
      }
      // Dynamic Availability Check (Backend handles supplier routing)
      try {
        const checkRes = await api.post('/api/searches/flights/check', {
          flight: selectedOutbound
        });
        if (checkRes.data?.resultSessionId) {
          selectedOutbound.resultSessionId = checkRes.data.resultSessionId;
        }
        if (checkRes.data?.searchSessionId) {
          selectedOutbound.searchSessionId = checkRes.data.searchSessionId;
        }
      } catch (err: any) {
        toast.error(err.response?.data?.message || 'Flight is no longer available. Please search again.');
        setIsProcessing(false);
        isSubmittingRef.current = false;
        return;
      }

      const generatedPnr = Math.random().toString(36).substring(2, 8).toUpperCase();
      
      const { data } = await api.post('/api/bookings/flight', {
        idempotencyKey: idempotencyKeyRef.current,
        bookingMode: user?.roles?.includes('B2B_AGENT') ? 'B2B' : 'PERSONAL',
        paymentMethod: paymentMethod,
        totalAmount: cartTotalAmount,
        promoCode: appliedPromo?.code || null,
        date: selectedOutbound.departureTime,
        details: {
          airline: selectedOutbound.airline,
          flightNo: selectedOutbound.flightNumber,
          from: selectedOutbound.departureAirportCode,
          to: selectedOutbound.arrivalAirportCode,
          departureTime: selectedOutbound.departureTime,
          date: selectedOutbound.departureTime,
          arrivalTime: selectedOutbound.arrivalTime,
          duration: selectedOutbound.durationMinutes,
          stops: selectedOutbound.stops,
          isSeriesFare: selectedOutbound.isSeriesFare || false,
          isGapiFare: Boolean(selectedOutbound.isGapiFare || selectedOutbound._id?.startsWith('GAPI_')),
          resultSessionId: selectedOutbound.resultSessionId,
          searchSessionId: selectedOutbound.searchSessionId,
          isMultiCity: tripType === 'Multi City',
          legs: (tripType === 'Multi City' && Array.isArray(selectedLegs) && selectedLegs.length > 0) ? selectedLegs : undefined,
          segments: (tripType === 'Multi City' && Array.isArray(selectedLegs) && selectedLegs.length > 0)
            ? selectedLegs.flatMap((leg: any) => leg.segments || [{
                airline: leg.airline,
                flightNo: leg.flightNumber,
                origin: leg.departureAirportCode,
                destination: leg.arrivalAirportCode,
                departureTime: leg.departureTime,
                arrivalTime: leg.arrivalTime,
                departureTerminal: leg.departureTerminal,
                arrivalTerminal: leg.arrivalTerminal
              }])
            : (selectedOutbound.allSegments || (
                tripType === 'Round Trip' && selectedReturn?.segments
                  ? [...(selectedOutbound.segments || []), ...(selectedReturn.segments || [])]
                  : selectedOutbound.segments
              )),
          passengers: passengers.map((p: any) => ({
            name: `${p.firstName} ${p.lastName}`,
            type: p.type,
            title: p.title,
            gender: p.title === 'Mr' || p.title === 'Mstr' ? 'Male' : 'Female',
            dob: p.dob,
            passportNum: p.passportNumber,
            passportExpiry: p.passportExpiry,
            nationality: p.nationality
          })),
          contactDetails: { email: contactEmail, phone: contactPhone, countryCode: '91' },
          seats: selectedSeats,
          pnr: generatedPnr,
          nexus_query: selectedOutbound.nexus_query,
          flight_keys: [selectedOutbound._id],
          currency: 'INR',
          total_price: selectedOutbound.nexus_total_price || selectedOutbound.price
        }
      });

      if (paymentMethod === 'WALLET') {
        setIsIssuingTicket(true);
        setIssuingStage('securing');
        if (data.apiFailed) {
          toast.error(data.message || 'Booking failed. Refund has been initiated.');
          setIsProcessing(false);
          setIsIssuingTicket(false);
          isSubmittingRef.current = false;
          return;
        }
        setIssuingStage('finalizing');
        toast.success('Payment successful! Booking confirmed using Wallet.');
        sessionStorage.removeItem(storageKey);
        sessionStorage.removeItem(checkoutStorageKey);
        setTimeout(() => {
          navigate(`/dashboard/ticket/${data.booking._id}`);
          setIsProcessing(false);
          setIsIssuingTicket(false);
          isSubmittingRef.current = false;
        }, 1000);
        return;
      }

      if (paymentMethod === 'CASHFREE') {
        const bookingId = data?.booking?._id;
        if (!bookingId) {
          toast.error('Booking creation failed. Please try again.');
          setIsProcessing(false);
          isSubmittingRef.current = false;
          return;
        }
        const { data: cfData } = await api.post('/api/payments/cashfree/booking/create-order', {
          bookingId,
        });
        const cashfreeFn = (window as any).Cashfree;
        if (!cashfreeFn || !cfData?.paymentSessionId) {
          toast.error('Cashfree SDK not loaded or session missing.');
          setIsProcessing(false);
          isSubmittingRef.current = false;
          return;
        }
        const cashfree = cashfreeFn({
          mode: cfData.env === 'PRODUCTION' ? 'production' : 'sandbox',
        });
        setIsProcessing(false);
        const result = await cashfree.checkout({
          paymentSessionId: cfData.paymentSessionId,
          redirectTarget: '_modal',
        });
        if (result?.error) {
          toast.error(result.error.message || 'Cashfree payment cancelled/failed');
          isSubmittingRef.current = false;
          return;
        }
        if (result?.paymentDetails || !result?.error) {
          setIsProcessing(true);
          toast.loading('Verifying Cashfree payment...', { id: 'cf-booking-verify' });
          await api.post('/api/payments/cashfree/booking/verify', {
            orderId: cfData.orderId,
          });
          toast.success('Payment successful! Booking confirmed via Cashfree.', { id: 'cf-booking-verify' });
          sessionStorage.removeItem(storageKey);
          sessionStorage.removeItem(checkoutStorageKey);
          navigate(`/dashboard/ticket/${bookingId}`);
        }
        setIsProcessing(false);
        isSubmittingRef.current = false;
        return;
      }

      const rzpKey = data.keyId || import.meta.env.VITE_RAZORPAY_KEY_ID || '';
      if (!rzpKey) {
        toast.error('Payment gateway configuration is missing. Please contact support.');
        setIsProcessing(false);
        setTimeout(() => {
          isSubmittingRef.current = false;
        }, 1000);
        return;
      }

      const options = {
        key: rzpKey,
        amount: data.amount,
        currency: data.currency,
        name: 'TrippeChalo India',
        description: 'Flight Booking Transaction',
        order_id: data.orderId,
        handler: async function (response: any) {
          try {
            setIsIssuingTicket(true);
            setIssuingStage('verifying');

            setTimeout(() => {
              setIssuingStage('securing');
            }, 1200);

            const verifyRes = await api.post('/api/bookings/payment/verify', {
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_order_id: response.razorpay_order_id,
              razorpay_signature: response.razorpay_signature
            });
            
            if (verifyRes.data.isDuplicateRefunded) {
              toast.error(verifyRes.data.message || 'Duplicate payment detected and automatically refunded.', { duration: 8000 });
              sessionStorage.removeItem(storageKey);
        sessionStorage.removeItem(checkoutStorageKey);
              navigate(`/dashboard/ticket/${verifyRes.data.booking._id || data.booking._id}`);
              setIsProcessing(false);
              setIsIssuingTicket(false);
              isSubmittingRef.current = false;
              return;
            }

            if (verifyRes.data.isPendingReconciliation) {
              toast.success('Payment received! Ticket issuance is in progress with the airline.', { duration: 6000 });
              sessionStorage.removeItem(storageKey);
        sessionStorage.removeItem(checkoutStorageKey);
              navigate(`/dashboard/ticket/${data.booking._id}`);
              setIsProcessing(false);
              setIsIssuingTicket(false);
              isSubmittingRef.current = false;
              return;
            }

            if (verifyRes.data.apiFailed) {
              toast.error(verifyRes.data.message || 'Payment successful but flight booking API failed. Full refund initiated.');
              setIsProcessing(false);
              setIsIssuingTicket(false);
              isSubmittingRef.current = false;
              return;
            }

            setIssuingStage('finalizing');
            toast.success('Payment successful! Flight ticket issued.');
            sessionStorage.removeItem(storageKey);
        sessionStorage.removeItem(checkoutStorageKey);
            
            setTimeout(() => {
              navigate(`/dashboard/ticket/${data.booking._id}`);
              setIsProcessing(false);
              setIsIssuingTicket(false);
              isSubmittingRef.current = false;
            }, 1200);
          } catch (error) {
            console.warn('Network timeout during payment verification callback:', error);
            toast.error('Network response interrupted. Your payment was processed and your booking is being automatically verified in the background. Redirecting to your ticket...', { duration: 8000 });
            sessionStorage.removeItem(storageKey);
        sessionStorage.removeItem(checkoutStorageKey);
            setTimeout(() => {
              navigate(`/dashboard/ticket/${data.booking._id}`);
              setIsProcessing(false);
              setIsIssuingTicket(false);
              isSubmittingRef.current = false;
            }, 2500);
          }
        },
        modal: {
          ondismiss: function () {
            isSubmittingRef.current = false;
            setIsProcessing(false);
            setIsIssuingTicket(false);
          }
        },
        prefill: {
          name: passengers[0]?.name || (passengers[0]?.firstName ? `${passengers[0].firstName} ${passengers[0].lastName || ''}` : 'Traveller'),
          email: contactEmail || 'user@example.com',
          contact: contactPhone || '9999999999'
        },
        theme: {
          color: '#2563eb'
        }
      };

      const paymentObject = new (window as any).Razorpay(options);
      paymentObject.open();

    } catch (error: any) {
      isSubmittingRef.current = false;
      console.error(error);
      toast.error(error.response?.data?.message || 'Could not initiate payment. Please try again.');
    } finally {
      setIsProcessing(false);
    }
  };

  if (!selectedOutbound) return null;

  return (
    <div className="min-h-screen bg-[#f4f7fb] pb-24">
      
      {/* Global Processing Overlay */}
      {isProcessing && (
        <div className="fixed inset-0 bg-black/60 z-[200] flex flex-col items-center justify-center backdrop-blur-sm">
          <div className="bg-white p-8 rounded-2xl shadow-2xl flex flex-col items-center w-80 text-center">
            <div className="relative w-16 h-16 mb-6">
              <div className="absolute inset-0 border-4 border-blue-100 rounded-full"></div>
              <div className="absolute inset-0 border-4 border-blue-600 rounded-full border-t-transparent animate-spin"></div>
              <Plane className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 text-blue-600 w-6 h-6 animate-pulse" />
            </div>
            <h2 className="text-xl font-black text-gray-900 mb-2">Confirming Booking</h2>
            <p className="text-sm text-gray-500">Please do not refresh or close this page.</p>
          </div>
        </div>
      )}

      {/* Top Midnight-Navy Navbar */}
      <header className="bg-[#08142c] text-white border-b border-white/10 sticky top-0 z-50">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => navigate(-1)}
              className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/15 border border-white/10 flex items-center justify-center text-white transition shrink-0 cursor-pointer"
              title="Go Back"
            >
              <ArrowLeft size={18} />
            </button>

            <div onClick={() => navigate('/')} className="flex items-center gap-2 cursor-pointer shrink-0">
              <img
                src="/trippechalo-logo-icon.png"
                alt="TrippeChalo"
                className="w-8 h-8 object-contain shrink-0"
              />
              <span className="text-lg sm:text-xl font-extrabold tracking-tight leading-none">
                <span className="text-white">Trippe</span>
                <span className="text-[#38BDF8]">Chalo</span>
                <span className="text-[#FB923C] text-xs font-bold ml-1">India</span>
              </span>
            </div>

            <div className="h-5 w-px bg-white/15 hidden sm:block mx-1"></div>
            <h1 className="text-base sm:text-lg font-bold tracking-tight text-white hidden sm:block truncate">
              Complete booking
            </h1>
          </div>

          <div className="flex items-center gap-3 sm:gap-4 shrink-0">
            {/* Stepper */}
            <div className="hidden md:flex items-center gap-2 text-xs">
              {[
                { step: 1, label: 'Trip Summary' },
                { step: 2, label: 'Traveller Details' },
                { step: 3, label: 'Payment' },
              ].map((item, i) => {
                const isActive = bookingStep === item.step;
                const isUnlocked = maxStepReached >= item.step;
                return (
                  <React.Fragment key={item.step}>
                    {i > 0 && <div className="w-6 h-px bg-white/20" />}
                    <button
                      type="button"
                      disabled={!isUnlocked}
                      onClick={() => { if (isUnlocked) setBookingStep(item.step); }}
                      className={`px-3.5 py-1.5 rounded-full font-semibold transition ${
                        isActive
                          ? 'bg-[#2563eb] text-white shadow-sm'
                          : isUnlocked
                            ? 'text-slate-200 hover:bg-white/10 cursor-pointer'
                            : 'text-slate-500 cursor-not-allowed'
                      }`}
                    >
                      {item.label}
                    </button>
                  </React.Fragment>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => {
                if (!user) {
                  navigate('/login');
                } else if (user.roles?.includes('SUPER_ADMIN') || user.roles?.includes('SUB_ADMIN')) {
                  navigate('/admin/profile');
                } else if (user.roles?.includes('B2B_AGENT') || user.roles?.includes('SELLER')) {
                  navigate('/b2b/profile');
                } else {
                  navigate('/dashboard/profile');
                }
              }}
              className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 flex items-center justify-center text-white transition cursor-pointer"
              title="My Profile"
            >
              <User size={16} />
            </button>
          </div>
        </div>
      </header>

      {/* Midnight-Navy Curved Hero Banner with Session Timer */}
      <div className="bg-gradient-to-b from-[#08142c] via-[#0b1c42] to-[#0e2454] pt-5 pb-20 relative overflow-hidden">
        <svg
          className="pointer-events-none absolute inset-0 w-full h-full opacity-[0.08]"
          viewBox="0 0 1200 220"
          fill="none"
          preserveAspectRatio="none"
        >
          <path d="M-80 200 C 260 20, 940 20, 1280 200" stroke="#93C5FD" strokeWidth="1.2" strokeDasharray="5 5" />
          <circle cx="600" cy="110" r="240" stroke="#60A5FA" strokeWidth="0.8" />
        </svg>

        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 relative z-10 flex justify-center">
          <div
            className={`inline-flex items-center gap-2 px-4 py-1.5 rounded-full border text-xs font-medium backdrop-blur-md transition-colors ${
              timeLeft <= 60
                ? 'bg-rose-950/90 border-rose-500/50 text-rose-100 animate-pulse'
                : 'bg-[#172038]/85 border-amber-400/35 text-slate-200'
            }`}
          >
            <Clock size={14} className={timeLeft <= 60 ? 'text-rose-400 shrink-0' : 'text-amber-400 shrink-0'} />
            {timeLeft <= 0 ? (
              <span>Your Session has Expired. Please restart your search.</span>
            ) : (
              <span>
                Your Session will Expire in{' '}
                <span className="font-mono font-bold bg-amber-500/20 text-amber-300 px-2 py-0.5 rounded mx-0.5 tabular-nums">
                  {Math.floor(timeLeft / 60).toString().padStart(2, '0')}:{Math.floor(timeLeft % 60).toString().padStart(2, '0')}
                </span>{' '}
                . Please complete your booking.
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Main 2-Column Layout */}
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 -mt-12 relative z-10 grid grid-cols-1 lg:grid-cols-[1fr_340px] xl:grid-cols-[1fr_360px] gap-6 items-start">
        
        {/* Left Column (Main Content) */}
        <div className="space-y-4 min-w-0">
          
          {/* STEP 1: REVIEW ITINERARY */}
          {bookingStep === 1 ? (
            <div className="bg-white rounded-2xl border border-slate-200 shadow-[0_8px_30px_rgba(15,23,42,0.06)] overflow-visible">
              <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between gap-3">
                <h2 className="text-lg sm:text-xl font-extrabold text-[#08142c] tracking-tight">
                  {selectedOutbound.departureAirportCode || selectedOutbound.departureCity} → {selectedOutbound.arrivalAirportCode || selectedOutbound.arrivalCity}
                </h2>
                {isNonRefundable ? (
                  <span className="bg-rose-50 text-rose-600 border border-rose-200/70 text-[10px] font-bold px-2.5 py-1 rounded-full uppercase tracking-wide shrink-0">
                    NON-REFUNDABLE
                  </span>
                ) : isRefundable ? (
                  <span className="bg-emerald-50 text-emerald-700 border border-emerald-200/70 text-[10px] font-bold px-2.5 py-1 rounded-full uppercase tracking-wide shrink-0">
                    REFUNDABLE
                  </span>
                ) : null}
              </div>

              <div className="p-5">
                <div className="flex flex-wrap justify-between items-center gap-2 mb-4">
                  <div className="flex items-center gap-2 text-xs">
                    <span className="text-slate-800 font-bold">
                      {new Date(selectedOutbound.departureTime).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'short' })}
                    </span>
                  </div>
                  {hasFareRules && (
                    <button
                      type="button"
                      onClick={() => setShowFareRulesModal(true)}
                      className="text-[#2563eb] hover:text-[#1d4ed8] text-xs font-semibold hover:underline cursor-pointer"
                    >
                      View Fare Rules
                    </button>
                  )}
                </div>

                <div className="flex justify-between items-center mb-4">
                  <div className="flex items-center gap-2.5 min-w-0">
                    {selectedOutbound.airlineLogo && (
                      <img src={selectedOutbound.airlineLogo} alt={selectedOutbound.airline} className="w-6 h-6 object-contain shrink-0" />
                    )}
                    <span className="font-bold text-[#08142c] text-sm truncate">{selectedOutbound.airline}</span>
                    {selectedOutbound.flightNumber && (
                      <span className="bg-slate-100 text-slate-600 text-[11px] font-semibold px-2 py-0.5 rounded-md uppercase shrink-0">
                        {selectedOutbound.flightNumber}
                      </span>
                    )}
                  </div>
                  <span className="bg-slate-100 text-slate-600 text-[10px] font-bold uppercase px-2.5 py-1 rounded-md shrink-0">
                    {selectedOutbound.cabinClass || 'Economy'}
                  </span>
                </div>

                {selectedOutbound.segments && selectedOutbound.segments.length > 1 ? (
                  <div className="space-y-3 mb-4">
                    {selectedOutbound.segments.map((segment: any, idx: number) => (
                      <React.Fragment key={idx}>
                        {idx > 0 && (
                          <div className="flex justify-center">
                            <span className="bg-amber-50 text-amber-700 px-3 py-1 rounded-full text-[10px] font-bold border border-amber-200/70">
                              Change Plane at {selectedOutbound.segments![idx-1].destination} • Layover: {(() => {
                                const arr = new Date(selectedOutbound.segments![idx-1].arrivalTime).getTime();
                                const dep = new Date(segment.departureTime).getTime();
                                const mins = Math.floor((dep - arr) / 60000);
                                return `${Math.floor(mins / 60)}h ${mins % 60}m`;
                              })()}
                            </span>
                          </div>
                        )}
                        <div className="bg-slate-50/90 border border-slate-200/70 rounded-2xl p-4 sm:p-5">
                          <div className="flex items-center justify-between gap-2 sm:gap-4">
                            <div className="text-left shrink-0">
                              <p className="text-xl sm:text-2xl font-extrabold text-[#08142c] tabular-nums leading-none">
                                {new Date(segment.departureTime).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}
                              </p>
                              <p className="text-xs font-bold text-slate-800 uppercase mt-1.5">{segment.origin}</p>
                              <p className="text-[11px] text-slate-500">
                                {segment.origin} Airport, Terminal {segment.departureTerminal || '1'}
                              </p>
                            </div>

                            <div className="flex flex-col items-center min-w-[90px] max-w-[180px] flex-1 mx-2 sm:mx-4">
                              <span className="text-[11px] font-semibold text-slate-500 tabular-nums mb-1">
                                {segment.airline}-{segment.flightNo}
                              </span>
                              <div className="w-full relative flex items-center">
                                <span className="w-1.5 h-1.5 rounded-full bg-[#2563eb] shrink-0" />
                                <div className="flex-1 border-t border-dashed border-slate-300" />
                                <Plane className="w-3.5 h-3.5 text-[#2563eb] bg-slate-50 px-0.5 shrink-0" />
                                <div className="flex-1 border-t border-dashed border-slate-300" />
                                <span className="w-1.5 h-1.5 rounded-full bg-[#2563eb] shrink-0" />
                              </div>
                            </div>

                            <div className="text-right shrink-0">
                              <p className="text-xl sm:text-2xl font-extrabold text-[#08142c] tabular-nums leading-none">
                                {new Date(segment.arrivalTime).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}
                              </p>
                              <p className="text-xs font-bold text-slate-800 uppercase mt-1.5">{segment.destination}</p>
                              <p className="text-[11px] text-slate-500">
                                {segment.destination} Airport, Terminal {segment.arrivalTerminal || '1'}
                              </p>
                            </div>
                          </div>
                        </div>
                      </React.Fragment>
                    ))}
                  </div>
                ) : (
                  <div className="bg-slate-50/90 border border-slate-200/70 rounded-2xl p-4 sm:p-5 mb-2">
                    <div className="flex items-center justify-between gap-2 sm:gap-4">
                      <div className="text-left shrink-0">
                        <p className="text-xl sm:text-2xl font-extrabold text-[#08142c] tabular-nums leading-none">
                          {new Date(selectedOutbound.departureTime).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}
                        </p>
                        <p className="text-xs font-bold text-slate-800 uppercase mt-1.5">
                          {getCityName(selectedOutbound.departureAirportCode) || selectedOutbound.departureCity}
                        </p>
                        <p className="text-[11px] text-slate-500 mt-0.5">
                          {selectedOutbound.departureAirportCode} Airport, Terminal {selectedOutbound.departureTerminal || (selectedOutbound.departureAirportCode === 'DEL' ? 'T1D' : selectedOutbound.departureAirportCode === 'BOM' ? 'T2' : 'T1')}
                        </p>
                      </div>

                      <div className="flex flex-col items-center min-w-[90px] max-w-[190px] flex-1 mx-2 sm:mx-5">
                        <span className="text-[11px] font-semibold text-slate-500 tabular-nums mb-1.5">
                          {Math.floor(selectedOutbound.durationMinutes / 60)}h {selectedOutbound.durationMinutes % 60}m
                        </span>
                        <div className="w-full relative flex items-center">
                          <span className="w-1.5 h-1.5 rounded-full bg-[#2563eb] shrink-0" />
                          <div className="flex-1 border-t border-dashed border-slate-300" />
                          <Plane className="w-3.5 h-3.5 text-[#2563eb] bg-slate-50 px-0.5 shrink-0" />
                          <div className="flex-1 border-t border-dashed border-slate-300" />
                          <span className="w-1.5 h-1.5 rounded-full bg-[#2563eb] shrink-0" />
                        </div>
                        <span className="bg-emerald-50 text-emerald-700 text-[10px] font-bold px-2.5 py-0.5 rounded-full mt-1.5">
                          {Number(selectedOutbound.stops || 0) === 0 ? 'Non Stop' : `${selectedOutbound.stops} Stop${Number(selectedOutbound.stops) > 1 ? 's' : ''}`}
                        </span>
                      </div>

                      <div className="text-right shrink-0">
                        <p className="text-xl sm:text-2xl font-extrabold text-[#08142c] tabular-nums leading-none">
                          {new Date(selectedOutbound.arrivalTime).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}
                        </p>
                        <p className="text-xs font-bold text-slate-800 uppercase mt-1.5">
                          {getCityName(selectedOutbound.arrivalAirportCode) || selectedOutbound.arrivalCity}
                        </p>
                        <p className="text-[11px] text-slate-500 mt-0.5">
                          {selectedOutbound.arrivalAirportCode} Airport, Terminal {selectedOutbound.arrivalTerminal || (selectedOutbound.arrivalAirportCode === 'DEL' ? 'T1D' : selectedOutbound.arrivalAirportCode === 'BOM' ? 'T2' : 'T1')}
                        </p>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Boarding-Pass Perforated Divider */}
              <div className="relative flex items-center my-1">
                <span className="w-4 h-4 rounded-full bg-[#f4f7fb] -ml-[9px] shrink-0 border-r border-slate-200" />
                <div className="flex-1 border-t border-dashed border-slate-200" />
                <span className="w-4 h-4 rounded-full bg-[#f4f7fb] -mr-[9px] shrink-0 border-l border-slate-200" />
              </div>

              {/* Baggage & Amenities */}
              <div className="px-5 pt-3 pb-4 flex flex-wrap items-center justify-between gap-3 text-xs">
                <div className="flex flex-wrap items-center gap-2.5">
                  <div className="bg-slate-50 border border-slate-200/80 px-3 py-1.5 rounded-xl flex items-center gap-1.5 font-semibold text-slate-700">
                    <Briefcase size={14} className="text-rose-500" />
                    <span>Cabin Baggage:</span>
                    <span className="font-bold text-[#08142c]">
                      {(() => {
                        const b = (selectedOutbound as any).cabinBaggage;
                        if (!b) return '7 Kg';
                        const s = String(b).trim();
                        const n = parseInt(s, 10);
                        return !isNaN(n) && n > 0 ? `${n} Kg` : s.replace(/\s*kg\s*kg/i, ' Kg');
                      })()}
                    </span>
                  </div>
                  <div className="bg-slate-50 border border-slate-200/80 px-3 py-1.5 rounded-xl flex items-center gap-1.5 font-semibold text-slate-700">
                    <Briefcase size={14} className="text-[#2563eb]" />
                    <span>Check-In Baggage:</span>
                    <span className="font-bold text-[#08142c]">
                      {(() => {
                        const b = (selectedOutbound as any).checkinBaggage;
                        if (!b) return '15 Kg';
                        const s = String(b).trim();
                        const n = parseInt(s, 10);
                        return !isNaN(n) && n > 0 ? `${n} Kg` : s.replace(/\s*kg\s*kg/i, ' Kg');
                      })()}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2 text-slate-400">
                  <Coffee size={15} />
                  <Shield size={15} />
                </div>
              </div>

              <div className="px-5 py-4 border-t border-slate-100 flex justify-end">
                <button
                  type="button"
                  onClick={() => { setBookingStep(2); if (maxStepReached < 2) setMaxStepReached(2); }}
                  disabled={timeLeft <= 0}
                  className={`text-white px-8 py-2.5 rounded-full font-bold shadow-md uppercase text-xs tracking-wider transition ${
                    timeLeft <= 0 ? 'bg-slate-400 cursor-not-allowed' : 'bg-[#2563eb] hover:bg-[#1d4ed8] cursor-pointer'
                  }`}
                >
                  CONTINUE
                </button>
              </div>
            </div>
          ) : (
            <div
              onClick={() => setBookingStep(1)}
              className="bg-white px-5 py-4 rounded-2xl border border-slate-200 text-sm font-bold text-[#08142c] flex items-center justify-between cursor-pointer shadow-xs hover:bg-slate-50 transition"
            >
              <div className="flex items-center gap-2.5">
                <CheckCircle size={17} className="text-emerald-600" />
                <span>Trip Summary: {selectedOutbound.departureAirportCode || selectedOutbound.departureCity} → {selectedOutbound.arrivalAirportCode || selectedOutbound.arrivalCity}</span>
              </div>
              <ChevronDown size={18} className="text-slate-400" />
            </div>
          )}

          {/* STEP 2: TRAVELLER DETAILS */}
          {bookingStep !== 2 && (
            <div
              onClick={() => { if (maxStepReached >= 2) setBookingStep(2); }}
              className={`bg-white px-5 py-4 rounded-2xl border border-slate-200 text-sm font-bold flex items-center justify-between shadow-xs transition ${
                maxStepReached >= 2 ? 'text-[#08142c] cursor-pointer hover:bg-slate-50' : 'text-slate-500 cursor-not-allowed'
              }`}
            >
              <span>Traveller Details</span>
              <ChevronDown size={18} className="text-slate-400" />
            </div>
          )}
          {bookingStep === 2 && (
            <div className="bg-white shadow-[0_8px_30px_rgba(15,23,42,0.06)] rounded-2xl border border-slate-200 overflow-visible">
               <div className="p-4 border-b border-gray-200 flex justify-between items-center">
                 <h2 className="text-[20px] font-bold text-gray-900">Traveller Details</h2>
               </div>
               
               <div className="p-4 flex items-center justify-between">
                 <div className="flex items-center gap-3">
                   <div className="w-8 h-8 rounded-full bg-[#eaf5fe] text-blue-600 flex items-center justify-center"><User size={18} /></div>
                   <span className="font-bold text-gray-800 text-[15px]">PASSENGER DETAILS</span>
                 </div>
                 <span className="text-[13px] text-gray-500 font-bold">{passengers.length} <span className="font-normal">added</span></span>
               </div>
               
               <div className="mx-4 bg-[#fef5e6] text-[12px] text-gray-800 p-3 rounded mb-4 font-medium border border-[#fae2b8]">
                 <span className="font-bold">Important:</span> Enter name as mentioned on your passport or Government approved IDs.
               </div>

                  {passengers.map((p, idx) => (
                    <div key={idx} className="bg-gray-50 p-4 rounded-lg border border-gray-100 relative">
                      <div className="flex justify-between items-center mb-4">
                        <h4 className="text-xs font-black text-[#0c1a40] uppercase">{p.type} {idx + 1} ▾</h4>
                        {passengers.length > 1 && (
                          <button 
                            onClick={() => setPassengers(passengers.filter((_, i) => i !== idx))} 
                            className="text-red-500 hover:text-red-700 font-bold text-[10px] uppercase border border-red-200 px-2 py-1 rounded bg-red-50"
                          >
                            Remove
                          </button>
                        )}
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
                        <div>
                          <label className="block text-[10px] font-bold text-[#0c1a40] mb-1">Title</label>
                          <div className={showErrors && !p.title ? "rounded-lg ring-1 ring-red-500" : ""}>
                            <Dropdown
                              value={p.title}
                              onChange={(val) => handlePassengerChange(idx, 'title', val)}
                              options={
                                p.type.toUpperCase() === 'ADULT' 
                                  ? [
                                      { value: '', label: 'Select' },
                                      { value: 'Mr', label: 'Mr' },
                                      { value: 'Ms', label: 'Ms' },
                                      { value: 'Mrs', label: 'Mrs' }
                                    ]
                                  : [
                                      { value: '', label: 'Select' },
                                      { value: 'Mstr', label: 'Mstr' },
                                      { value: 'Miss', label: 'Miss' }
                                    ]
                              }
                              placeholder="Select"
                            />
                          </div>
                          {showErrors && !p.title && <div className="text-[9px] text-red-500 mt-1">Required</div>}
                        </div>
                        <div>
                          <label className="block text-[10px] font-bold text-[#0c1a40] mb-1">First Name</label>
                          <input type="text" placeholder="FIRST NAME" value={p.firstName} onChange={(e) => handlePassengerChange(idx, 'firstName', e.target.value)} className={`w-full border ${showErrors && !p.firstName ? 'border-red-500' : 'border-gray-300'} rounded px-3 py-2 text-xs font-semibold outline-none placeholder-gray-300 text-[#0c1a40]`} />
                          {showErrors && !p.firstName && <div className="text-[9px] text-red-500 mt-1">Required</div>}
                        </div>
                        <div>
                          <label className="block text-[10px] font-bold text-[#0c1a40] mb-1">Last Name</label>
                          <input type="text" placeholder="LAST NAME" value={p.lastName} onChange={(e) => handlePassengerChange(idx, 'lastName', e.target.value)} className={`w-full border ${showErrors && !p.lastName ? 'border-red-500' : 'border-gray-300'} rounded px-3 py-2 text-xs font-semibold outline-none placeholder-gray-300 text-[#0c1a40]`} />
                          {showErrors && !p.lastName && <div className="text-[9px] text-red-500 mt-1">Required</div>}
                        </div>
                        <div>
                          <label className="block text-[10px] font-bold text-[#0c1a40] mb-1">Nationality</label>
                          <Dropdown
                            value={p.nationality}
                            onChange={(val) => handlePassengerChange(idx, 'nationality', val)}
                            options={[
                              { value: 'IN', label: 'India' },
                              { value: 'US', label: 'United States' },
                              { value: 'GB', label: 'United Kingdom' },
                              { value: 'AE', label: 'UAE' },
                              { value: 'AU', label: 'Australia' },
                              { value: 'OTHER', label: 'Other' }
                            ]}
                            placeholder="Select"
                          />
                        </div>

                        {(p.type.toUpperCase() === 'CHILD' || p.type.toUpperCase() === 'INFANT' || requireDob) && (
                          <div className="relative">
                            <label className="block text-[10px] font-bold text-[#0c1a40] mb-1">Date of Birth</label>
                            {(() => {
                              let ageErrorMsg = '';
                              if (p.dob) {
                                const selectedOutboundDate = new Date(selectedOutbound.departureTime);
                                const dobDate = new Date(p.dob);
                                let age = selectedOutboundDate.getFullYear() - dobDate.getFullYear();
                                const m = selectedOutboundDate.getMonth() - dobDate.getMonth();
                                if (m < 0 || (m === 0 && selectedOutboundDate.getDate() < dobDate.getDate())) {
                                  age--;
                                }
                                if (p.type.toUpperCase() === 'ADULT' && age < 12) {
                                  ageErrorMsg = 'Adults must be 12+ yrs old';
                                }
                                if (p.type.toUpperCase() === 'CHILD') {
                                  if (age < 2) ageErrorMsg = 'Must be at least 2 yrs (Book as Infant)';
                                  else if (age >= 12) ageErrorMsg = 'Must be under 12 yrs (Book as Adult)';
                                }
                                if (p.type.toUpperCase() === 'INFANT' && age >= 2) {
                                  ageErrorMsg = 'Must be under 2 yrs (Book as Child)';
                                }
                              }
                              
                              const isError = (showErrors && !p.dob) || ageErrorMsg;

                              return (
                                <>
                                  <div className={`h-[34px] w-full border ${isError ? 'border-red-500' : 'border-gray-300'} rounded bg-white relative [&>div]:h-full [&>div>div:first-child]:h-full [&>div>div:first-child]:border-none [&>div>div:first-child]:bg-transparent [&>div>div:first-child]:py-0 [&>div>div:first-child]:px-3`}>
                                    <DOBCalendar 
                                      value={p.dob || ''} 
                                      onChange={(val) => handlePassengerChange(idx, 'dob', val)} 
                                      placeholder="Select DOB"
                                      maxDate={new Date()}
                                      initialDate={
                                        p.type.toUpperCase() === 'ADULT' 
                                          ? new Date(new Date().getFullYear() - 25, 0, 1)
                                          : p.type.toUpperCase() === 'CHILD'
                                            ? new Date(new Date().getFullYear() - 6, 0, 1)
                                            : new Date()
                                      }
                                    />
                                  </div>
                                  {isError && (
                                    <div className="text-[9px] text-red-500 mt-1 font-bold">
                                      {ageErrorMsg || 'Required'}
                                    </div>
                                  )}
                                </>
                              );
                            })()}
                          </div>
                        )}
                        
                        {requirePassport && (
                          <>
                            <div className="relative">
                              <label className="block text-[10px] font-bold text-[#0c1a40] mb-1">Passport Number</label>
                              <input 
                                type="text" 
                                value={p.passportNumber || ''} 
                                onChange={(e) => handlePassengerChange(idx, 'passportNumber', e.target.value.toUpperCase())}
                                className={`w-full border ${showErrors && !p.passportNumber ? 'border-red-500' : 'border-gray-300'} rounded px-3 h-[34px] text-[11px] font-bold outline-none uppercase placeholder:normal-case`}
                                placeholder="Enter Passport No"
                              />
                              {showErrors && !p.passportNumber && <div className="text-[9px] text-red-500 mt-1 font-bold">Required</div>}
                            </div>
                            <div className="relative">
                              <label className="block text-[10px] font-bold text-[#0c1a40] mb-1">Passport Expiry</label>
                              <div className={`h-[34px] w-full border ${showErrors && !p.passportExpiry ? 'border-red-500' : 'border-gray-300'} rounded bg-white relative [&>div]:h-full [&>div>div:first-child]:h-full [&>div>div:first-child]:border-none [&>div>div:first-child]:bg-transparent [&>div>div:first-child]:py-0 [&>div>div:first-child]:px-3`}>
                                <DOBCalendar 
                                  value={p.passportExpiry || ''} 
                                  onChange={(val) => handlePassengerChange(idx, 'passportExpiry', val)} 
                                  placeholder="Expiry Date"
                                  initialDate={new Date(new Date().setFullYear(new Date().getFullYear() + 10))}
                                />
                              </div>
                              {showErrors && !p.passportExpiry && <div className="text-[9px] text-red-500 mt-1 font-bold">Required</div>}
                            </div>
                          </>
                        )}
                        
                        {p.type.toUpperCase() === 'INFANT' && (
                          <div className={`${requirePassport ? 'col-span-3' : 'col-span-2'} flex items-center mt-6`}>
                            <label className="flex items-center gap-2 cursor-pointer text-xs font-bold text-[#0c1a40]">
                              <input type="checkbox" checked={!!p.requiresSeat} onChange={(e) => handlePassengerChange(idx, 'requiresSeat', e.target.checked)} className="rounded" />
                              Need a separate seat? (Full Fare Applicable)
                            </label>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}

               <div className="px-6 py-4 flex flex-wrap gap-3">
                  <button 
                    onClick={() => setPassengers([...passengers, { title: '', firstName: '', lastName: '', type: 'Adult', nationality: 'IN' }])}
                    className="flex items-center gap-1 border border-blue-600 text-blue-600 px-4 py-1.5 rounded text-sm font-bold hover:bg-blue-50"
                  >
                    + ADD NEW ADULT
                  </button>
                  <button 
                    onClick={() => setPassengers([...passengers, { title: '', firstName: '', lastName: '', type: 'Child', nationality: 'IN' }])}
                    className="flex items-center gap-1 border border-blue-600 text-blue-600 px-4 py-1.5 rounded text-sm font-bold hover:bg-blue-50"
                  >
                    + ADD NEW CHILD
                  </button>
                  <button 
                    onClick={() => {
                      if (infantsCount >= adultsCount) {
                        toast.error("Infants cannot exceed the number of Adults.");
                        return;
                      }
                      setPassengers([...passengers, { title: '', firstName: '', lastName: '', type: 'Infant', nationality: 'IN' }]);
                    }}
                    className="flex items-center gap-1 border border-blue-600 text-blue-600 px-4 py-1.5 rounded text-sm font-bold hover:bg-blue-50"
                  >
                    + ADD NEW INFANT
                  </button>
               </div>

               <div className="px-6 py-2 border-t border-gray-100 bg-[#f4f4f4]">
                 <h3 className="font-bold text-[14px] text-gray-800 mb-4 mt-2">Booking details will be sent to</h3>
                 <div className="flex flex-col md:flex-row gap-4">
                   <div className="w-full md:w-1/3">
                     <label className="text-[12px] text-gray-500 mb-1 block">Country Code <span className="text-red-500">*</span></label>
                     <Dropdown
                       value="India(91)"
                       onChange={() => {}}
                       options={[
                         { value: 'India(91)', label: 'India(91)' }
                       ]}
                     />
                   </div>
                   <div className="w-full md:w-1/3">
                     <label className="text-[12px] text-gray-500 mb-1 block">Mobile No <span className="text-red-500">*</span></label>
                     <input type="text" className="w-full border border-gray-300 bg-white rounded p-2 text-[13px]" defaultValue={user?.phone || '9876543210'} onChange={(e) => setContactPhone(e.target.value)} />
                   </div>
                   <div className="w-full md:w-1/3">
                     <label className="text-[12px] text-gray-500 mb-1 block">Email <span className="text-red-500">*</span></label>
                     <input type="email" className="w-full border border-gray-300 bg-white rounded p-2 text-[13px]" defaultValue={user?.email || ''} onChange={(e) => setContactEmail(e.target.value)} />
                   </div>
                 </div>
                 
                 <div className="mt-6 flex items-center gap-2 mb-6">
                   <input type="checkbox" className="w-4 h-4 text-blue-500 rounded border-gray-300" />
                   <span className="text-[13px] font-bold text-gray-800">I have a GST number <span className="font-normal text-gray-500">(Optional)</span></span>
                 </div>
               </div>

               <div className="p-4 border-t border-gray-200 bg-white flex justify-end shadow-[0_-4px_10px_rgba(0,0,0,0.05)]">
                  <button onClick={validateAndContinueToPayment} disabled={timeLeft <= 0} className={`text-white px-8 py-2.5 rounded-full font-bold shadow-md uppercase text-sm ${timeLeft <= 0 ? 'bg-gray-400 cursor-not-allowed' : 'bg-blue-600 hover:bg-blue-700'}`}>CONTINUE</button>
               </div>
            </div>
          )}

          {/* STEP 3: PAYMENT */}
          {bookingStep < 3 && (
            <div
              onClick={() => { if (maxStepReached >= 3) setBookingStep(3); }}
              className={`bg-white px-5 py-4 rounded-2xl border border-slate-200 text-sm font-bold flex items-center justify-between shadow-xs transition ${
                maxStepReached >= 3 ? 'text-[#08142c] cursor-pointer hover:bg-slate-50' : 'text-slate-500 cursor-not-allowed'
              }`}
            >
              <span>Payment</span>
              <ChevronDown size={18} className="text-slate-400" />
            </div>
          )}
          {bookingStep === 3 && (
            <div className="bg-white p-5 sm:p-6 shadow-[0_8px_30px_rgba(15,23,42,0.06)] rounded-2xl border border-slate-200">
               <h2 className="text-xl font-bold text-gray-900 mb-4">Payment Method</h2>
               
               <div className="mb-8 p-4 border border-blue-100 bg-blue-50/50 rounded-xl">
                 <h3 className="font-bold text-gray-800 mb-4 text-sm">Select Payment Method</h3>
                 <div className="space-y-3">
                   <label className={`flex items-center justify-between p-3.5 border rounded-xl cursor-pointer transition-colors ${paymentMethod === 'CASHFREE' ? 'border-blue-500 bg-blue-50/70' : 'border-gray-200 hover:bg-gray-50'}`}>
                     <div className="flex items-center gap-3">
                       <input 
                         type="radio" 
                         name="paymentMethod" 
                         className="w-4 h-4 text-blue-600 cursor-pointer"
                         checked={paymentMethod === 'CASHFREE'} 
                         onChange={() => setPaymentMethod('CASHFREE')} 
                       />
                       <div>
                         <span className="font-bold text-gray-800 text-sm">Cashfree (Cards / UPI / NetBanking)</span>
                         <span className="block text-xs text-gray-400">Instant payment via Cashfree Checkout</span>
                       </div>
                     </div>
                     <span className="text-[10px] font-bold uppercase tracking-wider bg-emerald-50 text-emerald-700 border border-emerald-200 px-2.5 py-0.5 rounded-full">
                       Recommended
                     </span>
                   </label>

                   <label className={`flex items-center justify-between p-3.5 border rounded-xl cursor-pointer transition-colors ${paymentMethod === 'RAZORPAY' ? 'border-blue-500 bg-blue-50/70' : 'border-gray-200 hover:bg-gray-50'}`}>
                     <div className="flex items-center gap-3">
                       <input 
                         type="radio" 
                         name="paymentMethod" 
                         className="w-4 h-4 text-blue-600"
                         checked={paymentMethod === 'RAZORPAY'} 
                         onChange={() => setPaymentMethod('RAZORPAY')} 
                       />
                       <span className="font-bold text-gray-700 text-sm">Razorpay (Cards / UPI / NetBanking)</span>
                     </div>
                   </label>
                   
                    <label className={`flex items-center justify-between p-3.5 border rounded-lg cursor-pointer transition-colors ${paymentMethod === 'WALLET' ? 'border-blue-500 bg-blue-50/70' : 'border-gray-200 hover:bg-gray-50'}`}>
                      <div className="flex items-center gap-3">
                        <input 
                          type="radio" 
                          name="paymentMethod" 
                          className="w-4 h-4 text-blue-600 cursor-pointer"
                          checked={paymentMethod === 'WALLET'} 
                          onChange={() => setPaymentMethod('WALLET')} 
                        />
                        <div>
                          <span className="font-bold text-gray-800 text-sm">Agent Wallet</span>
                          <span className="block text-xs text-gray-400">Pay directly from your balance</span>
                        </div>
                      </div>
                      {user && user.walletBalance !== undefined && (
                        <div className="text-right pl-4">
                          <div className="text-[11px] font-semibold text-gray-500 uppercase tracking-wider">Available Balance</div>
                          <div className={`font-black text-base ${(user.walletBalance < cartTotalAmount) ? 'text-red-500' : 'text-emerald-600'}`}>
                            ₹ {user.walletBalance.toLocaleString('en-IN')}
                          </div>
                        </div>
                      )}
                    </label>
                 </div>
               </div>
               
               {((user?.walletBalance || 0) < cartTotalAmount) && paymentMethod === 'WALLET' ? (
                 <div className="bg-red-50 border border-red-100 rounded-lg p-4 mb-4 flex flex-col items-center justify-center">
                   <p className="text-red-600 font-bold mb-2">Insufficient Wallet Balance</p>
                   <button 
                     onClick={() => {
                        setTopupAmount((cartTotalAmount - (user?.walletBalance || 0)).toString());
                        setShowQuickTopup(true);
                     }}
                     className="bg-red-500 hover:bg-red-600 text-white px-6 py-2 rounded-lg font-bold shadow-md transition-colors text-sm"
                   >
                     Recharge Wallet Instantly
                   </button>
                 </div>
               ) : (
                 <button 
                    disabled={isProcessing || timeLeft <= 0}
                    onClick={handlePaymentSubmit}
                    className={`bg-blue-600 text-white px-8 py-3 rounded-lg font-bold shadow-md w-full md:w-auto ${isProcessing || timeLeft <= 0 ? 'opacity-70 cursor-not-allowed' : 'hover:bg-blue-700'}`}
                 >
                    {isProcessing ? 'PROCESSING...' : 'PROCEED TO PAY'}
                 </button>
               )}
             </div>
          )}
        </div>

        {/* Right Column (Sidebar) */}
        <div className="lg:sticky lg:top-20 space-y-4">
          {/* Fare Summary */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-[0_8px_30px_rgba(15,23,42,0.06)] overflow-hidden">
             <div className="px-5 py-4 border-b border-slate-100">
               <h3 className="font-extrabold text-base text-[#08142c]">Fare Summary</h3>
             </div>
             <div className="px-5 py-3">
                {(() => {
                  const adultTotal = Math.round(selectedOutbound.adultPrice || 0);
                  const adultBase = (selectedOutbound as any).baseFarePerPax || Math.round(adultTotal * 0.72);
                  const adultTaxes = adultTotal - adultBase;
                  const totalBase = (adultBase * adultsCount) + (childrenCount > 0 && selectedOutbound.childPrice ? Math.round(selectedOutbound.childPrice * 0.72) * childrenCount : 0);
                  const totalTaxes = (adultTaxes * adultsCount) + (childrenCount > 0 && selectedOutbound.childPrice ? (selectedOutbound.childPrice - Math.round(selectedOutbound.childPrice * 0.72)) * childrenCount : 0);
                  const fuelSurcharge = (selectedOutbound as any).taxBreakdown?.fuelSurcharge || Math.round(totalTaxes * 0.58);
                  const airportFee = (selectedOutbound as any).taxBreakdown?.airportDevelopmentFee || Math.round(totalTaxes * 0.24);
                  const govtTaxes = totalTaxes - fuelSurcharge - airportFee;

                  return (
                    <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <tbody className="divide-y divide-slate-100">
                        <tr>
                          <td className="py-3 font-medium text-slate-700">
                            Base Fare <span className="text-xs text-slate-400 font-normal">({adultsCount} Adult{adultsCount > 1 ? 's' : ''}{childrenCount > 0 ? `, ${childrenCount} Child` : ''})</span>
                          </td>
                          <td className="py-3 text-right font-bold text-[#08142c] tabular-nums">₹ {totalBase.toLocaleString('en-IN')}</td>
                        </tr>

                        <tr>
                          <td className="py-3">
                            <div 
                              onClick={() => setShowTaxes(!showTaxes)}
                              className="flex items-center gap-1.5 font-medium text-slate-700 cursor-pointer select-none hover:text-[#2563eb] transition-colors"
                            >
                              <span>Taxes & Surcharges</span>
                              <span className="text-[10px] text-[#2563eb] font-bold">{showTaxes ? '▲' : '▼'}</span>
                            </div>
                          </td>
                          <td className="py-3 text-right font-bold text-[#08142c] tabular-nums">₹ {totalTaxes.toLocaleString('en-IN')}</td>
                        </tr>

                        {showTaxes && (
                          <tr className="bg-slate-50/80">
                            <td colSpan={2} className="py-2.5 px-3 space-y-1.5 text-xs text-slate-600 border-l-2 border-[#2563eb] rounded-r">
                              <div className="flex justify-between items-center">
                                <span>Airline Fuel Surcharge (YQ)</span>
                                <span className="font-semibold text-slate-800 tabular-nums">₹ {fuelSurcharge.toLocaleString('en-IN')}</span>
                              </div>
                              <div className="flex justify-between items-center">
                                <span>Airport Dev & Passenger Fee (UDF/PSF)</span>
                                <span className="font-semibold text-slate-800 tabular-nums">₹ {airportFee.toLocaleString('en-IN')}</span>
                              </div>
                              <div className="flex justify-between items-center">
                                <span>Aviation Security & Govt. GST</span>
                                <span className="font-semibold text-slate-800 tabular-nums">₹ {govtTaxes.toLocaleString('en-IN')}</span>
                              </div>
                            </td>
                          </tr>
                        )}

                        {infantsCount > 0 && selectedOutbound.infantPrice ? (
                          <tr>
                            <td className="py-3 font-medium text-slate-500">Infant Fare ({infantsCount} x {Math.round(selectedOutbound.infantPrice).toLocaleString('en-IN')})</td>
                            <td className="py-3 text-right font-bold text-[#08142c] tabular-nums">₹ {Math.round(selectedOutbound.infantPrice * infantsCount).toLocaleString('en-IN')}</td>
                          </tr>
                        ) : null}

                        {appliedPromo && (
                          <tr className="text-emerald-600 font-bold bg-emerald-50/50">
                            <td className="py-3 px-1">Promo Discount ({appliedPromo.code})</td>
                            <td className="py-3 px-1 text-right font-black tabular-nums">- ₹ {Math.round(appliedPromo.discountAmount || 0).toLocaleString('en-IN')}</td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                    </div>
                  );
                })()}
              </div>
             <div className="mx-4 mb-4 bg-[#EFF6FF] border border-[#BFDBFE]/60 rounded-xl px-4 py-3.5 flex justify-between items-center">
                <span className="font-bold text-[#08142c] text-sm">Total Amount</span>
                <span className="text-xl font-extrabold text-[#2563eb] tabular-nums">₹ {cartTotalAmount.toLocaleString('en-IN')}</span>
             </div>
          </div>

          {/* Coupons */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-[0_8px_30px_rgba(15,23,42,0.06)] overflow-hidden">
             <div className="px-5 py-3.5 bg-[#FFFBEB] border-b border-amber-200/60 flex justify-between items-center">
               <h3 className="font-bold text-sm text-[#08142c]">Coupons and Offers</h3>
               <Tag size={16} className="text-amber-500" />
             </div>
             
             <div className="p-4">
               {availablePromos.length > 0 && !appliedPromo && (
                 <div className="mb-4 space-y-2 max-h-40 overflow-y-auto pr-1">
                   {availablePromos.map((promo: any) => (
                     <div key={promo._id} className="border border-blue-200 bg-blue-50/50 rounded-xl p-3 flex justify-between items-center hover:bg-blue-50 transition-colors">
                       <div>
                         <div className="flex items-center gap-2 mb-1">
                           <span className="text-xs font-black bg-[#2563eb] text-white px-2 py-0.5 rounded tracking-wider">{promo.code}</span>
                           <span className="text-xs font-bold text-emerald-600">
                             Save {promo.discountType === 'FLAT' ? '₹' : ''}{promo.discountAmount}{promo.discountType === 'PERCENTAGE' ? '%' : ''}
                           </span>
                         </div>
                         {promo.description && <p className="text-[11px] text-slate-600">{promo.description}</p>}
                       </div>
                       <button 
                         type="button"
                         onClick={() => {
                           setPromoCode(promo.code);
                           setTimeout(() => {
                             const btn = document.getElementById('b2c-apply-promo-btn');
                             if (btn) btn.click();
                           }, 100);
                         }}
                         className="text-xs font-bold text-[#2563eb] hover:text-[#1d4ed8] bg-white border border-blue-200 px-3.5 py-1.5 rounded-lg shadow-2xs transition-all cursor-pointer"
                       >
                         Apply
                       </button>
                     </div>
                   ))}
                 </div>
               )}

               {!appliedPromo ? (
                 <div className="space-y-2">
                   <div className="flex gap-2">
                     <input 
                       type="text" 
                       value={promoCode}
                       onChange={(e) => setPromoCode(e.target.value.toUpperCase())}
                       placeholder="ENTER COUPON CODE" 
                       className="flex-1 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs uppercase font-medium placeholder:text-slate-400 focus:outline-none focus:border-[#2563eb] focus:ring-2 focus:ring-[#2563eb]/15" 
                     />
                     <button 
                       id="b2c-apply-promo-btn"
                       type="button"
                       onClick={applyPromoCode}
                       disabled={isApplyingPromo || !promoCode}
                       className="bg-[#08142c] hover:bg-[#1e293b] text-white font-bold text-xs px-5 py-2.5 rounded-xl disabled:opacity-50 transition cursor-pointer"
                     >
                       {isApplyingPromo ? '...' : 'Apply'}
                     </button>
                   </div>
                   {promoError && <p className="text-[11px] text-rose-500 font-bold">{promoError}</p>}
                 </div>
               ) : (
                 <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3 flex justify-between items-center">
                   <div>
                     <div className="flex items-center gap-2 mb-1">
                       <CheckCircle size={14} className="text-emerald-600" />
                       <span className="text-xs font-black text-emerald-700 uppercase">{appliedPromo.code} APPLIED</span>
                     </div>
                     <p className="text-[11px] text-emerald-600">You saved ₹{appliedPromo.discountAmount} on this booking!</p>
                   </div>
                   <button 
                     type="button"
                     onClick={removePromoCode}
                     className="text-[11px] font-bold text-rose-500 hover:text-rose-700 underline cursor-pointer"
                   >
                     Remove
                   </button>
                 </div>
               )}
             </div>
          </div>
        </div>

      </div>

      {/* Wallet Payment Confirmation Modal */}
      {showWalletConfirm && (
        <div className="fixed inset-0 bg-black/50 z-[100] flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl relative">
            <button onClick={() => setShowWalletConfirm(false)} className="absolute top-4 right-4 text-gray-400 hover:text-gray-600">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path></svg>
            </button>
            <div className="text-center mb-6">
              <div className="w-16 h-16 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center mx-auto mb-4">
                <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z"></path></svg>
              </div>
              <h2 className="text-2xl font-black text-gray-900">Confirm Payment</h2>
              <p className="text-gray-500 mt-2 text-sm">Please confirm the deduction from your Agent Wallet.</p>
            </div>
            
            <div className="bg-gray-50 rounded-xl p-4 mb-6 border border-gray-100">
              <div className="flex justify-between items-center py-2 border-b border-gray-200">
                <span className="text-gray-600 font-medium text-sm">Booking Amount</span>
                <span className="font-bold text-gray-900">₹ {cartTotalAmount.toLocaleString('en-IN')}</span>
              </div>
              <div className="flex justify-between items-center py-2">
                <span className="text-gray-600 font-medium text-sm">Wallet Balance</span>
                <span className="font-bold text-blue-600">₹ {user?.walletBalance?.toLocaleString('en-IN') || 0}</span>
              </div>
            </div>
            
            <div className="flex gap-3">
              <button 
                onClick={() => setShowWalletConfirm(false)}
                className="flex-1 py-3 bg-white border border-gray-300 text-gray-700 font-bold rounded-xl hover:bg-gray-50 transition-colors"
              >
                Cancel
              </button>
              <button 
                onClick={processPayment}
                disabled={isProcessing || (user?.walletBalance || 0) < cartTotalAmount}
                className={`flex-1 py-3 text-white font-bold rounded-xl transition-colors shadow-md ${isProcessing || (user?.walletBalance || 0) < cartTotalAmount ? 'bg-gray-400 cursor-not-allowed shadow-none' : 'bg-blue-600 hover:bg-blue-700'}`}
              >
                {isProcessing ? 'Processing...' : 'Pay Now'}
              </button>
            </div>
            {((user?.walletBalance || 0) < cartTotalAmount) && (
              <p className="text-red-500 text-xs text-center mt-3 font-medium">Insufficient wallet balance for this transaction.</p>
            )}
          </div>
        </div>
      )}

      {/* Fare Rules Modal */}
      {showFareRulesModal && selectedOutbound && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[115] flex items-center justify-center p-4 overflow-y-auto animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl max-w-2xl w-full shadow-2xl border border-gray-100 overflow-hidden my-8">
            {/* Header */}
            <div className="bg-[#0c182d] text-white px-6 py-4 flex justify-between items-center">
              <div className="flex items-center gap-2.5">
                <div className="w-7 h-7 rounded-lg bg-blue-600 flex items-center justify-center text-white">
                  <Plane size={15} />
                </div>
                <h3 className="text-sm font-black tracking-wide uppercase">Fare Rules & Airline Policy</h3>
              </div>
              <button 
                onClick={() => setShowFareRulesModal(false)}
                className="w-7 h-7 bg-white/10 hover:bg-white/20 rounded-full flex items-center justify-center text-white transition-colors cursor-pointer"
              >
                <X size={15} />
              </button>
            </div>

            {/* Flight Sector Sub-header */}
            <div className="bg-blue-50/70 px-6 py-3 border-b border-blue-100 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2 text-[#0c1a40] font-bold">
                <span>{getCityName(selectedOutbound.departureAirportCode) || selectedOutbound.departureCity} ({selectedOutbound.departureAirportCode})</span>
                <span>→</span>
                <span>{getCityName(selectedOutbound.arrivalAirportCode) || selectedOutbound.arrivalCity} ({selectedOutbound.arrivalAirportCode})</span>
                <span className="text-gray-500 font-normal">| {new Date(selectedOutbound.departureTime).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })}</span>
              </div>
              <div className="text-gray-700 font-semibold flex items-center gap-2">
                <span>{selectedOutbound.airline}</span>
                <span className="bg-white text-gray-700 px-2 py-0.5 rounded border border-blue-200 text-[11px] font-bold">{selectedOutbound.flightNumber}</span>
              </div>
            </div>

            {/* Content Body */}
            <div className="p-6 space-y-5 max-h-[65vh] overflow-y-auto">
              {/* Refundability & Cancellation */}
              <div>
                <h4 className="text-xs font-black text-[#0c1a40] uppercase tracking-wider mb-2">
                  1. Cancellation Policy
                </h4>
                <div className={`p-4 rounded-xl border text-xs font-medium ${isNonRefundable ? 'bg-red-50/60 border-red-200 text-red-900' : 'bg-emerald-50/60 border-emerald-200 text-emerald-900'}`}>
                  <div className="font-bold flex items-center gap-2 mb-1.5 text-sm">
                    <span className={`w-2.5 h-2.5 rounded-full ${isNonRefundable ? 'bg-red-500' : 'bg-emerald-500'}`}></span>
                    {isNonRefundable ? 'Non-Refundable Ticket' : 'Refundable with Cancellation Charges'}
                  </div>
                  <p className="text-[12px] leading-relaxed text-gray-700">
                    {isNonRefundable 
                      ? 'This fare is strictly non-refundable upon cancellation. In the event of a cancellation, no refund of base fare or fuel surcharges will be issued. Government statutory taxes may be claimed as per prevailing DGCA / airline norms.' 
                      : 'Cancellations initiated at least 4 hours before departure will be refunded after deducting standard airline cancellation penalties and service fees. No refund is granted for no-shows or cancellations within 4 hours of departure.'}
                  </p>
                </div>
              </div>

              {/* Reschedule / Date Change */}
              <div>
                <h4 className="text-xs font-black text-[#0c1a40] uppercase tracking-wider mb-2">
                  2. Date Change & Reschedule Policy
                </h4>
                <div className="p-4 rounded-xl border bg-gray-50 border-gray-200 text-xs font-medium text-gray-800">
                  <div className="font-bold mb-1 text-sm text-[#0c1a40]">
                    {isNonRefundable ? 'Fixed Schedule (Non-Changeable)' : 'Date Change Allowed with Fare Difference'}
                  </div>
                  <p className="text-[12px] text-gray-600 leading-relaxed">
                    {isNonRefundable 
                      ? 'Special contracted and promotional fares do not allow date, flight, or name alterations.' 
                      : 'Applicable airline date change penalty plus any difference between the original fare and the new flight fare will be charged.'}
                  </p>
                </div>
              </div>

              {/* Baggage Allowance */}
              <div>
                <h4 className="text-xs font-black text-[#0c1a40] uppercase tracking-wider mb-2">
                  3. Baggage Allowance
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div className="p-3.5 rounded-xl border border-gray-200 bg-gray-50 flex items-center gap-3">
                    <div className="text-2xl">🎒</div>
                    <div>
                      <div className="text-gray-500 text-[10px] uppercase font-bold">Cabin Baggage</div>
                      <div className="font-bold text-gray-900 text-sm mt-0.5">{(selectedOutbound as any).cabinBaggage || '7 Kg'} / Passenger</div>
                    </div>
                  </div>
                  <div className="p-3.5 rounded-xl border border-gray-200 bg-gray-50 flex items-center gap-3">
                    <div className="text-2xl">🧳</div>
                    <div>
                      <div className="text-gray-500 text-[10px] uppercase font-bold">Check-In Baggage</div>
                      <div className="font-bold text-gray-900 text-sm mt-0.5">{(selectedOutbound as any).checkinBaggage || '15 Kg'} / Passenger</div>
                    </div>
                  </div>
                </div>
              </div>

              {/* API Fare Rules if present */}
              {selectedOutbound?.fareRules && selectedOutbound.fareRules.length > 0 && (
                <div>
                  <h4 className="text-xs font-black text-[#0c1a40] uppercase tracking-wider mb-2">
                    4. Airline Specific Fare Rules
                  </h4>
                  <div className="bg-gray-50 p-4 rounded-xl border border-gray-200 text-xs space-y-2 text-gray-700">
                    {selectedOutbound.fareRules.map((rule: any, idx: number) => (
                      <div key={idx} className="leading-relaxed">
                        {rule.fareRuleDetail || rule.rule || (typeof rule === 'string' ? rule : JSON.stringify(rule))}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="p-4 bg-gray-50 border-t border-gray-200 flex justify-end">
              <button 
                onClick={() => setShowFareRulesModal(false)}
                className="px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-lg transition-colors cursor-pointer shadow-sm"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Quick Wallet Topup Modal */}
      {showQuickTopup && (
        <div className="fixed inset-0 bg-black/50 z-[110] flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 shadow-2xl relative">
            <button onClick={() => setShowQuickTopup(false)} className="absolute top-4 right-4 text-gray-400 hover:text-gray-600">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path></svg>
            </button>
            <div className="text-center mb-6">
              <h2 className="text-xl font-black text-gray-900">Wallet Top-up</h2>
              <p className="text-gray-500 mt-1 text-sm">Add funds instantly to complete your booking.</p>
            </div>
            
            <div className="mb-4">
              <label className="block text-sm font-bold text-gray-700 mb-2">Amount to Recharge (₹)</label>
              <input 
                type="number" 
                value={topupAmount}
                onChange={(e) => setTopupAmount(e.target.value)}
                className="w-full border border-gray-300 rounded-lg p-3 font-bold text-lg text-gray-900 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
                placeholder="Enter amount"
              />
            </div>
            
            <button 
              onClick={handleQuickTopup}
              disabled={isToppingUp || !topupAmount}
              className={`w-full py-3 text-white font-bold rounded-xl transition-colors shadow-md ${isToppingUp || !topupAmount ? 'bg-gray-400 cursor-not-allowed shadow-none' : 'bg-blue-600 hover:bg-blue-700'}`}
            >
              {isToppingUp ? 'Processing...' : 'Pay with Razorpay'}
            </button>
          </div>
        </div>
      )}

      {/* Full-Screen Live Booking & Ticket Issuing Overlay */}
      {isIssuingTicket && (
        <div className="fixed inset-0 z-[99999] bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4 transition-all duration-300">
          <div className="bg-white rounded-3xl max-w-md w-full p-8 shadow-2xl border border-blue-100 text-center relative overflow-hidden">
            {/* Top decorative gradient bar */}
            <div className="absolute top-0 left-0 right-0 h-2 bg-gradient-to-r from-blue-600 via-indigo-600 to-cyan-500 animate-pulse" />

            {/* Glowing Plane Icon */}
            <div className="relative w-20 h-20 mx-auto mb-6 flex items-center justify-center">
              <div className="absolute inset-0 bg-blue-100 rounded-full animate-ping opacity-60" />
              <div className="relative w-16 h-16 bg-blue-600 rounded-full flex items-center justify-center text-white shadow-lg shadow-blue-500/30">
                <Plane className="w-8 h-8 animate-bounce" />
              </div>
            </div>

            <h3 className="text-2xl font-black text-gray-900 tracking-tight mb-2">
              Issuing Your Flight Ticket
            </h3>
            <p className="text-sm text-gray-500 mb-6 leading-relaxed">
              Please do not close or refresh this page. We are finalizing your live reservation with the airline.
            </p>

            {/* Step Progress Tracker */}
            <div className="space-y-3 text-left bg-gray-50 p-4 rounded-2xl border border-gray-100 mb-6">
              <div className="flex items-center gap-3">
                <div className="w-6 h-6 rounded-full bg-green-500 text-white flex items-center justify-center text-xs font-bold shrink-0">
                  ✓
                </div>
                <div>
                  <p className="text-xs font-bold text-gray-800">Payment Processed</p>
                  <p className="text-[11px] text-gray-500">Transaction approved successfully</p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold shrink-0 transition-all ${
                  issuingStage === 'securing' || issuingStage === 'finalizing'
                    ? 'bg-blue-600 text-white animate-pulse'
                    : 'bg-gray-200 text-gray-500'
                }`}>
                  {issuingStage === 'finalizing' ? '✓' : '2'}
                </div>
                <div>
                  <p className="text-xs font-bold text-gray-800">Securing Airline PNR & Seats</p>
                  <p className="text-[11px] text-gray-500">Connecting directly to carrier system</p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold shrink-0 transition-all ${
                  issuingStage === 'finalizing'
                    ? 'bg-green-600 text-white animate-pulse'
                    : 'bg-gray-200 text-gray-500'
                }`}>
                  {issuingStage === 'finalizing' ? '✓' : '3'}
                </div>
                <div>
                  <p className="text-xs font-bold text-gray-800">Generating Official E-Ticket & Invoice</p>
                  <p className="text-[11px] text-gray-500">Preparing confirmed travel voucher</p>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-center gap-2 text-xs font-semibold text-blue-600">
              <span className="w-2 h-2 rounded-full bg-blue-600 animate-ping" />
              Almost done, redirecting to your E-Ticket...
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

