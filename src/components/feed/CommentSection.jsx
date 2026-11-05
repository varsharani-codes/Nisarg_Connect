import { useState, useEffect } from 'react';
import { Send, Trash2, AlertCircle, MessageCircle, RefreshCw, CornerDownRight, X } from 'lucide-react';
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

  // One-level threaded reply state
  const [replyingToId, setReplyingToId] = useState(null);
  const [replyContent, setReplyContent] = useState('');
  const [isSubmittingReply, setIsSubmittingReply] = useState(false);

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
        setError(null);
      }
    } catch (err) {
      setError(err.message || 'Could not load comments.');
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
    setError(null);
    try {
      const { data, error: addErr } = await addComment(postId, trimmed);
      if (addErr) {
        setError(addErr.message || 'Failed to post comment.');
      } else if (data) {
        setComments(prev => [...(prev || []), data]);
        setContent('');
        setError(null);
      }
    } catch (err) {
      setError(err.message || 'Failed to post comment.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleReplySubmit = async (e, parentCommentId) => {
    e.preventDefault();
    const trimmed = replyContent.trim();
    if (!trimmed) {
      addNotification('Please enter a reply.');
      return;
    }

    if (!user) {
      addNotification('Please sign in to reply.');
      return;
    }

    setIsSubmittingReply(true);
    setError(null);
    try {
      const { data, error: replyErr } = await addComment(postId, trimmed, parentCommentId);
      if (replyErr) {
        setError(replyErr.message || 'Failed to post reply.');
      } else if (data) {
        setComments(prev => [...(prev || []), data]);
        setReplyContent('');
        setReplyingToId(null);
        setError(null);
      }
    } catch (err) {
      setError(err.message || 'Failed to post reply.');
    } finally {
      setIsSubmittingReply(false);
    }
  };

  const handleDelete = async (commentId) => {
    if (!window.confirm('Are you sure you want to delete this comment?')) {
      return;
    }

    setDeletingId(commentId);
    setError(null);
    try {
      const { error: delErr } = await deleteComment(commentId, postId);
      if (!delErr) {
        setComments(prev => (prev || []).filter(c => c.id !== commentId && c.parentId !== commentId));
      } else {
        setError(delErr.message || 'Failed to delete comment.');
      }
    } catch (err) {
      setError(err.message || 'Failed to delete comment.');
    } finally {
      setDeletingId(null);
    }
  };

  if (!isOpen) return null;

  const topLevelComments = (comments || []).filter(c => !c.parentId);
  const repliesByParent = (comments || []).reduce((acc, c) => {
    if (c.parentId) {
      if (!acc[c.parentId]) acc[c.parentId] = [];
      acc[c.parentId].push(c);
    }
    return acc;
  }, {});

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
      {!isLoading && !error && (!comments || topLevelComments.length === 0) && (
        <div className="text-center py-4 text-xs text-slate-400 dark:text-slate-500">
          <MessageCircle className="w-6 h-6 mx-auto mb-1 opacity-40" />
          <p>No comments yet. Be the first to share your thoughts!</p>
        </div>
      )}

      {/* Comments List */}
      {!isLoading && topLevelComments.length > 0 && (
        <div className="space-y-3 max-h-96 overflow-y-auto pr-1">
          {topLevelComments.map((comment) => {
            const isOwnComment = Boolean(user && user.id && (comment.authorId === user.id || comment.userId === user.id));
            const authorName = comment.author?.name || 'Eco Member';
            const authorUsername = comment.author?.username || '@member';
            const authorAvatar = comment.author?.avatar;
            const commentAuthorId = comment.authorId || comment.userId || comment.author?.id;
            const commentReplies = repliesByParent[comment.id] || [];
            const isReplying = replyingToId === comment.id;

            return (
              <div key={comment.id} className="space-y-2">
                {/* Top-Level Comment Card */}
                <div className="flex items-start justify-between gap-2.5 p-2 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100/80 dark:border-slate-800/80 group">
                  <div className="flex items-start gap-2.5 min-w-0 flex-1">
                    {commentAuthorId ? (
                      <Link to={`/profile/${commentAuthorId}`} className="hover:opacity-80 transition-opacity shrink-0" title={`View ${authorName}'s profile`}>
                        <Avatar src={authorAvatar} alt={authorName} size="sm" className="w-7 h-7" />
                      </Link>
                    ) : (
                      <Avatar src={authorAvatar} alt={authorName} size="sm" className="w-7 h-7" />
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        {commentAuthorId ? (
                          <Link 
                            to={`/profile/${commentAuthorId}`}
                            className="font-semibold text-xs text-slate-900 dark:text-slate-100 hover:text-eco-600 dark:hover:text-eco-400 transition-colors truncate"
                            title={`View ${authorName}'s profile`}
                          >
                            {authorName}
                          </Link>
                        ) : (
                          <span className="font-semibold text-xs text-slate-900 dark:text-slate-100 truncate">
                            {authorName}
                          </span>
                        )}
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

                      {/* Reply Button on Top-Level Comment */}
                      <button
                        type="button"
                        onClick={() => {
                          if (isReplying) {
                            setReplyingToId(null);
                            setReplyContent('');
                          } else {
                            setReplyingToId(comment.id);
                            setReplyContent('');
                          }
                        }}
                        className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 hover:text-eco-600 dark:text-slate-400 dark:hover:text-eco-400 mt-1.5 cursor-pointer transition-colors"
                        title="Reply to comment"
                      >
                        <CornerDownRight className="w-3 h-3" />
                        <span>{isReplying ? 'Cancel' : 'Reply'}</span>
                      </button>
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

                {/* Inline Reply Composer */}
                {isReplying && (
                  <form 
                    onSubmit={(e) => handleReplySubmit(e, comment.id)} 
                    className="ml-6 sm:ml-8 p-2 rounded-xl bg-slate-100/80 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 space-y-1.5"
                  >
                    <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                      <span>Replying to <strong className="text-slate-700 dark:text-slate-300">{authorName}</strong></span>
                      <button
                        type="button"
                        onClick={() => { setReplyingToId(null); setReplyContent(''); }}
                        className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-0.5"
                        title="Cancel reply"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <div className="relative flex items-center gap-2">
                      <input
                        type="text"
                        value={replyContent}
                        onChange={(e) => setReplyContent(e.target.value)}
                        placeholder={`Write a reply to @${authorUsername.replace(/^@/, '')}...`}
                        maxLength={500}
                        disabled={isSubmittingReply}
                        autoFocus
                        className="w-full text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-1.5 pr-8 text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-eco-500 disabled:opacity-60"
                      />
                      <button
                        type="submit"
                        disabled={isSubmittingReply || !replyContent.trim()}
                        className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-eco-600 dark:text-eco-400 disabled:text-slate-300 dark:disabled:text-slate-600 hover:text-eco-700 transition-colors"
                        title="Send reply"
                      >
                        {isSubmittingReply ? (
                          <span className="w-3 h-3 border-2 border-slate-300 border-t-eco-600 rounded-full animate-spin block" />
                        ) : (
                          <Send className="w-3 h-3" />
                        )}
                      </button>
                    </div>
                  </form>
                )}

                {/* Indented 1-Level Threaded Replies */}
                {commentReplies.length > 0 && (
                  <div className="ml-6 sm:ml-8 pl-3 border-l-2 border-slate-200 dark:border-slate-800 space-y-2">
                    {commentReplies.map(reply => {
                      const isOwnReply = Boolean(user && user.id && (reply.authorId === user.id || reply.userId === user.id));
                      const replyAuthorName = reply.author?.name || 'Eco Member';
                      const replyAuthorUsername = reply.author?.username || '@member';
                      const replyAuthorAvatar = reply.author?.avatar;
                      const replyAuthorId = reply.authorId || reply.userId || reply.author?.id;

                      return (
                        <div 
                          key={reply.id}
                          className="flex items-start justify-between gap-2 p-2 rounded-xl bg-slate-100/60 dark:bg-slate-800/40 border border-slate-200/50 dark:border-slate-800/60"
                        >
                          <div className="flex items-start gap-2 min-w-0 flex-1">
                            {replyAuthorId ? (
                              <Link to={`/profile/${replyAuthorId}`} className="hover:opacity-80 transition-opacity shrink-0" title={`View ${replyAuthorName}'s profile`}>
                                <Avatar src={replyAuthorAvatar} alt={replyAuthorName} size="xs" className="w-6 h-6" />
                              </Link>
                            ) : (
                              <Avatar src={replyAuthorAvatar} alt={replyAuthorName} size="xs" className="w-6 h-6" />
                            )}
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                {replyAuthorId ? (
                                  <Link 
                                    to={`/profile/${replyAuthorId}`}
                                    className="font-semibold text-xs text-slate-900 dark:text-slate-100 hover:text-eco-600 dark:hover:text-eco-400 transition-colors truncate"
                                    title={`View ${replyAuthorName}'s profile`}
                                  >
                                    {replyAuthorName}
                                  </Link>
                                ) : (
                                  <span className="font-semibold text-xs text-slate-900 dark:text-slate-100 truncate">
                                    {replyAuthorName}
                                  </span>
                                )}
                                <span className="text-[10px] text-slate-400 truncate">
                                  {replyAuthorUsername}
                                </span>
                                <span className="text-slate-300 dark:text-slate-700 text-xs">•</span>
                                <span className="text-[10px] text-slate-400">
                                  {formatTimeAgo(reply.createdAt)}
                                </span>
                              </div>
                              <p className="text-xs text-slate-700 dark:text-slate-300 mt-0.5 leading-relaxed break-words whitespace-pre-wrap">
                                {reply.content}
                              </p>
                            </div>
                          </div>

                          {/* Delete button for reply author only */}
                          {isOwnReply && (
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => handleDelete(reply.id)}
                              disabled={deletingId === reply.id}
                              className="w-5 h-5 text-slate-400 hover:text-red-500 dark:hover:text-red-400 transition-colors shrink-0"
                              title="Delete reply"
                            >
                              {deletingId === reply.id ? (
                                <span className="w-2.5 h-2.5 border-2 border-slate-300 border-t-red-500 rounded-full animate-spin" />
                              ) : (
                                <Trash2 className="w-3 h-3" />
                              )}
                            </Button>
                          )}
                        </div>
                      );
                    })}
                  </div>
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
