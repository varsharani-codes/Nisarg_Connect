import { useState, useEffect, useRef } from 'react';
import { useSearchParams, useParams, Link } from 'react-router-dom';
import {
  Heart,
  MessageCircle,
  Share2,
  Bookmark,
  Trash2,
  Check,
  Pencil,
  AlertCircle,
  MoreHorizontal,
  MapPin,
  CheckCircle2
} from 'lucide-react';
import { Card } from '../ui/Card';
import { Avatar } from '../ui/Avatar';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { CommentSection } from './CommentSection';
import { CommentModal } from './CommentModal';
import { useAppContext } from '../../context/AppContext';
import { formatTimeAgo } from '../../utils/formatTime';

const POST_CATEGORIES = [
  'General',
  'Climate Change',
  'Plastic Pollution',
  'Deforestation',
  'Water Conservation',
  'Renewable Energy',
  'Wildlife Protection',
  'Tree Plantation',
  'Waste Management',
  'Eco Tips'
];

export const PostCard = ({ post }) => {
  const {
    user,
    activeUser,
    toggleLikePost,
    toggleSavePost,
    updatePost,
    deletePost,
    addComment,
    addNotification,
    setSearchQuery
  } = useAppContext();

  const { postId: routePostId } = useParams();
  const [searchParams] = useSearchParams();
  const targetPostId = routePostId || searchParams.get('post');
  const isTargetPost = Boolean(targetPostId && String(targetPostId) === String(post.id));

  const [isDeleting, setIsDeleting] = useState(false);
  const [isTogglingSave, setIsTogglingSave] = useState(false);
  const [isTogglingLike, setIsTogglingLike] = useState(false);
  const [isHeartPopping, setIsHeartPopping] = useState(false);
  const [showComments, setShowComments] = useState(isTargetPost);
  const [isCommentModalOpen, setIsCommentModalOpen] = useState(false);
  const [isCopied, setIsCopied] = useState(false);
  const [isSharing, setIsSharing] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  // Instagram Caption Expansion State
  const [isCaptionExpanded, setIsCaptionExpanded] = useState(false);

  // Double-tap heart burst animation state
  const [showHeartBurst, setShowHeartBurst] = useState(false);
  const lastTapRef = useRef(0);

  // Inline Quick Comment State
  const [inlineComment, setInlineComment] = useState('');
  const [isSubmittingInlineComment, setIsSubmittingInlineComment] = useState(false);
  const commentInputRef = useRef(null);

  // Post editing state
  const [isEditing, setIsEditing] = useState(false);
  const [editContent, setEditContent] = useState(post.content || '');
  const [editCategory, setEditCategory] = useState(post.category || 'General');
  const [editImage, setEditImage] = useState(post.image || post.image_url || '');
  const [isSavingEdit, setIsSavingEdit] = useState(false);
  const [editError, setEditError] = useState(null);

  // Sync edit state if post props update
  useEffect(() => {
    if (!isEditing) {
      setEditContent(post.content || '');
      setEditCategory(post.category || 'General');
      setEditImage(post.image || post.image_url || '');
    }
  }, [post.content, post.category, post.image, post.image_url, isEditing]);

  // Automatically reveal comments if navigated directly to this target post
  useEffect(() => {
    if (isTargetPost) {
      setShowComments(true);
    }
  }, [isTargetPost]);

  // Author identity match by user ID or handle
  const isOwnPost = Boolean(
    user && (
      (post.authorId && user.id && post.authorId === user.id) ||
      (post.author?.id && user.id && post.author.id === user.id) ||
      (post.author?.username && user.username && post.author.username === user.username)
    )
  );

  const authorName = post.author?.name || 'Eco Member';
  const authorUsername = post.author?.username || '@member';
  const authorAvatar = post.author?.avatar;
  const authorId = post.authorId || post.author?.id;
  const postImage = post.image || post.image_url;
  const postDate = post.createdAt || post.created_at;

  const handleDelete = async () => {
    setIsMenuOpen(false);
    if (window.confirm('Are you sure you want to delete this post?')) {
      setIsDeleting(true);
      try {
        await deletePost(post.id);
      } finally {
        setIsDeleting(false);
      }
    }
  };

  const handleSaveEdit = async (e) => {
    e?.preventDefault();
    const trimmed = editContent.trim();
    if (!trimmed) {
      setEditError('Post content cannot be empty.');
      return;
    }

    setIsSavingEdit(true);
    setEditError(null);
    try {
      const { error } = await updatePost(post.id, {
        content: trimmed,
        category: editCategory,
        image: editImage.trim() || null,
        image_url: editImage.trim() || null,
      });

      if (error) {
        setEditError(error.message || 'Failed to update post.');
      } else {
        setIsEditing(false);
      }
    } catch (err) {
      setEditError(err.message || 'Failed to update post.');
    } finally {
      setIsSavingEdit(false);
    }
  };

  const handleCancelEdit = () => {
    setIsEditing(false);
    setEditContent(post.content || '');
    setEditCategory(post.category || 'General');
    setEditImage(post.image || post.image_url || '');
    setEditError(null);
  };

  const handleToggleLike = async () => {
    if (isTogglingLike) return;
    setIsTogglingLike(true);
    setIsHeartPopping(true);
    setTimeout(() => setIsHeartPopping(false), 450);
    try {
      await toggleLikePost(post.id);
    } finally {
      setIsTogglingLike(false);
    }
  };

  // Double-tap like interaction with bursting heart overlay
  const handleMediaTap = () => {
    const now = Date.now();
    const DOUBLE_TAP_DELAY = 300;
    if (now - lastTapRef.current < DOUBLE_TAP_DELAY) {
      // Trigger bursting heart
      setShowHeartBurst(true);
      setTimeout(() => setShowHeartBurst(false), 900);

      // Like if not already liked
      if (!post.isLiked) {
        handleToggleLike();
      }
      lastTapRef.current = 0;
    } else {
      lastTapRef.current = now;
    }
  };

  const handleToggleSave = async () => {
    if (isTogglingSave) return;
    setIsTogglingSave(true);
    try {
      await toggleSavePost(post.id);
    } finally {
      setIsTogglingSave(false);
    }
  };

  const handleShare = async () => {
    setIsMenuOpen(false);
    if (isSharing) return;
    setIsSharing(true);

    const shareUrl = `${window.location.origin}/?post=${encodeURIComponent(post.id)}`;
    const shareTitle = `${authorName} on NisargConnect`;
    const shareText = post.content
      ? (post.content.length > 100 ? `${post.content.slice(0, 100)}...` : post.content)
      : 'Check out this environmental post on NisargConnect';

    // 1. Attempt native Web Share API if supported
    if (typeof navigator !== 'undefined' && navigator.share && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: shareTitle,
          text: shareText,
          url: shareUrl,
        });
        addNotification('Post shared successfully!');
        setIsSharing(false);
        return;
      } catch (err) {
        if (err.name === 'AbortError') {
          setIsSharing(false);
          return;
        }
      }
    }

    // 2. Clipboard API copy fallback
    let copied = false;
    if (typeof navigator !== 'undefined' && navigator.clipboard && window.isSecureContext) {
      try {
        await navigator.clipboard.writeText(shareUrl);
        copied = true;
      } catch (clipErr) {
        console.warn('Clipboard writeText failed, trying fallback:', clipErr);
      }
    }

    // 3. Fallback for older browsers
    if (!copied && typeof document !== 'undefined') {
      try {
        const textArea = document.createElement('textarea');
        textArea.value = shareUrl;
        textArea.style.position = 'fixed';
        textArea.style.left = '-999999px';
        textArea.style.top = '-999999px';
        textArea.setAttribute('readonly', '');
        document.body.appendChild(textArea);
        textArea.focus();
        textArea.select();
        copied = document.execCommand('copy');
        document.body.removeChild(textArea);
      } catch (execErr) {
        console.error('Legacy copy fallback failed:', execErr);
      }
    }

    setIsSharing(false);

    if (copied) {
      setIsCopied(true);
      addNotification('Post link copied to clipboard!');
      setTimeout(() => setIsCopied(false), 2500);
    } else {
      addNotification('Could not copy link automatically. URL: ' + shareUrl);
    }
  };

  // Submit inline quick comment
  const handleInlineCommentSubmit = async (e) => {
    e.preventDefault();
    const trimmed = inlineComment.trim();
    if (!trimmed) return;

    if (!user) {
      addNotification('Please sign in to leave a comment.');
      return;
    }

    setIsSubmittingInlineComment(true);
    try {
      const { data, error } = await addComment(post.id, trimmed);
      if (error) {
        addNotification(error.message || 'Failed to post comment.');
      } else if (data) {
        setInlineComment('');
        addNotification('Comment posted!');
        setShowComments(true);
      }
    } catch (err) {
      addNotification(err.message || 'Failed to post comment.');
    } finally {
      setIsSubmittingInlineComment(false);
    }
  };

  // Helper to parse and render caption with stylized clickable hashtags
  const renderFormattedCaption = (text) => {
    if (!text) return null;

    // Supports English (#GreenPune) and Devanagari/Marathi (#वृक्षसंवर्धन)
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
            className="text-eco-600 dark:text-eco-400 font-semibold hover:underline cursor-pointer transition-colors mr-0.5"
            title={`Search posts with ${part}`}
          >
            {part}
          </span>
        );
      }
      return <span key={i}>{part}</span>;
    });
  };

  // Social Likers Text
  const renderLikersText = () => {
    const likesCount = post.likes || 0;
    if (likesCount === 0) {
      return (
        <span className="text-slate-500 dark:text-slate-400 text-xs font-normal">
          Be the first to like this
        </span>
      );
    }
    if (likesCount === 1) {
      return (
        <span className="text-slate-900 dark:text-white text-xs font-semibold">
          1 like
        </span>
      );
    }
    return (
      <span className="text-slate-900 dark:text-white text-xs font-medium">
        Liked by <strong className="font-semibold text-slate-900 dark:text-white">rohan_saves</strong> and{' '}
        <strong className="font-semibold text-slate-900 dark:text-white">{likesCount - 1} others</strong>
      </span>
    );
  };

  // Truncate caption if > 115 chars and not expanded
  const shouldTruncate = (post.content || '').length > 115;
  const displayCaptionText = shouldTruncate && !isCaptionExpanded
    ? `${post.content.slice(0, 115)}...`
    : post.content;

  const currentUserAvatar = activeUser?.avatar || user?.user_metadata?.avatar_url || user?.avatar || null;

  return (
    <Card
      id={`post-${post.id}`}
      className={`mb-6 rounded-3xl border ${
        isTargetPost
          ? 'border-eco-500 ring-2 ring-eco-500/30'
          : 'border-[#e2e6de] dark:border-[#223528]'
      } bg-white dark:bg-[#121c16] overflow-hidden hover:shadow-md transition-all shadow-xs`}
    >
      {/* 1. Instagram-Style Header */}
      <div className="flex items-center justify-between p-3.5 sm:p-4">
        <div className="flex items-center gap-3 min-w-0">
          {/* Circular avatar in emerald gradient story ring */}
          <div className="p-0.5 rounded-full bg-gradient-to-tr from-emerald-600 via-eco-400 to-teal-400 shrink-0">
            <div className="p-0.5 rounded-full bg-white dark:bg-[#121c16]">
              {authorId ? (
                <Link
                  to={`/profile/${authorId}`}
                  className="hover:opacity-85 transition-opacity block"
                  title={`View ${authorName}'s profile`}
                >
                  <Avatar
                    src={authorAvatar}
                    alt={authorName}
                    size="sm"
                    className="w-9 h-9 rounded-full object-cover"
                  />
                </Link>
              ) : (
                <Avatar
                  src={authorAvatar}
                  alt={authorName}
                  size="sm"
                  className="w-9 h-9 rounded-full object-cover"
                />
              )}
            </div>
          </div>

          {/* User Details & Location */}
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 flex-wrap">
              {authorId ? (
                <Link
                  to={`/profile/${authorId}`}
                  className="font-bold text-xs sm:text-sm text-slate-900 dark:text-white hover:text-eco-600 dark:hover:text-eco-400 transition-colors truncate"
                  title={`View ${authorName}'s profile`}
                >
                  {authorName}
                </Link>
              ) : (
                <h4 className="font-bold text-xs sm:text-sm text-slate-900 dark:text-white truncate">
                  {authorName}
                </h4>
              )}

              {/* Verified Eco Champion Badge */}
              <CheckCircle2
                className="w-3.5 h-3.5 text-eco-600 dark:text-eco-400 shrink-0"
                title="Verified Eco Champion"
              />

              <span className="text-slate-400 text-xs hidden sm:inline truncate">
                {authorUsername}
              </span>
            </div>

            {/* Location & Category Pill */}
            <div className="flex items-center gap-1.5 mt-0.5 text-[11px] text-slate-500 dark:text-slate-400 truncate flex-wrap">
              <span className="flex items-center gap-0.5 truncate">
                <MapPin className="w-2.5 h-2.5 text-eco-500 shrink-0" />
                <span>{post.location || 'Pune & PCMC, MH'}</span>
              </span>
              <span>•</span>
              <Badge variant="earth" className="text-[10px] py-0 px-1.5 font-semibold">
                {post.category || 'General'}
              </Badge>
              {post.isDemo && (
                <span className="px-1.5 py-0.5 rounded bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400 text-[10px] font-medium border border-amber-200 dark:border-amber-800 shrink-0">
                  Sample
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Three-Dot Menu Button */}
        <div className="relative shrink-0">
          <button
            type="button"
            onClick={() => setIsMenuOpen(prev => !prev)}
            aria-label="Post options"
            className="w-8 h-8 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 dark:text-slate-400 flex items-center justify-center transition-colors cursor-pointer"
          >
            <MoreHorizontal className="w-5 h-5" />
          </button>

          {/* Instagram-Style Context Menu Dropdown */}
          {isMenuOpen && (
            <>
              <div
                className="fixed inset-0 z-30"
                onClick={() => setIsMenuOpen(false)}
              />
              <div className="absolute right-0 top-9 w-44 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl py-1.5 z-40 animate-in fade-in zoom-in-95 duration-150">
                {isOwnPost && (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        setIsMenuOpen(false);
                        setIsEditing(true);
                      }}
                      className="w-full text-left px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/60 flex items-center gap-2 cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5 text-eco-600" />
                      <span>Edit Post</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleDelete}
                      disabled={isDeleting}
                      className="w-full text-left px-3.5 py-2 text-xs font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 flex items-center gap-2 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Delete Post</span>
                    </button>
                    <div className="my-1 border-t border-slate-100 dark:border-slate-800" />
                  </>
                )}

                <button
                  type="button"
                  onClick={handleShare}
                  className="w-full text-left px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/60 flex items-center gap-2 cursor-pointer"
                >
                  <Share2 className="w-3.5 h-3.5 text-slate-500" />
                  <span>Share Post</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    handleToggleSave();
                    setIsMenuOpen(false);
                  }}
                  className="w-full text-left px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/60 flex items-center gap-2 cursor-pointer"
                >
                  <Bookmark className={`w-3.5 h-3.5 ${post.isSaved ? 'text-eco-600 fill-eco-600' : 'text-slate-500'}`} />
                  <span>{post.isSaved ? 'Remove saved post' : 'Save post'}</span>
                </button>

                <div className="my-1 border-t border-slate-100 dark:border-slate-800" />
                <button
                  type="button"
                  onClick={() => setIsMenuOpen(false)}
                  className="w-full text-left px-3.5 py-1.5 text-xs text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/60 cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Editing Form if Active */}
      {isEditing ? (
        <form onSubmit={handleSaveEdit} className="p-4 space-y-3 bg-slate-50 dark:bg-slate-900/60 border-y border-slate-200 dark:border-slate-800">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Edit Post Content
            </label>
            <textarea
              value={editContent}
              onChange={(e) => setEditContent(e.target.value)}
              rows={3}
              disabled={isSavingEdit}
              className="w-full text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-2.5 text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-eco-500 disabled:opacity-60 resize-y"
              placeholder="Update your post content..."
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Category
              </label>
              <select
                value={editCategory}
                onChange={(e) => setEditCategory(e.target.value)}
                disabled={isSavingEdit}
                className="w-full text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-2 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-eco-500 cursor-pointer disabled:opacity-60"
              >
                {POST_CATEGORIES.map(cat => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Image URL (optional)
              </label>
              <input
                type="url"
                value={editImage}
                onChange={(e) => setEditImage(e.target.value)}
                disabled={isSavingEdit}
                placeholder="https://..."
                className="w-full text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-2 text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-eco-500 disabled:opacity-60"
              />
            </div>
          </div>

          {editError && (
            <div className="text-xs text-red-600 dark:text-red-400 flex items-center gap-1.5 p-2 rounded-lg bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900/50">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
              <span>{editError}</span>
            </div>
          )}

          <div className="flex items-center justify-end gap-2 pt-1">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={isSavingEdit}
              onClick={handleCancelEdit}
              className="text-xs text-slate-600 dark:text-slate-400"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              size="sm"
              disabled={isSavingEdit || !editContent.trim()}
              className="text-xs gap-1.5"
            >
              {isSavingEdit ? (
                <>
                  <span className="w-3.5 h-3.5 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                  <span>Saving...</span>
                </>
              ) : (
                <>
                  <Check className="w-3.5 h-3.5" />
                  <span>Save Changes</span>
                </>
              )}
            </Button>
          </div>
        </form>
      ) : null}

      {/* 2. Instagram-Style High-Impact Image Display with Double-Tap Heart Burst */}
      {postImage && !isEditing && (
        <div
          className="relative w-full max-h-[520px] bg-slate-950 flex items-center justify-center overflow-hidden cursor-pointer select-none group"
          onClick={handleMediaTap}
          onDoubleClick={handleMediaTap}
        >
          <img
            src={postImage}
            alt="Environmental action photo"
            className="w-full h-auto max-h-[520px] object-cover group-hover:scale-[1.008] transition-transform duration-300"
            loading="lazy"
          />

          {/* Double-Tap Bursting Heart Animation */}
          {showHeartBurst && (
            <div className="absolute inset-0 pointer-events-none flex items-center justify-center z-20">
              <Heart className="w-28 h-28 text-white fill-rose-500 drop-shadow-2xl animate-heart-burst" />
            </div>
          )}
        </div>
      )}

      {/* 3. Action Bar: Like, Comment, Share, Save */}
      <div className="px-3.5 sm:px-4 pt-3 flex items-center justify-between">
        <div className="flex items-center gap-3">
          {/* Like Heart Button */}
          <button
            type="button"
            onClick={handleToggleLike}
            disabled={isTogglingLike}
            aria-label={post.isLiked ? 'Unlike post' : 'Like post'}
            className="group focus:outline-none cursor-pointer"
            title={post.isLiked ? 'Unlike post' : 'Like post'}
          >
            {isTogglingLike ? (
              <span className="w-6 h-6 border-2 border-slate-300 border-t-rose-500 rounded-full animate-spin block" />
            ) : (
              <Heart
                className={`w-6 h-6 transition-all duration-150 group-hover:scale-115 active:scale-90 ${
                  isHeartPopping ? 'animate-heart-pop' : ''
                } ${
                  post.isLiked
                    ? 'fill-rose-500 text-rose-500'
                    : 'text-slate-700 dark:text-slate-200 hover:text-rose-500'
                }`}
              />
            )}
          </button>

          {/* Comment Speech Bubble */}
          <button
            type="button"
            onClick={() => setIsCommentModalOpen(true)}
            aria-label="Comment on post"
            className="group focus:outline-none cursor-pointer"
            title="Open comments drawer"
          >
            <MessageCircle className="w-6 h-6 text-slate-700 dark:text-slate-200 hover:text-eco-600 dark:hover:text-eco-400 group-hover:scale-115 active:scale-90 transition-all duration-150" />
          </button>

          {/* Share Button */}
          <button
            type="button"
            onClick={handleShare}
            disabled={isSharing}
            aria-label="Share post"
            className="group focus:outline-none cursor-pointer"
            title={isCopied ? 'Link copied!' : 'Share post'}
          >
            {isCopied ? (
              <Check className="w-6 h-6 text-eco-600 dark:text-eco-400" />
            ) : (
              <Share2 className="w-6 h-6 text-slate-700 dark:text-slate-200 hover:text-eco-600 dark:hover:text-eco-400 group-hover:scale-115 active:scale-90 transition-all duration-150" />
            )}
          </button>
        </div>

        {/* Bookmark Save Button */}
        <button
          type="button"
          onClick={handleToggleSave}
          disabled={isTogglingSave}
          aria-label={post.isSaved ? 'Remove saved post' : 'Save post'}
          className="group focus:outline-none cursor-pointer"
          title={post.isSaved ? 'Remove saved post' : 'Save post'}
        >
          {isTogglingSave ? (
            <span className="w-5 h-5 border-2 border-slate-300 border-t-eco-600 rounded-full animate-spin block" />
          ) : (
            <Bookmark
              className={`w-6 h-6 transition-all duration-150 group-hover:scale-115 active:scale-90 ${
                post.isSaved
                  ? 'fill-eco-600 text-eco-600 dark:fill-eco-400 dark:text-eco-400'
                  : 'text-slate-700 dark:text-slate-200 hover:text-eco-600'
              }`}
            />
          )}
        </button>
      </div>

      {/* 4. Social Stats & Likers Line */}
      <div className="px-3.5 sm:px-4 pt-2">
        {renderLikersText()}
      </div>

      {/* 5. Caption with Hashtags & Truncate Toggle */}
      {!isEditing && post.content && (
        <div className="px-3.5 sm:px-4 pt-1.5 text-xs sm:text-sm text-slate-800 dark:text-slate-200 leading-relaxed">
          <span className="font-bold mr-1.5 text-slate-900 dark:text-white">
            {authorName}
          </span>
          <span>{renderFormattedCaption(displayCaptionText)}</span>

          {shouldTruncate && (
            <button
              type="button"
              onClick={() => setIsCaptionExpanded(prev => !prev)}
              className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 text-xs ml-1 font-medium cursor-pointer"
            >
              {isCaptionExpanded ? 'less' : '... more'}
            </button>
          )}
        </div>
      )}

      {/* 6. Comment Teaser & Inline Quick Comment Form */}
      <div className="px-3.5 sm:px-4 pt-2">
        {/* "View all comments" button */}
        {(post.comments > 0 || showComments) && (
          <button
            type="button"
            onClick={() => setIsCommentModalOpen(true)}
            className="text-xs text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 font-medium cursor-pointer block mb-2"
          >
            {`View all ${post.comments || 0} comments`}
          </button>
        )}

        {/* Uppercase Relative Timestamp */}
        <div className="text-[10px] tracking-wider text-slate-400 dark:text-slate-500 uppercase font-medium mb-3">
          {formatTimeAgo(postDate)}
        </div>

        {/* Inline Quick Comment Composer */}
        <form
          onSubmit={handleInlineCommentSubmit}
          className="flex items-center gap-2 pt-2.5 pb-1 border-t border-slate-100 dark:border-slate-800/80"
        >
          <Avatar
            src={currentUserAvatar}
            alt="You"
            size="xs"
            className="w-6 h-6 rounded-full shrink-0"
          />
          <input
            ref={commentInputRef}
            type="text"
            value={inlineComment}
            onChange={(e) => setInlineComment(e.target.value)}
            placeholder="Add a comment..."
            className="flex-1 bg-transparent text-xs text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none"
          />
          {inlineComment.trim() && (
            <button
              type="submit"
              disabled={isSubmittingInlineComment}
              className="text-xs font-bold text-eco-600 dark:text-eco-400 hover:text-eco-700 disabled:opacity-50 cursor-pointer transition-colors"
            >
              {isSubmittingInlineComment ? 'Posting...' : 'Post'}
            </button>
          )}
        </form>
      </div>

      {/* Expandable Full Threaded Comment Section (for URL direct post links) */}
      {showComments && (
        <div className="px-3.5 sm:px-4 pb-3">
          <CommentSection postId={post.id} isOpen={showComments} />
        </div>
      )}

      {/* Instagram-style Smooth Comment Drawer / Modal */}
      {isCommentModalOpen && (
        <CommentModal
          isOpen={isCommentModalOpen}
          post={post}
          onClose={() => setIsCommentModalOpen(false)}
        />
      )}
    </Card>
  );
};