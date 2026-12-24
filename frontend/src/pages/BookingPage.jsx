import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useParams, useNavigate, useSearchParams, useLocation } from 'react-router-dom';
import { bookingAPI, farmhouseAPI, discountAPI } from '../api/axiosInstance';
import './BookingPage.css';

const DEFAULT_FARMHOUSE = {
  id: 1,
  name: 'Whispering Pines Luxury Farmhouse',
  location: 'Lonavala / Western Ghats',
  description: 'An idyllic 4-acre private estate with infinity pool, organic orchards, and panoramic mountain views.',
  pricePerDay: 5000,
  maxGuests: 15,
  bedrooms: 4,
  bathrooms: 4,
  rating: 4.9,
  reviewsCount: 128,
  imageUrl: 'https://images.unsplash.com/photo-1580587771525-78b9dba3b914?w=1200&auto=format&fit=crop&q=80',
};

const FACILITIES_LIST = [
  {
    id: 'pool',
    icon: '🏊‍♂️',
    title: 'Swimming Pool',
    tagline: 'Private Pool Access',
    desc: 'Crystal clear temperature-controlled private pool with poolside loungers & floats.',
    price: 1200,
    unit: 'flat rate',
    badge: 'Popular',
    image: 'https://images.unsplash.com/photo-1576013551627-0cc20b96c2a7?w=600&auto=format&fit=crop&q=80',
  },
  {
    id: 'dining',
    icon: '🍽️',
    title: 'Food and Dining',
    tagline: 'Farm-to-Table Meals',
    desc: 'Organic breakfast, lunch, high tea & chef-curated dinner buffet.',
    price: 1800,
    unit: 'per guest',
    badge: 'Organic',
    image: 'https://images.unsplash.com/photo-1555244162-803834f70033?w=600&auto=format&fit=crop&q=80',
  },
  {
    id: 'dj',
    icon: '🎵',
    title: 'DJ and Music',
    tagline: 'Sound & Lighting',
    desc: '2000W Bluetooth sound system, party laser lighting & karaoke microphones.',
    price: 2500,
    unit: 'per session',
    badge: 'Party',
    image: 'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=600&auto=format&fit=crop&q=80',
  },
  {
    id: 'bonfire',
    icon: '🔥',
    title: 'Bonfire',
    tagline: 'Evening Campfire',
    desc: 'Lawn campfire under starry skies with aromatic wood logs & marshmallows.',
    price: 900,
    unit: 'flat rate',
    badge: 'Cozy',
    image: 'https://images.unsplash.com/photo-1475483768296-6163e08872a1?w=600&auto=format&fit=crop&q=80',
  },
  {
    id: 'bbq',
    icon: '🍢',
    title: 'Live Lawn BBQ',
    tagline: 'Private Grill Master',
    desc: 'Open-air charcoal grill master with marinated skewers and artisan dips.',
    price: 1500,
    unit: 'per setup',
    badge: 'Gourmet',
    image: 'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?w=600&auto=format&fit=crop&q=80',
  },
  {
    id: 'cinema',
    icon: '🎬',
    title: 'Starlight Cinema',
    tagline: 'Outdoor Movie Night',
    desc: '150-inch lawn projection screen with plush bean bags and gourmet popcorn.',
    price: 1400,
    unit: 'per night',
    badge: 'Unique',
    image: 'https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?w=600&auto=format&fit=crop&q=80',
  },
];

const BOOKING_TYPES = [
  {
    id: 'DAY_PICNIC',
    label: 'Day Picnic',
    icon: '☀️',
    badge: '09:00 AM – 05:00 PM',
    defaultCheckInTime: '09:00',
    defaultCheckOutTime: '17:00',
    rateMultiplier: 0.60,
    timeSlotBackend: 'AM',
    description: 'Ideal for daytime pool gatherings, family picnics, and team retreats.',
  },
  {
    id: 'NIGHT_STAY',
    label: 'Night Stay',
    icon: '🌙',
    badge: '06:00 PM – 09:00 AM',
    defaultCheckInTime: '18:00',
    defaultCheckOutTime: '09:00',
    rateMultiplier: 0.75,
    timeSlotBackend: 'PM',
    description: 'Cozy overnight retreat with bonfire, stargazing, and morning birdsong.',
  },
  {
    id: 'FULL_DAY',
    label: 'Full Day & Night',
    icon: '🌟',
    badge: '24 Hours Luxury',
    defaultCheckInTime: '12:00',
    defaultCheckOutTime: '11:00',
    rateMultiplier: 1.00,
    timeSlotBackend: 'FULL_DAY',
    description: 'Complete 24-hour luxury estate experience with full private access.',
  },
];

const PAYMENT_METHODS = [
  { id: 'UPI', name: 'UPI Instant Pay', icon: '📱', desc: 'Google Pay, PhonePe, Paytm, BHIM' },
  { id: 'CARD', name: 'Credit / Debit Card', icon: '💳', desc: 'Visa, MasterCard, RuPay, Amex' },
  { id: 'NET_BANKING', name: 'Net Banking', icon: '🏦', desc: 'All Major Indian Banks' },
  { id: 'RAZORPAY', name: 'Razorpay Gateway', icon: '⚡', desc: 'One-click checkout & EMI' },
];

const SPECIAL_REQUEST_SUGGESTIONS = [
  '🎂 Birthday Celebration Decor',
  '🍾 Romantic Anniversary Setup',
  '🌱 Pure Jain / Satvik Meals',
  '🐶 Pet-Friendly Setup',
  '👶 Baby Cot & High Chair',
  '🪵 Extra Bonfire Logs',
];

