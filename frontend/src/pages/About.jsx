import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Armchair,
  BriefcaseBusiness,
  CalendarCheck,
  Check,
  HeartHandshake,
  Headset,
  Heart,
  House,
  Leaf,
  LockKeyhole,
  PartyPopper,
  Search,
  ShieldCheck,
  Sparkles,
  Star,
  Sun,
  Trees,
  Utensils,
  Users,
  UserRound,
} from 'lucide-react';
import AnimatedNumber from '../components/AnimatedNumber';
import GuestMemoryWall from '../components/GuestMemoryWall';
import { bookingAPI, farmhouseAPI, reviewAPI } from '../api/axiosInstance';
import { DEMO_GUEST_STORIES } from '../data/guestStories';
import './About.css';

const icons = {
  arrow: ArrowRight,
  armchair: Armchair,
  briefcase: BriefcaseBusiness,
  calendar: CalendarCheck,
  check: Check,
  heart: Heart,
  heartHandshake: HeartHandshake,
  home: House,
  leaf: Leaf,
  lock: LockKeyhole,
  party: PartyPopper,
  search: Search,
  shield: ShieldCheck,
  sparkles: Sparkles,
  star: Star,
  support: Headset,
  sun: Sun,
  trees: Trees,
  dining: Utensils,
  users: Users,
  user: UserRound,
};

function Icon({ name, size = 22, className = '' }) {
  const IconComponent = icons[name];
  return <IconComponent aria-hidden="true" className={className} size={size} strokeWidth={1.7} />;
}

const features = [
  { title: 'Peaceful Nature', text: 'Slow mornings, open skies and the quiet comfort of being close to nature.', icon: 'trees' },
  { title: 'Family Moments', text: 'Room to gather, play and make the kind of memories everyone takes home.', icon: 'users' },
  { title: 'Luxury Comfort', text: 'Thoughtful spaces and modern comforts make every moment feel effortless.', icon: 'armchair' },
  { title: 'Memorable Stays', text: 'Find a setting that turns a simple weekend into a story worth sharing.', icon: 'sparkles' },
];

const escapeExperiences = [
  {
    title: 'Family Escape',
    description: 'Space to play, unwind and make memories together.',
    image: '/farmhouse%20images/1.jpeg',
    icon: 'users',
    category: 'BUDGET',
  },
  {
    title: 'Romantic Getaway',
    description: 'A private, peaceful setting made for two.',
    image: '/banner-bg.jpg',
    icon: 'heart',
    category: 'LUXURY',
  },
  {
    title: 'Friends Retreat',
    description: 'Bring your favourite people together for a change of scene.',
    image: '/farmhouse%20images/1.1.jpeg',
    icon: 'party',
    category: 'POOL',
  },
  {
    title: 'Corporate Retreat',
    description: 'Trade the boardroom for fresh air and a new perspective.',
    image: '/farmhouse%20images/2.1.jpeg',
    icon: 'briefcase',
    category: 'ALL',
  },
];

