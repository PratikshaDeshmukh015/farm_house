import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CalendarCheck,
  Check,
  Headset,
  Heart,
  House,
  Leaf,
  LockKeyhole,
  PartyPopper,
  Search,
  ShieldCheck,
  Star,
  Users,
  Wallet,
} from 'lucide-react';
import { discountAPI, farmhouseAPI, reviewAPI } from '../api/axiosInstance';
import './About.css';

const icons = {
  arrow: ArrowRight,
  calendar: CalendarCheck,
  check: Check,
  heart: Heart,
  home: House,
  leaf: Leaf,
  lock: LockKeyhole,
  party: PartyPopper,
  search: Search,
  shield: ShieldCheck,
  star: Star,
  support: Headset,
  users: Users,
  wallet: Wallet,
};

function Icon({ name, size = 22, className = '' }) {
  const IconComponent = icons[name];
  return <IconComponent aria-hidden="true" className={className} size={size} strokeWidth={1.7} />;
}

const escapeCategories = [
  {
    title: 'Family getaways',
    description: 'Room to slow down, reconnect and make the little moments count.',
    image: 'https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=900&q=85',
    icon: 'home',
  },
  {
    title: 'Friends & parties',
    description: 'Gather your favourite people for a change of scene and a little fun.',
    image: 'https://images.unsplash.com/photo-1519671482749-fd09be7ccebf?auto=format&fit=crop&w=900&q=85',
    icon: 'party',
  },
  {
    title: 'Romantic escapes',
    description: 'Find a quiet corner of the countryside and make it yours.',
    image: 'https://images.unsplash.com/photo-1518780664697-55e3ad937233?auto=format&fit=crop&w=900&q=85',
    icon: 'heart',
  },
  {
    title: 'Weekend relaxation',
    description: 'Trade the everyday rush for fresh air, open skies and unhurried days.',
    image: 'https://images.unsplash.com/photo-1449158743715-0a90ebb6d2d8?auto=format&fit=crop&w=900&q=85',
    icon: 'leaf',
  },
];

const features = [
  { title: 'Verified farmhouses', text: 'Browse approved properties with clear details before you book.', icon: 'shield' },
  { title: 'Easy online booking', text: 'Choose a stay and dates in a simple, guided booking flow.', icon: 'calendar' },
  { title: 'Secure payments', text: 'Make your booking payment through the site’s integrated checkout.', icon: 'lock' },
  { title: 'Exclusive offers', text: 'Find current discounts published by farmhouse owners.', icon: 'star' },
  { title: 'Here when you need us', text: 'Reach our team for help with your farmhouse booking.', icon: 'support' },
  { title: 'Clear, upfront pricing', text: 'See the listed farmhouse price before you confirm your stay.', icon: 'wallet' },
];

const bookingSteps = [
  { title: 'Explore farmhouses', text: 'Browse approved stays and find the setting that feels right.', icon: 'search' },
  { title: 'Choose your dates', text: 'Select your preferred dates and check availability.', icon: 'calendar' },
  { title: 'Confirm your booking', text: 'Review your details and complete your booking securely.', icon: 'check' },
  { title: 'Enjoy your stay', text: 'Arrive, settle in and make the most of your time away.', icon: 'leaf' },
];

function isOfferCurrentlyValid(discount) {
  if (!discount || discount.isActive === false) return false;

  const isFixed = discount.discountType === 'FIXED';
  const hasValue = isFixed
    ? Number(discount.discountValue) > 0
    : Number(discount.discountPercent) > 0;
  if (!hasValue) return false;

  const usedCount = Number(discount.usedCount || 0);
  const usageLimit = Number(discount.usageLimit || 0);
  if (usageLimit > 0 && usedCount >= usageLimit) return false;

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  if (discount.validFrom && new Date(`${discount.validFrom}T00:00:00`) > today) return false;
  if (discount.validTo && new Date(`${discount.validTo}T00:00:00`) < today) return false;
  return true;
}

