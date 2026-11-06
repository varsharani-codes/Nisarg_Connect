import { useRef, useEffect, useState } from 'react';
import { useParams, useSearchParams, Link } from 'react-router-dom';
import {
  RefreshCw,
  AlertCircle,
  Sparkles,
  MessageSquare,
  Users,
  Globe,
  ChevronDown,
  Leaf
} from 'lucide-react';
import { useAppContext } from '../context/AppContext';
import { CreatePost } from '../components/feed/CreatePost';
import { PostCard } from '../components/feed/PostCard';
import { StoriesBar } from '../components/stories/StoriesBar';
import { HeroBanner } from '../components/home/HeroBanner';
import { ImpactSummary } from '../components/home/ImpactSummary';
import { TrendingCarousel } from '../components/home/TrendingCarousel';
import { HomePulseTeaser } from '../components/home/HomePulseTeaser';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { useTranslation } from 'react-i18next';

export const Home = () => {
  const {
    posts,
    filteredPosts,
    postsLoading,
    postsLoadingMore,
    hasMorePosts,
    loadMorePosts,
    postsError,
    isDemoMode,
    refreshPosts,
    selectedCategory,
    setSelectedCategory,
    searchQuery,
    setSearchQuery,
    followingUserIds,
    isAuthenticated
  } = useAppContext();

  const createPostRef = useRef(null);
  const { t } = useTranslation();
  const { postId: routePostId } = useParams();
  const [searchParams] = useSearchParams();
  const targetPostId = routePostId || searchParams.get('post');

  const [feedTab, setFeedTab] = useState('all'); // 'all' | 'following'
  const [showHighlights, setShowHighlights] = useState(false);

  const categories = [
    'All',
    'General',
    'Climate Change',
    'Plastic Pollution',
    'Deforestation',
    'Water Conservation',
    'Renewable Energy',
    'Wildlife Protection'
  ];

  const handleShareClick = () => {
    createPostRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  const hasActiveFilter = Boolean(
    (selectedCategory && selectedCategory !== 'All') ||
    searchQuery.trim() ||
    feedTab === 'following'
  );

  const basePosts = filteredPosts || posts;
  const displayPosts = feedTab === 'following'
    ? basePosts.filter(p => {
        const authorId = p.authorId || p.author?.id;
        return Boolean(authorId && (authorId === activeUser?.id || followingUserIds?.has(authorId)));
      })
    : basePosts;

  const handleClearFilters = () => {
    setSelectedCategory('All');
    setSearchQuery('');
    setFeedTab('all');
  };

  // Auto-scroll to target post if requested via URL (/post/:id or /?post=:id)
  useEffect(() => {
    if (!targetPostId || postsLoading || !posts || posts.length === 0) return;

    // If target post exists in full posts list but is filtered out, clear filters so it renders
    const isTargetVisible = (filteredPosts || posts).some(p => String(p.id) === String(targetPostId));
    if (!isTargetVisible && posts.some(p => String(p.id) === String(targetPostId))) {
      setSelectedCategory('All');
      setSearchQuery('');
    }

    const timer = setTimeout(() => {
      const el = document.getElementById(`post-${targetPostId}`);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }, 150);

    return () => clearTimeout(timer);
  }, [targetPostId, postsLoading, posts, filteredPosts, setSelectedCategory, setSearchQuery]);

  return (
    <div className="pb-8">
      {/* 1. Instagram Stories Carousel at Top */}
      <StoriesBar />

      {/* 2. Instagram-Style Create Post Composer */}
      <div ref={createPostRef}>
        <CreatePost />
      </div>

      {/* 3. Collapsible Environmental Highlights & Nisarg Pulse Telemetry */}
      <div className="mb-6">
        <button
          type="button"
          onClick={() => setShowHighlights(prev => !prev)}
          className="w-full flex items-center justify-between p-3 sm:p-3.5 rounded-2xl bg-white dark:bg-[#121c16] border border-[#e2e6de] dark:border-[#223528] text-left hover:border-eco-500/50 transition-all shadow-xs cursor-pointer group"
          title={showHighlights ? 'Collapse highlights' : 'Expand highlights'}
        >
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-eco-100 dark:bg-eco-900/40 text-eco-600 dark:text-eco-400 flex items-center justify-center shrink-0">
              <Leaf className="w-4 h-4" />
            </div>
            <div>
              <span className="font-bold text-xs sm:text-sm text-slate-900 dark:text-white group-hover:text-eco-600 dark:group-hover:text-eco-400 transition-colors">
                Pune Environmental Highlights & Nisarg Pulse
              </span>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {showHighlights ? 'Click to minimize highlights' : 'Live AQI, Impact Metrics & Trending Campaigns'}
              </p>
            </div>
          </div>
          <ChevronDown
            className={`w-4 h-4 text-slate-400 transition-transform duration-200 ${
              showHighlights ? 'rotate-180 text-eco-600' : ''
            }`}
          />
        </button>

        {showHighlights && (
          <div className="mt-4 space-y-4 animate-in fade-in slide-in-from-top-3 duration-300">
            <HeroBanner onShareClick={handleShareClick} />
            <ImpactSummary />
            <TrendingCarousel />
            <HomePulseTeaser />
          </div>
        )}
      </div>

      {/* 4. Community Feed Section */}
      <div className="animate-in fade-in slide-in-from-bottom-4 duration-500 delay-150 fill-mode-both">
        <div className="flex items-center justify-between mb-3.5">
          <div className="flex items-center gap-3">
            <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white">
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

        {/* Feed Mode Tabs: All Community Posts vs Following */}
        <div className="flex items-center gap-2 mb-3 border-b border-slate-200/80 dark:border-slate-800 pb-2">
          <button
            type="button"
            onClick={() => setFeedTab('all')}
            className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
              feedTab === 'all'
                ? 'bg-eco-600 text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800/50'
            }`}
          >
            <Globe className="w-3.5 h-3.5" />
            <span>{t('home.all_posts', 'All Posts')}</span>
          </button>

          <button
            type="button"
            onClick={() => setFeedTab('following')}
            className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
              feedTab === 'following'
                ? 'bg-eco-600 text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800/50'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            <span>{t('home.following', 'Following')}</span>
            {isAuthenticated && followingUserIds && followingUserIds.size > 0 && (
              <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ml-0.5 ${
                feedTab === 'following'
                  ? 'bg-white/20 text-white'
                  : 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300'
              }`}>
                {followingUserIds.size}
              </span>
            )}
          </button>
        </div>

        {/* Category Filter Chips */}
        <div className="flex items-center gap-2 overflow-x-auto pb-3 mb-4 no-scrollbar">
          {categories.map(cat => {
            const isSelected = selectedCategory === cat || (cat === 'All' && !selectedCategory);
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all duration-200 cursor-pointer ${
                  isSelected
                    ? 'bg-eco-600 text-white shadow-xs'
                    : 'bg-[#f4f5f1] dark:bg-[#142018] text-slate-600 dark:text-slate-300 hover:bg-eco-50 dark:hover:bg-eco-950/40 border border-[#e2e6de] dark:border-[#223528]'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>

        {/* Active Filter Pill */}
        {hasActiveFilter && (
          <div className="mb-4 flex items-center justify-between p-2.5 px-3.5 rounded-xl bg-eco-50/80 dark:bg-eco-950/30 border border-eco-200/80 dark:border-eco-900/50 text-xs text-eco-900 dark:text-eco-200">
            <div className="flex items-center gap-2 truncate">
              <span>Showing:</span>
              {feedTab === 'following' && (
                <span className="font-semibold bg-white dark:bg-eco-900 px-2 py-0.5 rounded-md border border-eco-200 dark:border-eco-800 inline-flex items-center gap-1">
                  <Users className="w-3 h-3 text-eco-600" />
                  <span>Following Only</span>
                </span>
              )}
              {selectedCategory && selectedCategory !== 'All' && (
                <span className="font-semibold bg-white dark:bg-eco-900 px-2 py-0.5 rounded-md border border-eco-200 dark:border-eco-800">
                  {selectedCategory}
                </span>
              )}
              {searchQuery && (
                <span className="truncate">
                  matching &ldquo;<span className="font-semibold">{searchQuery}</span>&rdquo;
                </span>
              )}
              <span className="text-slate-400">({displayPosts.length} posts)</span>
            </div>
            <button
              type="button"
              onClick={handleClearFilters}
              className="text-eco-700 dark:text-eco-300 font-semibold hover:underline ml-2 shrink-0 cursor-pointer"
            >
              Clear filters
            </button>
          </div>
        )}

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
          {postsLoading && displayPosts.length === 0 && (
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

          {/* Instagram-Style Post Cards */}
          {displayPosts.map(post => (
            <PostCard key={post.id} post={post} />
          ))}

          {/* Pagination: Load More Interaction & End-of-Feed State */}
          {!postsLoading && displayPosts.length > 0 && (
            <div className="pt-2 pb-6">
              {hasMorePosts ? (
                <div className="flex justify-center">
                  <Button
                    variant="outline"
                    onClick={loadMorePosts}
                    disabled={postsLoadingMore}
                    className="gap-2 px-6 py-2.5 rounded-2xl border-slate-200 dark:border-slate-800 font-semibold text-xs sm:text-sm hover:border-eco-500 hover:text-eco-600 dark:hover:text-eco-400 transition-all shadow-xs cursor-pointer"
                  >
                    {postsLoadingMore ? (
                      <>
                        <span className="w-4 h-4 border-2 border-slate-300 border-t-eco-600 rounded-full animate-spin" />
                        <span>Loading more posts...</span>
                      </>
                    ) : (
                      <>
                        <RefreshCw className="w-3.5 h-3.5" />
                        <span>Load More Posts</span>
                      </>
                    )}
                  </Button>
                </div>
              ) : (
                <div className="text-center py-4 text-xs text-slate-400 dark:text-slate-500 font-medium">
                  🌿 You&apos;re all caught up!
                </div>
              )}
            </div>
          )}

          {/* Empty Feed State */}
          {!postsLoading && displayPosts.length === 0 && !postsError && (
            <Card className="text-center py-16 px-6">
              {feedTab === 'following' && !isAuthenticated ? (
                <>
                  <div className="w-14 h-14 bg-eco-100 dark:bg-eco-900/40 rounded-full flex items-center justify-center mx-auto mb-3 text-eco-600 dark:text-eco-400">
                    <Users className="w-7 h-7" />
                  </div>
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-1.5">
                    Sign in to see your Following feed
                  </h3>
                  <p className="text-sm text-slate-500 dark:text-slate-400 max-w-sm mx-auto mb-4">
                    Connect with fellow environmental champions and stay updated with their tree plantations, cleanups, and green initiatives.
                  </p>
                  <Link to="/login">
                    <Button size="sm" variant="primary">
                      Sign In
                    </Button>
                  </Link>
                </>
              ) : feedTab === 'following' && (!followingUserIds || followingUserIds.size === 0) ? (
                <>
                  <div className="w-14 h-14 bg-eco-100 dark:bg-eco-900/40 rounded-full flex items-center justify-center mx-auto mb-3 text-eco-600 dark:text-eco-400">
                    <Users className="w-7 h-7" />
                  </div>
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-1.5">
                    You aren&apos;t following anyone yet
                  </h3>
                  <p className="text-sm text-slate-500 dark:text-slate-400 max-w-sm mx-auto mb-4">
                    Follow members from the community feed or public profiles to see their posts and updates here.
                  </p>
                  <Button size="sm" variant="outline" onClick={() => setFeedTab('all')}>
                    Explore All Community Posts
                  </Button>
                </>
              ) : feedTab === 'following' ? (
                <>
                  <div className="w-14 h-14 bg-eco-100 dark:bg-eco-900/40 rounded-full flex items-center justify-center mx-auto mb-3 text-eco-600 dark:text-eco-400">
                    <MessageSquare className="w-7 h-7" />
                  </div>
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-1.5">
                    No posts from followed members yet
                  </h3>
                  <p className="text-sm text-slate-500 dark:text-slate-400 max-w-sm mx-auto mb-4">
                    {hasActiveFilter
                      ? 'None of the members you follow have posted under this category or search filter.'
                      : 'The members you follow haven\'t published any posts yet. Check back soon or discover more environmentalists!'}
                  </p>
                  <Button size="sm" variant="outline" onClick={() => { setFeedTab('all'); handleClearFilters(); }}>
                    View All Posts
                  </Button>
                </>
              ) : (
                <>
                  <div className="w-14 h-14 bg-eco-100 dark:bg-eco-900/40 rounded-full flex items-center justify-center mx-auto mb-3 text-eco-600 dark:text-eco-400">
                    <MessageSquare className="w-7 h-7" />
                  </div>
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-1.5">
                    {hasActiveFilter ? 'No matching posts found' : t('home.no_posts', 'No posts yet')}
                  </h3>
                  <p className="text-sm text-slate-500 dark:text-slate-400 max-w-sm mx-auto mb-4">
                    {hasActiveFilter
                      ? 'Try selecting a different category or clearing your search query.'
                      : 'Be the first to share an environmental initiative, cleanup effort, or eco tip with the NisargConnect community!'}
                  </p>
                  {hasActiveFilter && (
                    <Button size="sm" variant="outline" onClick={handleClearFilters}>
                      Clear filters
                    </Button>
                  )}
                </>
              )}
            </Card>
          )}
        </div>
      </div>
    </div>
  );
};