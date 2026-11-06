import { useState, useRef, useEffect, useCallback } from 'react';
import {
  Sparkles,
  ChevronUp,
  ChevronDown,
  Compass,
  Film,
  Trees,
  Waves,
  Bird,
  Recycle,
  Bike,
  SunMedium,
  Leaf
} from 'lucide-react';
import { ReelCard } from '../components/reels/ReelCard';
import { INITIAL_REELS, REEL_CATEGORIES } from '../data/mockReels';
import { useAppContext } from '../context/AppContext';

// Category icon mapper for visual flair
const CATEGORY_ICONS = {
  'For You': Sparkles,
  'Nature': Leaf,
  'Tree Plantation': Trees,
  'River Cleanup': Waves,
  'Wildlife': Bird,
  'Recycling': Recycle,
  'Sustainable Living': Bike,
  'Climate Action': SunMedium,
};

export const EcoVibes = () => {
  const { addNotification, followUser, unfollowUser, checkIsFollowing, followingUserIds } = useAppContext();

  const [selectedCategory, setSelectedCategory] = useState('For You');
  const [activeReelIndex, setActiveReelIndex] = useState(0);
  const [isMuted, setIsMuted] = useState(true);

  const containerRef = useRef(null);
  const itemRefs = useRef([]);

  // Set page title
  useEffect(() => {
    document.title = 'EcoVibes - Short Environmental Video Stories | NisargConnect';
  }, []);

  // Filter reels according to selected category
  const filteredReels = selectedCategory === 'For You'
    ? INITIAL_REELS
    : INITIAL_REELS.filter(r => r.category === selectedCategory);

  // Toggle follow status using AppContext's follow system
  const handleToggleFollow = async (authorId) => {
    const isCurrentlyFollowing = checkIsFollowing
      ? checkIsFollowing(authorId)
      : Boolean(followingUserIds?.has(authorId));

    if (isCurrentlyFollowing) {
      if (unfollowUser) {
        await unfollowUser(authorId);
      } else {
        addNotification('Unfollowed creator');
      }
    } else {
      if (followUser) {
        await followUser(authorId);
      } else {
        addNotification('Following creator 🌱');
      }
    }
  };

  // Scroll to a specific reel index
  const scrollToIndex = useCallback((index) => {
    if (index < 0 || index >= filteredReels.length) return;
    const targetEl = itemRefs.current[index];
    if (targetEl) {
      targetEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
      setActiveReelIndex(index);
    }
  }, [filteredReels.length]);

  // Set up IntersectionObserver to update active reel as user scrolls
  useEffect(() => {
    const observerOptions = {
      root: containerRef.current,
      threshold: 0.65
    };

    const handleIntersect = (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          const index = Number(entry.target.getAttribute('data-reel-index'));
          if (!isNaN(index)) {
            setActiveReelIndex(index);
          }
        }
      });
    };

    const observer = new IntersectionObserver(handleIntersect, observerOptions);

    itemRefs.current.forEach((el) => {
      if (el) observer.observe(el);
    });

    return () => {
      observer.disconnect();
    };
  }, [filteredReels]);

  // Keyboard navigation (ArrowUp, ArrowDown, M for mute)
  useEffect(() => {
    const handleKeyDown = (e) => {
      // Don't intercept if user is typing in an input or textarea
      if (['INPUT', 'TEXTAREA'].includes(document.activeElement?.tagName)) {
        return;
      }

      if (e.key === 'ArrowDown') {
        e.preventDefault();
        scrollToIndex(activeReelIndex + 1);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        scrollToIndex(activeReelIndex - 1);
      } else if (e.key === 'm' || e.key === 'M') {
        e.preventDefault();
        setIsMuted(prev => !prev);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeReelIndex, scrollToIndex]);

  return (
    <div className="relative w-full max-w-4xl mx-auto flex flex-col items-center pb-4">
      {/* 1. Header & Category Filter Tabs */}
      <div className="w-full px-2 pt-1 pb-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
          <div>
            <div className="flex items-center gap-2">
              <span className="p-1 rounded-lg bg-eco-100 dark:bg-eco-950/80 text-eco-700 dark:text-eco-400">
                <Film className="w-4 h-4" />
              </span>
              <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight">
                EcoVibes
              </h1>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-eco-100 dark:bg-eco-900/60 text-eco-800 dark:text-eco-300 border border-eco-200 dark:border-eco-800/60">
                Short Environmental Stories
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Inspiring community clips, local Pune conservation drives, and sustainable living tips.
            </p>
          </div>
        </div>

        {/* Categories Bar */}
        <div className="w-full flex items-center gap-1.5 overflow-x-auto no-scrollbar py-1">
          {REEL_CATEGORIES.map((category) => {
            const isSelected = selectedCategory === category;
            const CategoryIcon = CATEGORY_ICONS[category] || Sparkles;

            return (
              <button
                key={category}
                type="button"
                onClick={() => {
                  setSelectedCategory(category);
                  setActiveReelIndex(0);
                  if (containerRef.current) {
                    containerRef.current.scrollTop = 0;
                  }
                }}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
                  isSelected
                    ? 'bg-eco-600 text-white shadow-sm ring-2 ring-eco-500/30'
                    : 'bg-white dark:bg-[#121c16] text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 border border-[#e2e6de] dark:border-[#223528]'
                }`}
              >
                <CategoryIcon className="w-3.5 h-3.5" />
                <span>{category}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 2. Main EcoVibes Vertical Viewport */}
      <div className="relative w-full flex items-center justify-center">
        {/* Desktop Up/Down Navigation Floating Buttons */}
        <div className="hidden lg:flex flex-col gap-3 absolute right-4 top-1/2 -translate-y-1/2 z-30">
          <button
            type="button"
            onClick={() => scrollToIndex(activeReelIndex - 1)}
            disabled={activeReelIndex <= 0}
            aria-label="Previous EcoVibe"
            title="Previous EcoVibe"
            className="w-10 h-10 rounded-full bg-white dark:bg-[#121c16] border border-[#e2e6de] dark:border-[#223528] text-slate-700 dark:text-slate-200 shadow-lg hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30 disabled:pointer-events-none flex items-center justify-center transition-all cursor-pointer"
          >
            <ChevronUp className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={() => scrollToIndex(activeReelIndex + 1)}
            disabled={activeReelIndex >= filteredReels.length - 1}
            aria-label="Next EcoVibe"
            title="Next EcoVibe"
            className="w-10 h-10 rounded-full bg-white dark:bg-[#121c16] border border-[#e2e6de] dark:border-[#223528] text-slate-700 dark:text-slate-200 shadow-lg hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30 disabled:pointer-events-none flex items-center justify-center transition-all cursor-pointer"
          >
            <ChevronDown className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Container with Vertical Snapping */}
        <div
          ref={containerRef}
          className="w-full h-[calc(100vh-10.5rem)] sm:h-[calc(100vh-10rem)] overflow-y-auto snap-y snap-mandatory no-scrollbar space-y-4 py-2"
        >
          {filteredReels.map((reel, index) => {
            const isFollowing = checkIsFollowing
              ? checkIsFollowing(reel.author.id)
              : Boolean(followingUserIds?.has(reel.author.id));

            return (
              <div
                key={reel.id}
                ref={(el) => (itemRefs.current[index] = el)}
                data-reel-index={index}
                className="w-full flex justify-center snap-start"
              >
                <ReelCard
                  reel={reel}
                  isActive={index === activeReelIndex}
                  isMuted={isMuted}
                  onToggleMute={() => setIsMuted(prev => !prev)}
                  onToggleFollow={handleToggleFollow}
                  isFollowing={isFollowing}
                />
              </div>
            );
          })}

          {filteredReels.length === 0 && (
            <div className="h-full flex flex-col items-center justify-center text-center p-8 text-slate-500">
              <Film className="w-12 h-12 text-slate-400 mb-3" />
              <h3 className="font-bold text-base text-slate-800 dark:text-slate-200 mb-1">
                No EcoVibes in {selectedCategory} yet
              </h3>
              <p className="text-xs text-slate-400 max-w-xs mb-4">
                Be the first to share a vertical environmental action clip in this category!
              </p>
              <button
                type="button"
                onClick={() => setSelectedCategory('For You')}
                className="px-4 py-2 rounded-full bg-eco-600 text-white text-xs font-semibold hover:bg-eco-700 transition-colors flex items-center gap-1.5 cursor-pointer"
              >
                <Compass className="w-4 h-4" />
                <span>Explore All EcoVibes</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export const Reels = EcoVibes;
export default EcoVibes;

