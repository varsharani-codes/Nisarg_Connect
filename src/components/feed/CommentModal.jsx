import { useState, useEffect, useRef } from 'react';
import {
  X,
  Heart,
  Send,
  Trash2,
  CornerDownRight,
  Bookmark,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  MapPin
} from 'lucide-react';
import { Avatar } from '../ui/Avatar';
import { Button } from '../ui/Button';
import { useAppContext } from '../../context/AppContext';
import { formatTimeAgo } from '../../utils/formatTime';

const QUICK_EMOJIS = ['💚', '🌱', '👏', '🙌', '🔥'];

export const CommentModal = ({ isOpen, post, onClose }) => {
  const {
    user,
    activeUser,
    fetchComments,
    addComment,
    deleteComment,
    toggleLikePost,
    toggleSavePost,
    savedPostIds,
    addNotification
  } = useAppContext();

  const [comments, setComments] = useState(null);
  const [isLoadingComments, setIsLoadingComments] = useState(false);
  const [commentError, setCommentError] = useState(null);
  const [isTogglingSave, setIsTogglingSave] = useState(false);

  const isSaved = Boolean(savedPostIds ? savedPostIds.has(post.id) : post.isSaved);

  const handleToggleSave = async () => {
    if (isTogglingSave) return;
    setIsTogglingSave(true);
    try {
      await toggleSavePost(post.id);
    } finally {
      setIsTogglingSave(false);
    }
  };

  // New comment input state
  const [newCommentText, setNewCommentText] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Reply state
  const [replyingToId, setReplyingToId] = useState(null);
  const [replyText, setReplyText] = useState('');
  const [isSubmittingReply, setIsSubmittingReply] = useState(false);

  // Deleting state
  const [deletingCommentId, setDeletingCommentId] = useState(null);

  // Animated heart state
  const [isHeartPopping, setIsHeartPopping] = useState(false);

  const commentInputRef = useRef(null);
  const commentsEndRef = useRef(null);

  // Fetch comments on open
  useEffect(() => {
    let active = true;
    if (!isOpen || !post?.id) return;

    async function loadComments() {
      setIsLoadingComments(true);
      setCommentError(null);
      try {
        const { data, error } = await fetchComments(post.id);
        if (!active) return;
        if (error) {
          setCommentError(error.message || 'Could not load comments.');
          setComments([]);
        } else {
          setComments(data || []);
        }
      } catch (err) {
        if (!active) return;
        setCommentError(err.message || 'Error fetching comments.');
        setComments([]);
      } finally {
        if (active) setIsLoadingComments(false);
      }
    }

    loadComments();

    return () => {
      active = false;
    };
  }, [isOpen, post?.id, fetchComments]);

  // Keyboard close listener
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen || !post) return null;

  const authorName = post.author?.name || 'Eco Member';
  const authorUsername = post.author?.username || '@member';
  const authorAvatar = post.author?.avatar;
  const postImage = post.image || post.image_url;
  const postDate = post.createdAt || post.created_at;

  const currentUserAvatar = activeUser?.avatar || user?.user_metadata?.avatar_url || user?.avatar || null;

  // Handle Like
  const handleLike = async () => {
    setIsHeartPopping(true);
    setTimeout(() => setIsHeartPopping(false), 500);
    try {
      await toggleLikePost(post.id);
    } catch {
      // ignore
    }
  };

  // Submit root comment
  const handleSubmitComment = async (e) => {
    e?.preventDefault();
    const trimmed = newCommentText.trim();
    if (!trimmed) return;

    if (!user) {
      addNotification('Please sign in to leave a comment.');
      return;
    }

    setIsSubmitting(true);
    setCommentError(null);
    try {
      const { data, error } = await addComment(post.id, trimmed);
      if (error) {
        setCommentError(error.message || 'Failed to submit comment.');
      } else if (data) {
        setComments(prev => [...(prev || []), data]);
        setNewCommentText('');
        setTimeout(() => {
          commentsEndRef.current?.scrollIntoView({ behavior: 'smooth' });
        }, 100);
      }
    } catch (err) {
      setCommentError(err.message || 'Failed to submit comment.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Submit threaded reply
  const handleSubmitReply = async (parentCommentId) => {
    const trimmed = replyText.trim();
    if (!trimmed) return;

    if (!user) {
      addNotification('Please sign in to reply.');
      return;
    }

    setIsSubmittingReply(true);
    try {
      const { data, error } = await addComment(post.id, trimmed, parentCommentId);
      if (error) {
        addNotification(error.message || 'Failed to submit reply.');
      } else if (data) {
        setComments(prev => [...(prev || []), data]);
        setReplyingToId(null);
        setReplyText('');
      }
    } catch (err) {
      addNotification(err.message || 'Failed to submit reply.');
    } finally {
      setIsSubmittingReply(false);
    }
  };

  // Delete comment
  const handleDeleteComment = async (commentId) => {
    if (!window.confirm('Delete this comment?')) return;
    setDeletingCommentId(commentId);
    try {
      const { error } = await deleteComment(commentId, post.id);
      if (error) {
        addNotification(error.message || 'Failed to delete comment.');
      } else {
        setComments(prev => (prev || []).filter(c => c.id !== commentId && c.parentId !== commentId));
        addNotification('Comment deleted.');
      }
    } catch (err) {
      addNotification(err.message || 'Failed to delete comment.');
    } finally {
      setDeletingCommentId(null);
    }
  };

  // Append quick emoji
  const handleEmojiClick = (emoji) => {
    setNewCommentText(prev => `${prev}${emoji}`);
    commentInputRef.current?.focus();
  };

  // Organize root comments and their replies
  const rootComments = (comments || []).filter(c => !c.parentId);
  const getReplies = (parentId) => (comments || []).filter(c => c.parentId === parentId);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Post comments modal"
      className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4 overflow-hidden animate-in fade-in duration-200"
    >
      {/* Background click to dismiss */}
      <div className="absolute inset-0 z-0" onClick={onClose} />

      {/* Main Modal Shell */}
      <div
        className={`relative z-10 w-full rounded-3xl overflow-hidden bg-white dark:bg-[#121c16] border border-[#e2e6de] dark:border-[#223528] shadow-2xl flex flex-col md:flex-row ${
          postImage
            ? 'max-w-4xl h-[90vh] max-h-[720px]'
            : 'max-w-xl h-[80vh] max-h-[640px]'
        }`}
      >
        {/* Left Side: Post Photo (if present) */}
        {postImage && (
          <div className="w-full md:w-1/2 bg-black flex items-center justify-center relative overflow-hidden select-none shrink-0 h-48 md:h-full">
            <img
              src={postImage}
              alt="Post preview"
              className="w-full h-full object-cover"
              loading="eager"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent pointer-events-none md:hidden" />
          </div>
        )}

        {/* Right Side: Header + Comments Scroll + Action / Comment Composer */}
        <div className="w-full md:w-1/2 flex flex-col justify-between h-full min-w-0 bg-white dark:bg-[#121c16]">
          {/* Header Bar */}
          <div className="flex items-center justify-between p-3.5 sm:p-4 border-b border-slate-100 dark:border-slate-800 shrink-0">
            <div className="flex items-center gap-3 min-w-0">
              <div className="p-0.5 rounded-full bg-gradient-to-tr from-emerald-600 via-eco-400 to-teal-400 shrink-0">
                <div className="p-0.5 rounded-full bg-white dark:bg-[#121c16]">
                  <Avatar
                    src={authorAvatar}
                    alt={authorName}
                    size="sm"
                    className="w-8 h-8 rounded-full object-cover"
                  />
                </div>
              </div>

              <div className="min-w-0">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="font-bold text-xs sm:text-sm text-slate-900 dark:text-white truncate">
                    {authorName}
                  </span>
                  <span className="text-[11px] text-slate-400 truncate">
                    {authorUsername}
                  </span>
                  <CheckCircle2
                    className="w-3.5 h-3.5 text-eco-600 dark:text-eco-400 shrink-0"
                    title="Verified Eco Champion"
                  />
                </div>
                <div className="flex items-center gap-1 text-[11px] text-slate-400">
                  <MapPin className="w-2.5 h-2.5 text-eco-500 shrink-0" />
                  <span className="truncate">Pune, MH</span>
                  <span>•</span>
                  <span>{formatTimeAgo(postDate)}</span>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close comment drawer"
              className="w-8 h-8 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 dark:text-slate-400 flex items-center justify-center transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Scrollable Middle: Post Caption + Comments Thread */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4 text-xs sm:text-sm">
            {/* Post Caption as first comment item */}
            {post.content && (
              <div className="flex items-start gap-3 pb-3 border-b border-slate-100 dark:border-slate-800/80">
                <Avatar
                  src={authorAvatar}
                  alt={authorName}
                  size="sm"
                  className="w-7 h-7 rounded-full shrink-0"
                />
                <div className="flex-1 min-w-0">
                  <p className="text-slate-800 dark:text-slate-200 leading-relaxed whitespace-pre-wrap">
                    <strong className="font-semibold text-slate-900 dark:text-white mr-1.5">
                      {authorName}
                    </strong>
                    {post.content}
                  </p>
                  <span className="text-[10px] text-slate-400 mt-1 block">
                    {formatTimeAgo(postDate)}
                  </span>
                </div>
              </div>
            )}

            {/* Error Message */}
            {commentError && (
              <div className="p-2.5 rounded-xl bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900/40 text-xs text-red-600 dark:text-red-400 flex items-center gap-1.5">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{commentError}</span>
              </div>
            )}

            {/* Loading Spinner */}
            {isLoadingComments && (
              <div className="flex items-center justify-center py-8 text-eco-600">
                <RefreshCw className="w-5 h-5 animate-spin" />
                <span className="text-xs ml-2 text-slate-400">Loading comments...</span>
              </div>
            )}

            {/* Empty Comments State */}
            {!isLoadingComments && (!comments || comments.length === 0) && (
              <div className="text-center py-12 text-slate-400">
                <p className="font-semibold text-sm text-slate-700 dark:text-slate-300">
                  No comments yet.
                </p>
                <p className="text-xs mt-1">Start the conversation for Mother Earth!</p>
              </div>
            )}

            {/* Comments List with One-Level Replies */}
            {!isLoadingComments && rootComments.map(comment => {
              const replies = getReplies(comment.id);
              const isOwn = user && (user.id === comment.userId || user.id === comment.authorId);

              return (
                <div key={comment.id} className="space-y-2">
                  {/* Root Comment */}
                  <div className="flex items-start gap-3 group">
                    <Avatar
                      src={comment.userAvatar}
                      alt={comment.userName || 'Member'}
                      size="sm"
                      className="w-7 h-7 rounded-full shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-1">
                        <span className="font-semibold text-xs text-slate-900 dark:text-white">
                          {comment.userName || 'Community Member'}
                        </span>
                        {isOwn && (
                          <button
                            type="button"
                            onClick={() => handleDeleteComment(comment.id)}
                            disabled={deletingCommentId === comment.id}
                            className="opacity-0 group-hover:opacity-100 text-slate-400 hover:text-red-500 transition-opacity p-0.5 cursor-pointer"
                            title="Delete comment"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>

                      <p className="text-slate-700 dark:text-slate-300 text-xs leading-relaxed mt-0.5">
                        {comment.content}
                      </p>

                      <div className="flex items-center gap-3 text-[10px] text-slate-400 mt-1">
                        <span>{formatTimeAgo(comment.createdAt)}</span>
                        <button
                          type="button"
                          onClick={() => {
                            setReplyingToId(replyingToId === comment.id ? null : comment.id);
                            setReplyText(`@${comment.userName} `);
                          }}
                          className="font-semibold hover:text-eco-600 transition-colors cursor-pointer"
                        >
                          Reply
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* One-Level Nested Replies */}
                  {replies.length > 0 && (
                    <div className="pl-9 space-y-2 border-l-2 border-slate-100 dark:border-slate-800 ml-3.5">
                      {replies.map(rep => {
                        const isOwnRep = user && (user.id === rep.userId || user.id === rep.authorId);
                        return (
                          <div key={rep.id} className="flex items-start gap-2.5 group">
                            <Avatar
                              src={rep.userAvatar}
                              alt={rep.userName || 'Member'}
                              size="xs"
                              className="w-5 h-5 rounded-full shrink-0"
                            />
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center justify-between gap-1">
                                <span className="font-semibold text-[11px] text-slate-900 dark:text-white">
                                  {rep.userName || 'Community Member'}
                                </span>
                                {isOwnRep && (
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteComment(rep.id)}
                                    disabled={deletingCommentId === rep.id}
                                    className="opacity-0 group-hover:opacity-100 text-slate-400 hover:text-red-500 transition-opacity p-0.5 cursor-pointer"
                                    title="Delete reply"
                                  >
                                    <Trash2 className="w-3 h-3" />
                                  </button>
                                )}
                              </div>
                              <p className="text-slate-700 dark:text-slate-300 text-xs mt-0.5 leading-relaxed">
                                {rep.content}
                              </p>
                              <span className="text-[9px] text-slate-400 mt-0.5 block">
                                {formatTimeAgo(rep.createdAt)}
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* Inline Reply Input if Active */}
                  {replyingToId === comment.id && (
                    <div className="pl-9 ml-3.5 flex items-center gap-2 pt-1 animate-in fade-in">
                      <CornerDownRight className="w-3.5 h-3.5 text-eco-500 shrink-0" />
                      <input
                        type="text"
                        value={replyText}
                        onChange={(e) => setReplyText(e.target.value)}
                        placeholder={`Reply to ${comment.userName}...`}
                        className="flex-1 bg-slate-50 dark:bg-slate-900 rounded-full px-3 py-1 text-xs text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700 focus:outline-none focus:ring-1 focus:ring-eco-500"
                      />
                      <Button
                        size="sm"
                        variant="primary"
                        disabled={!replyText.trim() || isSubmittingReply}
                        onClick={() => handleSubmitReply(comment.id)}
                        className="text-[11px] h-7 px-2.5 rounded-full"
                      >
                        {isSubmittingReply ? '...' : 'Send'}
                      </Button>
                      <button
                        type="button"
                        onClick={() => setReplyingToId(null)}
                        className="text-[11px] text-slate-400 hover:text-slate-600"
                      >
                        Cancel
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
            <div ref={commentsEndRef} />
          </div>

          {/* Bottom Section: Actions Bar + Quick Emojis + Main Comment Composer */}
          <div className="p-3 sm:p-4 border-t border-slate-100 dark:border-slate-800 shrink-0 bg-white dark:bg-[#121c16]">
            {/* Quick Action Icons Row */}
            <div className="flex items-center justify-between pb-2">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={handleLike}
                  aria-label="Like post"
                  className="focus:outline-none cursor-pointer"
                >
                  <Heart
                    className={`w-5 h-5 transition-transform ${
                      isHeartPopping ? 'animate-heart-pop' : ''
                    } ${
                      post.isLiked
                        ? 'fill-rose-500 text-rose-500'
                        : 'text-slate-600 dark:text-slate-300 hover:text-rose-500'
                    }`}
                  />
                </button>
                <button
                  type="button"
                  onClick={() => commentInputRef.current?.focus()}
                  aria-label="Write comment"
                  className="text-slate-600 dark:text-slate-300 hover:text-eco-600 focus:outline-none cursor-pointer"
                >
                  <Send className="w-5 h-5" />
                </button>
              </div>

              <button
                type="button"
                onClick={handleToggleSave}
                disabled={isTogglingSave}
                aria-label={isSaved ? 'Remove saved post' : 'Save post'}
                title={isSaved ? 'Remove saved post' : 'Save post'}
                className="text-slate-600 dark:text-slate-300 hover:text-eco-600 focus:outline-none cursor-pointer"
              >
                <Bookmark className={`w-5 h-5 transition-colors ${isSaved ? 'fill-eco-600 text-eco-600 dark:fill-eco-400 dark:text-eco-400' : 'text-slate-600 dark:text-slate-300'}`} />
              </button>
            </div>

            {/* Quick Nature Emojis Row */}
            <div className="flex items-center gap-2 pb-2.5">
              {QUICK_EMOJIS.map(emoji => (
                <button
                  key={emoji}
                  type="button"
                  onClick={() => handleEmojiClick(emoji)}
                  className="text-base hover:scale-125 transition-transform cursor-pointer"
                  title={`Add ${emoji}`}
                >
                  {emoji}
                </button>
              ))}
            </div>

            {/* Comment Input Composer */}
            <form onSubmit={handleSubmitComment} className="flex items-center gap-2">
              <Avatar
                src={currentUserAvatar}
                alt="You"
                size="xs"
                className="w-7 h-7 rounded-full shrink-0"
              />
              <input
                ref={commentInputRef}
                type="text"
                value={newCommentText}
                onChange={(e) => setNewCommentText(e.target.value)}
                placeholder="Add a comment for this eco action..."
                className="flex-1 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-full px-3.5 py-2 text-xs sm:text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-eco-500"
              />
              <button
                type="submit"
                disabled={!newCommentText.trim() || isSubmitting}
                className="text-xs font-bold text-eco-600 dark:text-eco-400 hover:text-eco-700 disabled:opacity-40 transition-colors cursor-pointer disabled:cursor-not-allowed shrink-0 px-2"
              >
                {isSubmitting ? 'Posting...' : 'Post'}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};
