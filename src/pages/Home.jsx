import { useRef } from 'react';
import { RefreshCw, AlertCircle, Sparkles, MessageSquare } from 'lucide-react';
import { useAppContext } from '../context/AppContext';
import { CreatePost } from '../components/feed/CreatePost';
import { PostCard } from '../components/feed/PostCard';
import { HeroBanner } from '../components/home/HeroBanner';
import { ImpactSummary } from '../components/home/ImpactSummary';
import { TrendingCarousel } from '../components/home/TrendingCarousel';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { useTranslation } from 'react-i18next';

export const Home = () => {
  const { posts, postsLoading, postsError, isDemoMode, refreshPosts } = useAppContext();
  const createPostRef = useRef(null);
  const { t } = useTranslation();

  const handleShareClick = () => {
    createPostRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  return (
    <div className="pb-8">
      <HeroBanner onShareClick={handleShareClick} />
      
      <div className="animate-in fade-in slide-in-from-bottom-6 duration-700 delay-100 fill-mode-both">
        <ImpactSummary />
        <TrendingCarousel />
      </div>

      <div className="animate-in fade-in slide-in-from-bottom-4 duration-500 delay-200 fill-mode-both">
        <div className="flex items-center justify-between mb-4 mt-8">
          <div className="flex items-center gap-3">
            <h2 className="text-xl font-bold text-slate-900 dark:text-white">
              {t('home.community_feed', 'Community Feed')}
            </h2>
            {isDemoMode && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300">
                <Sparkles className="w-3 h-3" />
                Demo Mode
              </span>
            )}
          </div>

          <Button
            variant="ghost"
            size="sm"
            onClick={() => refreshPosts()}
            disabled={postsLoading}
            className="text-slate-500 hover:text-eco-600 dark:hover:text-eco-400 gap-1.5 text-xs"
            title="Refresh community feed"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${postsLoading ? 'animate-spin text-eco-600' : ''}`} />
            <span className="hidden sm:inline">Refresh</span>
          </Button>
        </div>
        
        <div ref={createPostRef}>
          <CreatePost />
        </div>

        {/* Error State Banner */}
        {postsError && (
          <Card className="mb-6 p-4 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-red-700 dark:text-red-300">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <AlertCircle className="w-5 h-5 text-red-600 shrink-0" />
                <p className="text-sm font-medium">{postsError}</p>
              </div>
              <Button
                size="sm"
                variant="outline"
                onClick={() => refreshPosts()}
                className="text-xs border-red-300 dark:border-red-800 text-red-700 dark:text-red-300 hover:bg-red-100 dark:hover:bg-red-900/50 self-start sm:self-auto shrink-0"
              >
                Retry
              </Button>
            </div>
          </Card>
        )}
        
        <div className="space-y-0 mt-2">
          {/* Loading Skeletons */}
          {postsLoading && posts.length === 0 && (
            <div className="space-y-6">
              {[1, 2].map((i) => (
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
                  <div className="w-full h-44 rounded-xl bg-slate-100 dark:bg-slate-800" />
                </Card>
              ))}
            </div>
          )}

          {/* Real Community Posts */}
          {posts.map(post => (
            <PostCard key={post.id} post={post} />
          ))}

          {/* Empty Feed State */}
          {!postsLoading && posts.length === 0 && !postsError && (
            <Card className="text-center py-16 px-6">
              <div className="w-14 h-14 bg-eco-100 dark:bg-eco-900/40 rounded-full flex items-center justify-center mx-auto mb-3 text-eco-600 dark:text-eco-400">
                <MessageSquare className="w-7 h-7" />
              </div>
              <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-1.5">
                {t('home.no_posts', 'No posts yet')}
              </h3>
              <p className="text-sm text-slate-500 dark:text-slate-400 max-w-sm mx-auto">
                Be the first to share an environmental initiative, cleanup effort, or eco tip with the NisargConnect community!
              </p>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
};
