import { useState, useRef, useEffect } from 'react';
import { Plus, ChevronLeft, ChevronRight } from 'lucide-react';
import { Avatar } from '../ui/Avatar';
import { useAppContext } from '../../context/AppContext';
import { StoryViewerModal } from './StoryViewerModal';
import { AddStoryModal } from './AddStoryModal';

export const StoriesBar = () => {
  const { stories = [], markStorySeen, user, activeUser } = useAppContext();

  const [viewerOpen, setViewerOpen] = useState(false);
  const [selectedStoryIndex, setSelectedStoryIndex] = useState(0);
  const [addStoryOpen, setAddStoryOpen] = useState(false);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  const scrollRef = useRef(null);

  const currentUserAvatar = activeUser?.avatar || user?.user_metadata?.avatar_url || user?.avatar || null;
  const currentUserName = activeUser?.name || user?.user_metadata?.full_name || 'You';

  // Check if current user has an active story
  const userStoryIndex = stories.findIndex(s => s.isUserStory || (user?.id && s.userId === user.id));
  const hasUserStory = userStoryIndex !== -1;

  const checkScroll = () => {
    const el = scrollRef.current;
    if (!el) return;
    const { scrollLeft, scrollWidth, clientWidth } = el;
    setCanScrollLeft(scrollLeft > 8);
    setCanScrollRight(scrollLeft < scrollWidth - clientWidth - 8);
  };

  useEffect(() => {
    checkScroll();
    window.addEventListener('resize', checkScroll);
    return () => window.removeEventListener('resize', checkScroll);
  }, [stories]);

  const handleScroll = (direction) => {
    const el = scrollRef.current;
    if (!el) return;
    const scrollAmount = direction === 'left' ? -260 : 260;
    el.scrollBy({ left: scrollAmount, behavior: 'smooth' });
    setTimeout(checkScroll, 320);
  };

  const handleOpenStory = (index) => {
    setSelectedStoryIndex(index);
    setViewerOpen(true);
  };

  const handleUserStoryClick = (e) => {
    e.stopPropagation();
    if (hasUserStory) {
      handleOpenStory(userStoryIndex);
    } else {
      setAddStoryOpen(true);
    }
  };

  const handlePlusClick = (e) => {
    e.stopPropagation();
    setAddStoryOpen(true);
  };

  return (
    <>
      <div className="relative mb-6 rounded-3xl border border-[#e2e6de] dark:border-[#223528] bg-white dark:bg-[#121c16] p-3.5 sm:p-4 shadow-xs group/carousel">
        {/* Left Scroll Navigation Button (Desktop) */}
        {canScrollLeft && (
          <button
            type="button"
            onClick={() => handleScroll('left')}
            aria-label="Scroll stories left"
            className="hidden md:flex absolute left-2 top-1/2 -translate-y-1/2 z-20 w-8 h-8 rounded-full bg-white/95 dark:bg-[#15231b]/95 border border-slate-200 dark:border-slate-700 shadow-md text-slate-700 dark:text-slate-200 hover:scale-110 active:scale-95 items-center justify-center transition-all cursor-pointer backdrop-blur-sm"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
        )}

        {/* Left Edge Gradient Fade */}
        {canScrollLeft && (
          <div className="hidden md:block absolute left-0 top-0 bottom-0 w-12 bg-gradient-to-r from-white dark:from-[#121c16] via-white/80 dark:via-[#121c16]/80 to-transparent pointer-events-none z-10 rounded-l-3xl" />
        )}

        {/* Scrollable Container */}
        <div
          ref={scrollRef}
          onScroll={checkScroll}
          className="flex items-center gap-3.5 sm:gap-4.5 overflow-x-auto no-scrollbar scroll-smooth py-1 px-1"
        >
          {/* Item 1: Your Story */}
          <div className="flex flex-col items-center shrink-0 w-16 sm:w-18 text-center select-none group">
            <div
              onClick={handleUserStoryClick}
              className="relative cursor-pointer transition-transform group-hover:scale-105 active:scale-95"
              title={hasUserStory ? 'View your story' : 'Add your story'}
            >
              {/* Outer ring */}
              <div
                className={`p-0.5 rounded-full transition-all ${
                  hasUserStory
                    ? 'bg-gradient-to-tr from-emerald-600 via-eco-400 to-teal-400 p-[2.5px]'
                    : 'border-2 border-dashed border-slate-300 dark:border-slate-700 p-0.5'
                }`}
              >
                <div className="p-0.5 rounded-full bg-white dark:bg-[#121c16]">
                  <Avatar
                    src={currentUserAvatar}
                    alt={currentUserName}
                    size="md"
                    className="w-13 h-13 sm:w-14 sm:h-14 rounded-full object-cover"
                  />
                </div>
              </div>

              {/* Add (+) Badge Button */}
              <button
                type="button"
                onClick={handlePlusClick}
                aria-label="Add new story"
                className="absolute -bottom-0.5 -right-0.5 w-5 h-5 rounded-full bg-eco-600 hover:bg-eco-500 text-white flex items-center justify-center border-2 border-white dark:border-[#121c16] shadow-xs transition-transform hover:scale-110 cursor-pointer"
                title="Add your story"
              >
                <Plus className="w-3.5 h-3.5 stroke-[3]" />
              </button>
            </div>

            <span className="text-[11px] sm:text-xs font-medium text-slate-700 dark:text-slate-300 mt-1.5 truncate max-w-full">
              Your story
            </span>
          </div>

          {/* Community Stories */}
          {stories.map((story, index) => {
            // Skip rendering user's own story in the community list if already presented in "Your story" slot
            if (story.isUserStory && hasUserStory && index === userStoryIndex) {
              return null;
            }

            const isPulse = story.userId === 'pulse-official' || story.userName === 'Nisarg Pulse';
            const ringClasses = story.hasUnseen
              ? 'bg-gradient-to-tr from-emerald-600 via-eco-400 to-teal-400 p-[2.5px]'
              : 'border-2 border-slate-300 dark:border-slate-700 p-0.5';

            return (
              <div
                key={story.id || index}
                onClick={() => handleOpenStory(index)}
                className="flex flex-col items-center shrink-0 w-16 sm:w-18 text-center cursor-pointer select-none group transition-transform group-hover:scale-105"
                title={`View ${story.userName}'s environmental story`}
              >
                <div className="relative">
                  {/* Story Ring */}
                  <div className={`p-0.5 rounded-full transition-all group-hover:rotate-6 duration-300 ${ringClasses}`}>
                    <div className="p-0.5 rounded-full bg-white dark:bg-[#121c16]">
                      <Avatar
                        src={story.userAvatar}
                        alt={story.userName}
                        size="md"
                        className="w-13 h-13 sm:w-14 sm:h-14 rounded-full object-cover"
                      />
                    </div>
                  </div>

                  {/* Nisarg Pulse telemetry badge or category indicator */}
                  {isPulse && (
                    <span
                      className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-eco-500 text-white flex items-center justify-center text-[9px] border-2 border-white dark:border-[#121c16] shadow-xs"
                      title="Nisarg Pulse Live Story"
                    >
                      🍃
                    </span>
                  )}
                </div>

                <span className="text-[11px] sm:text-xs font-medium text-slate-700 dark:text-slate-300 mt-1.5 truncate max-w-full">
                  {story.userName}
                </span>
              </div>
            );
          })}
        </div>

        {/* Right Edge Gradient Fade */}
        {canScrollRight && (
          <div className="hidden md:block absolute right-0 top-0 bottom-0 w-12 bg-gradient-to-l from-white dark:from-[#121c16] via-white/80 dark:via-[#121c16]/80 to-transparent pointer-events-none z-10 rounded-r-3xl" />
        )}

        {/* Right Scroll Navigation Button (Desktop) */}
        {canScrollRight && (
          <button
            type="button"
            onClick={() => handleScroll('right')}
            aria-label="Scroll stories right"
            className="hidden md:flex absolute right-2 top-1/2 -translate-y-1/2 z-20 w-8 h-8 rounded-full bg-white/95 dark:bg-[#15231b]/95 border border-slate-200 dark:border-slate-700 shadow-md text-slate-700 dark:text-slate-200 hover:scale-110 active:scale-95 items-center justify-center transition-all cursor-pointer backdrop-blur-sm"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Story Viewer Modal */}
      {viewerOpen && (
        <StoryViewerModal
          key={`story-view-${selectedStoryIndex}`}
          isOpen={viewerOpen}
          stories={stories}
          initialStoryIndex={selectedStoryIndex}
          onClose={() => setViewerOpen(false)}
          onStorySeen={markStorySeen}
        />
      )}

      {/* Add Story Modal */}
      <AddStoryModal
        isOpen={addStoryOpen}
        onClose={() => setAddStoryOpen(false)}
      />
    </>
  );
};