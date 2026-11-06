import { useState, useMemo, useRef } from 'react';
import { 
  Compass, 
  TrendingUp, 
  Search, 
  X, 
  MapPin, 
  Camera, 
  FileText, 
  MessageSquare, 
  AlertCircle, 
  ChevronRight, 
  Sparkles, 
  ShieldCheck,
  Grid,
  Film,
  Heart,
  Play,
  Bookmark
} from 'lucide-react';
import { useAppContext } from '../context/AppContext';
import { TopicCard } from '../components/explore/TopicCard';
import { ExploreDetailModal } from '../components/explore/ExploreDetailModal';
import { PostCard } from '../components/feed/PostCard';
import { CommentModal } from '../components/feed/CommentModal';
import { formatTimeAgo } from '../utils/formatTime';
import { EXPLORE_TOPICS, TRENDING_TAGS } from '../data/exploreTopics';
import { INITIAL_REELS } from '../data/mockReels';
import { DEMO_POSTS } from '../data/mockPosts';

const EXPLORE_PILLS = [
  { id: 'all', label: 'All', query: '' },
  { id: 'trees', label: '🌳 Trees & Forests', query: 'tree' },
  { id: 'rivers', label: '🌊 Rivers & Water', query: 'water' },
  { id: 'wildlife', label: '🐾 Wildlife', query: 'wildlife' },
  { id: 'solar', label: '☀️ Clean Energy', query: 'solar' },
  { id: 'waste', label: '♻️ Zero Waste', query: 'waste' },
  { id: 'commute', label: '🚲 Clean Commute', query: 'commute' },
];