function getOfferPrice(discount, farmhouse) {
  const price = Number(farmhouse?.pricePerDay);
  if (!Number.isFinite(price) || price <= 0) return null;
  if (discount.minBookingAmount && price < Number(discount.minBookingAmount)) return null;

  const rawSaving = discount.discountType === 'FIXED'
    ? Number(discount.discountValue || 0)
    : Math.min(
      price * Number(discount.discountPercent || 0) / 100,
      Number(discount.maxDiscountAmount) > 0 ? Number(discount.maxDiscountAmount) : Infinity,
    );
  const discountedPrice = Math.max(0, Math.round(price - Math.min(price, rawSaving)));
  return { original: price, discounted: discountedPrice };
}

function formatCurrency(value) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(value);
}

function formatOfferValue(discount) {
  return discount.discountType === 'FIXED'
    ? `${formatCurrency(discount.discountValue)} off`
    : `${Number(discount.discountPercent)}% off`;
}

function formatValidity(discount) {
  if (!discount.validTo) return 'Limited-time offer';
  return `Valid until ${new Date(`${discount.validTo}T00:00:00`).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })}`;
}

function AnimatedNumber({ value }) {
  const elementRef = useRef(null);
  const [isVisible, setIsVisible] = useState(false);
  const [displayValue, setDisplayValue] = useState(0);

  useEffect(() => {
    const element = elementRef.current;
    if (!element || value == null) return undefined;

    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setIsVisible(true);
        observer.disconnect();
      }
    }, { threshold: 0.35 });

    observer.observe(element);
    return () => observer.disconnect();
  }, [value]);

  useEffect(() => {
    if (!isVisible || value == null) return undefined;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const frame = requestAnimationFrame(() => setDisplayValue(value));
      return () => cancelAnimationFrame(frame);
    }

    let frame;
    const startedAt = performance.now();
    const duration = 1100;
    const animate = (now) => {
      const progress = Math.min((now - startedAt) / duration, 1);
      setDisplayValue(Math.round(value * (1 - (1 - progress) ** 3)));
      if (progress < 1) frame = requestAnimationFrame(animate);
    };

    frame = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(frame);
  }, [isVisible, value]);

  return (
    <span ref={elementRef}>
      {value == null ? '—' : new Intl.NumberFormat('en-IN').format(displayValue)}
    </span>
  );
}

