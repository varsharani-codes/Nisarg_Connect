import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Bookmark, RefreshCw, AlertCircle, LogIn, UserPlus } from 'lucide-react';
import { useAppContext } from '../context/AppContext';
import { PostCard } from '../components/feed/PostCard';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { PageHeader } from '../components/ui/PageHeader';
import { useTranslation } from 'react-i18next';

export const SavedPosts = () => {
  const { 
    savedPosts = [], 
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
        <Card className="text-center p-8 sm:p-10 rounded-3xl border border-[#e2e6de] dark:border-[#223528] bg-white dark:bg-[#121c16] shadow-sm">
          <div className="w-16 h-16 bg-eco-100 dark:bg-eco-950/80 rounded-2xl flex items-center justify-center mx-auto mb-4 text-eco-700 dark:text-eco-400 border border-eco-200 dark:border-eco-900/60">
            <Bookmark className="w-8 h-8" />
          </div>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-2">
            Save Posts for Later
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mb-6 leading-relaxed max-w-sm mx-auto">
            Sign in to bookmark community posts, cleanup drives, and sustainability tips so you can easily access them anytime.
          </p>

          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <Link to="/login" className="flex-1">
              <Button className="w-full gap-2 rounded-xl h-11 font-semibold text-xs sm:text-sm">
                <LogIn className="w-4 h-4" />
                Sign In
              </Button>
            </Link>
            <Link to="/register" className="flex-1">
              <Button variant="outline" className="w-full gap-2 rounded-xl h-11 font-semibold text-xs sm:text-sm">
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
    <div className="pb-12 animate-in fade-in slide-in-from-bottom-3 duration-500 fill-mode-both space-y-6">
      {/* Standardized Header Banner */}
      <PageHeader
        category="Personal Bookmarks"
        title={t('saved.title', 'Saved Posts')}
        icon={Bookmark}
        description={t('saved.subtitle', 'Articles, discussions, and community updates you have bookmarked for quick reference.')}
        actions={
          <Button
            variant="outline"
            size="sm"
            onClick={() => fetchSavedPosts()}
            disabled={savedPostsLoading}
            className="gap-2 text-xs rounded-xl h-10 px-4"
            title="Refresh saved posts"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${savedPostsLoading ? 'animate-spin text-eco-600' : ''}`} />
            <span>{savedPostsLoading ? 'Refreshing...' : 'Refresh'}</span>
          </Button>
        }
      />

      {/* Error state */}
      {savedPostsError && (
        <Card className="p-4 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 text-rose-800 dark:text-rose-200 rounded-2xl">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
              <p className="text-xs sm:text-sm font-medium">{savedPostsError}</p>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => fetchSavedPosts()}
              className="self-end sm:self-auto text-xs border-rose-300 hover:bg-rose-100 rounded-xl"
            >
              Retry
            </Button>
          </div>
        </Card>
      )}

      {/* Loading Skeleton */}
      {savedPostsLoading && savedPosts.length === 0 && (
        <div className="space-y-4">
          {[1, 2].map((i) => (
            <div key={i} className="animate-pulse bg-white dark:bg-[#121c16] rounded-3xl p-6 border border-slate-100 dark:border-slate-800 space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-slate-200 dark:bg-slate-700" />
                <div className="space-y-1.5 flex-1">
                  <div className="h-4 bg-slate-200 dark:bg-slate-700 rounded w-1/4" />
                  <div className="h-3 bg-slate-100 dark:bg-slate-800 rounded w-1/6" />
                </div>
              </div>
              <div className="h-16 bg-slate-100 dark:bg-slate-800 rounded-xl" />
            </div>
          ))}
        </div>
      )}

      {/* Empty State */}
      {!savedPostsLoading && savedPosts.length === 0 && !savedPostsError && (
        <div className="text-center py-12 px-4 rounded-3xl bg-slate-50 dark:bg-[#142018] border border-dashed border-slate-200 dark:border-slate-800">
          <Bookmark className="w-12 h-12 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
          <h3 className="text-base font-bold text-slate-800 dark:text-slate-200 mb-1">
            No saved posts yet
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto mb-5 leading-relaxed">
            Click the bookmark icon on any post in your community feed or Explore page to save it here for offline reference.
          </p>
          <Link to="/">
            <Button variant="primary" className="rounded-xl text-xs font-semibold px-5 h-10">
              Browse Community Feed
            </Button>
          </Link>
        </div>
      )}

      {/* Saved Posts Feed */}
      {savedPosts.length > 0 && (
        <div className="space-y-4">
          {savedPosts.map((post) => (
            <PostCard key={post.id} post={post} />
          ))}
        </div>
      )}
    </div>
  );
};
