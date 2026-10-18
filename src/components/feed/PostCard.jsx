import { useState } from 'react';
import { Heart, MessageCircle, Share2, Bookmark, Trash2 } from 'lucide-react';
import { Card } from '../ui/Card';
import { Avatar } from '../ui/Avatar';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { CommentSection } from './CommentSection';
import { useAppContext } from '../../context/AppContext';
import { formatTimeAgo } from '../../utils/formatTime';

export const PostCard = ({ post }) => {
  const { user, toggleLikePost, toggleSavePost, deletePost, addNotification } = useAppContext();
  const [isDeleting, setIsDeleting] = useState(false);
  const [isTogglingSave, setIsTogglingSave] = useState(false);
  const [isTogglingLike, setIsTogglingLike] = useState(false);
  const [showComments, setShowComments] = useState(false);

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
  const postImage = post.image || post.image_url;
  const postDate = post.createdAt || post.created_at;

  return (
    <Card className="mb-6 hover:shadow-md transition-shadow">
      <div className="flex items-start justify-between mb-4">
        <div className="flex items-center gap-3">
          <Avatar src={authorAvatar} alt={authorName} />
          <div>
            <div className="flex items-center gap-2">
              <h4 className="font-semibold text-sm text-slate-900 dark:text-slate-100">{authorName}</h4>
              <span className="text-slate-500 text-xs">{authorUsername}</span>
            </div>
            <div className="flex items-center gap-2 mt-0.5">
              <span className="text-xs text-slate-400">{formatTimeAgo(postDate)}</span>
              <span className="text-slate-300 dark:text-slate-700">•</span>
              <Badge variant="earth" className="max-w-[150px] sm:max-w-[200px] truncate block text-[11px]">
                {post.category || 'General'}
              </Badge>
            </div>
          </div>
        </div>
        
        {isOwnPost && (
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
        )}
      </div>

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
          
          <Button variant="ghost" size="sm" onClick={() => addNotification('Link copied to clipboard!')}>
            <Share2 className="w-5 h-5" />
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