function ExperienceFinder() {
  return (
    <section className="about-experience-finder about-shell" aria-labelledby="about-experience-title">
      <div className="about-section-heading">
        <div>
          <span className="about-eyebrow"><Icon name="leaf" size={16} /> Find your kind of getaway</span>
          <h2 id="about-experience-title">What Kind of Escape<br /><em>Are You Dreaming Of?</em></h2>
        </div>
        <p>Choose the mood. We’ll take you to stays that fit.</p>
      </div>
      <div className="about-experience-grid">
        {escapeExperiences.map((experience, index) => (
          <Link
            className="about-experience-card"
            key={experience.title}
            to={`/farmhouses?category=${experience.category}`}
            style={{ '--card-order': index }}
          >
            <img src={experience.image} alt="" loading="lazy" />
            <span className="about-experience-shade" />
            <span className="about-experience-icon"><Icon name={experience.icon} size={20} /></span>
            <span className="about-experience-copy">
              <strong>{experience.title}</strong>
              <small>{experience.description}</small>
              <span>Explore stays <Icon name="arrow" size={15} /></span>
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
}

function About({ user }) {
  const navigate = useNavigate();
  const [farmhouseCount, setFarmhouseCount] = useState(null);
  const [farmhouses, setFarmhouses] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [isDemoReviews, setIsDemoReviews] = useState(false);
  const [reviewsLoading, setReviewsLoading] = useState(true);
  const [eligibleBookings, setEligibleBookings] = useState([]);
  const [eligibilityLoading, setEligibilityLoading] = useState(false);
  const [eligibilityError, setEligibilityError] = useState('');
  const [reviewModalOpen, setReviewModalOpen] = useState(false);
  const [reviewSubmitting, setReviewSubmitting] = useState(false);
  const [reviewSubmitError, setReviewSubmitError] = useState('');
  const [reviewSubmitSuccess, setReviewSubmitSuccess] = useState('');
  const [farmhouseError, setFarmhouseError] = useState('');
  const [reviewError, setReviewError] = useState('');

  useEffect(() => {
    let isCurrent = true;

    async function loadAboutData() {
      const [farmhouseResult] = await Promise.allSettled([
        farmhouseAPI.getAllFarmHouses(0, 100),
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

      if (listings.length === 0) {
        const farmhouseRequestFailed = farmhouseResult.status !== 'fulfilled' || !farmhouseResult.value.data?.success;
        if (farmhouseRequestFailed) setReviewError('Guest reviews are temporarily unavailable.');
        if (import.meta.env.DEV) {
          setReviews(DEMO_GUEST_STORIES);
          setIsDemoReviews(true);
        }
        setReviewsLoading(false);
        return;
      }

      const reviewResults = await Promise.allSettled(
        listings.slice(0, 8).map((farmhouse) => reviewAPI.getReviewsForFarmHouse(farmhouse.id)),
      );
      if (!isCurrent) return;

      const hasReviewRequestErrors = reviewResults.some((result) => (
        result.status === 'rejected'
        || !result.value.data?.success
        || !Array.isArray(result.value.data.reviews)
      ));
      const availableReviews = reviewResults.flatMap((result, index) => (
        result.status === 'fulfilled' && result.value.data?.success && Array.isArray(result.value.data.reviews)
          ? result.value.data.reviews.map((review) => ({
            ...review,
            farmhouseName: listings[index].name,
            farmhouseLocation: listings[index].location,
            farmhouseImage: listings[index].imageUrl,
          }))
          : []
      ));
      const useDemoReviews = import.meta.env.DEV && availableReviews.length === 0;
      setReviews(useDemoReviews ? DEMO_GUEST_STORIES : availableReviews);
      setIsDemoReviews(useDemoReviews);
      setReviewsLoading(false);
      if (hasReviewRequestErrors) {
        setReviewError('Some guest reviews could not be loaded.');
      } else {
        setReviewError('');
      }
    }

    loadAboutData();
    return () => {
      isCurrent = false;
    };
  }, []);

  useEffect(() => {
    let isCurrent = true;
    async function loadCompletedBookings() {
      if (!user?.id || user.role !== 'CUSTOMER') {
        setEligibleBookings([]);
        return;
      }
      setEligibilityLoading(true);
      setEligibilityError('');
      try {
        const response = await bookingAPI.getUserBookings(user.id);
        if (!isCurrent) return;
        if (!response.data?.success) throw new Error(response.data?.message || 'Completed stays could not be verified.');
        const bookings = Array.isArray(response.data?.bookings) ? response.data.bookings : [];
        setEligibleBookings(bookings.filter((booking) => booking.status === 'COMPLETED'));
      } catch (error) {
        if (isCurrent) setEligibilityError(error.message || 'We could not verify your completed stays right now. Please try again later.');
      } finally {
        if (isCurrent) setEligibilityLoading(false);
      }
    }
    loadCompletedBookings();
    return () => {
      isCurrent = false;
    };
  }, [user?.id, user?.role]);

  const farmhouseById = new Map(farmhouses.map((farmhouse) => [String(farmhouse.id), farmhouse]));
  const eligibleFarmhouses = Array.from(new Map(eligibleBookings.map((booking) => [
    String(booking.farmHouseId),
    {
      id: booking.farmHouseId,
      name: booking.farmHouseName || farmhouseById.get(String(booking.farmHouseId))?.name || `Farmhouse #${booking.farmHouseId}`,
      location: booking.farmHouseLocation || farmhouseById.get(String(booking.farmHouseId))?.location || '',
      imageUrl: farmhouseById.get(String(booking.farmHouseId))?.imageUrl || '',
    },
  ])).values());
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

  const scrollToStory = (event) => {
    event.preventDefault();
    document.getElementById('our-story')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const openReviewForm = () => {
    setReviewSubmitError('');
    setReviewSubmitSuccess('');
    if (!user) {
      navigate('/login', { state: { redirectTo: '/about' } });
      return;
    }
    if (!eligibleFarmhouses.length) {
      setReviewSubmitError(eligibilityError || 'A completed stay is required before you can share a review.');
      return;
    }
    setReviewModalOpen(true);
  };

  const closeReviewForm = () => setReviewModalOpen(false);

  const submitReview = async (story) => {
    setReviewSubmitError('');
    setReviewSubmitSuccess('');
    setReviewSubmitting(true);
    try {
      const response = await reviewAPI.createReview({
        farmHouseId: Number(story.farmhouseId),
        rating: story.rating,
        comment: story.description,
      }, user.id);
      if (!response.data?.success || !response.data.review) {
        throw new Error(response.data?.message || 'Your review could not be submitted.');
      }
      const selectedFarmhouse = eligibleFarmhouses.find((farmhouse) => String(farmhouse.id) === String(story.farmhouseId));
      const submittedReview = {
        ...response.data.review,
        farmhouseName: selectedFarmhouse?.name || 'Farmhouse stay',
        farmhouseLocation: selectedFarmhouse?.location || '',
        farmhouseImage: selectedFarmhouse?.imageUrl || '',
        title: story.title,
        guestCategory: story.guestCategory,
        profileImage: story.profileImage,
      };
      setReviews((current) => [submittedReview, ...(isDemoReviews ? [] : current)]
        .sort((left, right) => new Date(right.createdAt || 0) - new Date(left.createdAt || 0)));
      setIsDemoReviews(false);
      setReviewSubmitSuccess('Your rating and experience are saved. The title, category and photo are local previews for this session.');
      return true;
    } catch (error) {
      setReviewSubmitError(error.response?.data?.message || error.message || 'Your review could not be submitted. Please try again.');
      return false;
    } finally {
      setReviewSubmitting(false);
    }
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
            <a className="about-button about-button-outline" href="#our-story" onClick={scrollToStory}>Learn more</a>
          </div>
          <div className="about-hero-note"><span /> Thoughtfully found stays. Naturally better weekends.</div>
        </div>
        <a className="about-scroll-cue" href="#our-story" aria-label="Scroll to our story" onClick={scrollToStory}>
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

      <ExperienceFinder />

      <section className="about-why-section">
        <div className="about-shell">
          <div className="about-section-heading about-section-heading-centered">
            <span className="about-eyebrow"><Icon name="leaf" size={16} /> Why guests love us</span>
            <h2>More than a place to stay.<br /><em>A feeling to take home.</em></h2>
            <p>Little luxuries, thoughtful spaces and the freedom to reconnect.</p>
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

      <section className="about-journey about-shell" aria-labelledby="about-journey-title">
        <div className="about-section-heading about-section-heading-centered">
          <span className="about-eyebrow"><Icon name="leaf" size={16} /> The good times ahead</span>
          <h2 id="about-journey-title">Your Journey to <em>Happiness.</em></h2>
          <p>Four little steps to a stay you’ll remember.</p>
        </div>
        <div className="about-journey-timeline">
          {[
            { title: 'Discover', text: 'Explore beautiful farmhouses and find a place that sparks your imagination.', icon: 'search' },
            { title: 'Choose', text: 'Find your perfect stay, with the people and details that matter to you.', icon: 'check' },
            { title: 'Experience', text: 'Settle in, slow down and enjoy a countryside escape made for you.', icon: 'leaf' },
            { title: 'Remember', text: 'Take home new stories and moments you’ll want to relive.', icon: 'heart' },
          ].map((step, index) => (
            <article className="about-journey-step" key={step.title} style={{ '--card-order': index }}>
              <span className="about-journey-marker"><Icon name={step.icon} size={22} /></span>
              <span className="about-journey-count">0{index + 1}</span>
              <h3>{step.title}</h3>
              <p>{step.text}</p>
            </article>
          ))}
        </div>
      </section>

      <GuestMemoryWall
        reviews={reviews}
        loading={reviewsLoading}
        error={reviewError}
        user={user}
        eligibleFarmhouses={eligibleFarmhouses}
        eligibilityLoading={eligibilityLoading}
        eligibilityError={eligibilityError}
        reviewModalOpen={reviewModalOpen}
        reviewSubmitting={reviewSubmitting}
        reviewSubmitError={reviewSubmitError}
        reviewSubmitSuccess={reviewSubmitSuccess}
        onShare={openReviewForm}
        onCloseReviewModal={closeReviewForm}
        onSubmitReview={submitReview}
      />

      <section className="about-final-cta">
        <div className="about-final-cta-shade" />
        <div className="about-shell about-final-cta-content">
          <span className="about-eyebrow about-eyebrow-light"><Icon name="leaf" size={16} /> Your time away starts here</span>
          <h2>Your Next Beautiful<br /><em>Escape Starts Here</em></h2>
          <p>Discover beautiful farmhouses, enjoy peaceful surroundings and create unforgettable memories.</p>
          <Link to="/farmhouses" className="about-button about-button-cream">
            Explore Farmhouses <Icon name="arrow" size={18} />
          </Link>
        </div>
      </section>
    </div>
  );
}

export default About;