function About() {
  const [farmhouseCount, setFarmhouseCount] = useState(null);
  const [farmhouses, setFarmhouses] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [offers, setOffers] = useState([]);
  const [activeStep, setActiveStep] = useState(0);
  const [activeReview, setActiveReview] = useState(0);
  const [farmhouseError, setFarmhouseError] = useState('');
  const [reviewError, setReviewError] = useState('');
  const [offerError, setOfferError] = useState('');

  useEffect(() => {
    let isCurrent = true;

    async function loadAboutData() {
      const [farmhouseResult, offerResult] = await Promise.allSettled([
        farmhouseAPI.getAllFarmHouses(0, 100),
        discountAPI.getActiveDiscounts(),
      ]);
      if (!isCurrent) return;

      let listings = [];
      if (farmhouseResult.status === 'fulfilled' && farmhouseResult.value.data?.success) {
        listings = Array.isArray(farmhouseResult.value.data.farmhouses)
          ? farmhouseResult.value.data.farmhouses
          : [];
        const total = Number(farmhouseResult.value.data.totalElements);
        setFarmhouses(listings);
        setFarmhouseCount(Number.isFinite(total) ? total : listings.length);
      } else {
        setFarmhouseError('Farmhouse statistics are temporarily unavailable.');
      }

      if (offerResult.status === 'fulfilled' && offerResult.value.data?.success) {
        const liveOffers = Array.isArray(offerResult.value.data.discounts)
          ? offerResult.value.data.discounts.filter(isOfferCurrentlyValid)
          : [];
        setOffers(liveOffers);
      } else {
        setOfferError('Current offers could not be loaded. Please try again later.');
      }

      if (listings.length === 0) {
        setReviewError(farmhouseResult.status === 'fulfilled'
          ? 'Guest stories will appear here as reviews are shared.'
          : 'Guest reviews are temporarily unavailable.');
        return;
      }

      const reviewResults = await Promise.allSettled(
        listings.slice(0, 8).map((farmhouse) => reviewAPI.getReviewsForFarmHouse(farmhouse.id)),
      );
      if (!isCurrent) return;

      const availableReviews = reviewResults.flatMap((result, index) => (
        result.status === 'fulfilled' && result.value.data?.success && Array.isArray(result.value.data.reviews)
          ? result.value.data.reviews.map((review) => ({
            ...review,
            farmhouseName: listings[index].name,
          }))
          : []
      ));
      setReviews(availableReviews);
      if (reviewResults.some((result) => result.status === 'rejected')) {
        setReviewError('Some guest reviews could not be loaded.');
      } else if (availableReviews.length === 0) {
        setReviewError('Guest stories will appear here as reviews are shared.');
      }
    }

    loadAboutData();
    return () => {
      isCurrent = false;
    };
  }, []);

  const farmhouseById = new Map(farmhouses.map((farmhouse) => [String(farmhouse.id), farmhouse]));
  const testimonial = reviews.length ? reviews[activeReview % reviews.length] : null;
  const stats = [
    {
      label: 'Farmhouses to explore',
      value: farmhouseCount,
      icon: 'home',
      note: farmhouseError || (farmhouseCount == null ? 'Loading live listing count…' : 'Approved listings'),
    },
    { label: 'Happy guests', value: null, icon: 'users', note: 'Booking totals aren’t available from the public API' },
    {
      label: 'Verified properties',
      value: farmhouseCount,
      icon: 'shield',
      note: farmhouseError || (farmhouseCount == null ? 'Loading live listing count…' : 'Approved by the platform'),
    },
    { label: 'Customer satisfaction', value: null, icon: 'star', note: 'A platform-wide rating isn’t available yet' },
  ];

  const moveReview = (direction) => {
    setActiveReview((current) => (current + direction + reviews.length) % reviews.length);
  };

  return (
    <div className="about-page">
      <section className="about-hero" aria-labelledby="about-hero-title">
        <div className="about-hero-shade" />
        <div className="about-shell about-hero-content">
          <span className="about-eyebrow about-eyebrow-light">
            <Icon name="leaf" size={16} /> A slower kind of getaway
          </span>
          <h1 id="about-hero-title">More Than a Stay,<br /><em>It’s an Experience.</em></h1>
          <p>Discover beautiful farmhouses, create unforgettable memories, and reconnect with nature.</p>
          <div className="about-hero-actions">
            <Link className="about-button about-button-cream" to="/farmhouses">
              Explore farmhouses <Icon name="arrow" size={18} />
            </Link>
            <a className="about-button about-button-outline" href="#our-story">Learn more</a>
          </div>
          <div className="about-hero-note"><span /> Thoughtfully found stays. Naturally better weekends.</div>
        </div>
        <a className="about-scroll-cue" href="#our-story" aria-label="Scroll to our story">
          <span />
        </a>
      </section>

      <section className="about-story about-shell" id="our-story">
        <div className="about-story-gallery">
          <div className="about-story-image-main">
            <img src="/hero-bg.jpg" alt="A farmhouse tucked into green hills at sunset" loading="lazy" />
          </div>
          <div className="about-story-image-small">
            <img src="/banner-bg.jpg" alt="A peaceful countryside deck overlooking the hills" loading="lazy" />
          </div>
          <div className="about-story-stamp">
            <Icon name="leaf" size={22} />
            <span>Closer to<br />what matters</span>
          </div>
        </div>
        <div className="about-story-copy">
          <span className="about-eyebrow"><Icon name="leaf" size={16} /> Our story</span>
          <h2>Room to breathe.<br /><em>Space to reconnect.</em></h2>
          <p>
            Farm House began with a simple idea: finding a countryside escape should feel as
            special as the stay itself. We bring guests and farmhouse owners together in one
            easy-to-use place, so planning time away feels effortless.
          </p>
          <p>
            Every listed property is approved on the platform, with the details you need to
            choose a stay that suits your people, your plans and your pace.
          </p>
          <Link className="about-text-link" to="/farmhouses">
            Discover your next escape <Icon name="arrow" size={18} />
          </Link>
        </div>
      </section>

      <section className="about-stats-section">
        <div className="about-shell">
          <div className="about-section-heading about-section-heading-centered">
            <span className="about-eyebrow"><Icon name="leaf" size={16} /> The little details</span>
            <h2>A platform built around <em>better getaways.</em></h2>
          </div>
          <div className="about-stats-grid">
            {stats.map((stat, index) => (
              <article className="about-stat-card" key={stat.label} style={{ '--card-order': index }}>
                <span className="about-stat-icon"><Icon name={stat.icon} size={23} /></span>
                <strong className="about-stat-number"><AnimatedNumber value={stat.value} /></strong>
                <span className="about-stat-label">{stat.label}</span>
                <span className="about-stat-note">{stat.note}</span>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="about-escapes about-shell">
        <div className="about-section-heading">
          <div>
            <span className="about-eyebrow"><Icon name="leaf" size={16} /> Find your kind of getaway</span>
            <h2>Discover your <em>perfect escape.</em></h2>
          </div>
          <Link className="about-text-link about-all-stays-link" to="/farmhouses">
            Browse all farmhouses <Icon name="arrow" size={18} />
          </Link>
        </div>
        <div className="about-escape-grid">
          {escapeCategories.map((category, index) => (
            <article className="about-escape-card" key={category.title}>
              <Link to="/farmhouses" className="about-escape-image" aria-label={`Explore ${category.title}`}>
                <img src={category.image} alt="" loading="lazy" />
                <span className="about-escape-number">0{index + 1}</span>
                <span className="about-escape-icon"><Icon name={category.icon} size={20} /></span>
              </Link>
              <div className="about-escape-copy">
                <h3>{category.title}</h3>
                <p>{category.description}</p>
                <Link to="/farmhouses" className="about-card-link">
                  Explore stays <Icon name="arrow" size={16} />
                </Link>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="about-why-section">
        <div className="about-shell">
          <div className="about-section-heading about-section-heading-centered">
            <span className="about-eyebrow"><Icon name="leaf" size={16} /> Good to know</span>
            <h2>Thoughtful details. <em>Peace of mind.</em></h2>
            <p>Everything you need to make your next escape a little easier.</p>
          </div>
          <div className="about-feature-grid">
            {features.map((feature, index) => (
              <article className="about-feature-card" key={feature.title} style={{ '--card-order': index }}>
                <span className="about-feature-icon"><Icon name={feature.icon} size={22} /></span>
                <h3>{feature.title}</h3>
                <p>{feature.text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="about-journey about-shell">
        <div className="about-section-heading about-section-heading-centered">
          <span className="about-eyebrow"><Icon name="leaf" size={16} /> A few easy steps</span>
          <h2>From “let’s go” to <em>checked in.</em></h2>
          <p>Your next break is closer than you think.</p>
        </div>
        <div className="about-journey-layout">
          <div className="about-timeline" role="tablist" aria-label="Booking steps">
            {bookingSteps.map((step, index) => (
              <button
                className={`about-step ${activeStep === index ? 'is-active' : ''}`}
                key={step.title}
                type="button"
                role="tab"
                aria-selected={activeStep === index}
                aria-controls="about-step-detail"
                onClick={() => setActiveStep(index)}
              >
                <span className="about-step-marker">{String(index + 1).padStart(2, '0')}</span>
                <span className="about-step-title">{step.title}</span>
              </button>
            ))}
          </div>
          <div className="about-step-detail" id="about-step-detail" role="tabpanel">
            <span className="about-step-detail-icon"><Icon name={bookingSteps[activeStep].icon} size={28} /></span>
            <span className="about-step-kicker">STEP {String(activeStep + 1).padStart(2, '0')}</span>
            <h3>{bookingSteps[activeStep].title}</h3>
            <p>{bookingSteps[activeStep].text}</p>
            {activeStep === 0 && (
              <Link className="about-text-link" to="/farmhouses">
                Find a farmhouse <Icon name="arrow" size={18} />
              </Link>
            )}
          </div>
        </div>
      </section>

      <section className="about-testimonials">
        <div className="about-shell">
          <div className="about-testimonial-heading">
            <div>
              <span className="about-eyebrow about-eyebrow-light"><Icon name="heart" size={16} /> Notes from the countryside</span>
              <h2>Guest stories,<br /><em>straight from the stay.</em></h2>
            </div>
            {reviews.length > 1 && (
              <div className="about-slider-controls">
                <button type="button" onClick={() => moveReview(-1)} aria-label="Previous review">←</button>
                <span>{String((activeReview % reviews.length) + 1).padStart(2, '0')} <i>/</i> {String(reviews.length).padStart(2, '0')}</span>
                <button type="button" onClick={() => moveReview(1)} aria-label="Next review">→</button>
              </div>
            )}
          </div>
          {testimonial ? (
            <article className="about-review-card" aria-live="polite">
              <div className="about-review-mark">“</div>
              <div className="about-review-content">
                <div className="about-review-stars" aria-label={`${testimonial.rating} out of 5 stars`}>
                  {Array.from({ length: Math.max(0, Math.min(5, Number(testimonial.rating) || 0)) }, (_, index) => (
                    <Icon name="star" key={index} size={16} />
                  ))}
                </div>
                <blockquote>{testimonial.comment}</blockquote>
                <div className="about-review-author">
                  <span className="about-review-avatar" aria-hidden="true">
                    {(testimonial.userName || 'Guest').trim().charAt(0).toUpperCase()}
                  </span>
                  <span><strong>{testimonial.userName || 'Guest'}</strong><small>{testimonial.farmhouseName}</small></span>
                </div>
              </div>
              <span className="about-review-index">{String((activeReview % reviews.length) + 1).padStart(2, '0')}</span>
            </article>
          ) : (
            <div className="about-review-empty" role="status">
              <Icon name="heart" size={25} />
              <p>{reviewError || 'Loading guest stories…'}</p>
            </div>
          )}
        </div>
      </section>

      <section className="about-offers about-shell">
        <div className="about-offers-panel">
          <div className="about-offers-copy">
            <span className="about-eyebrow about-eyebrow-light"><Icon name="star" size={16} /> A little something extra</span>
            <h2>Your dream stay,<br /><em>at a better price.</em></h2>
            <p>Discover current savings on your next farmhouse escape.</p>
            <Link to="/offers" className="about-button about-button-cream">
              View offers <Icon name="arrow" size={18} />
            </Link>
          </div>
          {offerError ? (
            <div className="about-offer-empty" role="status">
              <Icon name="leaf" size={25} /><span>{offerError}</span>
            </div>
          ) : offers.length ? (
            <div className="about-offer-list">
              {offers.map((offer) => {
                const price = getOfferPrice(offer, farmhouseById.get(String(offer.farmhouseId)));
                return (
                  <article className="about-offer-card" key={offer.id}>
                    <span className="about-offer-badge">{formatOfferValue(offer)}</span>
                    <div className="about-offer-card-copy">
                      <h3>{offer.title}</h3>
                      <p>{offer.description || offer.specialOffer || 'Save on a countryside stay with this active offer.'}</p>
                      <span className="about-offer-validity">{formatValidity(offer)}</span>
                      {price && (
                        <span className="about-offer-price">
                          <s>{formatCurrency(price.original)}</s>
                          <strong>{formatCurrency(price.discounted)} <small>/ night</small></strong>
                        </span>
                      )}
                    </div>
                    {offer.discountCode && <span className="about-offer-code">{offer.discountCode}</span>}
                  </article>
                );
              })}
            </div>
          ) : (
            <div className="about-offer-empty" role="status">
              <Icon name="leaf" size={25} /><span>No active offers at the moment. Check back soon.</span>
            </div>
          )}
        </div>
      </section>

      <section className="about-final-cta">
        <div className="about-final-cta-shade" />
        <div className="about-shell about-final-cta-content">
          <span className="about-eyebrow about-eyebrow-light"><Icon name="leaf" size={16} /> Your time away starts here</span>
          <h2>Escape the ordinary.<br /><em>Experience the extraordinary.</em></h2>
          <p>Your perfect farmhouse getaway is just one booking away.</p>
          <Link to="/farmhouses" className="about-button about-button-cream">
            Book your stay <Icon name="arrow" size={18} />
          </Link>
        </div>
      </section>
    </div>
  );
}

export default About;
