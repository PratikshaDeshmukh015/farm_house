import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowRight,
  ArrowUp,
  Camera,
  Check,
  ChevronLeft,
  ChevronRight,
  Heart,
  ImagePlus,
  Star,
  ThumbsUp,
  X,
} from 'lucide-react';
import AnimatedNumber from './AnimatedNumber';
import {
  DEMO_GUEST_STATISTICS,
  GUEST_MEMORY_PHOTOS,
  GUEST_STORY_CATEGORIES,
} from '../data/guestStories';
import './GuestMemoryWall.css';

const categoryNames = Object.fromEntries(
  GUEST_STORY_CATEGORIES.map(({ key, label }) => [key, label]),
);

function getGuestCategory(review) {
  const explicitCategory = String(review.guestCategory || review.category || '')
    .trim()
    .toUpperCase()
    .replace(/[\s-]+/g, '_');
  if (categoryNames[explicitCategory]) return explicitCategory;
  if (explicitCategory === 'NATURE_LOVERS') return 'NATURE';

  const text = `${review.comment || ''} ${review.farmhouseName || ''}`.toLowerCase();
  if (/\b(famil(y|ies)|kids|children|child)\b/.test(text)) return 'FAMILY';
  if (/\b(couple|romantic|anniversary|honeymoon)\b/.test(text)) return 'COUPLES';
  if (/\b(friends?|friendship|group)\b/.test(text)) return 'FRIENDS';
  if (/\b(adventure|hiking|hike|trek|rafting|kayak|trail|cycling)\b/.test(text)) return 'ADVENTURE';
  if (/\b(nature|garden|forest|birds|greenery|wildlife|river|mountain|countryside)\b/.test(text)) return 'NATURE';
  return null;
}

