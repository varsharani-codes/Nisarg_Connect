import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Bookmark, RefreshCw, AlertCircle, LogIn, UserPlus } from 'lucide-react';
import { useAppContext } from '../context/AppContext';
import { PostCard } from '../components/feed/PostCard';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { useTranslation } from 'react-i18next';

export const SavedPosts = () => {
  const { 
    savedPosts, 
    savedPostsLoading, 
    savedPostsError, 
    fetchSavedPosts, 
    isAuthenticated, 
    user 
  } = useAppContext();
  const { t } = useTranslation();

  // Load / refresh saved posts from Supabase on mount
  useEffect(() => {
    if (isAuthenticated) {
      fetchSavedPosts();
    }
  }, [isAuthenticated, fetchSavedPosts]);

  // If user is not authenticated, show sign-in prompt
  if (!isAuthenticated || !user) {
    return (
      <div className="py-8 animate-in fade-in duration-300 max-w-lg mx-auto">
        <Card className="text-center p-8 sm:p-10 shadow-lg">
          <div className="w-16 h-16 bg-eco-100 dark:bg-eco-900/50 rounded-full flex items-center justify-center mx-auto mb-4 text-eco-600 dark:text-eco-400">
            <Bookmark className="w-8 h-8" />
          </div>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-2">
            Save Posts for Later
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400 mb-6 leading-relaxed">
            Sign in to bookmark community posts, cleanup drives, and sustainability tips so you can easily access them anytime.
          </p>

          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <Link to="/login" className="flex-1">
              <Button className="w-full gap-2">
                <LogIn className="w-4 h-4" />
                Sign In
              </Button>
            </Link>
            <Link to="/register" className="flex-1">
              <Button variant="outline" className="w-full gap-2">
                <UserPlus className="w-4 h-4" />
                Create Account
              </Button>
            </Link>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="pb-8 animate-in fade-in slide-in-from-bottom-4 duration-500 fill-mode-both">
      {/* Header Banner */}
      <div className="bg-white dark:bg-slate-800 rounded-2xl p-6 md:p-8 shadow-sm border border-slate-100 dark:border-slate-700/50 mb-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-eco-100 dark:bg-eco-900/30 flex items-center justify-center flex-shrink-0 text-eco-600 dark:text-eco-400">
            <Bookmark className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
              {t('saved.title', 'Saved Posts')}
            </h1>
            <p className="text-slate-600 dark:text-slate-400 mt-1 text-sm">
              {t('saved.subtitle', 'Articles and posts you have bookmarked for later.')}
            </p>
          </div>
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={() => fetchSavedPosts()}
          disabled={savedPostsLoading}
          className="self-start sm:self-auto gap-2 text-xs"
          title="Refresh saved posts"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${savedPostsLoading ? 'animate-spin text-eco-600' : ''}`} />
          <span>{savedPostsLoading ? 'Refreshing...' : 'Refresh'}</span>
        </Button>
      </div>

      {/* Error state */}
      {savedPostsError && (
        <Card className="mb-6 p-4 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-red-700 dark:text-red-300">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <AlertCircle className="w-5 h-5 text-red-600 shrink-0" />
              <p className="text-sm font-medium">{savedPostsError}</p>
            </div>
            <Button
              size="sm"
              variant="outline"
              onClick={() => fetchSavedPosts()}
              className="text-xs border-red-300 dark:border-red-800 text-red-700 dark:text-red-300 hover:bg-red-100 dark:hover:bg-red-900/50 self-start sm:self-auto shrink-0"
            >
              Retry
            </Button>
          </div>
        </Card>
      )}

      {/* Loading Skeletons */}
      {savedPostsLoading && savedPosts.length === 0 && (
        <div className="space-y-6">
          {[1, 2].map(i => (
            <Card key={i} className="p-6 animate-pulse space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-slate-200 dark:bg-slate-700" />
                <div className="space-y-1.5 flex-1">
                  <div className="w-28 h-3.5 rounded bg-slate-200 dark:bg-slate-700" />
                  <div className="w-20 h-2.5 rounded bg-slate-100 dark:bg-slate-800" />
                </div>
              </div>
              <div className="space-y-2">
                <div className="w-full h-3 rounded bg-slate-200 dark:bg-slate-700" />
                <div className="w-4/5 h-3 rounded bg-slate-200 dark:bg-slate-700" />
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Saved Posts List */}
      <div className="space-y-4 mt-2">
        {savedPosts.length > 0 ? (
          savedPosts.map(post => (
            <PostCard key={post.id} post={post} />
          ))
        ) : !savedPostsLoading && !savedPostsError && (
          <div className="text-center py-16 bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700/50">
            <div className="w-16 h-16 bg-slate-100 dark:bg-slate-700 rounded-full flex items-center justify-center mx-auto mb-4 text-slate-400">
              <Bookmark className="w-8 h-8" />
            </div>
            <h3 className="text-lg font-medium text-slate-900 dark:text-white mb-2">No saved posts</h3>
            <p className="text-slate-500 dark:text-slate-400 max-w-sm mx-auto text-sm leading-relaxed">
              When you see a post you want to read later, tap the bookmark icon to save it here.
            </p>
          </div>
        )}
      </div>
    </div>
  );
};
