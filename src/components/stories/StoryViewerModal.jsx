import { useState, useEffect, useRef, useCallback } from 'react';
import { X, ChevronLeft, ChevronRight, Pause, Play, MapPin, Send } from 'lucide-react';
import { Avatar } from '../ui/Avatar';
import { formatTimeAgo } from '../../utils/formatTime';
import { useAppContext } from '../../context/AppContext';

const STORY_DURATION = 5000; // 5 seconds per story
const QUICK_REACTIONS = ['💚', '🌱', '👏', '🌍', '🔥'];

export const StoryViewerModal = ({
  isOpen,
  stories = [],
  initialStoryIndex = 0,
  onClose,
  onStorySeen
}) => {
  const { addNotification } = useAppContext();
  const [currentIndex, setCurrentIndex] = useState(() => Math.min(Math.max(0, initialStoryIndex), Math.max(0, stories.length - 1)));
  const [progress, setProgress] = useState(0); // 0 to 100
  const [isPaused, setIsPaused] = useState(false);
  const [replyText, setReplyText] = useState('');
  const [reactionPop, setReactionPop] = useState(null); // { emoji, id }

  const progressIntervalRef = useRef(null);
  const startTimeRef = useRef(0);
  const elapsedBeforePauseRef = useRef(0);

  const activeStory = stories[currentIndex];

  // Mark story as seen
  useEffect(() => {
    if (isOpen && activeStory?.id && onStorySeen) {
      onStorySeen(activeStory.id);
    }
  }, [isOpen, activeStory?.id, onStorySeen]);

  // Navigate to previous story
  const handlePrev = useCallback(() => {
    if (currentIndex > 0) {
      setCurrentIndex(prev => prev - 1);
      setProgress(0);
      elapsedBeforePauseRef.current = 0;
    } else {
      // Restart current story progress
      setProgress(0);
      elapsedBeforePauseRef.current = 0;
    }
  }, [currentIndex]);

  // Navigate to next story or close if last
  const handleNext = useCallback(() => {
    if (currentIndex < stories.length - 1) {
      setCurrentIndex(prev => prev + 1);
      setProgress(0);
      elapsedBeforePauseRef.current = 0;
    } else {
      onClose();
    }
  }, [currentIndex, stories.length, onClose]);

  // Keyboard navigation
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'ArrowLeft') {
        handlePrev();
      } else if (e.key === 'ArrowRight') {
        handleNext();
      } else if (e.key === ' ') {
        e.preventDefault();
        setIsPaused(p => !p);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose, handlePrev, handleNext]);

  // Progress timer with pause/resume support
  useEffect(() => {
    if (!isOpen || !activeStory) return;

    if (isPaused) {
      if (progressIntervalRef.current) {
        clearInterval(progressIntervalRef.current);
      }
      return;
    }

    startTimeRef.current = Date.now() - elapsedBeforePauseRef.current;

    progressIntervalRef.current = setInterval(() => {
      const elapsed = Date.now() - startTimeRef.current;
      elapsedBeforePauseRef.current = elapsed;
      const pct = Math.min(100, (elapsed / STORY_DURATION) * 100);
      setProgress(pct);

      if (pct >= 100) {
        clearInterval(progressIntervalRef.current);
        handleNext();
      }
    }, 40);

    return () => {
      if (progressIntervalRef.current) {
        clearInterval(progressIntervalRef.current);
      }
    };
  }, [isOpen, activeStory, isPaused, handleNext]);

  // Handle send quick reaction
  const handleReaction = (emoji) => {
    setReactionPop({ emoji, id: emoji });
    addNotification(`Sent ${emoji} to ${activeStory?.userName || 'author'}!`);
    setTimeout(() => setReactionPop(null), 1200);
  };

  // Handle reply submit
  const handleReplySubmit = (e) => {
    e.preventDefault();
    const trimmed = replyText.trim();
    if (!trimmed) return;
    addNotification(`Reply sent to ${activeStory?.userUsername || activeStory?.userName}: "${trimmed}"`);
    setReplyText('');
  };

  if (!isOpen || !activeStory) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Story Viewer"
      className="fixed inset-0 z-50 bg-black/95 backdrop-blur-md flex items-center justify-center p-2 sm:p-4 select-none animate-in fade-in duration-200"
    >
      {/* Desktop Prev Button */}
      {currentIndex > 0 && (
        <button
          type="button"
          onClick={handlePrev}
          aria-label="Previous story"
          className="hidden md:flex absolute left-6 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-white/10 hover:bg-white/25 text-white items-center justify-center backdrop-blur-md transition-all cursor-pointer z-20"
        >
          <ChevronLeft className="w-6 h-6" />
        </button>
      )}

      {/* Main Story Container (Phone frame aspect) */}
      <div
        className="relative w-full max-w-sm sm:max-w-md h-[92vh] max-h-[780px] rounded-3xl overflow-hidden bg-slate-950 shadow-2xl flex flex-col justify-between"
        onMouseDown={() => setIsPaused(true)}
        onMouseUp={() => setIsPaused(false)}
        onTouchStart={() => setIsPaused(true)}
        onTouchEnd={() => setIsPaused(false)}
      >
        {/* Story Background Image */}
        <div className="absolute inset-0 z-0">
          <img
            src={activeStory.imageUrl}
            alt={activeStory.caption || 'Community story'}
            className="w-full h-full object-cover select-none"
            loading="eager"
          />
          {/* Top subtle vignette */}
          <div className="absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-black/80 via-black/40 to-transparent pointer-events-none" />
          {/* Bottom rich vignette */}
          <div className="absolute inset-x-0 bottom-0 h-64 bg-gradient-to-t from-black/90 via-black/50 to-transparent pointer-events-none" />
        </div>

        {/* Floating Reaction Bubble Animation */}
        {reactionPop && (
          <div className="absolute inset-0 pointer-events-none z-30 flex items-center justify-center">
            <span className="text-7xl animate-bounce drop-shadow-2xl">
              {reactionPop.emoji}
            </span>
          </div>
        )}

        {/* Top Section: Progress Bars + Header */}
        <div className="relative z-10 p-3 sm:p-4 space-y-2.5">
          {/* Segmented Progress Bars */}
          <div className="flex items-center gap-1.5 w-full">
            {stories.map((s, idx) => {
              let fillWidth = '0%';
              if (idx < currentIndex) {
                fillWidth = '100%';
              } else if (idx === currentIndex) {
                fillWidth = `${progress}%`;
              }

              return (
                <div
                  key={s.id || idx}
                  className="flex-1 h-1 bg-white/25 rounded-full overflow-hidden"
                >
                  <div
                    className="h-full bg-white rounded-full transition-all duration-75"
                    style={{ width: fillWidth }}
                  />
                </div>
              );
            })}
          </div>

          {/* Author Header Bar */}
          <div className="flex items-center justify-between text-white pt-1">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="p-0.5 rounded-full bg-gradient-to-tr from-emerald-500 via-eco-400 to-teal-400 shrink-0">
                <Avatar
                  src={activeStory.userAvatar}
                  alt={activeStory.userName}
                  size="sm"
                  className="w-8 h-8 rounded-full border border-black/40"
                />
              </div>

              <div className="min-w-0">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="font-bold text-xs sm:text-sm truncate drop-shadow-sm">
                    {activeStory.userName}
                  </span>
                  <span className="text-[11px] text-white/75 truncate">
                    {activeStory.userUsername}
                  </span>
                  <span className="text-white/60 text-xs">•</span>
                  <span className="text-[11px] text-white/70">
                    {formatTimeAgo(activeStory.createdAt)}
                  </span>
                </div>

                {/* Location & Category Sub-bar */}
                <div className="flex items-center gap-2 text-[10px] text-white/80 mt-0.5">
                  {activeStory.location && (
                    <span className="flex items-center gap-0.5 truncate">
                      <MapPin className="w-2.5 h-2.5 text-eco-400 shrink-0" />
                      <span>{activeStory.location}</span>
                    </span>
                  )}
                  {activeStory.category && (
                    <span className="px-1.5 py-0.2 rounded bg-eco-900/60 text-eco-300 font-semibold border border-eco-500/30 truncate">
                      {activeStory.category}
                    </span>
                  )}
                  {activeStory.isSessionPreview && (
                    <span className="px-1 py-0.2 rounded bg-emerald-500/30 text-emerald-200 text-[9px] border border-emerald-400/30">
                      Session Preview
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Actions: Pause status & Close Button */}
            <div className="flex items-center gap-1 shrink-0 ml-2">
              <button
                type="button"
                onClick={() => setIsPaused(p => !p)}
                aria-label={isPaused ? 'Resume story' : 'Pause story'}
                className="w-8 h-8 rounded-full bg-black/40 hover:bg-black/60 text-white/90 flex items-center justify-center transition-colors cursor-pointer"
              >
                {isPaused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
              </button>

              <button
                type="button"
                onClick={onClose}
                aria-label="Close story viewer"
                className="w-8 h-8 rounded-full bg-black/40 hover:bg-black/60 text-white flex items-center justify-center transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Invisible Tap Navigation Zones (Left 30% for prev, Right 70% for next) */}
        <div className="absolute inset-y-16 inset-x-0 z-10 flex">
          <div
            className="w-1/3 h-full cursor-pointer"
            onClick={handlePrev}
            title="Previous story"
          />
          <div
            className="w-2/3 h-full cursor-pointer"
            onClick={handleNext}
            title="Next story"
          />
        </div>

        {/* Bottom Section: Caption + Quick Reactions + Reply Bar */}
        <div className="relative z-20 p-4 space-y-3">
          {/* Story Caption */}
          {activeStory.caption && (
            <p className="text-white text-sm sm:text-base font-medium leading-relaxed drop-shadow-md bg-black/35 backdrop-blur-xs p-3 rounded-2xl border border-white/10">
              {activeStory.caption}
            </p>
          )}

          {/* Quick Eco Reactions Row */}
          <div className="flex items-center justify-around py-1">
            {QUICK_REACTIONS.map(emoji => (
              <button
                key={emoji}
                type="button"
                onClick={() => handleReaction(emoji)}
                className="text-2xl hover:scale-130 active:scale-95 transition-transform cursor-pointer drop-shadow-md"
                title={`React with ${emoji}`}
              >
                {emoji}
              </button>
            ))}
          </div>

          {/* Story Reply Input */}
          <form onSubmit={handleReplySubmit} className="flex items-center gap-2">
            <input
              type="text"
              value={replyText}
              onChange={(e) => setReplyText(e.target.value)}
              placeholder={`Send message to ${activeStory.userName}...`}
              className="flex-1 bg-white/15 hover:bg-white/20 focus:bg-white/25 border border-white/20 rounded-full px-4 py-2 text-xs sm:text-sm text-white placeholder-white/60 focus:outline-none focus:ring-1 focus:ring-eco-400 transition-all backdrop-blur-sm"
            />
            <button
              type="submit"
              disabled={!replyText.trim()}
              className="w-9 h-9 rounded-full bg-eco-600 hover:bg-eco-500 disabled:opacity-40 text-white flex items-center justify-center shrink-0 transition-all cursor-pointer disabled:cursor-not-allowed"
              title="Send reply"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      </div>

      {/* Desktop Next Button */}
      {currentIndex < stories.length - 1 && (
        <button
          type="button"
          onClick={handleNext}
          aria-label="Next story"
          className="hidden md:flex absolute right-6 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-white/10 hover:bg-white/25 text-white items-center justify-center backdrop-blur-md transition-all cursor-pointer z-20"
        >
          <ChevronRight className="w-6 h-6" />
        </button>
      )}
    </div>
  );
};