function toDateString(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function formatReadableDate(dateStr) {
  if (!dateStr) return '—';
  const dt = new Date(`${dateStr}T00:00:00`);
  return dt.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

function daysUntilExpiry(validTo) {
  if (!validTo) return null;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const exp = new Date(`${validTo}T00:00:00`);
  const diff = Math.ceil((exp - today) / (1000 * 60 * 60 * 24));
  return diff;
}

function slotsConflict(existingSlot, requestedSlot) {
  const norm = (s) => {
    if (!s) return 'FULL_DAY';
    const u = s.toUpperCase();
    if (u === 'AM' || u === 'DAY') return 'DAY';
    if (u === 'PM' || u === 'NIGHT') return 'NIGHT';
    return 'FULL_DAY';
  };
  const a = norm(existingSlot);
  const b = norm(requestedSlot);
  if (a === 'FULL_DAY' || b === 'FULL_DAY') return true;
  return a === b;
}

export default function BookingPage({ user }) {
  const { farmhouseId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();

  const activeFarmhouseId = useMemo(() => Number(farmhouseId) || 1, [farmhouseId]);

  // Farmhouse Data
  const [farmhouse, setFarmhouse] = useState(DEFAULT_FARMHOUSE);
  const [loadingEstate, setLoadingEstate] = useState(true);

  const [currentStep, setCurrentStep] = useState(1);

  // Dates Setup
  const today = useMemo(() => new Date(), []);
  const todayStr = useMemo(() => toDateString(today), [today]);
  const tomorrowStr = useMemo(() => {
    const t = new Date();
    t.setDate(t.getDate() + 1);
    return toDateString(t);
  }, []);

  // Section 1: Guest Information
  const [fullName, setFullName] = useState(user?.name || '');
  const [emailAddress, setEmailAddress] = useState(user?.email || '');
  const [mobileNumber, setMobileNumber] = useState(user?.mobile || user?.phone || '');
  const [bookingType, setBookingType] = useState('FULL_DAY');

  // Section 2: Booking Details & Calendar
  const [checkInDate, setCheckInDate] = useState(todayStr);
  const [checkOutDate, setCheckOutDate] = useState(tomorrowStr);
  const [checkInTime, setCheckInTime] = useState('12:00');
  const [checkOutTime, setCheckOutTime] = useState('11:00');
  const [adults, setAdults] = useState(2);
  const [children, setChildren] = useState(0);
  const guestCount = adults + children;

  // Calendar month & booked slots
  const [calendarMonth, setCalendarMonth] = useState(() => new Date(today.getFullYear(), today.getMonth(), 1));
  const [bookedSlots, setBookedSlots] = useState([]);
  const [isCheckingAvailability, setIsCheckingAvailability] = useState(false);
  const [isAvailable, setIsAvailable] = useState(true);
  const [availabilityMessage, setAvailabilityMessage] = useState('Checking live availability...');

  // Section 3: Selected Facilities
  const [selectedFacilities, setSelectedFacilities] = useState({
    pool: false,
    dining: false,
    dj: false,
    bonfire: false,
    bbq: false,
    cinema: false,
  });

  // Section 4: Dynamic Discounts & Payment
  const [availableOffers, setAvailableOffers] = useState([]);
  const [loadingOffers, setLoadingOffers] = useState(true);
  const [couponCode, setCouponCode] = useState(searchParams.get('code') || '');
  const [appliedDiscount, setAppliedDiscount] = useState(null);
  const [discountError, setDiscountError] = useState('');
  const [discountSuccessMsg, setDiscountSuccessMsg] = useState('');
  const [validatingCoupon, setValidatingCoupon] = useState(false);

  const [paymentMethod, setPaymentMethod] = useState('UPI');
  const [specialRequests, setSpecialRequests] = useState('');

  // Submission / Modal States
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showRazorpayModal, setShowRazorpayModal] = useState(false);
  const [bookingConfirmed, setBookingConfirmed] = useState(false);
  const [confirmedBookingData, setConfirmedBookingData] = useState(null);
  const [errorMessage, setErrorMessage] = useState('');

  // Sync user info if user logs in
  useEffect(() => {
    if (user) {
      setFullName((prev) => prev || user.name || '');
      setEmailAddress((prev) => prev || user.email || '');
      setMobileNumber((prev) => prev || user.mobile || user.phone || '');
    }
  }, [user]);

  // Fetch Farmhouse details
  useEffect(() => {
    let cancelled = false;
    const fetchEstate = async () => {
      try {
        setLoadingEstate(true);
        const res = await farmhouseAPI.getFarmHouseById(activeFarmhouseId);
        if (!cancelled && res.data?.success && res.data.farmhouse) {
          const fh = res.data.farmhouse;
          setFarmhouse(fh);
          // Clamp guests if maxGuests is smaller than current default
          if (fh.maxGuests && adults + children > fh.maxGuests) {
            setAdults(Math.max(1, Math.min(2, fh.maxGuests)));
            setChildren(0);
          }
        }
      } catch (err) {
        console.warn('Could not fetch farmhouse details:', err.message);
      } finally {
        if (!cancelled) setLoadingEstate(false);
      }
    };
    fetchEstate();
    return () => { cancelled = true; };
  }, [activeFarmhouseId]);

  // Fetch Booked Calendar Slots
  const fetchCalendarSlots = useCallback(async () => {
    try {
      const res = await bookingAPI.getAvailabilityCalendar(activeFarmhouseId);
      if (res.data?.success && Array.isArray(res.data.bookedSlots)) {
        setBookedSlots(res.data.bookedSlots);
      }
    } catch {
      setBookedSlots([]);
    }
  }, [activeFarmhouseId]);

  useEffect(() => {
    fetchCalendarSlots();
  }, [fetchCalendarSlots]);

  // Fetch Dynamic Discounts for this Farmhouse
  useEffect(() => {
    let cancelled = false;
    const fetchOffers = async () => {
      setLoadingOffers(true);
      try {
        const res = await discountAPI.getDiscountsForFarmhouse(activeFarmhouseId);
        if (!cancelled && res.data?.success && Array.isArray(res.data.discounts)) {
          setAvailableOffers(res.data.discounts);
        } else if (!cancelled) {
          setAvailableOffers([]);
        }
      } catch {
        if (!cancelled) setAvailableOffers([]);
      } finally {
        if (!cancelled) setLoadingOffers(false);
      }
    };
    fetchOffers();
    return () => { cancelled = true; };
  }, [activeFarmhouseId]);

  // Pricing Calculation (matches backend BookingService formula)
  const pricing = useMemo(() => {
    const activeType = BOOKING_TYPES.find((b) => b.id === bookingType) || BOOKING_TYPES[2];
    const baseDailyRate = Number(farmhouse.pricePerDay || 5000);

    let nights = 1;
    if (bookingType === 'DAY_PICNIC') {
      nights = 1;
    } else if (checkInDate && checkOutDate) {
      const d1 = new Date(`${checkInDate}T00:00:00`);
      const d2 = new Date(`${checkOutDate}T00:00:00`);
      const diffDays = Math.ceil((d2.getTime() - d1.getTime()) / (1000 * 60 * 60 * 24));
      nights = Math.max(1, diffDays);
    }

    const stayBaseRate = Math.round(baseDailyRate * activeType.rateMultiplier * nights);

    let facilitiesCost = 0;
    const selectedFacilityItems = [];
    FACILITIES_LIST.forEach((f) => {
      if (selectedFacilities[f.id]) {
        const cost = f.id === 'dining' ? f.price * guestCount * nights : f.price;
        facilitiesCost += cost;
        selectedFacilityItems.push({ ...f, computedCost: cost });
      }
    });

    const subtotal = stayBaseRate + facilitiesCost;

    // Discount calculation
    let discountAmount = 0;
    if (appliedDiscount) {
      const minAmt = Number(appliedDiscount.minBookingAmount || 0);
      if (minAmt <= 0 || subtotal >= minAmt) {
        if (appliedDiscount.discountType === 'FIXED') {
          discountAmount = Math.min(subtotal, Math.round(Number(appliedDiscount.discountValue || 0)));
        } else {
          const pct = Number(appliedDiscount.discountPercent || 0);
          discountAmount = Math.round((subtotal * pct) / 100);
          const cap = Number(appliedDiscount.maxDiscountAmount || 0);
          if (cap > 0) {
            discountAmount = Math.min(discountAmount, Math.round(cap));
          }
        }
        discountAmount = Math.min(subtotal, Math.max(0, discountAmount));
      }
    }

    const discountedTotal = Math.max(0, subtotal - discountAmount);
    const gstAndTax = Math.round(discountedTotal * 0.12);
    const totalBookingAmount = discountedTotal + gstAndTax;
    const advancePayment = Math.round(totalBookingAmount * 0.30);
    const remainingAmount = totalBookingAmount - advancePayment;

    return {
      nights,
      stayBaseRate,
      facilitiesCost,
      selectedFacilityItems,
      subtotal,
      discountAmount,
      gstAndTax,
      totalBookingAmount,
      advancePayment,
      remainingAmount,
    };
  }, [farmhouse.pricePerDay, bookingType, checkInDate, checkOutDate, selectedFacilities, guestCount, appliedDiscount]);

  // If subtotal drops below appliedDiscount.minBookingAmount, auto-remove with notice
  useEffect(() => {
    if (appliedDiscount && appliedDiscount.minBookingAmount > 0 && pricing.subtotal < appliedDiscount.minBookingAmount) {
      setDiscountError(
        `Offer "${appliedDiscount.title}" requires a minimum booking of ₹${Math.round(appliedDiscount.minBookingAmount).toLocaleString('en-IN')} and was removed.`
      );
      setDiscountSuccessMsg('');
      setAppliedDiscount(null);
    }
  }, [pricing.subtotal, appliedDiscount]);

  // Auto-validate prefilled discount from URL ?code= or navigation state
  useEffect(() => {
    const prefilled = location.state?.prefilledDiscount;
    const urlCode = searchParams.get('code');
    if (appliedDiscount || loadingOffers) return;

    if (prefilled?.id) {
      validateAndApplyOffer({ discountId: prefilled.id }, true);
    } else if (urlCode) {
      validateAndApplyOffer({ discountCode: urlCode }, true);
    }
  }, [loadingOffers]); // run once when offers finish loading

  // Live Availability Check against backend
  useEffect(() => {
    let cancelled = false;
    const checkAvailability = async () => {
      if (!checkInDate) return;
      setIsCheckingAvailability(true);
      try {
        const activeType = BOOKING_TYPES.find((b) => b.id === bookingType);
        const timeSlot = activeType ? activeType.timeSlotBackend : 'FULL_DAY';
        const res = await bookingAPI.checkAvailability(
          activeFarmhouseId,
          checkInDate,
          bookingType === 'DAY_PICNIC' ? checkInDate : checkOutDate || checkInDate,
          timeSlot
        );
        if (!cancelled && res.data && res.data.available !== undefined) {
          setIsAvailable(res.data.available);
          setAvailabilityMessage(
            res.data.available
              ? 'Selected dates & stay slot are available'
              : 'These dates overlap an existing reservation. Please choose other dates.'
          );
        }
      } catch {
        if (!cancelled) {
          setIsAvailable(true);
          setAvailabilityMessage('Availability check ready');
        }
      } finally {
        if (!cancelled) setIsCheckingAvailability(false);
      }
    };

    const timer = setTimeout(checkAvailability, 300);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [activeFarmhouseId, checkInDate, checkOutDate, bookingType]);

  // Check if a single calendar date is booked for the currently selected bookingType
  const isDateBooked = useCallback(
    (dateStr) => {
      const activeType = BOOKING_TYPES.find((b) => b.id === bookingType);
      const reqSlot = activeType ? activeType.timeSlotBackend : 'FULL_DAY';
      return bookedSlots.some((b) => {
        if (!slotsConflict(b.timeSlot, reqSlot)) return false;
        if (b.startDate === b.endDate) {
          return dateStr === b.startDate;
        }
        // Multi-day booking: [startDate, endDate) occupies startDate up to day before endDate
        return dateStr >= b.startDate && dateStr < b.endDate;
      });
    },
    [bookedSlots, bookingType]
  );

  // Check if a range [startStr, endStr] contains any booked date
  const rangeHasBookedDate = useCallback(
    (startStr, endStr) => {
      if (!startStr || !endStr) return false;
      const cur = new Date(`${startStr}T00:00:00`);
      const end = new Date(`${endStr}T00:00:00`);
      while (cur < end) {
        if (isDateBooked(toDateString(cur))) return true;
        cur.setDate(cur.getDate() + 1);
      }
      return false;
    },
    [isDateBooked]
  );

  // Calendar days for current calendarMonth
  const calendarDays = useMemo(() => {
    const year = calendarMonth.getFullYear();
    const month = calendarMonth.getMonth();
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const arr = [];
    for (let i = 0; i < firstDay; i++) arr.push(null);
    for (let d = 1; d <= daysInMonth; d++) arr.push(new Date(year, month, d));
    return arr;
  }, [calendarMonth]);

  const handleCalendarDateClick = (dateStr) => {
    if (dateStr < todayStr || isDateBooked(dateStr)) return;
    setErrorMessage('');

    if (bookingType === 'DAY_PICNIC') {
      setCheckInDate(dateStr);
      setCheckOutDate(dateStr);
      return;
    }

    // If user clicks before current checkInDate or already has a complete range, start new selection
    if (!checkInDate || (checkInDate && checkOutDate && checkOutDate > checkInDate) || dateStr <= checkInDate) {
      const nextDay = new Date(`${dateStr}T00:00:00`);
      nextDay.setDate(nextDay.getDate() + 1);
      const nextDayStr = toDateString(nextDay);
      setCheckInDate(dateStr);
      setCheckOutDate(isDateBooked(nextDayStr) ? '' : nextDayStr);
    } else {
      // Choosing check-out date
      if (rangeHasBookedDate(checkInDate, dateStr)) {
        setErrorMessage('Your selected range includes already-booked dates. Please choose a clear range.');
        return;
      }
      setCheckOutDate(dateStr);
    }
  };

  const handleBookingTypeChange = (typeId) => {
    setBookingType(typeId);
    const bt = BOOKING_TYPES.find((b) => b.id === typeId);
    if (bt) {
      setCheckInTime(bt.defaultCheckInTime);
      setCheckOutTime(bt.defaultCheckOutTime);
      if (typeId === 'DAY_PICNIC') {
        setCheckOutDate(checkInDate);
      } else if (!checkOutDate || checkOutDate <= checkInDate) {
        const nextDay = new Date(`${checkInDate}T00:00:00`);
        nextDay.setDate(nextDay.getDate() + 1);
        setCheckOutDate(toDateString(nextDay));
      }
    }
  };

  const maxGuests = farmhouse.maxGuests || 15;

  const handleAdultsChange = (delta) => {
    setAdults((prev) => {
      const next = Math.max(1, prev + delta);
      if (next + children > maxGuests) return prev;
      return next;
    });
  };

  const handleChildrenChange = (delta) => {
    setChildren((prev) => {
      const next = Math.max(0, prev + delta);
      if (adults + next > maxGuests) return prev;
      return next;
    });
  };

  const toggleFacility = (facilityId) => {
    setSelectedFacilities((prev) => ({
      ...prev,
      [facilityId]: !prev[facilityId],
    }));
  };

  const handleAddRequestTag = (tag) => {
    if (!specialRequests.includes(tag)) {
      setSpecialRequests((prev) => (prev ? `${prev}, ${tag}` : tag));
    }
  };

  // Dynamic Discount Validation via Backend
  const validateAndApplyOffer = async ({ discountId = null, discountCode: code = null }, silent = false) => {
    if (!discountId && (!code || !code.trim())) {
      setDiscountError('Please enter a coupon code.');
      return;
    }

    // Prevent applying same discount multiple times
    if (
      appliedDiscount &&
      ((discountId && appliedDiscount.id === discountId) ||
        (code && appliedDiscount.discountCode && appliedDiscount.discountCode.toUpperCase() === code.trim().toUpperCase()))
    ) {
      if (!silent) {
        setDiscountError('This offer is already applied to your booking.');
      }
      return;
    }

    setValidatingCoupon(true);
    setDiscountError('');
    setDiscountSuccessMsg('');

    try {
      const res = await discountAPI.validateDiscount({
        farmhouseId: activeFarmhouseId,
        discountId,
        discountCode: code ? code.trim().toUpperCase() : null,
        bookingAmount: pricing.subtotal,
      });

      if (res.data?.success && res.data.discount) {
        setAppliedDiscount(res.data.discount);
        if (res.data.discount.discountCode) {
          setCouponCode(res.data.discount.discountCode);
        }
        setDiscountSuccessMsg(
          `Offer "${res.data.discount.title}" applied! You save ₹${Math.round(res.data.discountAmount || 0).toLocaleString('en-IN')}.`
        );
      }
    } catch (err) {
      if (!silent) {
        setDiscountError(err.response?.data?.message || 'Unable to apply this discount offer.');
      }
    } finally {
      setValidatingCoupon(false);
    }
  };

  const handleRemoveDiscount = () => {
    setAppliedDiscount(null);
    setCouponCode('');
    setDiscountError('');
    setDiscountSuccessMsg('');
  };

  const validateForm = () => {
    if (!fullName.trim()) {
      setErrorMessage('Please enter guest full name.');
      return false;
    }
    if (!mobileNumber.trim() || mobileNumber.length < 10) {
      setErrorMessage('Please provide a valid 10-digit mobile number.');
      return false;
    }
    if (!emailAddress.trim() || !emailAddress.includes('@')) {
      setErrorMessage('Please enter a valid email address.');
      return false;
    }
    if (!checkInDate || (bookingType !== 'DAY_PICNIC' && !checkOutDate)) {
      setErrorMessage('Please select valid check-in and check-out dates.');
      return false;
    }
    if (guestCount > maxGuests) {
      setErrorMessage(`Total guests (${guestCount}) cannot exceed the maximum capacity of ${maxGuests}.`);
      return false;
    }
    if (!isAvailable) {
      setErrorMessage('The selected dates are unavailable. Please pick available green dates.');
      return false;
    }
    setErrorMessage('');
    return true;
  };

  const handleProceedToPayment = () => {
    if (!validateForm()) {
      window.scrollTo({ top: 200, behavior: 'smooth' });
      return;
    }
    if (!user?.id) {
      navigate('/login', {
        state: { redirectTo: `/booking/${activeFarmhouseId}`, prefilledDiscount: appliedDiscount },
      });
      return;
    }
    setShowRazorpayModal(true);
  };

  const handleConfirmPaymentAndBooking = async () => {
    if (!user?.id) {
      setErrorMessage('Please sign in to complete your reservation.');
      setShowRazorpayModal(false);
      return;
    }

    setIsSubmitting(true);
    setErrorMessage('');

    const activeType = BOOKING_TYPES.find((b) => b.id === bookingType) || BOOKING_TYPES[2];
    const selectedFacilityKeys = Object.keys(selectedFacilities).filter((k) => selectedFacilities[k]);

    const payload = {
      farmHouseId: activeFarmhouseId,
      farmHouseName: farmhouse.name,
      startDate: checkInDate,
      endDate: bookingType === 'DAY_PICNIC' ? checkInDate : checkOutDate,
      timeSlot: activeType.timeSlotBackend,
      bookingType: activeType.id,
      numberOfGuests: guestCount,
      adults,
      children,
      selectedFacilities: selectedFacilityKeys.join(','),
      facilitiesAmount: pricing.facilitiesCost,
      discountId: appliedDiscount?.id || null,
      discountCode: appliedDiscount?.discountCode || null,
      totalPrice: pricing.totalBookingAmount,
      paymentMethod,
      specialRequirements: `Guest: ${fullName} (${mobileNumber}, ${emailAddress}) | Type: ${activeType.label} | Check-in: ${checkInTime}, Check-out: ${checkOutTime}${specialRequests ? ` | Notes: ${specialRequests}` : ''}`,
    };

    try {
      const res = await bookingAPI.createBooking(payload, user.id);
      const saved = res.data?.booking;
      if (!res.data?.success || !saved) {
        throw new Error(res.data?.message || 'Booking could not be confirmed.');
      }

      const confirmedData = {
        bookingId: `FB-${new Date().getFullYear()}-${saved.id}`,
        farmhouseName: saved.farmHouseName || farmhouse.name,
        location: farmhouse.location,
        guestName: fullName,
        guestEmail: emailAddress,
        guestPhone: mobileNumber,
        bookingType: activeType.label,
        checkInDate: saved.startDate || checkInDate,
        checkOutDate: saved.endDate || checkOutDate,
        checkInTime,
        checkOutTime,
        adults: saved.adults ?? adults,
        children: saved.children ?? children,
        totalGuests: saved.numberOfGuests ?? guestCount,
        facilities: pricing.selectedFacilityItems.map((f) => f.title),
        paymentMethod,
        baseAmount: saved.baseAmount ?? pricing.stayBaseRate,
        facilitiesAmount: saved.facilitiesAmount ?? pricing.facilitiesCost,
        discountAmount: saved.discountAmount ?? pricing.discountAmount,
        discountCode: saved.discountCode || appliedDiscount?.discountCode || null,
        taxAmount: saved.taxAmount ?? pricing.gstAndTax,
        totalAmount: saved.totalPrice ?? pricing.totalBookingAmount,
        advancePaid: saved.advanceAmount ?? pricing.advancePayment,
        remainingAmount: saved.remainingAmount ?? pricing.remainingAmount,
        specialRequests,
      };

      setConfirmedBookingData(confirmedData);
      setShowRazorpayModal(false);
      setBookingConfirmed(true);
      fetchCalendarSlots();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      const msg = err.response?.data?.message || err.message || 'Failed to complete booking. Please try again.';
      setErrorMessage(msg);
      setShowRazorpayModal(false);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Confirmation Voucher View
  if (bookingConfirmed && confirmedBookingData) {
    return (
      <div className="bk-luxury-page">
        <div className="bk-container bk-confirmation-wrap">
          <div className="bk-success-card">
            <div className="bk-success-header">
              <div className="bk-check-circle">✓</div>
              <span className="bk-badge-confirmed">Reservation Confirmed</span>
              <h1 className="bk-conf-title">Your Farmhouse Escape is Reserved</h1>
              <p className="bk-conf-subtitle">
                Confirmation details have been dispatched to <strong>{confirmedBookingData.guestEmail}</strong>.
              </p>
              <div className="bk-conf-id-box">
                <span className="bk-id-label">Official Booking Reference</span>
                <span className="bk-id-val">{confirmedBookingData.bookingId}</span>
              </div>
            </div>

            <div className="bk-conf-grid">
              <div className="bk-conf-box">
                <h3>🏡 Estate &amp; Stay Schedule</h3>
                <div className="bk-conf-row">
                  <span>Farmhouse</span>
                  <strong>{confirmedBookingData.farmhouseName}</strong>
                </div>
                <div className="bk-conf-row">
                  <span>Location</span>
                  <span>{confirmedBookingData.location}</span>
                </div>
                <div className="bk-conf-row">
                  <span>Stay Type</span>
                  <span className="bk-tag-highlight">{confirmedBookingData.bookingType}</span>
                </div>
                <div className="bk-conf-row">
                  <span>Check-in</span>
                  <strong>{formatReadableDate(confirmedBookingData.checkInDate)} at {confirmedBookingData.checkInTime}</strong>
                </div>
                <div className="bk-conf-row">
                  <span>Check-out</span>
                  <strong>{formatReadableDate(confirmedBookingData.checkOutDate)} at {confirmedBookingData.checkOutTime}</strong>
                </div>
                <div className="bk-conf-row">
                  <span>Guests</span>
                  <span>{confirmedBookingData.totalGuests} ({confirmedBookingData.adults} Adults, {confirmedBookingData.children} Children)</span>
                </div>
              </div>

              <div className="bk-conf-box">
                <h3>💳 Verified Payment Breakdown</h3>
                <div className="bk-conf-row">
                  <span>Guest Name</span>
                  <strong>{confirmedBookingData.guestName}</strong>
                </div>
                <div className="bk-conf-row">
                  <span>Base Stay</span>
                  <span>₹ {Math.round(confirmedBookingData.baseAmount).toLocaleString('en-IN')}</span>
                </div>
                {confirmedBookingData.facilitiesAmount > 0 && (
                  <div className="bk-conf-row">
                    <span>Facilities</span>
                    <span>+ ₹ {Math.round(confirmedBookingData.facilitiesAmount).toLocaleString('en-IN')}</span>
                  </div>
                )}
                {confirmedBookingData.discountAmount > 0 && (
                  <div className="bk-conf-row bk-green-row">
                    <span>Discount {confirmedBookingData.discountCode ? `(${confirmedBookingData.discountCode})` : ''}</span>
                    <strong>- ₹ {Math.round(confirmedBookingData.discountAmount).toLocaleString('en-IN')}</strong>
                  </div>
                )}
                <div className="bk-conf-row">
                  <span>GST &amp; Taxes (12%)</span>
                  <span>+ ₹ {Math.round(confirmedBookingData.taxAmount).toLocaleString('en-IN')}</span>
                </div>
                <div className="bk-conf-row">
                  <span>Final Booking Amount</span>
                  <strong>₹ {Math.round(confirmedBookingData.totalAmount).toLocaleString('en-IN')}</strong>
                </div>
                <div className="bk-conf-row bk-advance-highlight">
                  <span>Advance Paid (30%)</span>
                  <strong className="bk-green-text">₹ {Math.round(confirmedBookingData.advancePaid).toLocaleString('en-IN')}</strong>
                </div>
                <div className="bk-conf-row bk-remaining-highlight">
                  <span>Remaining at Check-in (70%)</span>
                  <strong>₹ {Math.round(confirmedBookingData.remainingAmount).toLocaleString('en-IN')}</strong>
                </div>
              </div>
            </div>

            {confirmedBookingData.facilities.length > 0 && (
              <div className="bk-conf-facilities-box">
                <h4>✨ Selected Facilities &amp; Amenities</h4>
                <div className="bk-conf-fac-chips">
                  {confirmedBookingData.facilities.map((fac, idx) => (
                    <span key={idx} className="bk-fac-chip">✓ {fac}</span>
                  ))}
                </div>
              </div>
            )}

            <div className="bk-conf-actions">
              <button type="button" className="bk-btn-secondary" onClick={() => window.print()}>
                🖨️ Print Voucher
              </button>
              <button type="button" className="bk-btn-primary" onClick={() => navigate('/my-bookings')}>
                View My Bookings ➔
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bk-luxury-page">
      {/* ── Top Luxury Header & Progress Indicator ── */}
      <header className="bk-hero-header">
        <div className="bk-container">
          <div className="bk-hero-top">
            <span className="bk-hero-pill">🌿 Private Estate Reservation</span>
            <h1 className="bk-hero-title">Reserve Your Farmhouse Stay</h1>
            <p className="bk-hero-sub">
              Curate your dates, private amenities, and eligible seasonal offers with instant confirmation.
            </p>
          </div>

          {/* 4-Step Progress Indicator */}
          <nav className="bk-stepper-bar" aria-label="Booking Steps">
            {[
              { num: 1, label: 'Guest Information', icon: '👤' },
              { num: 2, label: 'Dates & Guests', icon: '📅' },
              { num: 3, label: 'Facilities & Amenities', icon: '✨' },
              { num: 4, label: 'Offers & Payment', icon: '💳' },
            ].map((s) => (
              <button
                key={s.num}
                type="button"
                className={`bk-step-pill ${currentStep === s.num ? 'active' : ''} ${currentStep > s.num ? 'completed' : ''}`}
                onClick={() => setCurrentStep(s.num)}
              >
                <span className="bk-step-circle">{currentStep > s.num ? '✓' : s.num}</span>
                <span className="bk-step-label">{s.label}</span>
              </button>
            ))}
          </nav>
        </div>
      </header>

      {/* ── Split-Screen Main Layout ── */}
      <main className="bk-container bk-split-layout">
        {/* LEFT SECTION: Farmhouse Preview + 4-Step Booking Form */}
        <div className="bk-left-column">
          {/* Farmhouse Preview Card */}
          <div className="bk-estate-banner">
            <div className="bk-estate-img-box">
              <img
                src={farmhouse.imageUrl || DEFAULT_FARMHOUSE.imageUrl}
                alt={farmhouse.name}
                onError={(e) => { e.target.src = DEFAULT_FARMHOUSE.imageUrl; }}
              />
              <span className="bk-estate-rate-badge">
                ₹ {Number(farmhouse.pricePerDay || 5000).toLocaleString('en-IN')} / day
              </span>
            </div>
            <div className="bk-estate-meta">
              <div className="bk-estate-tags">
                <span className="bk-gold-tag">★ {farmhouse.rating || 4.9} Verified Estate</span>
                <span className="bk-loc-tag">📍 {farmhouse.location}</span>
              </div>
              <h2>{loadingEstate ? 'Loading estate...' : farmhouse.name}</h2>
              <p className="bk-estate-desc">{farmhouse.description}</p>
              <div className="bk-estate-specs">
                <span>👥 Max {maxGuests} Guests</span>
                {farmhouse.bedrooms && <span>🛏️ {farmhouse.bedrooms} Bedrooms</span>}
                {farmhouse.bathrooms && <span>🚿 {farmhouse.bathrooms} Baths</span>}
              </div>
            </div>
          </div>

          {errorMessage && (
            <div className="bk-error-banner" role="alert">
              <span>⚠️</span>
              <p>{errorMessage}</p>
              <button type="button" onClick={() => setErrorMessage('')}>✕</button>
            </div>
          )}

          {/* STEP 1: GUEST INFORMATION & STAY TYPE */}
          {currentStep === 1 && (
            <section className="bk-glass-card bk-fade-in">
              <div className="bk-card-header">
                <div>
                  <span className="bk-eyebrow">Step 1 of 4</span>
                  <h3>Guest Information &amp; Stay Type</h3>
                </div>
                <span className="bk-soft-badge">Primary Contact</span>
              </div>

              <div className="bk-form-grid">
                <div className="bk-field">
                  <label htmlFor="fullName">Full Name *</label>
                  <input
                    id="fullName"
                    type="text"
                    placeholder="e.g. Aarav Sharma"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                  />
                </div>

                <div className="bk-field">
                  <label htmlFor="mobileNumber">Mobile Number *</label>
                  <div className="bk-phone-input">
                    <span>+91</span>
                    <input
                      id="mobileNumber"
                      type="tel"
                      maxLength={10}
                      placeholder="10-digit mobile"
                      value={mobileNumber}
                      onChange={(e) => setMobileNumber(e.target.value.replace(/\D/g, ''))}
                    />
                  </div>
                </div>

                <div className="bk-field bk-span-2">
                  <label htmlFor="emailAddress">Email Address *</label>
                  <input
                    id="emailAddress"
                    type="email"
                    placeholder="you@example.com"
                    value={emailAddress}
                    onChange={(e) => setEmailAddress(e.target.value)}
                  />
                </div>
              </div>

              <div className="bk-sub-block">
                <label className="bk-block-label">Select Stay Type *</label>
                <div className="bk-stay-type-grid">
                  {BOOKING_TYPES.map((bt) => (
                    <button
                      key={bt.id}
                      type="button"
                      className={`bk-stay-card ${bookingType === bt.id ? 'selected' : ''}`}
                      onClick={() => handleBookingTypeChange(bt.id)}
                    >
                      <div className="bk-stay-top">
                        <span className="bk-stay-icon">{bt.icon}</span>
                        <span className="bk-stay-time">{bt.badge}</span>
                      </div>
                      <h4>{bt.label}</h4>
                      <p>{bt.description}</p>
                      <span className="bk-stay-mult">{Math.round(bt.rateMultiplier * 100)}% of Daily Rate</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="bk-card-footer">
                <div />
                <button
                  type="button"
                  className="bk-btn-primary"
                  onClick={() => {
                    if (!fullName.trim() || mobileNumber.length < 10 || !emailAddress.includes('@')) {
                      setErrorMessage('Please enter a valid name, 10-digit mobile number, and email address.');
                      return;
                    }
                    setErrorMessage('');
                    setCurrentStep(2);
                  }}
                >
                  Continue to Dates &amp; Guests ➔
                </button>
              </div>
            </section>
          )}

          {/* STEP 2: BOOKING CALENDAR, DATES & GUEST COUNT */}
          {currentStep === 2 && (
            <section className="bk-glass-card bk-fade-in">
              <div className="bk-card-header">
                <div>
                  <span className="bk-eyebrow">Step 2 of 4</span>
                  <h3>Booking Calendar &amp; Guest Count</h3>
                </div>
                <div className={`bk-live-status ${isAvailable ? 'ok' : 'busy'}`}>
                  <span className="bk-dot" />
                  <span>{isCheckingAvailability ? 'Checking...' : availabilityMessage}</span>
                </div>
              </div>

              {/* Interactive Availability Calendar */}
              <div className="bk-calendar-box">
                <div className="bk-cal-toolbar">
                  <button
                    type="button"
                    className="bk-cal-nav"
                    onClick={() => setCalendarMonth((m) => new Date(m.getFullYear(), m.getMonth() - 1, 1))}
                  >
                    ‹
                  </button>
                  <h4>{calendarMonth.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })}</h4>
                  <button
                    type="button"
                    className="bk-cal-nav"
                    onClick={() => setCalendarMonth((m) => new Date(m.getFullYear(), m.getMonth() + 1, 1))}
                  >
                    ›
                  </button>
                </div>

                <div className="bk-cal-grid">
                  {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
                    <div key={d} className="bk-cal-weekday">{d}</div>
                  ))}
                  {calendarDays.map((dateObj, idx) => {
                    if (!dateObj) return <div key={`empty-${idx}`} className="bk-cal-empty" />;
                    const dateStr = toDateString(dateObj);
                    const past = dateStr < todayStr;
                    const booked = isDateBooked(dateStr);
                    const isStart = dateStr === checkInDate;
                    const isEnd = bookingType !== 'DAY_PICNIC' && dateStr === checkOutDate;
                    const inRange =
                      bookingType !== 'DAY_PICNIC' &&
                      checkInDate &&
                      checkOutDate &&
                      dateStr > checkInDate &&
                      dateStr < checkOutDate;

                    let stateClass = 'available';
                    if (past) stateClass = 'past';
                    else if (booked) stateClass = 'booked';
                    else if (isStart || isEnd) stateClass = 'selected';
                    else if (inRange) stateClass = 'in-range';

                    return (
                      <button
                        key={dateStr}
                        type="button"
                        disabled={past || booked}
                        className={`bk-cal-day ${stateClass}`}
                        onClick={() => handleCalendarDateClick(dateStr)}
                        title={booked ? 'Already booked' : past ? 'Past date' : 'Available'}
                      >
                        <span>{dateObj.getDate()}</span>
                        {booked && !past && <small>Booked</small>}
                      </button>
                    );
                  })}
                </div>

                <div className="bk-cal-legend">
                  <span><i className="sw-avail" /> Available</span>
                  <span><i className="sw-booked" /> Booked / Unavailable</span>
                  <span><i className="sw-selected" /> Selected</span>
                  <span><i className="sw-range" /> Stay Range</span>
                </div>
              </div>

              {/* Date & Time Inputs */}
              <div className="bk-form-grid">
                <div className="bk-field">
                  <label htmlFor="checkInDate">Check-in Date *</label>
                  <input
                    id="checkInDate"
                    type="date"
                    min={todayStr}
                    value={checkInDate}
                    onChange={(e) => {
                      const val = e.target.value;
                      if (isDateBooked(val)) {
                        setErrorMessage('That check-in date is already booked.');
                        return;
                      }
                      setErrorMessage('');
                      setCheckInDate(val);
                      if (bookingType === 'DAY_PICNIC') {
                        setCheckOutDate(val);
                      } else if (!checkOutDate || val >= checkOutDate) {
                        const nxt = new Date(`${val}T00:00:00`);
                        nxt.setDate(nxt.getDate() + 1);
                        setCheckOutDate(toDateString(nxt));
                      }
                    }}
                  />
                </div>

                <div className="bk-field">
                  <label htmlFor="checkOutDate">Check-out Date *</label>
                  <input
                    id="checkOutDate"
                    type="date"
                    min={checkInDate || todayStr}
                    disabled={bookingType === 'DAY_PICNIC'}
                    value={checkOutDate}
                    onChange={(e) => {
                      const val = e.target.value;
                      if (rangeHasBookedDate(checkInDate, val)) {
                        setErrorMessage('Selected range overlaps an existing booking.');
                        return;
                      }
                      setErrorMessage('');
                      setCheckOutDate(val);
                    }}
                  />
                </div>

                <div className="bk-field">
                  <label htmlFor="checkInTime">Check-in Time</label>
                  <input
                    id="checkInTime"
                    type="time"
                    value={checkInTime}
                    onChange={(e) => setCheckInTime(e.target.value)}
                  />
                </div>

                <div className="bk-field">
                  <label htmlFor="checkOutTime">Check-out Time</label>
                  <input
                    id="checkOutTime"
                    type="time"
                    value={checkOutTime}
                    onChange={(e) => setCheckOutTime(e.target.value)}
                  />
                </div>
              </div>

              {/* Guest Counter Cards */}
              <div className="bk-sub-block">
                <div className="bk-guest-header">
                  <label className="bk-block-label">Guest Party Selection</label>
                  <span className="bk-capacity-pill">
                    {guestCount} / {maxGuests} Max Guests
                  </span>
                </div>

                <div className="bk-guest-counters">
                  <div className="bk-counter-card">
                    <div>
                      <strong>Adults</strong>
                      <span>Ages 12+ years</span>
                    </div>
                    <div className="bk-stepper">
                      <button type="button" onClick={() => handleAdultsChange(-1)} disabled={adults <= 1}>−</button>
                      <span>{adults}</span>
                      <button type="button" onClick={() => handleAdultsChange(1)} disabled={guestCount >= maxGuests}>+</button>
                    </div>
                  </div>

                  <div className="bk-counter-card">
                    <div>
                      <strong>Children</strong>
                      <span>Ages 0–11 years</span>
                    </div>
                    <div className="bk-stepper">
                      <button type="button" onClick={() => handleChildrenChange(-1)} disabled={children <= 0}>−</button>
                      <span>{children}</span>
                      <button type="button" onClick={() => handleChildrenChange(1)} disabled={guestCount >= maxGuests}>+</button>
                    </div>
                  </div>
                </div>
              </div>

              <div className="bk-card-footer">
                <button type="button" className="bk-btn-secondary" onClick={() => setCurrentStep(1)}>
                  ‹ Back
                </button>
                <button
                  type="button"
                  className="bk-btn-primary"
                  onClick={() => {
                    if (!isAvailable) {
                      setErrorMessage('Please select available dates before continuing.');
                      return;
                    }
                    setErrorMessage('');
                    setCurrentStep(3);
                  }}
                >
                  Continue to Facilities ➔
                </button>
              </div>
            </section>
          )}

          {/* STEP 3: FACILITIES & AMENITIES */}
          {currentStep === 3 && (
            <section className="bk-glass-card bk-fade-in">
              <div className="bk-card-header">
                <div>
                  <span className="bk-eyebrow">Step 3 of 4</span>
                  <h3>Curated Facilities &amp; Amenities</h3>
                </div>
                <span className="bk-soft-badge">
                  {pricing.selectedFacilityItems.length} Selected
                </span>
              </div>

              <div className="bk-facilities-grid">
                {FACILITIES_LIST.map((fac) => {
                  const isChecked = Boolean(selectedFacilities[fac.id]);
                  return (
                    <div
                      key={fac.id}
                      role="button"
                      tabIndex={0}
                      className={`bk-facility-card ${isChecked ? 'active' : ''}`}
                      onClick={() => toggleFacility(fac.id)}
                      onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggleFacility(fac.id); } }}
                    >
                      <div className="bk-fac-img-wrap">
                        <img src={fac.image} alt={fac.title} />
                        <span className="bk-fac-badge">{fac.badge}</span>
                        <span className={`bk-fac-check ${isChecked ? 'checked' : ''}`}>
                          {isChecked ? '✓ Added' : '+ Add'}
                        </span>
                      </div>
                      <div className="bk-fac-body">
                        <div className="bk-fac-title-row">
                          <span className="bk-fac-ico">{fac.icon}</span>
                          <div>
                            <h4>{fac.title}</h4>
                            <span className="bk-fac-tag">{fac.tagline}</span>
                          </div>
                        </div>
                        <p>{fac.desc}</p>
                        <div className="bk-fac-price-row">
                          <strong>+ ₹ {fac.price.toLocaleString('en-IN')}</strong>
                          <span>/ {fac.unit}</span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="bk-card-footer">
                <button type="button" className="bk-btn-secondary" onClick={() => setCurrentStep(2)}>
                  ‹ Back
                </button>
                <button type="button" className="bk-btn-primary" onClick={() => setCurrentStep(4)}>
                  Continue to Offers &amp; Payment ➔
                </button>
              </div>
            </section>
          )}

          {/* STEP 4: SMART DYNAMIC DISCOUNTS, PAYMENT & SPECIAL REQUESTS */}
          {currentStep === 4 && (
            <section className="bk-glass-card bk-fade-in">
              <div className="bk-card-header">
                <div>
                  <span className="bk-eyebrow">Step 4 of 4</span>
                  <h3>Exclusive Offers &amp; Payment</h3>
                </div>
                <span className="bk-soft-badge">🔒 256-Bit Encrypted</span>
              </div>

              {/* Smart Dynamic Discount Section */}
              <div className="bk-offers-panel">
                <div className="bk-offers-heading">
                  <h4>✨ Special Offers for This Farmhouse</h4>
                  <p>Live offers fetched directly from our farmhouse promotions</p>
                </div>

                {loadingOffers ? (
                  <div className="bk-offers-loading">Checking eligible offers...</div>
                ) : availableOffers.length === 0 ? (
                  <div className="bk-no-offers-box">
                    <span>🏷️</span>
                    <p>No special offers available for this farmhouse right now</p>
                  </div>
                ) : (
                  <div className="bk-offers-grid">
                    {availableOffers.map((offer) => {
                      const isFixed = offer.discountType === 'FIXED';
                      const offerLabel = isFixed
                        ? `₹${Math.round(offer.discountValue || 0).toLocaleString('en-IN')} OFF`
                        : `${offer.discountPercent}% OFF`;
                      const minOrder = Number(offer.minBookingAmount || 0);
                      const meetsMin = minOrder <= 0 || pricing.subtotal >= minOrder;
                      const isApplied = appliedDiscount?.id === offer.id;
                      const daysLeft = daysUntilExpiry(offer.validTo);
                      const isLimitedTime = daysLeft !== null && daysLeft >= 0 && daysLeft <= 5;
                      const remainingUses = offer.usageLimit
                        ? Math.max(0, offer.usageLimit - (offer.usedCount || 0))
                        : null;

                      return (
                        <div key={offer.id} className={`bk-offer-card ${isApplied ? 'applied' : ''}`}>
                          <div className="bk-offer-top">
                            <span className="bk-offer-eyebrow">Special Offer Just for You!</span>
                            {isLimitedTime && (
                              <span className="bk-limited-badge">
                                ⏳ {daysLeft === 0 ? 'Ends Today' : `Ends in ${daysLeft}d`}
                              </span>
                            )}
                          </div>

                          <div className="bk-offer-value">{offerLabel}</div>
                          <h5 className="bk-offer-title">{offer.title}</h5>
                          {offer.description && <p className="bk-offer-desc">{offer.description}</p>}

                          {offer.discountCode && (
                            <div className="bk-offer-code-pill">
                              <span>Coupon:</span>
                              <code>{offer.discountCode}</code>
                            </div>
                          )}

                          <div className="bk-offer-conditions">
                            {offer.validTo && (
                              <span>📅 Valid till {formatReadableDate(offer.validTo)}</span>
                            )}
                            {minOrder > 0 && (
                              <span className={meetsMin ? 'cond-met' : 'cond-unmet'}>
                                💳 Min. booking: ₹{minOrder.toLocaleString('en-IN')}
                              </span>
                            )}
                            {offer.maxDiscountAmount > 0 && !isFixed && (
                              <span>🎯 Up to ₹{Math.round(offer.maxDiscountAmount).toLocaleString('en-IN')}</span>
                            )}
                            {remainingUses !== null && (
                              <span>🎟️ {remainingUses} uses left</span>
                            )}
                            {offer.specialOffer && (
                              <span>🎁 {offer.specialOffer}</span>
                            )}
                          </div>

                          <div className="bk-offer-action">
                            {isApplied ? (
                              <div className="bk-offer-applied-row">
                                <span className="bk-applied-pill">
                                  ✓ Applied (Saved ₹{pricing.discountAmount.toLocaleString('en-IN')})
                                </span>
                                <button type="button" className="bk-remove-offer-btn" onClick={handleRemoveDiscount}>
                                  Remove
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                className="bk-apply-offer-btn"
                                disabled={!meetsMin || validatingCoupon}
                                onClick={() => validateAndApplyOffer({ discountId: offer.id })}
                              >
                                {!meetsMin
                                  ? `Add ₹${Math.round(minOrder - pricing.subtotal).toLocaleString('en-IN')} more to unlock`
                                  : validatingCoupon
                                  ? 'Applying...'
                                  : 'Apply Offer'}
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Manual Coupon Code Input */}
                <div className="bk-coupon-manual">
                  <label htmlFor="couponCodeInput">Have a Coupon Code?</label>
                  <div className="bk-coupon-row">
                    <input
                      id="couponCodeInput"
                      type="text"
                      placeholder="Enter coupon code"
                      value={couponCode}
                      onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                    />
                    <button
                      type="button"
                      disabled={validatingCoupon || !couponCode.trim()}
                      onClick={() => validateAndApplyOffer({ discountCode: couponCode })}
                    >
                      {validatingCoupon ? 'Checking...' : 'Apply Code'}
                    </button>
                  </div>
                  {discountError && <p className="bk-coupon-err">{discountError}</p>}
                  {discountSuccessMsg && <p className="bk-coupon-ok">{discountSuccessMsg}</p>}
                </div>
              </div>

              {/* Payment Method Selection */}
              <div className="bk-sub-block">
                <label className="bk-block-label">Payment Method</label>
                <div className="bk-payment-grid">
                  {PAYMENT_METHODS.map((pm) => (
                    <button
                      key={pm.id}
                      type="button"
                      className={`bk-payment-card ${paymentMethod === pm.id ? 'active' : ''}`}
                      onClick={() => setPaymentMethod(pm.id)}
                    >
                      <span className="bk-pm-ico">{pm.icon}</span>
                      <div>
                        <strong>{pm.name}</strong>
                        <small>{pm.desc}</small>
                      </div>
                      <span className={`bk-pm-radio ${paymentMethod === pm.id ? 'checked' : ''}`} />
                    </button>
                  ))}
                </div>
              </div>

              {/* Special Requests */}
              <div className="bk-sub-block">
                <label htmlFor="specialRequests" className="bk-block-label">
                  Special Requests (Optional)
                </label>
                <textarea
                  id="specialRequests"
                  rows={3}
                  className="bk-textarea"
                  placeholder="Celebration decor, dietary preferences, late check-in, or pet arrangements..."
                  value={specialRequests}
                  onChange={(e) => setSpecialRequests(e.target.value)}
                />
                <div className="bk-request-pills">
                  {SPECIAL_REQUEST_SUGGESTIONS.map((tag) => (
                    <button key={tag} type="button" onClick={() => handleAddRequestTag(tag)}>
                      + {tag}
                    </button>
                  ))}
                </div>
              </div>

              <div className="bk-card-footer">
                <button type="button" className="bk-btn-secondary" onClick={() => setCurrentStep(3)}>
                  ‹ Back to Facilities
                </button>
                <button type="button" className="bk-btn-primary bk-btn-pay" onClick={handleProceedToPayment}>
                  {user?.id
                    ? `Pay ₹ ${pricing.advancePayment.toLocaleString('en-IN')} Advance & Confirm 🔒`
                    : 'Sign In to Confirm Booking ➔'}
                </button>
              </div>
            </section>
          )}
        </div>

        {/* RIGHT SECTION: STICKY BOOKING SUMMARY */}
        <aside className="bk-right-column">
          <div className="bk-summary-card">
            <div className="bk-sum-head">
              <h3>Booking Summary</h3>
              <span className="bk-sum-type-pill">
                {BOOKING_TYPES.find((b) => b.id === bookingType)?.label}
              </span>
            </div>

            <div className="bk-sum-estate">
              <img
                src={farmhouse.imageUrl || DEFAULT_FARMHOUSE.imageUrl}
                alt={farmhouse.name}
                onError={(e) => { e.target.src = DEFAULT_FARMHOUSE.imageUrl; }}
              />
              <div>
                <h4>{farmhouse.name}</h4>
                <p>📍 {farmhouse.location}</p>
              </div>
            </div>

            <div className="bk-sum-meta">
              <div className="bk-sum-row">
                <span>📅 Dates</span>
                <strong>
                  {formatReadableDate(checkInDate)}
                  {bookingType !== 'DAY_PICNIC' && checkOutDate ? ` → ${formatReadableDate(checkOutDate)}` : ''}
                </strong>
              </div>
              <div className="bk-sum-row">
                <span>⏰ Timings</span>
                <strong>{checkInTime} – {checkOutTime}</strong>
              </div>
              <div className="bk-sum-row">
                <span>👥 Guests</span>
                <strong>{guestCount} ({adults} Adults, {children} Children)</strong>
              </div>
            </div>

            {pricing.selectedFacilityItems.length > 0 && (
              <div className="bk-sum-facilities">
                <span className="bk-sf-title">✨ Selected Facilities</span>
                <ul>
                  {pricing.selectedFacilityItems.map((item) => (
                    <li key={item.id}>
                      <span>{item.icon} {item.title}</span>
                      <span>₹ {item.computedCost.toLocaleString('en-IN')}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="bk-sum-divider" />

            <div className="bk-price-lines">
              <div className="bk-pl-row">
                <span>Base Stay ({pricing.nights} {pricing.nights === 1 ? 'day' : 'nights'})</span>
                <span>₹ {pricing.stayBaseRate.toLocaleString('en-IN')}</span>
              </div>
              <div className="bk-pl-row">
                <span>Facilities &amp; Amenities</span>
                <span>+ ₹ {pricing.facilitiesCost.toLocaleString('en-IN')}</span>
              </div>
              {pricing.discountAmount > 0 && (
                <div className="bk-pl-row bk-discount-line">
                  <span>
                    🏷️ Discount {appliedDiscount?.discountCode ? `(${appliedDiscount.discountCode})` : ''}
                  </span>
                  <strong>- ₹ {pricing.discountAmount.toLocaleString('en-IN')}</strong>
                </div>
              )}
              <div className="bk-pl-row">
                <span>Taxes &amp; GST (12%)</span>
                <span>+ ₹ {pricing.gstAndTax.toLocaleString('en-IN')}</span>
              </div>
            </div>

            <div className="bk-sum-divider" />

            <div className="bk-final-total">
              <span>Final Booking Amount</span>
              <strong>₹ {pricing.totalBookingAmount.toLocaleString('en-IN')}</strong>
            </div>

            <div className="bk-split-pay-box">
              <div className="bk-sp-col">
                <small>Advance Payment (30%)</small>
                <strong className="bk-sp-emerald">₹ {pricing.advancePayment.toLocaleString('en-IN')}</strong>
                <span>Pay now to lock dates</span>
              </div>
              <div className="bk-sp-sep" />
              <div className="bk-sp-col">
                <small>Remaining (70%)</small>
                <strong>₹ {pricing.remainingAmount.toLocaleString('en-IN')}</strong>
                <span>Pay at check-in</span>
              </div>
            </div>

            <p className="bk-sum-note">
              🛡️ Final pricing &amp; discount eligibility are verified on our server before confirmation.
            </p>
          </div>
        </aside>
      </main>

      {/* Payment Confirmation Modal */}
      {showRazorpayModal && (
        <div className="bk-modal-backdrop" onClick={(e) => e.target === e.currentTarget && !isSubmitting && setShowRazorpayModal(false)}>
          <div className="bk-modal-card">
            <div className="bk-modal-head">
              <div>
                <span className="bk-rzp-tag">⚡ Secure Checkout</span>
                <h3>Complete Advance Payment</h3>
              </div>
              <button type="button" disabled={isSubmitting} onClick={() => setShowRazorpayModal(false)}>✕</button>
            </div>
            <div className="bk-modal-body">
              <div className="bk-modal-summary">
                <span>{farmhouse.name}</span>
                <strong>₹ {pricing.advancePayment.toLocaleString('en-IN')}</strong>
                <small>30% Advance of ₹{pricing.totalBookingAmount.toLocaleString('en-IN')} total</small>
              </div>
              <p className="bk-modal-method">
                Payment Method: <strong>{PAYMENT_METHODS.find((p) => p.id === paymentMethod)?.name}</strong>
              </p>
              <div className="bk-modal-actions">
                <button type="button" className="bk-btn-secondary" disabled={isSubmitting} onClick={() => setShowRazorpayModal(false)}>
                  Cancel
                </button>
                <button type="button" className="bk-btn-primary" disabled={isSubmitting} onClick={handleConfirmPaymentAndBooking}>
                  {isSubmitting ? 'Verifying & Confirming...' : `Confirm & Pay ₹ ${pricing.advancePayment.toLocaleString('en-IN')}`}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
