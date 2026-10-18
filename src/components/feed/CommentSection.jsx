import { useState, useEffect } from 'react';
import { Send, Trash2, AlertCircle, MessageCircle, RefreshCw } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Avatar } from '../ui/Avatar';
import { Button } from '../ui/Button';
import { useAppContext } from '../../context/AppContext';
import { formatTimeAgo } from '../../utils/formatTime';

export const CommentSection = ({ postId, isOpen }) => {
  const { user, fetchComments, addComment, deleteComment, addNotification } = useAppContext();
  const [comments, setComments] = useState(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const [content, setContent] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState(null);

  const isLoading = comments === null || isRefreshing;

  useEffect(() => {
    let ignore = false;
    if (!isOpen || !postId) return;

    async function loadPostComments() {
      try {
        const { data, error: fetchErr } = await fetchComments(postId);
        if (ignore) return;
        if (fetchErr) {
          setError(fetchErr.message || 'Could not load comments.');
          setComments([]);
        } else {
          setComments(data || []);
          setError(null);
        }
      } catch (err) {
        if (!ignore) {
          setError(err.message || 'Unexpected error loading comments.');
          setComments([]);
        }
      }
    }

    loadPostComments();

    return () => {
      ignore = true;
    };
  }, [isOpen, postId, fetchComments]);

  const handleRetry = async () => {
    setIsRefreshing(true);
    setError(null);
    try {
      const { data, error: fetchErr } = await fetchComments(postId);
      if (fetchErr) {
        setError(fetchErr.message || 'Could not load comments.');
      } else {
        setComments(data || []);
      }
    } finally {
      setIsRefreshing(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const trimmed = content.trim();
    if (!trimmed) {
      addNotification('Please enter a comment.');
      return;
    }

    if (!user) {
      addNotification('Please sign in to leave a comment.');
      return;
    }

    setIsSubmitting(true);
    try {
      const { data, error: addErr } = await addComment(postId, trimmed);
      if (!addErr && data) {
        setComments(prev => [...prev, data]);
        setContent('');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (commentId) => {
    if (!window.confirm('Are you sure you want to delete this comment?')) {
      return;
    }

    setDeletingId(commentId);
    try {
      const { error: delErr } = await deleteComment(commentId, postId);
      if (!delErr) {
        setComments(prev => prev.filter(c => c.id !== commentId));
      }
    } finally {
      setDeletingId(null);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800 space-y-3">
      {/* Loading Skeleton */}
      {isLoading && (
        <div className="space-y-3 py-2">
          {[1, 2].map((i) => (
            <div key={i} className="flex gap-2.5 items-start animate-pulse">
              <div className="w-7 h-7 rounded-full bg-slate-200 dark:bg-slate-700 shrink-0" />
              <div className="flex-1 space-y-1.5">
                <div className="w-24 h-2.5 rounded bg-slate-200 dark:bg-slate-700" />
                <div className="w-3/4 h-3 rounded bg-slate-100 dark:bg-slate-800" />
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Error Banner */}
      {!isLoading && error && (
        <div className="flex items-center justify-between p-2.5 rounded-lg bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900/50 text-red-700 dark:text-red-300 text-xs">
          <div className="flex items-center gap-1.5">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
          <Button 
            variant="ghost" 
            size="sm" 
            onClick={handleRetry}
            className="text-xs h-6 px-2 text-red-700 dark:text-red-300 hover:bg-red-100 dark:hover:bg-red-900/40"
          >
            <RefreshCw className="w-3 h-3 mr-1" />
            Retry
          </Button>
        </div>
      )}

      {/* Empty State */}
      {!isLoading && !error && comments && comments.length === 0 && (
        <div className="text-center py-4 text-xs text-slate-400 dark:text-slate-500">
          <MessageCircle className="w-6 h-6 mx-auto mb-1 opacity-40" />
          <p>No comments yet. Be the first to share your thoughts!</p>
        </div>
      )}

      {/* Comments List */}
      {!isLoading && comments.length > 0 && (
        <div className="space-y-2.5 max-h-80 overflow-y-auto pr-1">
          {comments.map((comment) => {
            const isOwnComment = Boolean(user && user.id && (comment.authorId === user.id || comment.userId === user.id));
            const authorName = comment.author?.name || 'Eco Member';
            const authorUsername = comment.author?.username || '@member';
            const authorAvatar = comment.author?.avatar;

            return (
              <div 
                key={comment.id}
                className="flex items-start justify-between gap-2.5 p-2 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100/80 dark:border-slate-800/80 group"
              >
                <div className="flex items-start gap-2.5 min-w-0 flex-1">
                  <Avatar src={authorAvatar} alt={authorName} size="sm" className="w-7 h-7" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="font-semibold text-xs text-slate-900 dark:text-slate-100 truncate">
                        {authorName}
                      </span>
                      <span className="text-[11px] text-slate-400 truncate">
                        {authorUsername}
                      </span>
                      <span className="text-slate-300 dark:text-slate-700 text-xs">•</span>
                      <span className="text-[10px] text-slate-400">
                        {formatTimeAgo(comment.createdAt)}
                      </span>
                    </div>
                    <p className="text-xs text-slate-700 dark:text-slate-300 mt-0.5 leading-relaxed break-words whitespace-pre-wrap">
                      {comment.content}
                    </p>
                  </div>
                </div>

                {/* Delete button for author only */}
                {isOwnComment && (
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => handleDelete(comment.id)}
                    disabled={deletingId === comment.id}
                    className="w-6 h-6 text-slate-400 hover:text-red-500 dark:hover:text-red-400 transition-colors shrink-0"
                    title="Delete comment"
                  >
                    {deletingId === comment.id ? (
                      <span className="w-3 h-3 border-2 border-slate-300 border-t-red-500 rounded-full animate-spin" />
                    ) : (
                      <Trash2 className="w-3.5 h-3.5" />
                    )}
                  </Button>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Add Comment Input Form */}
      {user ? (
        <form onSubmit={handleSubmit} className="flex items-center gap-2 pt-1">
          <Avatar src={user.avatar} alt={user.name} size="sm" className="w-7 h-7 shrink-0" />
          <div className="relative flex-1">
            <input
              type="text"
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Write a comment..."
              maxLength={500}
              disabled={isSubmitting}
              className="w-full text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 pr-9 text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-eco-500 disabled:opacity-60"
            />
            <button
              type="submit"
              disabled={isSubmitting || !content.trim()}
              className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-eco-600 dark:text-eco-400 disabled:text-slate-300 dark:disabled:text-slate-600 hover:text-eco-700 transition-colors"
              title="Post comment"
            >
              {isSubmitting ? (
                <span className="w-3.5 h-3.5 border-2 border-slate-300 border-t-eco-600 rounded-full animate-spin block" />
              ) : (
                <Send className="w-3.5 h-3.5" />
              )}
            </button>
          </div>
        </form>
      ) : (
        <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/40 text-center text-xs text-slate-500 dark:text-slate-400">
          <span>
            <Link to="/login" className="font-medium text-eco-600 dark:text-eco-400 hover:underline">
              Sign in
            </Link>{' '}
            to join the discussion and post a comment.
          </span>
        </div>
      )}
    </div>
  );
};
