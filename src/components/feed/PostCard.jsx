import { useState, useEffect } from 'react';
import { useSearchParams, useParams, Link } from 'react-router-dom';
import { Heart, MessageCircle, Share2, Bookmark, Trash2, Check, Pencil, AlertCircle } from 'lucide-react';
import { Card } from '../ui/Card';
import { Avatar } from '../ui/Avatar';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { CommentSection } from './CommentSection';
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
  const { user, toggleLikePost, toggleSavePost, updatePost, deletePost, addNotification } = useAppContext();
  const { postId: routePostId } = useParams();
  const [searchParams] = useSearchParams();
  const targetPostId = routePostId || searchParams.get('post');
  const isTargetPost = Boolean(targetPostId && String(targetPostId) === String(post.id));

  const [isDeleting, setIsDeleting] = useState(false);
  const [isTogglingSave, setIsTogglingSave] = useState(false);
  const [isTogglingLike, setIsTogglingLike] = useState(false);
  const [showComments, setShowComments] = useState(isTargetPost);
  const [isCopied, setIsCopied] = useState(false);
  const [isSharing, setIsSharing] = useState(false);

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

  const handleDelete = async () => {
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
    try {
      await toggleLikePost(post.id);
    } finally {
      setIsTogglingLike(false);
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

  const authorName = post.author?.name || 'Eco Member';
  const authorUsername = post.author?.username || '@member';
  const authorAvatar = post.author?.avatar;
  const authorId = post.authorId || post.author?.id;
  const postImage = post.image || post.image_url;
  const postDate = post.createdAt || post.created_at;

  const handleShare = async () => {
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
        // User cancelled or closed the native share dialog - do not show error
        if (err.name === 'AbortError') {
          setIsSharing(false);
          return;
        }
        // If other error, fall through to clipboard copy
      }
    }

    // 2. Clipboard API copy fallback
    let copied = false;
    if (typeof navigator !== 'undefined' && navigator.clipboard && window.isSecureContext) {
      try {
        await navigator.clipboard.writeText(shareUrl);
        copied = true;
      } catch (clipErr) {
        console.warn('Clipboard writeText failed, trying execCommand:', clipErr);
      }
    }

    // 3. Fallback for insecure contexts or older browsers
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

  return (
    <Card 
      id={`post-${post.id}`}
      className={`mb-5 rounded-3xl border ${
        isTargetPost 
          ? 'border-eco-500 ring-2 ring-eco-500/30' 
          : 'border-[#e2e6de] dark:border-[#223528]'
      } bg-white dark:bg-[#121c16] p-5 sm:p-6 hover:shadow-md transition-all shadow-xs`}
    >
      <div className="flex items-start justify-between mb-3.5">
        <div className="flex items-center gap-3">
          {authorId ? (
            <Link to={`/profile/${authorId}`} className="hover:opacity-85 transition-opacity block shrink-0" title={`View ${authorName}'s profile`}>
              <Avatar src={authorAvatar} alt={authorName} />
            </Link>
          ) : (
            <Avatar src={authorAvatar} alt={authorName} />
          )}
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              {authorId ? (
                <Link 
                  to={`/profile/${authorId}`}
                  className="font-bold text-sm text-slate-900 dark:text-white hover:text-eco-600 dark:hover:text-eco-400 transition-colors"
                  title={`View ${authorName}'s profile`}
                >
                  {authorName}
                </Link>
              ) : (
                <h4 className="font-bold text-sm text-slate-900 dark:text-white">{authorName}</h4>
              )}
              <span className="text-slate-400 text-xs font-medium">{authorUsername}</span>
            </div>
            <div className="flex items-center gap-2 mt-0.5">
              <span className="text-[11px] text-slate-400">{formatTimeAgo(postDate)}</span>
              <span className="text-slate-300 dark:text-slate-700">•</span>
              <Badge variant="earth" className="max-w-[150px] sm:max-w-[200px] truncate block text-[10px] font-semibold py-0.5 px-2">
                {post.category || 'General'}
              </Badge>
            </div>
          </div>
        </div>
        
        {isOwnPost && !isEditing && (
          <div className="flex items-center gap-1">
            <Button 
              variant="ghost" 
              size="icon" 
              onClick={() => {
                setEditContent(post.content || '');
                setEditCategory(post.category || 'General');
                setEditImage(post.image || post.image_url || '');
                setEditError(null);
                setIsEditing(true);
              }}
              disabled={isDeleting}
              className="text-slate-400 hover:text-eco-600 dark:hover:text-eco-400 transition-colors"
              title="Edit post"
            >
              <Pencil className="w-4 h-4" />
            </Button>
            <Button 
              variant="ghost" 
              size="icon" 
              onClick={handleDelete} 
              disabled={isDeleting}
              className="text-slate-400 hover:text-red-500 dark:hover:text-red-400 transition-colors"
              title="Delete post"
            >
              {isDeleting ? (
                <span className="w-3.5 h-3.5 border-2 border-slate-300 border-t-red-500 rounded-full animate-spin" />
              ) : (
                <Trash2 className="w-4 h-4" />
              )}
            </Button>
          </div>
        )}
      </div>

      {isEditing ? (
        <form onSubmit={handleSaveEdit} className="my-3 space-y-3 p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800">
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
      ) : (
        <>
          <p className="text-slate-700 dark:text-slate-300 mb-4 whitespace-pre-wrap leading-relaxed">
            {post.content}
          </p>

          {postImage && (
            <div className="mb-4 rounded-xl overflow-hidden max-h-96 bg-slate-100 dark:bg-slate-900">
              <img 
                src={postImage} 
                alt="Post media" 
                className="w-full h-full object-cover max-h-96 hover:scale-[1.01] transition-transform duration-300" 
                loading="lazy"
              />
            </div>
          )}
        </>
      )}

      <div className="flex items-center justify-between pt-3 border-t border-slate-100 dark:border-slate-800">
        <div className="flex gap-4">
          <Button 
            variant="ghost" 
            size="sm" 
            disabled={isTogglingLike}
            className={`gap-1.5 transition-colors ${
              post.isLiked 
                ? 'text-rose-500 hover:text-rose-600 dark:text-rose-400' 
                : 'text-slate-600 hover:text-rose-500 dark:text-slate-400 dark:hover:text-rose-400'
            }`}
            onClick={handleToggleLike}
            title={post.isLiked ? 'Unlike post' : 'Like post'}
          >
            {isTogglingLike ? (
              <span className="w-4 h-4 border-2 border-slate-300 border-t-rose-500 rounded-full animate-spin" />
            ) : (
              <Heart className={`w-5 h-5 transition-transform active:scale-125 ${post.isLiked ? 'fill-rose-500 text-rose-500' : ''}`} />
            )}
            <span className="font-medium text-xs">{post.likes || 0}</span>
          </Button>
          
          <Button 
            variant="ghost" 
            size="sm" 
            className={`gap-1.5 transition-colors ${
              showComments 
                ? 'text-eco-600 hover:text-eco-700 dark:text-eco-400 bg-eco-50/50 dark:bg-eco-950/20' 
                : 'text-slate-600 hover:text-eco-600 dark:text-slate-400 dark:hover:text-eco-400'
            }`} 
            onClick={() => setShowComments(prev => !prev)}
            title={showComments ? 'Hide comments' : 'Show comments'}
          >
            <MessageCircle className={`w-5 h-5 ${showComments ? 'fill-eco-600/20' : ''}`} />
            <span className="font-medium text-xs">{post.comments || 0}</span>
          </Button>
          
          <Button 
            variant="ghost" 
            size="sm" 
            onClick={handleShare}
            disabled={isSharing}
            className={`gap-1.5 transition-colors ${
              isCopied 
                ? 'text-eco-600 dark:text-eco-400 font-semibold' 
                : 'text-slate-600 hover:text-eco-600 dark:text-slate-400 dark:hover:text-eco-400'
            }`}
            title={isCopied ? 'Link copied!' : 'Share post'}
          >
            {isCopied ? (
              <>
                <Check className="w-5 h-5 text-eco-600 dark:text-eco-400" />
                <span className="text-xs font-semibold text-eco-600 dark:text-eco-400">Copied</span>
              </>
            ) : (
              <Share2 className="w-5 h-5" />
            )}
          </Button>
        </div>

        <Button 
          variant="ghost" 
          size="icon"
          disabled={isTogglingSave}
          className={`${post.isSaved ? 'text-eco-600 dark:text-eco-400 hover:text-eco-700' : 'text-slate-400 hover:text-slate-600 dark:hover:text-slate-200'} transition-colors`}
          onClick={handleToggleSave}
          title={post.isSaved ? 'Remove from bookmarks' : 'Save post'}
        >
          {isTogglingSave ? (
            <span className="w-4 h-4 border-2 border-slate-300 border-t-eco-600 rounded-full animate-spin" />
          ) : (
            <Bookmark className={`w-5 h-5 ${post.isSaved ? 'fill-current' : ''}`} />
          )}
        </Button>
      </div>

      {/* Expandable Comment Section */}
      <CommentSection postId={post.id} isOpen={showComments} />
    </Card>
  );
};
