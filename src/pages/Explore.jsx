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
  ShieldCheck
} from 'lucide-react';
import { useAppContext } from '../context/AppContext';
import { TopicCard } from '../components/explore/TopicCard';
import { ExploreDetailModal } from '../components/explore/ExploreDetailModal';
import { PostCard } from '../components/feed/PostCard';
import { formatTimeAgo } from '../utils/formatTime';
import { EXPLORE_TOPICS, TRENDING_TAGS } from '../data/exploreTopics';

export const Explore = () => {
  const { posts = [], issues = [] } = useAppContext();
  
  const [localSearch, setLocalSearch] = useState('');
  const [selectedTopicKey, setSelectedTopicKey] = useState(null);
  const [selectedTab, setSelectedTab] = useState('all'); // 'all' | 'posts' | 'reports'
  const [detailModalItem, setDetailModalItem] = useState(null);
  
  // Seed/demo posts must be disabled by default or visibly labelled as demo and excluded from live counts
  const [includeDemo, setIncludeDemo] = useState(false);

  const resultsSectionRef = useRef(null);

  const isDemoPost = (p) => Boolean(p.isDemo || (typeof p.id === 'string' && p.id.startsWith('p')));
  const isDemoIssue = (i) => Boolean(i.isLocalSeed);

  // Separate live authentic records from demo fixtures
  const livePosts = useMemo(() => posts.filter(p => !isDemoPost(p)), [posts]);
  const liveIssues = useMemo(() => issues.filter(i => !isDemoIssue(i)), [issues]);
  const totalLiveRecords = livePosts.length + liveIssues.length;

  const basePosts = useMemo(() => {
    return includeDemo ? posts : livePosts;
  }, [posts, livePosts, includeDemo]);

  const baseIssues = useMemo(() => {
    return includeDemo ? issues : liveIssues;
  }, [issues, liveIssues, includeDemo]);

  // Compute dynamic counts per topic from actual base records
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

  // Handle topic selection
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

  // Handle trending tag click
  const handleTagClick = (tag) => {
    const cleaned = tag.replace(/^#/, '');
    setLocalSearch(cleaned);
    setTimeout(() => {
      resultsSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 50);
  };

  // Clear all filters
  const handleClearFilters = () => {
    setLocalSearch('');
    setSelectedTopicKey(null);
    setSelectedTab('all');
  };

  // Filter posts based on active topic and search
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
  const hasActiveFilter = Boolean(selectedTopicKey || localSearch.trim());

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-3 duration-500 pb-16">
      {/* Page Header */}
      <div className="bg-white dark:bg-[#121c16] rounded-3xl p-6 sm:p-8 border border-[#e2e6de] dark:border-[#223528] shadow-sm relative overflow-hidden">
        <div className="absolute top-0 right-0 w-72 h-36 bg-gradient-to-bl from-eco-500/10 via-emerald-500/5 to-transparent rounded-bl-full pointer-events-none" />
        
        <div className="max-w-2xl relative z-10">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-eco-50 dark:bg-eco-950/60 text-eco-700 dark:text-eco-400 border border-eco-200 dark:border-eco-900/60 mb-3">
            <Compass className="w-3.5 h-3.5" />
            <span>Community Knowledge Engine</span>
          </div>

          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            Explore Environmental Topics
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-2 leading-relaxed">
            Search grassroots discussions, municipal observations, verified ecological reports, and community initiatives across Pune and Pimpri-Chinchwad.
          </p>

          {/* Interactive Search Bar */}
          <div className="mt-5 relative">
            <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
              <Search className="w-4 h-4" />
            </div>
            <input
              type="text"
              value={localSearch}
              onChange={(e) => setLocalSearch(e.target.value)}
              placeholder="Search topics, keywords, local areas (e.g. 'Pawana', 'Plastic', 'Solar')..."
              className="w-full pl-10 pr-10 py-3 bg-slate-50 dark:bg-[#18271e] text-slate-900 dark:text-white placeholder-slate-400 rounded-2xl border border-slate-200 dark:border-[#263c2e] focus:outline-none focus:ring-2 focus:ring-eco-500 text-sm transition-all shadow-xs"
              aria-label="Search environmental topics and posts"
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
      </div>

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
            {/* Live Data vs Demo Fixtures Toggle */}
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
              <span>{includeDemo ? 'Sample Demo Fixtures Enabled' : 'Live Data Only (Demo Excluded)'}</span>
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
        {/* Results Header & Active Filter Bar */}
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

        {/* Content Feed or Empty State */}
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
            {/* Show Posts if tab is 'all' or 'posts' */}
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

            {/* Show Reports if tab is 'all' or 'reports' */}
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

      {/* Detail Modal */}
      <ExploreDetailModal
        isOpen={Boolean(detailModalItem)}
        onClose={() => setDetailModalItem(null)}
        item={detailModalItem}
      />
    </div>
  );
};