export const Explore = () => {
  const { posts = [], issues = [], savedPostIds, toggleSavePost } = useAppContext();
  
  const [localSearch, setLocalSearch] = useState('');
  const [selectedPill, setSelectedPill] = useState('all');
  const [activeViewMode, setActiveViewMode] = useState('grid'); // 'grid' | 'topics'
  const [selectedTopicKey, setSelectedTopicKey] = useState(null);
  const [selectedTab, setSelectedTab] = useState('all'); // 'all' | 'posts' | 'reports'
  
  // Interactive Modal state
  const [detailModalItem, setDetailModalItem] = useState(null);
  const [modalPost, setModalPost] = useState(null);
  const [activeReelModal, setActiveReelModal] = useState(null);
  
  // Demo toggle for reports view
  const [includeDemo, setIncludeDemo] = useState(true);

  const resultsSectionRef = useRef(null);

  const isDemoPost = (p) => Boolean(p.isDemo || (typeof p.id === 'string' && p.id.startsWith('p')));
  const isDemoIssue = (i) => Boolean(i.isLocalSeed);

  // Available posts: if database is empty, fallback to rich demo posts
  const effectivePosts = useMemo(() => {
    if (posts && posts.length > 0) {
      return posts;
    }
    return DEMO_POSTS;
  }, [posts]);

  // Combined Visual Grid Items (Posts + Reels)
  const visualGridItems = useMemo(() => {
    const postItems = effectivePosts.map(p => ({
      id: `post-${p.id}`,
      type: 'post',
      title: p.content,
      image: p.image || p.image_url || 'https://images.unsplash.com/photo-1542601906990-b4d3fb778b09?w=800&q=80',
      category: p.category || 'General',
      likes: p.likes || 0,
      commentsCount: p.comments || (p.commentsList?.length || 0),
      author: p.author || { name: 'Community Member', username: '@nisarg' },
      location: p.location || 'Pune, MH',
      raw: p
    }));

    const reelItems = INITIAL_REELS.map(r => ({
      id: `reel-${r.id}`,
      type: 'reel',
      title: r.caption,
      image: r.poster,
      videoUrl: r.videoUrl,
      category: r.category,
      likes: r.likes,
      commentsCount: r.commentsCount,
      author: r.author,
      location: r.location,
      duration: r.duration,
      raw: r
    }));

    // Interleave posts and reels naturally
    const combined = [];
    const maxLen = Math.max(postItems.length, reelItems.length);
    for (let i = 0; i < maxLen; i++) {
      if (i < postItems.length) combined.push(postItems[i]);
      if (i < reelItems.length) combined.push(reelItems[i]);
    }
    return combined;
  }, [effectivePosts]);

  // Filtered Visual Grid
  const filteredGridItems = useMemo(() => {
    return visualGridItems.filter(item => {
      // Category pill filter
      if (selectedPill !== 'all') {
        const pillObj = EXPLORE_PILLS.find(p => p.id === selectedPill);
        if (pillObj && pillObj.query) {
          const matchTarget = `${item.category} ${item.title}`.toLowerCase();
          if (!matchTarget.includes(pillObj.query.toLowerCase())) {
            return false;
          }
        }
      }

      // Search keyword filter
      if (localSearch.trim()) {
        const q = localSearch.trim().toLowerCase();
        const searchTarget = `${item.title} ${item.category} ${item.location || ''} ${item.author?.name || ''} ${item.author?.username || ''}`.toLowerCase();
        if (!searchTarget.includes(q)) {
          return false;
        }
      }

      return true;
    });
  }, [visualGridItems, selectedPill, localSearch]);

  // Authentic records vs demo records for Topics/Issues view
  const livePosts = useMemo(() => effectivePosts.filter(p => !isDemoPost(p)), [effectivePosts]);
  const liveIssues = useMemo(() => issues.filter(i => !isDemoIssue(i)), [issues]);
  const totalLiveRecords = livePosts.length + liveIssues.length;

  const basePosts = useMemo(() => {
    return includeDemo ? effectivePosts : livePosts;
  }, [effectivePosts, livePosts, includeDemo]);

  const baseIssues = useMemo(() => {
    return includeDemo ? issues : liveIssues;
  }, [issues, liveIssues, includeDemo]);

  // Topic counts calculation
  const topicCounts = useMemo(() => {
    const counts = {};
    for (const topic of EXPLORE_TOPICS) {
      let c = 0;
      basePosts.forEach(p => {
        const text = `${p.category || ''} ${p.content || ''}`.toLowerCase();
        if (topic.categoryMatch.some(k => text.includes(k))) c++;
      });
      baseIssues.forEach(i => {
        const text = `${i.category || ''} ${i.description || ''} ${i.location || ''}`.toLowerCase();
        if (topic.categoryMatch.some(k => text.includes(k))) c++;
      });
      counts[topic.key] = c;
    }
    return counts;
  }, [basePosts, baseIssues]);

  const handleSelectTopic = (topic) => {
    if (selectedTopicKey === topic.key) {
      setSelectedTopicKey(null);
    } else {
      setSelectedTopicKey(topic.key);
      setTimeout(() => {
        resultsSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 50);
    }
  };

  const handleTagClick = (tag) => {
    const cleaned = tag.replace(/^#/, '');
    setLocalSearch(cleaned);
  };

  const handleClearFilters = () => {
    setLocalSearch('');
    setSelectedPill('all');
    setSelectedTopicKey(null);
    setSelectedTab('all');
  };

  // Click on a visual grid item
  const handleItemClick = (item) => {
    if (item.type === 'reel') {
      setActiveReelModal(item.raw);
    } else {
      setModalPost(item.raw);
    }
  };

  // Filtered posts and issues for Topics view
  const activeTopic = EXPLORE_TOPICS.find(t => t.key === selectedTopicKey);
  const filteredPosts = useMemo(() => {
    return basePosts.filter(post => {
      if (activeTopic) {
        const postText = `${post.category || ''} ${post.content || ''}`.toLowerCase();
        const matches = activeTopic.categoryMatch.some(k => postText.includes(k));
        if (!matches) return false;
      }
      if (localSearch.trim()) {
        const q = localSearch.trim().toLowerCase();
        const postText = `${post.category || ''} ${post.content || ''} ${post.author?.name || ''} ${post.author?.username || ''}`.toLowerCase();
        if (!postText.includes(q)) return false;
      }
      return true;
    });
  }, [basePosts, activeTopic, localSearch]);

  const filteredIssues = useMemo(() => {
    return baseIssues.filter(issue => {
      if (activeTopic) {
        const issueText = `${issue.category || ''} ${issue.description || ''} ${issue.location || ''}`.toLowerCase();
        const matches = activeTopic.categoryMatch.some(k => issueText.includes(k));
        if (!matches) return false;
      }
      if (localSearch.trim()) {
        const q = localSearch.trim().toLowerCase();
        const issueText = `${issue.category || ''} ${issue.description || ''} ${issue.location || ''} ${issue.reporter_name || ''}`.toLowerCase();
        if (!issueText.includes(q)) return false;
      }
      return true;
    });
  }, [baseIssues, activeTopic, localSearch]);

  const totalResultsCount = filteredPosts.length + filteredIssues.length;
  const hasActiveFilter = Boolean(selectedTopicKey || localSearch.trim() || selectedPill !== 'all');

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-3 duration-500 pb-16">
      {/* 1. Header & Search Bar */}
      <div className="bg-white dark:bg-[#121c16] rounded-3xl p-5 sm:p-7 border border-[#e2e6de] dark:border-[#223528] shadow-xs relative overflow-hidden">
        <div className="absolute top-0 right-0 w-72 h-36 bg-gradient-to-bl from-eco-500/10 via-emerald-500/5 to-transparent rounded-bl-full pointer-events-none" />
        
        <div className="max-w-2xl relative z-10">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-eco-50 dark:bg-eco-950/60 text-eco-700 dark:text-eco-400 border border-eco-200 dark:border-eco-900/60 mb-2.5">
            <Compass className="w-3.5 h-3.5" />
            <span>Discover Pune & Maharashtra Nature</span>
          </div>

          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            Explore Environmental Stories
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
            Discover community tree plantations, river cleanups, wildlife sightings, and solar actions across Pune.
          </p>

          {/* Interactive Search Bar */}
          <div className="mt-4 relative">
            <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
              <Search className="w-4 h-4" />
            </div>
            <input
              type="text"
              value={localSearch}
              onChange={(e) => setLocalSearch(e.target.value)}
              placeholder="Search creators (@aarya), locations (Vetal Tekdi), topics, hashtags..."
              className="w-full pl-10 pr-10 py-2.5 sm:py-3 bg-slate-50 dark:bg-[#18271e] text-slate-900 dark:text-white placeholder-slate-400 rounded-2xl border border-slate-200 dark:border-[#263c2e] focus:outline-none focus:ring-2 focus:ring-eco-500 text-xs sm:text-sm transition-all shadow-xs"
              aria-label="Search environmental posts, reels, and topics"
            />
            {localSearch && (
              <button
                type="button"
                onClick={() => setLocalSearch('')}
                className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors cursor-pointer"
                aria-label="Clear search"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* View Switcher Tabs: Visual Media Grid vs Focus Areas */}
        <div className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-800/80 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 p-1 bg-slate-100 dark:bg-[#18271e] rounded-2xl border border-slate-200/80 dark:border-[#223528]">
            <button
              type="button"
              onClick={() => setActiveViewMode('grid')}
              className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                activeViewMode === 'grid'
                  ? 'bg-white dark:bg-[#111914] text-eco-700 dark:text-eco-400 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Grid className="w-3.5 h-3.5" />
              <span>Media Grid</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveViewMode('topics')}
              className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                activeViewMode === 'topics'
                  ? 'bg-white dark:bg-[#111914] text-eco-700 dark:text-eco-400 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <FileText className="w-3.5 h-3.5" />
              <span>Topics & Reports</span>
            </button>
          </div>

          {/* Quick Trending Tags */}
          <div className="hidden sm:flex items-center gap-1.5 flex-wrap">
            <span className="text-[11px] text-slate-400 font-medium">Trending:</span>
            {TRENDING_TAGS.slice(0, 4).map(tag => (
              <button
                key={tag}
                type="button"
                onClick={() => handleTagClick(tag)}
                className="text-[11px] font-semibold text-eco-600 dark:text-eco-400 hover:underline cursor-pointer"
              >
                {tag}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* 2. Category Pill Filter Bar */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-1">
        {EXPLORE_PILLS.map(pill => {
          const isSelected = selectedPill === pill.id;
          return (
            <button
              key={pill.id}
              type="button"
              onClick={() => setSelectedPill(pill.id)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
                isSelected
                  ? 'bg-eco-600 text-white shadow-xs ring-2 ring-eco-500/20'
                  : 'bg-white dark:bg-[#121c16] text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 border border-[#e2e6de] dark:border-[#223528]'
              }`}
            >
              {pill.label}
            </button>
          );
        })}
      </div>

      {/* 3A. Visual Media Grid View (Instagram Explore) */}
      {activeViewMode === 'grid' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between px-1">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Showing {filteredGridItems.length} community posts & reels
            </span>
            {hasActiveFilter && (
              <button
                type="button"
                onClick={handleClearFilters}
                className="text-xs font-bold text-eco-600 dark:text-eco-400 hover:underline cursor-pointer"
              >
                Reset Filters
              </button>
            )}
          </div>

          {filteredGridItems.length === 0 ? (
            <div className="py-14 text-center rounded-3xl bg-white dark:bg-[#121c16] border border-dashed border-slate-200 dark:border-slate-800 p-6">
              <AlertCircle className="w-10 h-10 text-slate-400 mx-auto mb-2 opacity-60" />
              <h4 className="text-base font-bold text-slate-800 dark:text-white mb-1">
                No matching media found
              </h4>
              <p className="text-xs text-slate-400 max-w-sm mx-auto mb-4">
                We couldn&apos;t find any posts or reels matching &ldquo;{localSearch}&rdquo;. Try another search keyword or clear filters.
              </p>
              <button
                type="button"
                onClick={handleClearFilters}
                className="px-4 py-2 rounded-full bg-eco-600 text-white text-xs font-semibold hover:bg-eco-700 transition-colors cursor-pointer"
              >
                Show All Media
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-3 gap-2 sm:gap-3 auto-rows-[160px] sm:auto-rows-[200px] md:auto-rows-[230px]">
              {filteredGridItems.map((item, idx) => {
                // Every 7th item gets an Instagram-style featured large tile (spans 2 rows and 2 cols)
                const isFeatured = idx % 7 === 0 && idx !== 0;
                const isReel = item.type === 'reel';

                return (
                  <div
                    key={item.id}
                    onClick={() => handleItemClick(item)}
                    className={`relative rounded-2xl overflow-hidden group cursor-pointer bg-slate-900 border border-slate-200/40 dark:border-slate-800 transition-all hover:shadow-lg ${
                      isFeatured ? 'col-span-2 row-span-2' : 'col-span-1 row-span-1'
                    }`}
                  >
                    {/* Media Image / Video Poster */}
                    <img
                      src={item.image}
                      alt={item.title}
                      loading="lazy"
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />

                    {/* Top Right Media Type Badge */}
                    <div className="absolute top-2.5 right-2.5 z-10">
                      {isReel ? (
                        <span className="p-1.5 rounded-full bg-black/60 backdrop-blur-md text-white flex items-center justify-center shadow-md">
                          <Film className="w-3.5 h-3.5 text-white" />
                        </span>
                      ) : (
                        <span className="p-1.5 rounded-full bg-black/40 backdrop-blur-md text-white/90 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                          <Camera className="w-3.5 h-3.5" />
                        </span>
                      )}
                    </div>

                    {/* Dark Vignette Overlay on Hover */}
                    <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity duration-200 flex flex-col justify-between p-3 text-white">
                      {/* Top Creator Info & Quick Save */}
                      <div className="flex items-center justify-between gap-1.5 truncate">
                        <span className="text-[11px] font-semibold truncate drop-shadow-sm">
                          {item.author?.name}
                        </span>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            const targetId = item.raw?.id || item.id;
                            if (targetId && toggleSavePost) toggleSavePost(targetId);
                          }}
                          aria-label={savedPostIds?.has(item.raw?.id || item.id) ? 'Remove saved post' : 'Save post'}
                          title={savedPostIds?.has(item.raw?.id || item.id) ? 'Remove saved post' : 'Save post'}
                          className="p-1 rounded-full hover:bg-black/40 transition-colors focus:outline-none cursor-pointer"
                        >
                          <Bookmark
                            className={`w-4 h-4 transition-colors ${
                              savedPostIds?.has(item.raw?.id || item.id)
                                ? 'fill-eco-400 text-eco-400'
                                : 'text-white/80 hover:text-eco-400'
                            }`}
                          />
                        </button>
                      </div>

                      {/* Center Engagement Stats */}
                      <div className="flex items-center justify-center gap-4 text-white font-bold text-sm">
                        <span className="flex items-center gap-1.5 drop-shadow-md">
                          <Heart className="w-4 h-4 fill-white text-white" />
                          <span>{item.likes}</span>
                        </span>
                        <span className="flex items-center gap-1.5 drop-shadow-md">
                          <MessageSquare className="w-4 h-4 fill-white text-white" />
                          <span>{item.commentsCount}</span>
                        </span>
                      </div>

                      {/* Bottom Category & Location */}
                      <div className="flex items-center justify-between text-[10px] text-white/80 truncate">
                        <span className="truncate">{item.category}</span>
                        {isReel && (
                          <span className="flex items-center gap-0.5 text-eco-400 font-semibold">
                            <Play className="w-3 h-3 fill-eco-400" />
                            <span>Watch</span>
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* 3B. Focus Areas & Verified Reports View */}
      {activeViewMode === 'topics' && (
        <div className="space-y-8">
          {/* Topics Grid */}
          <div>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                  Featured Environmental Focus Areas
                </h2>
                <span className="text-xs text-slate-400">
                  ({EXPLORE_TOPICS.length} categories)
                </span>
              </div>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setIncludeDemo(!includeDemo)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-xl text-xs font-semibold transition-all cursor-pointer border ${
                    includeDemo
                      ? 'bg-amber-100 text-amber-900 dark:bg-amber-950/80 dark:text-amber-300 border-amber-300 dark:border-amber-800'
                      : 'bg-slate-100 dark:bg-[#18271e] text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white border-slate-200 dark:border-slate-800'
                  }`}
                  title={includeDemo ? 'Showing sample demonstration records' : 'Excluding mock fixtures to display authentic records only'}
                >
                  <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                  <span>{includeDemo ? 'Sample Demo Enabled' : 'Live Data Only'}</span>
                </button>

                {selectedTopicKey && (
                  <button
                    onClick={() => setSelectedTopicKey(null)}
                    className="text-xs font-semibold text-eco-700 dark:text-eco-400 hover:underline cursor-pointer"
                  >
                    Show all categories
                  </button>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-5">
              {EXPLORE_TOPICS.map(topic => (
                <TopicCard
                  key={topic.id}
                  topic={topic}
                  count={topicCounts[topic.key] || 0}
                  isSelected={selectedTopicKey === topic.key}
                  onSelect={handleSelectTopic}
                />
              ))}
            </div>
          </div>

          {/* Trending Hashtags */}
          <div className="p-5 rounded-3xl bg-slate-50 dark:bg-[#142018] border border-slate-200/80 dark:border-[#223528]">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-3 flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-amber-500" />
              <span>Trending Hashtags</span>
            </h3>
            <div className="flex flex-wrap gap-2">
              {TRENDING_TAGS.map(tag => {
                const isActive = localSearch.toLowerCase() === tag.replace(/^#/, '').toLowerCase();
                return (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => handleTagClick(tag)}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-medium cursor-pointer transition-all ${
                      isActive
                        ? 'bg-eco-600 text-white shadow-xs'
                        : 'bg-white dark:bg-[#1c2c22] text-slate-700 dark:text-slate-300 hover:bg-eco-50 dark:hover:bg-eco-950/50 hover:text-eco-700 dark:hover:text-eco-400 border border-slate-200 dark:border-slate-800'
                    }`}
                  >
                    {tag}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Results Section */}
          <div ref={resultsSectionRef} className="space-y-4 pt-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-200/80 dark:border-slate-800/80">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                    <FileText className="w-5 h-5 text-eco-600" />
                    <span>Explore Results</span>
                    <span className="text-xs px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 font-semibold">
                      {totalResultsCount}
                    </span>
                  </h3>

                  {!includeDemo && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/50 px-2 py-0.5 rounded-md border border-emerald-200 dark:border-emerald-900/60">
                      <ShieldCheck className="w-3 h-3" />
                      Live Records
                    </span>
                  )}
                </div>

                {hasActiveFilter && (
                  <p className="text-xs text-slate-400 mt-0.5">
                    Filtered by {activeTopic ? activeTopic.name : ''} {localSearch ? `"${localSearch}"` : ''}
                  </p>
                )}
              </div>

              {/* Segmented Result Tabs */}
              <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-[#16241c] rounded-2xl border border-slate-200 dark:border-slate-800 text-xs font-semibold self-start sm:self-auto">
                <button
                  onClick={() => setSelectedTab('all')}
                  className={`px-3 py-1.5 rounded-xl transition-all cursor-pointer ${
                    selectedTab === 'all'
                      ? 'bg-white dark:bg-[#111914] text-slate-900 dark:text-white shadow-xs'
                      : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white'
                  }`}
                >
                  All ({totalResultsCount})
                </button>
                <button
                  onClick={() => setSelectedTab('posts')}
                  className={`px-3 py-1.5 rounded-xl transition-all cursor-pointer ${
                    selectedTab === 'posts'
                      ? 'bg-white dark:bg-[#111914] text-slate-900 dark:text-white shadow-xs'
                      : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white'
                  }`}
                >
                  Posts ({filteredPosts.length})
                </button>
                <button
                  onClick={() => setSelectedTab('reports')}
                  className={`px-3 py-1.5 rounded-xl transition-all cursor-pointer ${
                    selectedTab === 'reports'
                      ? 'bg-white dark:bg-[#111914] text-slate-900 dark:text-white shadow-xs'
                      : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white'
                  }`}
                >
                  Reports ({filteredIssues.length})
                </button>
              </div>
            </div>

            {/* Filter Summary Pill */}
            {hasActiveFilter && (
              <div className="flex items-center justify-between p-3 rounded-2xl bg-eco-50/80 dark:bg-eco-950/30 border border-eco-200/80 dark:border-eco-900/50 text-xs text-eco-950 dark:text-eco-200">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-medium text-slate-500 dark:text-slate-400">Active filters:</span>
                  {activeTopic && (
                    <span className="inline-flex items-center gap-1 font-semibold bg-white dark:bg-[#1e2f24] px-2.5 py-1 rounded-lg border border-eco-200 dark:border-eco-800">
                      {activeTopic.name}
                      <button onClick={() => setSelectedTopicKey(null)} className="hover:text-red-500 cursor-pointer">
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  )}
                  {localSearch && (
                    <span className="inline-flex items-center gap-1 font-semibold bg-white dark:bg-[#1e2f24] px-2.5 py-1 rounded-lg border border-eco-200 dark:border-eco-800">
                      &ldquo;{localSearch}&rdquo;
                      <button onClick={() => setLocalSearch('')} className="hover:text-red-500 cursor-pointer">
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  )}
                </div>

                <button
                  onClick={handleClearFilters}
                  className="text-xs font-bold text-eco-700 dark:text-eco-400 hover:underline shrink-0 ml-3 cursor-pointer"
                >
                  Clear all
                </button>
              </div>
            )}

            {/* Content Feed */}
            {totalResultsCount === 0 ? (
              <div className="py-12 px-4 text-center rounded-3xl bg-slate-50 dark:bg-[#142018] border border-dashed border-slate-200 dark:border-slate-800">
                <AlertCircle className="w-10 h-10 text-slate-400 mx-auto mb-3 opacity-60" />
                <h4 className="text-base font-bold text-slate-800 dark:text-slate-200 mb-1">
                  {!includeDemo && totalLiveRecords === 0 
                    ? 'No Live Community Records Yet'
                    : 'No matching community posts or reports found'}
                </h4>
                <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto mb-4">
                  {!includeDemo && totalLiveRecords === 0
                    ? 'Demo posts are excluded by default so that only genuine database records are counted. You can enable sample demo fixtures to preview layouts or publish the first post.'
                    : "We couldn't find any items matching your active search criteria. Try a different keyword or reset filters to see all content."}
                </p>
                <div className="flex items-center justify-center gap-3">
                  {!includeDemo && totalLiveRecords === 0 && (
                    <button
                      onClick={() => setIncludeDemo(true)}
                      className="px-4 py-2 rounded-xl text-xs font-semibold bg-amber-600 hover:bg-amber-700 text-white transition-colors cursor-pointer shadow-xs"
                    >
                      Preview Sample Demonstrations
                    </button>
                  )}
                  {hasActiveFilter && (
                    <button
                      onClick={handleClearFilters}
                      className="px-4 py-2 rounded-xl text-xs font-semibold bg-eco-600 hover:bg-eco-700 text-white transition-colors cursor-pointer shadow-xs"
                    >
                      Reset Filters
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <div className="space-y-6">
                {(selectedTab === 'all' || selectedTab === 'posts') && filteredPosts.length > 0 && (
                  <div className="space-y-4">
                    {selectedTab === 'all' && (
                      <h4 className="text-sm font-bold text-slate-700 dark:text-slate-300 flex items-center gap-2">
                        <MessageSquare className="w-4 h-4 text-eco-600" />
                        <span>Community Posts ({filteredPosts.length})</span>
                      </h4>
                    )}
                    {filteredPosts.map(post => {
                      const isDemo = isDemoPost(post);
                      return (
                        <div key={post.id} className="relative">
                          {isDemo && (
                            <div className="absolute top-2 right-4 z-10">
                              <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-amber-100 text-amber-800 dark:bg-amber-950/80 dark:text-amber-300 border border-amber-300 dark:border-amber-800">
                                Demo Fixture
                              </span>
                            </div>
                          )}
                          <PostCard post={post} />
                        </div>
                      );
                    })}
                  </div>
                )}

                {(selectedTab === 'all' || selectedTab === 'reports') && filteredIssues.length > 0 && (
                  <div className="space-y-4">
                    {selectedTab === 'all' && (
                      <h4 className="text-sm font-bold text-slate-700 dark:text-slate-300 flex items-center gap-2 pt-2">
                        <MapPin className="w-4 h-4 text-amber-500" />
                        <span>Environmental Field Reports ({filteredIssues.length})</span>
                      </h4>
                    )}

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {filteredIssues.map(issue => {
                        const isSeed = isDemoIssue(issue);
                        return (
                          <div
                            key={issue.id}
                            onClick={() => setDetailModalItem(issue)}
                            className="p-4 rounded-2xl bg-white dark:bg-[#16241c] border border-slate-200/80 dark:border-[#223528] hover:border-eco-500 dark:hover:border-eco-500 transition-all cursor-pointer shadow-xs hover:shadow-md flex flex-col justify-between"
                            role="button"
                            tabIndex={0}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' || e.key === ' ') {
                                e.preventDefault();
                                setDetailModalItem(issue);
                              }
                            }}
                          >
                            <div>
                              <div className="flex items-start justify-between gap-2 mb-2">
                                <div className="flex items-center gap-1.5 flex-wrap">
                                  <span className="text-xs font-bold text-slate-900 dark:text-white px-2 py-0.5 rounded-lg bg-slate-100 dark:bg-[#1e3025] border border-slate-200 dark:border-slate-700">
                                    {issue.category}
                                  </span>
                                  {isSeed ? (
                                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-amber-100 text-amber-800 dark:bg-amber-950/80 dark:text-amber-300 border border-amber-300 dark:border-amber-800">
                                      Demo Report
                                    </span>
                                  ) : (
                                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800">
                                      Verified Report
                                    </span>
                                  )}
                                </div>
                                <span className="text-[11px] text-slate-400 shrink-0">
                                  {formatTimeAgo(issue.created_at)}
                                </span>
                              </div>

                              <p className="text-xs text-slate-700 dark:text-slate-200 line-clamp-3 mb-3 leading-relaxed">
                                {issue.description}
                              </p>
                            </div>

                            <div className="pt-2.5 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                              <div className="flex items-center gap-1 truncate max-w-[180px]">
                                <MapPin className="w-3.5 h-3.5 text-eco-600 shrink-0" />
                                <span className="truncate">{issue.location || 'Pune Region'}</span>
                              </div>

                              <div className="flex items-center gap-2">
                                {issue.image_url && (
                                  <span className="flex items-center gap-1 text-eco-600 dark:text-eco-400 font-semibold">
                                    <Camera className="w-3.5 h-3.5" />
                                    <span>Photo</span>
                                  </span>
                                )}
                                <ChevronRight className="w-4 h-4 text-slate-400" />
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* 4. Modals */}
      {/* Post Comment & Details Modal */}
      {modalPost && (
        <CommentModal
          isOpen={Boolean(modalPost)}
          post={modalPost}
          onClose={() => setModalPost(null)}
        />
      )}

      {/* Reel Preview Modal */}
      {activeReelModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Reel Viewer"
          className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-2 sm:p-4"
          onClick={() => setActiveReelModal(null)}
        >
          <div
            className="relative w-full max-w-sm rounded-3xl overflow-hidden bg-black border border-slate-800 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setActiveReelModal(null)}
              className="absolute top-4 right-4 z-30 p-2 rounded-full bg-black/60 text-white hover:bg-black/80 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
            <div className="relative aspect-[9/16] w-full">
              <video
                src={activeReelModal.videoUrl}
                poster={activeReelModal.poster}
                controls
                autoPlay
                playsInline
                className="w-full h-full object-cover"
              />
            </div>
            <div className="p-4 bg-[#121c16] text-white">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <img
                    src={activeReelModal.author.avatar}
                    alt={activeReelModal.author.name}
                    className="w-7 h-7 rounded-full object-cover"
                  />
                  <span className="font-bold text-xs">{activeReelModal.author.name}</span>
                </div>
                <button
                  type="button"
                  onClick={() => toggleSavePost && toggleSavePost(activeReelModal.id)}
                  aria-label={savedPostIds?.has(activeReelModal.id) ? 'Remove saved post' : 'Save post'}
                  title={savedPostIds?.has(activeReelModal.id) ? 'Remove saved post' : 'Save post'}
                  className="p-1.5 rounded-full hover:bg-white/10 transition-colors focus:outline-none cursor-pointer"
                >
                  <Bookmark
                    className={`w-5 h-5 transition-colors ${
                      savedPostIds?.has(activeReelModal.id)
                        ? 'fill-eco-400 text-eco-400'
                        : 'text-white/80 hover:text-eco-400'
                    }`}
                  />
                </button>
              </div>
              <p className="text-xs text-slate-300 line-clamp-2">{activeReelModal.caption}</p>
            </div>
          </div>
        </div>
      )}

      {/* Issue Detail Modal */}
      <ExploreDetailModal
        isOpen={Boolean(detailModalItem)}
        onClose={() => setDetailModalItem(null)}
        item={detailModalItem}
      />
    </div>
  );
};

export default Explore;