function formatStoryDate(date) {
  if (!date) return '';
  const parsedDate = new Date(date);
  if (Number.isNaN(parsedDate.getTime())) return '';
  return parsedDate.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

function StarRating({ rating, label }) {
  const normalizedRating = Math.max(0, Math.min(5, Number(rating) || 0));
  return (
    <div className="memory-stars" aria-label={label || `${normalizedRating} out of 5 stars`}>
      {Array.from({ length: 5 }, (_, index) => (
        <Star className={index < normalizedRating ? 'is-filled' : ''} key={index} size={15} />
      ))}
    </div>
  );
}

function GuestReviewCard({ review, instanceId, isLoopClone = false }) {
  const [expanded, setExpanded] = useState(false);
  const [helpful, setHelpful] = useState(false);
  const guestName = review.userName || review.guestName || 'Guest';
  const comment = review.comment || review.description || '';
  const category = getGuestCategory(review);
  const categoryLabel = categoryNames[category] || '';
  const stayDate = formatStoryDate(review.stayDate || review.createdAt);
  const stayNights = Number(review.stayNights || review.nights);
  const storyKey = review.id ?? `${guestName}-${review.createdAt || review.title || comment}`;
  const storyId = `${String(storyKey).replace(/[^a-zA-Z0-9_-]/g, '-')}-${instanceId}`;
  const helpfulCount = Math.max(0, Number(review.helpfulCount) || 0) + Number(helpful);

  return (
    <article className="memory-review-card">
      <div className="memory-card-heading">
        <div className="memory-guest">
          <span className="memory-avatar" aria-hidden="true">
            {guestName.trim().charAt(0).toUpperCase()}
            {review.profileImage && (
              <img src={review.profileImage} alt="" onError={(event) => { event.currentTarget.hidden = true; }} />
            )}
          </span>
          <span className="memory-guest-copy">
            <strong>{guestName}</strong>
            {(review.guestLocation || review.farmhouseLocation) && (
              <small>{review.guestLocation || review.farmhouseLocation}</small>
            )}
          </span>
        </div>
        <StarRating rating={review.rating} />
      </div>
      <span className="memory-card-heart" aria-hidden="true"><Heart size={16} /></span>
      <h3>{review.title || 'A stay to remember'}</h3>
      <p id={`memory-story-${storyId}`} className={`memory-review-description ${expanded ? 'is-expanded' : ''}`}>
        {comment || 'A guest shared a lovely memory from their farmhouse stay.'}
      </p>
      <button
        className="memory-read-story"
        type="button"
        aria-expanded={expanded}
        aria-controls={`memory-story-${storyId}`}
        onClick={() => setExpanded((current) => !current)}
        tabIndex={isLoopClone ? -1 : undefined}
      >
        {expanded ? 'Show less' : 'Read Full Story'} <ArrowRight size={14} />
      </button>
      <div className="memory-story-meta">
        {categoryLabel && <span className={`memory-category memory-category-${category.toLowerCase()}`}>{categoryLabel}</span>}
        {stayDate && <time dateTime={review.stayDate || review.createdAt}>{stayDate}</time>}
        {stayNights > 0 && <span>{stayNights} {stayNights === 1 ? 'night' : 'nights'}</span>}
      </div>
      <div className="memory-card-footer">
        <span className="memory-farmhouse-name">{review.farmhouseName || 'Farmhouse stay'}</span>
        <button
          className={`memory-helpful-button ${helpful ? 'is-helpful' : ''}`}
          type="button"
          aria-label={helpful ? `Remove helpful vote, ${helpfulCount} found this helpful` : `Mark helpful, ${helpfulCount} found this helpful`}
          aria-pressed={helpful}
          onClick={() => setHelpful((current) => !current)}
          tabIndex={isLoopClone ? -1 : undefined}
        >
          <ThumbsUp size={14} /> Helpful <span>{helpfulCount}</span>
        </button>
      </div>
    </article>
  );
}

function GuestMemoryWall({
  reviews,
  loading,
  error,
  user,
  eligibleFarmhouses,
  eligibilityLoading,
  eligibilityError,
  reviewModalOpen,
  reviewSubmitting,
  reviewSubmitError,
  reviewSubmitSuccess,
  onShare,
  onCloseReviewModal,
  onSubmitReview,
}) {
  const [showStories, setShowStories] = useState(false);
  const [carouselPosition, setCarouselPosition] = useState(0);
  const [cardsPerView, setCardsPerView] = useState(3);
  const [carouselStep, setCarouselStep] = useState(0);
  const [carouselPaused, setCarouselPaused] = useState(false);
  const [carouselSliding, setCarouselSliding] = useState(false);
  const [carouselTransitionEnabled, setCarouselTransitionEnabled] = useState(true);
  const [activePhoto, setActivePhoto] = useState(null);
  const [selectedFarmhouseId, setSelectedFarmhouseId] = useState('');
  const [reviewRating, setReviewRating] = useState(5);
  const [guestCategory, setGuestCategory] = useState('FAMILY');
  const [reviewTitle, setReviewTitle] = useState('');
  const [reviewDescription, setReviewDescription] = useState('');
  const [guestPhoto, setGuestPhoto] = useState(null);
  const [guestPhotoPreview, setGuestPhotoPreview] = useState('');
  const [formError, setFormError] = useState('');
  const photoUrls = useRef(new Set());
  const featuredStoryRef = useRef(null);
  const storiesRef = useRef(null);
  const carouselViewportRef = useRef(null);
  const carouselTrackRef = useRef(null);
  const previousShowStories = useRef(false);

  useEffect(() => () => {
    photoUrls.current.forEach((url) => URL.revokeObjectURL(url));
  }, []);

  useEffect(() => {
    if (previousShowStories.current === showStories) return;
    previousShowStories.current = showStories;
    (showStories ? storiesRef.current : featuredStoryRef.current)?.scrollIntoView({
      behavior: 'smooth',
      block: 'start',
    });
  }, [showStories]);

  useLayoutEffect(() => {
    if (!showStories) return undefined;
    const updateCarouselLayout = () => {
      const nextCardsPerView = window.matchMedia('(max-width: 700px)').matches
        ? 1
        : window.matchMedia('(max-width: 1000px)').matches ? 2 : 3;
      setCardsPerView(nextCardsPerView);
      const viewportWidth = carouselViewportRef.current?.clientWidth;
      const gap = carouselTrackRef.current
        ? Number.parseFloat(window.getComputedStyle(carouselTrackRef.current).columnGap) || 0
        : 0;
      if (viewportWidth) setCarouselStep((viewportWidth + gap) / nextCardsPerView);
    };
    updateCarouselLayout();
    window.addEventListener('resize', updateCarouselLayout);
    return () => window.removeEventListener('resize', updateCarouselLayout);
  }, [loading, reviews.length, showStories]);

  useEffect(() => {
    if (!activePhoto && !reviewModalOpen) return undefined;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        if (activePhoto) setActivePhoto(null);
        else onCloseReviewModal();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [activePhoto, onCloseReviewModal, reviewModalOpen]);

  const featuredStory = reviews[0] || null;
  const carouselLoops = reviews.length > cardsPerView;
  const carouselOffset = carouselLoops ? reviews.length + carouselPosition : 0;
  const carouselReviews = carouselLoops ? [...reviews, ...reviews, ...reviews] : reviews;
  const activeDotIndex = reviews.length
    ? (carouselPosition + reviews.length) % reviews.length
    : 0;

  useEffect(() => {
    if (!showStories || loading || carouselPaused || carouselSliding || !carouselLoops) return undefined;
    const timer = window.setInterval(() => {
      setCarouselSliding(true);
      setCarouselPosition((current) => (
        current >= reviews.length - 1 ? reviews.length : current + 1
      ));
    }, 30000);
    return () => window.clearInterval(timer);
  }, [carouselLoops, carouselPaused, carouselPosition, carouselSliding, loading, reviews.length, showStories]);

  const navigateCarousel = (position) => {
    if (carouselSliding || !carouselLoops || position === carouselPosition) return;
    setCarouselSliding(true);
    setCarouselTransitionEnabled(true);
    setCarouselPosition(position);
  };

  const showNextStory = () => {
    navigateCarousel(carouselPosition >= reviews.length - 1 ? reviews.length : carouselPosition + 1);
  };

  const showPreviousStory = () => {
    navigateCarousel(carouselPosition <= 0 ? -1 : carouselPosition - 1);
  };

  const handleCarouselTransitionEnd = (event) => {
    if (event.target !== event.currentTarget || event.propertyName !== 'transform') return;
    if (!carouselLoops || (carouselPosition >= 0 && carouselPosition < reviews.length)) {
      setCarouselSliding(false);
      return;
    }

    setCarouselTransitionEnabled(false);
    setCarouselPosition(carouselPosition >= reviews.length ? 0 : reviews.length - 1);
    setCarouselSliding(false);
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => setCarouselTransitionEnabled(true));
    });
  };

  const resetReviewForm = () => {
    setSelectedFarmhouseId('');
    setReviewRating(5);
    setGuestCategory('FAMILY');
    setReviewTitle('');
    setReviewDescription('');
    setGuestPhoto(null);
    setGuestPhotoPreview('');
    setFormError('');
  };

  const handlePhotoChange = (event) => {
    const file = event.target.files?.[0];
    setFormError('');
    if (!file) {
      setGuestPhoto(null);
      setGuestPhotoPreview('');
      return;
    }
    if (!file.type.startsWith('image/')) {
      setFormError('Choose an image file to preview.');
      event.target.value = '';
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setFormError('Choose an image smaller than 5 MB.');
      event.target.value = '';
      return;
    }
    const previewUrl = URL.createObjectURL(file);
    photoUrls.current.add(previewUrl);
    setGuestPhoto(file);
    setGuestPhotoPreview(previewUrl);
  };

  const handleReviewSubmit = async (event) => {
    event.preventDefault();
    setFormError('');
    if (!user?.name?.trim()) {
      setFormError('Your account needs a name before you can share a story.');
      return;
    }
    const farmhouseId = selectedFarmhouseId || String(eligibleFarmhouses[0]?.id || '');
    if (!farmhouseId) {
      setFormError('Choose a completed farmhouse stay before submitting.');
      return;
    }
    if (reviewTitle.trim().length < 4 || reviewDescription.trim().length < 10) {
      setFormError('Add a short title and at least 10 characters about your stay.');
      return;
    }

    const submitted = await onSubmitReview({
      farmhouseId,
      rating: reviewRating,
      guestCategory,
      title: reviewTitle.trim(),
      description: reviewDescription.trim(),
      profileImage: guestPhotoPreview,
      guestPhoto,
    });
    if (submitted) {
      resetReviewForm();
      onCloseReviewModal();
    }
  };

  const scrollToStories = () => {
    if (showStories) storiesRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    else setShowStories(true);
  };

  return (
    <section className="memory-wall" aria-labelledby="memory-wall-title">
      <header className="memory-hero">
        <div className="memory-hero-shade" />
        <div className="memory-hero-content">
          <span className="memory-eyebrow">Notes from the countryside</span>
          <h2 id="memory-wall-title">Every Stay Has<br /><em>a Story.</em></h2>
          <p>Discover beautiful memories shared by our farmhouse guests.</p>
          <button className="memory-hero-link" type="button" onClick={scrollToStories}>
            Explore guest stories <ArrowDown size={16} />
          </button>
          <Heart className="memory-hero-heart" size={37} aria-hidden="true" />
          <span className="memory-hero-caption">Slow days. Full hearts. Stories to keep.</span>
        </div>
      </header>

      <div className="memory-content">
        {featuredStory && (
          <section className="memory-featured" id="memory-featured" ref={featuredStoryRef} aria-labelledby="memory-featured-title">
            <div className="memory-featured-photo">
              <img
                src={featuredStory.farmhouseImage || '/farmhouse%20images/2.2.jpeg'}
                alt={`A farmhouse setting for ${featuredStory.userName || 'a guest'}'s story`}
              />
              <span className="memory-featured-label"><Heart size={13} fill="currentColor" /> Featured story</span>
            </div>
            <div className="memory-featured-copy">
              <span className="memory-eyebrow">A memory to keep</span>
              <StarRating rating={featuredStory.rating} label={`${Number(featuredStory.rating) || 0} out of 5 stars`} />
              <h3 id="memory-featured-title">{featuredStory.title || 'A stay to remember'}</h3>
              <p className="memory-featured-description">{featuredStory.comment || 'A guest shared a lovely memory from their farmhouse stay.'}</p>
              <div className="memory-featured-guest">
                <span className="memory-avatar memory-avatar-large" aria-hidden="true">
                  {(featuredStory.userName || 'G').trim().charAt(0).toUpperCase()}
                  {featuredStory.profileImage && <img src={featuredStory.profileImage} alt="" onError={(event) => { event.currentTarget.hidden = true; }} />}
                </span>
                <span><strong>{featuredStory.userName || 'Guest'}</strong><small>{featuredStory.guestLocation || featuredStory.farmhouseLocation || 'A guest of Farm House'}</small></span>
              </div>
              <div className="memory-featured-details">
                <span>{featuredStory.farmhouseName || 'Farmhouse stay'}</span>
                {(featuredStory.stayDate || featuredStory.createdAt) && <time dateTime={featuredStory.stayDate || featuredStory.createdAt}>{formatStoryDate(featuredStory.stayDate || featuredStory.createdAt)}</time>}
                {(Number(featuredStory.stayNights || featuredStory.nights) > 0) && (
                  <span>{featuredStory.stayNights || featuredStory.nights} {(Number(featuredStory.stayNights || featuredStory.nights) === 1) ? 'night' : 'nights'}</span>
                )}
              </div>
              <button className="memory-text-link" type="button" onClick={() => setShowStories((current) => !current)} aria-expanded={showStories} aria-controls="guest-memory-stories">
                {showStories ? 'Hide the stories' : 'Read the stories'} {showStories ? <ArrowUp size={15} /> : <ArrowRight size={15} />}
              </button>
            </div>
          </section>
        )}

        {showStories && (
          <section className="memory-collection" id="guest-memory-stories" ref={storiesRef} aria-label="Guest stories">
            {error && !loading && <p className="memory-error" role="status">{error}</p>}

            {loading ? (
              <div className="memory-carousel-loading-row" role="status" aria-label="Loading guest stories">
                {Array.from({ length: cardsPerView }, (_, index) => <div className="memory-review-skeleton" key={index} />)}
              </div>
            ) : !reviews.length ? (
              <div className="memory-empty" role="status">
                <Heart size={23} />
                <p>Your memory belongs here. Guest stories will appear once guests share their real stays.</p>
              </div>
            ) : (
              <div
                className="memory-review-carousel"
                role="region"
                aria-label="Guest story carousel"
                onMouseEnter={() => setCarouselPaused(true)}
                onMouseLeave={() => setCarouselPaused(false)}
              >
                <div className="memory-carousel-viewport" ref={carouselViewportRef}>
                  <div
                    className={`memory-carousel-track ${carouselTransitionEnabled ? '' : 'is-resetting'}`}
                    ref={carouselTrackRef}
                    style={{ transform: `translate3d(-${carouselOffset * carouselStep}px, 0, 0)` }}
                    onTransitionEnd={handleCarouselTransitionEnd}
                  >
                    {carouselReviews.map((review, index) => {
                      const copyIndex = Math.floor(index / reviews.length);
                      const isLoopClone = carouselLoops && copyIndex !== 1;
                      return (
                        <div
                          className="memory-carousel-slide"
                          key={`${review.id ?? review.userName ?? 'story'}-${index}`}
                          aria-hidden={isLoopClone || undefined}
                        >
                          <GuestReviewCard review={review} instanceId={index} isLoopClone={isLoopClone} />
                        </div>
                      );
                    })}
                  </div>
                </div>
                {carouselLoops && (
                  <div className="memory-carousel-controls">
                    <button
                      className="memory-carousel-arrow"
                      type="button"
                      aria-label="Previous guest story"
                      onClick={showPreviousStory}
                      disabled={carouselSliding}
                    >
                      <ChevronLeft size={18} />
                    </button>
                    <div className="memory-carousel-dots" role="group" aria-label="Choose a guest story">
                      {reviews.map((review, index) => (
                        <button
                          className={`memory-carousel-dot ${activeDotIndex === index ? 'is-active' : ''}`}
                          type="button"
                          key={review.id ?? `${review.userName}-${index}`}
                          aria-label={`Show story ${index + 1} of ${reviews.length}`}
                          aria-current={activeDotIndex === index ? 'true' : undefined}
                          onClick={() => navigateCarousel(index)}
                          disabled={carouselSliding}
                        />
                      ))}
                    </div>
                    <button
                      className="memory-carousel-arrow"
                      type="button"
                      aria-label="Next guest story"
                      onClick={showNextStory}
                      disabled={carouselSliding}
                    >
                      <ChevronRight size={18} />
                    </button>
                  </div>
                )}
              </div>
            )}
          </section>
        )}

        <section className="memory-photo-section" aria-labelledby="memory-photo-title">
          <div className="memory-section-heading">
            <div>
              <span className="memory-eyebrow"><Camera size={14} /> A few frames from the farm</span>
              <h3 id="memory-photo-title">Little moments, <em>lasting memories.</em></h3>
            </div>
            <p>Open a photograph and take a closer look around.</p>
          </div>
          <div className="memory-photo-grid">
            {GUEST_MEMORY_PHOTOS.map((photo, index) => (
              <button
                className={`memory-photo-tile memory-photo-tile-${index + 1}`}
                type="button"
                key={photo.src}
                onClick={() => setActivePhoto(photo)}
                aria-label={`Preview photo: ${photo.label}`}
              >
                <img src={photo.src} alt={photo.alt} loading="lazy" />
                <span><ImagePlus size={16} /> {photo.label}</span>
              </button>
            ))}
          </div>
        </section>

        <section className="memory-statistics" aria-labelledby="memory-statistics-title">
          <div className="memory-section-heading">
            <div>
              <span className="memory-eyebrow">A little perspective</span>
              <h3 id="memory-statistics-title">Good stays add up.</h3>
            </div>
            <p className="memory-statistics-disclaimer">Illustrative demo metrics, not live backend statistics.</p>
          </div>
          <div className="memory-stat-grid">
            {DEMO_GUEST_STATISTICS.map((stat) => (
              <article className="memory-stat-card" key={stat.label}>
                <strong><AnimatedNumber value={stat.value} decimals={stat.decimals || 0} />{stat.suffix}</strong>
                <span>{stat.label}</span>
              </article>
            ))}
          </div>
        </section>

        <div className="memory-share-row">
          <div>
            <span className="memory-eyebrow">Your story belongs here</span>
            <h3>Come back with a memory.</h3>
          </div>
          <div className="memory-share-actions">
            <button className="memory-share-button" type="button" onClick={onShare}>
              {user ? 'Share Your Experience' : 'Sign in to Share Your Experience'} <ArrowRight size={16} />
            </button>
            {user?.role === 'CUSTOMER' && eligibilityLoading && <span>Checking completed stays…</span>}
            {!eligibilityLoading && user?.role === 'CUSTOMER' && !eligibleFarmhouses.length && (
              <span>{eligibilityError || 'Reviews are available to guests after a completed stay.'}</span>
            )}
            {reviewSubmitError && !reviewModalOpen && <span className="memory-error" role="alert">{reviewSubmitError}</span>}
          </div>
        </div>
        {reviewSubmitSuccess && <p className="memory-submit-success" role="status"><Check size={16} /> {reviewSubmitSuccess}</p>}
      </div>

      {activePhoto && (
        <div className="memory-modal-backdrop" role="presentation" onClick={() => setActivePhoto(null)}>
          <section className="memory-photo-modal" role="dialog" aria-modal="true" aria-label={activePhoto.label} onClick={(event) => event.stopPropagation()}>
            <button className="memory-modal-close" type="button" aria-label="Close photo preview" onClick={() => setActivePhoto(null)}><X size={20} /></button>
            <img src={activePhoto.src} alt={activePhoto.alt} />
            <p>{activePhoto.label}</p>
          </section>
        </div>
      )}

      {reviewModalOpen && (
        <div className="memory-modal-backdrop" role="presentation" onClick={onCloseReviewModal}>
          <section className="memory-share-modal" role="dialog" aria-modal="true" aria-labelledby="memory-share-title" onClick={(event) => event.stopPropagation()}>
            <button className="memory-modal-close" type="button" aria-label="Close experience form" onClick={onCloseReviewModal}><X size={20} /></button>
            <span className="memory-eyebrow">A note for the guestbook</span>
            <h3 id="memory-share-title">Share Your Experience</h3>
            <p className="memory-form-note">Your account name, rating and experience are saved by the review service. Title, category and photo are shown in this session only.</p>
            <form onSubmit={handleReviewSubmit}>
              <label htmlFor="memory-guest-name">Guest name</label>
              <input id="memory-guest-name" value={user?.name || ''} readOnly required />

              <label htmlFor="memory-farmhouse">Completed farmhouse stay</label>
              <select
                id="memory-farmhouse"
                value={selectedFarmhouseId || String(eligibleFarmhouses[0]?.id || '')}
                onChange={(event) => setSelectedFarmhouseId(event.target.value)}
                required
              >
                {eligibleFarmhouses.map((farmhouse) => (
                  <option value={farmhouse.id} key={farmhouse.id}>{farmhouse.name}</option>
                ))}
              </select>

              <span className="memory-form-label">Your rating</span>
              <div className="memory-rating-picker" role="group" aria-label="Choose a star rating">
                {Array.from({ length: 5 }, (_, index) => (
                  <button
                    className={reviewRating >= index + 1 ? 'is-selected' : ''}
                    key={index}
                    type="button"
                    aria-label={`${index + 1} star${index ? 's' : ''}`}
                    aria-pressed={reviewRating === index + 1}
                    onClick={() => setReviewRating(index + 1)}
                  >
                    <Star size={24} />
                  </button>
                ))}
              </div>

              <label htmlFor="memory-guest-category">Guest category</label>
              <select id="memory-guest-category" value={guestCategory} onChange={(event) => setGuestCategory(event.target.value)} required>
                {GUEST_STORY_CATEGORIES.filter(({ key }) => key !== 'ALL').map((category) => (
                  <option key={category.key} value={category.key}>{category.label}</option>
                ))}
              </select>

              <label htmlFor="memory-review-title">Story title</label>
              <input
                id="memory-review-title"
                value={reviewTitle}
                onChange={(event) => setReviewTitle(event.target.value)}
                minLength={4}
                maxLength={100}
                placeholder="Give your memory a title"
                required
              />

              <label htmlFor="memory-review-description">Your experience</label>
              <textarea
                id="memory-review-description"
                value={reviewDescription}
                onChange={(event) => setReviewDescription(event.target.value)}
                minLength={10}
                maxLength={1200}
                rows={4}
                placeholder="What made your stay special?"
                required
              />

              <label className="memory-upload-label" htmlFor="memory-guest-photo">
                <ImagePlus size={17} /> Add a guest photo <small>(optional, preview only)</small>
              </label>
              <input id="memory-guest-photo" type="file" accept="image/*" onChange={handlePhotoChange} />
              {guestPhotoPreview && <img className="memory-upload-preview" src={guestPhotoPreview} alt={`Preview of ${guestPhoto?.name || 'your selected guest photo'}`} />}
              {formError && <p className="memory-error" role="alert">{formError}</p>}
              {reviewSubmitError && <p className="memory-error" role="alert">{reviewSubmitError}</p>}
              <button className="memory-submit-button" type="submit" disabled={reviewSubmitting}>
                {reviewSubmitting ? 'Submitting…' : 'Submit Review'} <ArrowRight size={16} />
              </button>
            </form>
          </section>
        </div>
      )}
    </section>
  );
}

export default GuestMemoryWall;
