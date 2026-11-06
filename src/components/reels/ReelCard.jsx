import { useState, useRef, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Heart,
  MessageCircle,
  Share2,
  Bookmark,
  Volume2,
  VolumeX,
  Play,
  Pause,
  Music,
  MapPin,
  UserPlus,
  UserCheck,
  Send,
  X,
  Sparkles,
  AlertCircle,
  RefreshCw
} from 'lucide-react';
import { Avatar } from '../ui/Avatar';
import { useAppContext } from '../../context/AppContext';

export const ReelCard = ({
  reel,
  isActive,
  isMuted,
  onToggleMute,
  onToggleFollow,
  isFollowing
}) => {
  const { activeUser, addNotification, setSearchQuery, savedPostIds, toggleSavePost } = useAppContext();
  const videoRef = useRef(null);

  const [isPlaying, setIsPlaying] = useState(false);
  const [showPlayIcon, setShowPlayIcon] = useState(false);
  const [progress, setProgress] = useState(0);
  const [likesCount, setLikesCount] = useState(reel.likes || 0);
  const [isLiked, setIsLiked] = useState(reel.isLiked || false);
  const [isHeartPopping, setIsHeartPopping] = useState(false);
  const [showHeartBurst, setShowHeartBurst] = useState(false);
  const isSaved = Boolean(savedPostIds ? savedPostIds.has(reel.id) : reel.isSaved);
  const [isTogglingSave, setIsTogglingSave] = useState(false);
  const [savesCount, setSavesCount] = useState(reel.saves || 0);
  const [isCommentsOpen, setIsCommentsOpen] = useState(false);
  const [isCaptionExpanded, setIsCaptionExpanded] = useState(false);
  const [videoError, setVideoError] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  // Local comments state for interactive replies
  const [comments, setComments] = useState(reel.comments || []);
  const [newCommentText, setNewCommentText] = useState('');

  const lastTapRef = useRef(0);

  // Synchronize playback with active visible card
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    if (isActive) {
      video.muted = isMuted;
      const playPromise = video.play();
      if (playPromise !== undefined) {
        playPromise
          .then(() => {
            setIsPlaying(true);
            setIsLoading(false);
          })
          .catch(() => {
            // Autoplay policy might block unmuted; retry muted
            video.muted = true;
            video.play()
              .then(() => {
                setIsPlaying(true);
                setIsLoading(false);
              })
              .catch(() => setIsPlaying(false));
          });
      }
    } else {
      video.pause();
      setIsPlaying(false);
    }
  }, [isActive, isMuted]);

  // Sync mute state when toggled externally
  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.muted = isMuted;
    }
  }, [isMuted]);

  // Video progress tracking
  const handleTimeUpdate = () => {
    const video = videoRef.current;
    if (!video || !video.duration) return;
    const currentProgress = (video.currentTime / video.duration) * 100;
    setProgress(currentProgress);
  };

  const handleVideoEnded = () => {
    const video = videoRef.current;
    if (video) {
      video.currentTime = 0;
      video.play().catch(() => {});
    }
  };

  // Tap on video to toggle play/pause or double tap to like
  const handleVideoTap = (e) => {
    e.stopPropagation();
    const now = Date.now();
    const DOUBLE_TAP_DELAY = 300;

    if (now - lastTapRef.current < DOUBLE_TAP_DELAY) {
      // Double tap triggered
      if (!isLiked) {
        handleLikeToggle(true);
      }
      setShowHeartBurst(true);
      setTimeout(() => setShowHeartBurst(false), 900);
      lastTapRef.current = 0;
      return;
    }

    lastTapRef.current = now;

    // Single tap to toggle play/pause
    const video = videoRef.current;
    if (!video) return;

    if (video.paused) {
      video.play()
        .then(() => {
          setIsPlaying(true);
          setShowPlayIcon(true);
          setTimeout(() => setShowPlayIcon(false), 600);
        })
        .catch(() => {});
    } else {
      video.pause();
      setIsPlaying(false);
      setShowPlayIcon(true);
      setTimeout(() => setShowPlayIcon(false), 600);
    }
  };

  // Like Toggle
  const handleLikeToggle = (forceLike = false) => {
    if (forceLike) {
      setIsLiked(true);
      setLikesCount(prev => prev + 1);
      setIsHeartPopping(true);
      setTimeout(() => setIsHeartPopping(false), 600);
      return;
    }

    if (isLiked) {
      setIsLiked(false);
      setLikesCount(prev => Math.max(0, prev - 1));
    } else {
      setIsLiked(true);
      setLikesCount(prev => prev + 1);
      setIsHeartPopping(true);
      setTimeout(() => setIsHeartPopping(false), 600);
    }
  };

  // Save Toggle with AppContext persistence
  const handleSaveToggle = async () => {
    if (isTogglingSave) return;
    setIsTogglingSave(true);
    try {
      const res = await toggleSavePost(reel.id);
      if (!res?.error) {
        setSavesCount(prev => (isSaved ? Math.max(0, prev - 1) : prev + 1));
      }
    } finally {
      setIsTogglingSave(false);
    }
  };

  // Share EcoVibe
  const handleShare = async () => {
    const url = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({
          title: `NisargConnect EcoVibes by ${reel.author.name}`,
          text: reel.caption,
          url
        });
        return;
      } catch (err) {
        if (err.name !== 'AbortError') {
          console.warn('Native share failed:', err);
        }
      }
    }
    navigator.clipboard?.writeText(url);
    addNotification('EcoVibe link copied to clipboard!');
  };

  // Add Comment
  const handleAddComment = (e) => {
    e.preventDefault();
    const trimmed = newCommentText.trim();
    if (!trimmed) return;

    const newComment = {
      id: `rc-user-${Date.now()}`,
      author: {
        name: activeUser?.name || 'You',
        username: activeUser?.username || '@champion',
        avatar: activeUser?.avatar || 'https://ui-avatars.com/api/?name=You&background=10b981&color=fff'
      },
      content: trimmed,
      createdAt: 'Just now',
      likes: 0
    };

    setComments(prev => [newComment, ...prev]);
    setNewCommentText('');
    addNotification('Comment posted to Reel');
  };

  // Clickable hashtags helper
  const renderFormattedCaption = (text) => {
    if (!text) return null;
    const parts = text.split(/(#[\w\u0900-\u097F]+)/g);
    return parts.map((part, i) => {
      if (part.startsWith('#')) {
        return (
          <span
            key={i}
            onClick={(e) => {
              e.stopPropagation();
              setSearchQuery(part);
            }}
            className="font-bold text-eco-400 hover:text-eco-300 hover:underline cursor-pointer mr-1"
          >
            {part}
          </span>
        );
      }
      return <span key={i}>{part}</span>;
    });
  };

  // Clean caption text (removing trailing hashtags block if redundant)
  const cleanCaption = (reel.caption || '')
    .replace(/(?:#[\w\u0900-\u097F]+\s*)+$/, '')
    .trim();

  // Aggregate all unique hashtags from reel.tags and caption
  const hashtags = Array.from(
    new Set([
      ...(reel.tags || []),
      ...(reel.caption ? (reel.caption.match(/#[\w\u0900-\u097F]+/g) || []) : [])
    ])
  );

  return (
    <div
      className="relative w-full max-w-[420px] h-[calc(100vh-10.5rem)] sm:h-[calc(100vh-10rem)] max-h-[760px] aspect-[9/16] mx-auto rounded-3xl overflow-hidden bg-black shadow-2xl snap-center border border-slate-800 select-none flex flex-col justify-between"
    >
      {/* 1. Background Video / Poster */}
      <div
        className="absolute inset-0 cursor-pointer overflow-hidden focus:outline-none"
        onClick={handleVideoTap}
        onKeyDown={(e) => {
          if (e.key === ' ' || e.key === 'Enter') {
            e.preventDefault();
            handleVideoTap(e);
          }
        }}
        tabIndex={0}
        role="button"
        aria-label={isPlaying ? 'Pause EcoVibe' : 'Play EcoVibe'}
      >
        {!videoError ? (
          <video
            ref={videoRef}
            src={reel.videoUrl}
            poster={reel.poster}
            playsInline
            loop
            muted={isMuted}
            preload="metadata"
            onWaiting={() => setIsLoading(true)}
            onCanPlay={() => setIsLoading(false)}
            onPlaying={() => {
              setIsLoading(false);
              setIsPlaying(true);
            }}
            onPause={() => setIsPlaying(false)}
            onTimeUpdate={handleTimeUpdate}
            onEnded={handleVideoEnded}
            onError={() => {
              setVideoError(true);
              setIsLoading(false);
            }}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="relative w-full h-full">
            <img
              src={reel.poster}
              alt={reel.caption}
              className="w-full h-full object-cover filter brightness-50"
            />
            {/* Friendly Playback Error Overlay with Retry */}
            <div className="absolute inset-0 flex items-center justify-center p-6 z-20">
              <div className="max-w-[280px] text-center p-5 rounded-2xl bg-[#121c16]/95 border border-emerald-900/60 text-white shadow-2xl">
                <div className="w-11 h-11 rounded-full bg-rose-500/20 text-rose-400 border border-rose-500/30 flex items-center justify-center mx-auto mb-3">
                  <AlertCircle className="w-6 h-6" />
                </div>
                <h4 className="font-bold text-sm mb-1 text-white">Playback Error</h4>
                <p className="text-xs text-slate-300 mb-4 leading-relaxed">
                  Unable to stream this video clip. Please check your connection or retry.
                </p>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setVideoError(false);
                    setIsLoading(true);
                    const v = videoRef.current;
                    if (v) {
                      v.load();
                      v.play().catch(() => {});
                    }
                  }}
                  className="px-4 py-2 rounded-xl bg-eco-600 hover:bg-eco-700 text-white text-xs font-semibold transition-colors flex items-center justify-center gap-1.5 mx-auto cursor-pointer shadow-md"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Retry Video</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Loading Spinner while video buffers */}
        {isLoading && !videoError && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-20">
            <div className="flex flex-col items-center gap-2 p-3 rounded-2xl bg-black/60 backdrop-blur-md border border-white/10 text-white shadow-lg">
              <div className="w-8 h-8 border-3 border-eco-500/30 border-t-eco-400 rounded-full animate-spin" />
              <span className="text-[11px] font-medium text-slate-200">Loading EcoVibe...</span>
            </div>
          </div>
        )}

        {/* Ambient Dark Gradients for readability */}
        <div className="absolute inset-0 bg-gradient-to-b from-black/40 via-transparent to-black/85 pointer-events-none" />

        {/* Double-Tap Heart Burst Overlay */}
        {showHeartBurst && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-30">
            <Heart className="w-24 h-24 text-red-500 fill-red-500 animate-heart-burst drop-shadow-2xl" />
          </div>
        )}

        {/* Play/Pause Pulse Indicator */}
        {showPlayIcon && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-20">
            <div className="w-16 h-16 rounded-full bg-black/50 backdrop-blur-md flex items-center justify-center text-white animate-in zoom-in-75 fade-out duration-500">
              {isPlaying ? (
                <Play className="w-8 h-8 fill-white ml-1" />
              ) : (
                <Pause className="w-8 h-8 fill-white" />
              )}
            </div>
          </div>
        )}
      </div>

      {/* 2. Top Bar: Category Pill & Sound Toggle (Sitting at the top) */}
      <div className="relative z-20 flex items-center justify-between p-3.5 sm:p-4 bg-gradient-to-b from-black/70 via-black/20 to-transparent">
        <div className="flex items-center gap-2">
          <span className="px-3 py-1 rounded-full bg-black/40 backdrop-blur-md border border-white/20 text-white text-xs font-semibold flex items-center gap-1.5 shadow-sm">
            <Sparkles className="w-3.5 h-3.5 text-eco-400" />
            {reel.category}
          </span>
          <span className="px-2 py-0.5 rounded-full bg-amber-500/20 border border-amber-400/40 text-amber-300 text-[10px] font-semibold">
            Sample EcoVibe
          </span>
        </div>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleMute();
          }}
          aria-label={isMuted ? 'Unmute video' : 'Mute video'}
          className="w-9 h-9 rounded-full bg-black/40 backdrop-blur-md border border-white/20 text-white flex items-center justify-center hover:bg-black/60 transition-all cursor-pointer shadow-lg"
        >
          {isMuted ? (
            <VolumeX className="w-4 h-4 text-white" />
          ) : (
            <Volume2 className="w-4 h-4 text-eco-400" />
          )}
        </button>
      </div>

      {/* Middle spacer: Keeps video center 100% unobstructed */}
      <div className="flex-1 pointer-events-none" />

      {/* Subtle dark gradient behind bottom text to ensure readability */}
      <div className="absolute inset-x-0 bottom-0 h-64 sm:h-72 bg-gradient-to-t from-black/95 via-black/60 to-transparent pointer-events-none z-10" />

      {/* Pinned Bottom Container: Bottom-Left Information + Bottom-Right Actions */}
      <div className="absolute bottom-2 inset-x-0 z-20 px-3.5 pb-1 sm:px-4 sm:pb-2 flex items-end justify-between gap-3 pointer-events-none">
        {/* 1. Bottom-Left Information Section */}
        <div className="flex-1 min-w-0 pr-1 pointer-events-auto flex flex-col justify-end text-white text-left space-y-1.5">
          {/* Creator profile picture, username & Follow button */}
          <div className="flex items-center gap-2">
            <Link
              to={`/profile/${reel.author.id}`}
              onClick={(e) => e.stopPropagation()}
              className="flex items-center gap-2 group min-w-0"
              title={`View ${reel.author.name}'s profile`}
            >
              <Avatar
                src={reel.author.avatar}
                alt={reel.author.name}
                className="w-9 h-9 rounded-full border border-white/60 object-cover shrink-0"
              />
              <div className="min-w-0">
                <span className="font-bold text-sm text-white group-hover:text-eco-300 transition-colors drop-shadow-md block truncate">
                  {reel.author.name}
                </span>
                <span className="text-[11px] text-white/80 block truncate font-medium">
                  {reel.author.username?.startsWith('@') ? reel.author.username : `@${reel.author.username}`}
                </span>
              </div>
            </Link>

            {/* Follow button beside the username */}
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onToggleFollow(reel.author.id);
              }}
              className={`ml-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold transition-all flex items-center gap-1 cursor-pointer shrink-0 shadow-md ${
                isFollowing
                  ? 'bg-white/20 text-white hover:bg-white/30 backdrop-blur-md border border-white/20'
                  : 'bg-eco-500 hover:bg-eco-600 text-white'
              }`}
            >
              {isFollowing ? (
                <>
                  <UserCheck className="w-3 h-3" />
                  <span>Following</span>
                </>
              ) : (
                <>
                  <UserPlus className="w-3 h-3" />
                  <span>Follow</span>
                </>
              )}
            </button>
          </div>

          {/* Caption below the creator name */}
          <div className="text-xs sm:text-sm text-white/95 leading-relaxed drop-shadow-md">
            <p className={!isCaptionExpanded ? 'line-clamp-2' : 'max-h-36 overflow-y-auto no-scrollbar'}>
              {renderFormattedCaption(cleanCaption || reel.caption)}
            </p>
            {(cleanCaption || reel.caption).length > 80 && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setIsCaptionExpanded((prev) => !prev);
                }}
                className="text-[11px] text-white/70 font-semibold hover:text-white mt-0.5 cursor-pointer"
              >
                {isCaptionExpanded ? 'less' : 'more'}
              </button>
            )}
          </div>

          {/* Hashtags below the caption */}
          {hashtags.length > 0 && (
            <div className="flex flex-wrap gap-1.5 pt-0.5">
              {hashtags.slice(0, 4).map((tag, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setSearchQuery(tag);
                  }}
                  className="text-[11px] font-bold text-eco-400 hover:text-eco-300 hover:underline cursor-pointer"
                >
                  {tag}
                </button>
              ))}
            </div>
          )}

          {/* Location and original audio information at the bottom */}
          <div className="flex flex-col gap-1 pt-0.5 text-xs text-white/90">
            {reel.location && (
              <div className="flex items-center gap-1 text-[11px] text-white/80 drop-shadow-md">
                <MapPin className="w-3 h-3 text-eco-400 shrink-0" />
                <span className="truncate">{reel.location}</span>
              </div>
            )}

            <div className="flex items-center gap-1.5 text-[11px] text-white/90 bg-black/40 backdrop-blur-md px-2.5 py-0.5 rounded-full w-fit max-w-full border border-white/10">
              <Music className="w-3 h-3 text-eco-400 shrink-0 animate-pulse" />
              <span className="truncate font-medium">
                {reel.audioTitle || 'Original Audio • NisargConnect Nature Tracks'}
              </span>
            </div>
          </div>
        </div>

        {/* 2. Bottom-Right Action Section */}
        <div className="shrink-0 flex flex-col items-center gap-2 sm:gap-2.5 pointer-events-auto pb-0.5 text-white">
          {/* Like Button & Count */}
          <div className="flex flex-col items-center">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                handleLikeToggle();
              }}
              aria-label={isLiked ? 'Unlike EcoVibe' : 'Like EcoVibe'}
              title={isLiked ? 'Unlike EcoVibe' : 'Like EcoVibe'}
              className="p-2 sm:p-2.5 rounded-full bg-black/40 backdrop-blur-md hover:bg-black/60 transition-all cursor-pointer group active:scale-90"
            >
              <Heart
                className={`w-6 h-6 sm:w-7 sm:h-7 transition-colors ${
                  isLiked
                    ? 'text-red-500 fill-red-500'
                    : 'text-white group-hover:text-red-400'
                } ${isHeartPopping ? 'animate-heart-pop' : ''}`}
              />
            </button>
            <span className="text-[11px] sm:text-xs font-semibold drop-shadow-md mt-0.5">
              {likesCount}
            </span>
          </div>

          {/* Comments Button & Count */}
          <div className="flex flex-col items-center">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setIsCommentsOpen(true);
              }}
              aria-label="View EcoVibe comments"
              title="Comments"
              className="p-2 sm:p-2.5 rounded-full bg-black/40 backdrop-blur-md hover:bg-black/60 transition-all cursor-pointer group active:scale-90"
            >
              <MessageCircle className="w-6 h-6 sm:w-7 sm:h-7 text-white group-hover:text-eco-400" />
            </button>
            <span className="text-[11px] sm:text-xs font-semibold drop-shadow-md mt-0.5">
              {comments.length}
            </span>
          </div>

          {/* Share Button & Count */}
          <div className="flex flex-col items-center">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                handleShare();
              }}
              aria-label="Share EcoVibe"
              title="Share EcoVibe"
              className="p-2 sm:p-2.5 rounded-full bg-black/40 backdrop-blur-md hover:bg-black/60 transition-all cursor-pointer group active:scale-90"
            >
              <Share2 className="w-5 h-5 sm:w-6 sm:h-6 text-white group-hover:text-eco-400" />
            </button>
            <span className="text-[11px] sm:text-xs font-semibold drop-shadow-md mt-0.5">
              {reel.shares || 120}
            </span>
          </div>

          {/* Bookmark / Save Button & Count */}
          <div className="flex flex-col items-center">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                handleSaveToggle();
              }}
              disabled={isTogglingSave}
              aria-label={isSaved ? 'Remove saved post' : 'Save post'}
              title={isSaved ? 'Remove saved post' : 'Save post'}
              className="p-2 sm:p-2.5 rounded-full bg-black/40 backdrop-blur-md hover:bg-black/60 transition-all cursor-pointer group active:scale-90 disabled:opacity-60 disabled:cursor-not-allowed"
            >
              <Bookmark
                className={`w-5 h-5 sm:w-6 sm:h-6 transition-colors ${
                  isSaved
                    ? 'text-eco-500 fill-eco-500 dark:text-eco-400 dark:fill-eco-400'
                    : 'text-white/90 group-hover:text-eco-400'
                }`}
              />
            </button>
            <span className="text-[11px] sm:text-xs font-semibold drop-shadow-md mt-0.5">
              {savesCount}
            </span>
          </div>
        </div>
      </div>

      {/* Video Playback Progress Bar */}
      <div className="absolute bottom-0 inset-x-0 z-30 w-full h-1 bg-white/20">
        <div
          className="h-full bg-eco-500 transition-all duration-100"
          style={{ width: `${progress}%` }}
        />
      </div>

      {/* 6. Comments Drawer/Panel Modal */}
      {isCommentsOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="EcoVibe Comments"
          className="absolute inset-0 z-40 bg-black/75 backdrop-blur-md flex flex-col justify-end animate-in fade-in duration-200"
          onClick={() => setIsCommentsOpen(false)}
        >
          <div
            className="w-full max-h-[75%] rounded-t-3xl bg-white dark:bg-[#121c16] text-slate-900 dark:text-white p-4 flex flex-col shadow-2xl animate-in slide-in-from-bottom duration-200"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Drawer Header */}
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <MessageCircle className="w-5 h-5 text-eco-600 dark:text-eco-400" />
                <h3 className="font-bold text-sm">
                  Comments ({comments.length})
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsCommentsOpen(false)}
                className="p-1 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Comment List */}
            <div className="flex-1 overflow-y-auto py-3 space-y-3.5 pr-1 max-h-[300px]">
              {comments.map((c) => (
                <div key={c.id} className="flex gap-2.5 items-start">
                  <Avatar
                    src={c.author.avatar}
                    alt={c.author.name}
                    className="w-7 h-7 rounded-full object-cover shrink-0 mt-0.5"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="font-bold text-xs truncate">
                        {c.author.name}
                      </span>
                      <span className="text-[10px] text-slate-400">
                        {c.createdAt}
                      </span>
                    </div>
                    <p className="text-xs text-slate-700 dark:text-slate-300 mt-0.5 leading-relaxed">
                      {c.content}
                    </p>
                  </div>
                </div>
              ))}

              {comments.length === 0 && (
                <p className="text-center text-xs text-slate-400 py-6">
                  No comments yet. Start the conversation!
                </p>
              )}
            </div>

            {/* Add Comment Input */}
            <form
              onSubmit={handleAddComment}
              className="pt-2 border-t border-slate-200 dark:border-slate-800 flex items-center gap-2"
            >
              <input
                type="text"
                value={newCommentText}
                onChange={(e) => setNewCommentText(e.target.value)}
                placeholder="Add a comment for nature... 🌱"
                className="flex-1 px-3 py-2 rounded-full bg-slate-100 dark:bg-slate-800/80 border-none text-xs focus:ring-2 focus:ring-eco-500 text-slate-900 dark:text-white"
              />
              <button
                type="submit"
                disabled={!newCommentText.trim()}
                className="p-2 rounded-full bg-eco-600 hover:bg-eco-700 disabled:opacity-50 text-white cursor-pointer transition-colors"
                title="Post comment"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

