import React, { createContext, useContext, useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { useAuth } from './AuthContext';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { 
  getPostErrorMessage, 
  getSavedPostErrorMessage,
  getLikeErrorMessage,
  getCommentErrorMessage,
  getIssueErrorMessage 
} from '../utils/authErrors';
import { 
  INITIAL_POSTS, 
  INITIAL_CAMPAIGNS, 
  INITIAL_CHALLENGES,
  INITIAL_ACTIONS,
  INITIAL_ISSUES,
  ACTION_TYPES
} from '../data/mockData';
import { INITIAL_STORIES } from '../data/mockStories';
import { ECO_ACTIONS_CONFIG } from '../config/ecoActionsConfig';
import {
  getActionCanonicalPoints,
  resolveCanonicalActionKey,
  getAsiaKolkataDateString,
  acquirePendingSubmission,
  clearPendingSubmission,
  markPendingSubmissionUncertain,
  getUnresolvedSubmissions,
  formatSupabaseEcoAction,
  calculateTotalEcoPoints,
  validateEcoActionInput,
  isDuplicateActionSubmission,
  isSystemValidatedAction,
  calculateValidatedActionsPoints
} from '../utils/ecoActions';

import {
  fetchUserNotifications as fetchDbNotifications,
  createNotification as createDbNotification,
  sendMentionNotification,
  markNotificationAsRead as markDbNotificationAsRead,
  markAllNotificationsAsRead as markAllDbNotificationsAsRead,
  extractMentions,
} from '../services/notificationService';

export {
  getActionCanonicalPoints,
  resolveCanonicalActionKey,
  getAsiaKolkataDateString,
  acquirePendingSubmission,
  clearPendingSubmission,
  markPendingSubmissionUncertain,
  getUnresolvedSubmissions,
  formatSupabaseEcoAction,
  calculateTotalEcoPoints,
  validateEcoActionInput,
  isDuplicateActionSubmission,
  isSystemValidatedAction,
  calculateValidatedActionsPoints
};

/**
 * Validates the response received from the record_eco_action RPC endpoint.
 * Ensures the server returned all mandatory fields with expected types
 * before frontend storage is cleared or local state is committed.
 *
 * @param {unknown} data The raw RPC response payload
 * @param {string} expectedCanonicalKey The expected canonical action key
 * @returns {{ isValid: boolean, error: string | null }}
 */
export function validateRecordEcoActionResponse(data, expectedCanonicalKey) {
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    return {
      isValid: false,
      error: 'Invalid RPC response: expected a non-null JSON object.'
    };
  }

  if (typeof data.action_id !== 'string' || data.action_id.trim() === '') {
    return {
      isValid: false,
      error: 'Invalid RPC response: action_id must be a non-empty string.'
    };
  }

  if (typeof data.action_key !== 'string' || data.action_key !== expectedCanonicalKey) {
    return {
      isValid: false,
      error: `Invalid RPC response: action_key "${data.action_key}" does not match expected canonical key "${expectedCanonicalKey}".`
    };
  }

  if (
    typeof data.points_awarded !== 'number' ||
    !Number.isInteger(data.points_awarded) ||
    data.points_awarded < 0
  ) {
    return {
      isValid: false,
      error: 'Invalid RPC response: points_awarded must be a finite, non-negative integer.'
    };
  }

  if (typeof data.already_recorded !== 'boolean') {
    return {
      isValid: false,
      error: 'Invalid RPC response: already_recorded must be a boolean.'
    };
  }

  if (typeof data.created_at !== 'string' || data.created_at.trim() === '') {
    return {
      isValid: false,
      error: 'Invalid RPC response: created_at must be a non-empty string.'
    };
  }

  if (
    typeof data.total_eco_points !== 'number' ||
    !Number.isInteger(data.total_eco_points) ||
    data.total_eco_points < 0
  ) {
    return {
      isValid: false,
      error: 'Invalid RPC response: total_eco_points must be a finite, non-negative integer.'
    };
  }

  return {
    isValid: true,
    error: null
  };
}

const AppContext = createContext();

function formatSupabaseCampaign(row, currentUserId) {
  const participantsList = Array.isArray(row.campaign_participants) ? row.campaign_participants : [];
  const isJoined = currentUserId ? participantsList.some(p => p.user_id === currentUserId) : false;
  const profile = row.profiles || {};
  const creatorName = profile.full_name || profile.username || 'Community Leader';

  let category = row.category || 'Environmental Action';
  let cleanDesc = row.description || '';
  const catMatch = cleanDesc.match(/^\[([^\]]+)\]\s*/);
  if (catMatch) {
    if (!row.category) {
      category = catMatch[1];
    }
    cleanDesc = cleanDesc.replace(/^\[[^\]]+\]\s*/, '');
  }

  return {
    id: row.id,
    title: row.title,
    description: cleanDesc,
    goal: row.goal || 1000,
    participants: Math.max(1, participantsList.length),
    image: row.image_url || 'https://images.unsplash.com/photo-1542601906990-b4d3fb778b09?w=600&q=80',
    category,
    isJoined,
    creator: creatorName,
    created_at: row.created_at,
    isRealSupabase: true
  };
}

function formatSupabaseIssue(row) {
  const profile = row.profiles || {};
  const reporterName = profile.full_name || profile.username || row.reporter_name || 'Eco Member';

  let cleanDesc = row.description || '';
  let locationLabel = row.location || 'Pune Metropolitan Region';
  const locMatch = cleanDesc.match(/\(Location:\s*([^)]+)\)$/);
  if (locMatch && !row.location) {
    locationLabel = locMatch[1].trim();
    cleanDesc = cleanDesc.replace(/\(Location:\s*[^)]+\)$/, '').trim();
  }

  return {
    id: row.id,
    reporter_id: row.reporter_id,
    reporter_name: reporterName,
    category: row.category || 'General',
    description: cleanDesc,
    location: locationLabel,
    location_lat: typeof row.location_lat === 'number' ? row.location_lat : null,
    location_lng: typeof row.location_lng === 'number' ? row.location_lng : null,
    status: row.status || 'Submitted',
    image_url: row.image_url || null,
    created_at: row.created_at || new Date().toISOString(),
    isRealSupabase: Boolean(row.isRealSupabase ?? (row.profiles || !row.isLocalSeed)),
    verificationCount: typeof row.verificationCount === 'number' ? row.verificationCount : 1,
  };
}

function formatSupabasePost(row, isSaved = false) {
  const profile = row.profiles || {};
  const authorName = profile.full_name || profile.username || 'Eco Member';
  const authorHandle = profile.username ? `@${profile.username}` : `@member_${(row.author_id || '').slice(0, 6)}`;
  const authorAvatar = profile.avatar_url || `https://ui-avatars.com/api/?name=${encodeURIComponent(authorName)}&background=16a34a&color=fff`;

  // Calculate likes and comments counts if returned by joined queries
  const likesCount = Array.isArray(row.likes) ? row.likes.length : (typeof row.likes === 'number' ? row.likes : 0);
  const commentsCount = Array.isArray(row.comments) ? row.comments.length : (typeof row.comments === 'number' ? row.comments : 0);

  return {
    id: row.id,
    authorId: row.author_id,
    author: {
      id: row.author_id,
      name: authorName,
      username: authorHandle,
      avatar: authorAvatar,
    },
    createdAt: row.created_at,
    category: row.category || 'General',
    content: row.content,
    image: row.image_url || null,
    likes: likesCount,
    comments: commentsCount,
    isLiked: false,
    isSaved: Boolean(isSaved),
    isRealSupabase: true,
  };
}

export function AppProvider({ children }) {
  const { user: authUser, profile, isAuthenticated, refreshProfile } = useAuth();

  // Map of userId/guest -> bonusPoints in state initialized from localStorage
  const [bonusPointsMap, setBonusPointsMap] = useState(() => {
    try {
      const saved = localStorage.getItem('eco_bonus_points_map');
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  const currentUserId = authUser?.id || 'guest';
  const bonusPoints = bonusPointsMap[currentUserId] || 0;

  const addBonusPoints = useCallback((pts) => {
    if (!pts || typeof pts !== 'number' || isNaN(pts) || pts <= 0) return;
    setBonusPointsMap(prev => {
      const currentPts = prev[currentUserId] || 0;
      const nextMap = {
        ...prev,
        [currentUserId]: currentPts + pts,
      };
      try {
        localStorage.setItem('eco_bonus_points_map', JSON.stringify(nextMap));
      } catch (e) {
        console.warn('Could not persist bonus points to localStorage', e);
      }
      return nextMap;
    });
  }, [currentUserId]);

  const [challengesMap, setChallengesMap] = useState(() => {
    try {
      const saved = localStorage.getItem('eco_challenges_map');
      if (saved) return JSON.parse(saved);
      const legacy = localStorage.getItem('eco_challenges');
      return legacy ? { guest: JSON.parse(legacy) } : {};
    } catch {
      return {};
    }
  });
  const [challengesLoading, setChallengesLoading] = useState(false);
  const [challengesError, setChallengesError] = useState(null);

  const [ecoActionsMap, setEcoActionsMap] = useState(() => {
    try {
      const saved = localStorage.getItem('eco_actions_map');
      if (saved) return JSON.parse(saved);
      const legacy = localStorage.getItem('eco_actions');
      return legacy ? { guest: JSON.parse(legacy) } : {};
    } catch {
      return {};
    }
  });

  const challenges = useMemo(() => {
    return challengesMap[currentUserId] || challengesMap.guest || INITIAL_CHALLENGES;
  }, [challengesMap, currentUserId]);

  const ecoActions = useMemo(() => {
    if (ecoActionsMap[currentUserId]) {
      return ecoActionsMap[currentUserId];
    }
    return currentUserId === 'guest' ? (ecoActionsMap.guest || INITIAL_ACTIONS) : [];
  }, [ecoActionsMap, currentUserId]);

  // Immediate RPC total_eco_points override before refreshProfile reconciliation resolves
  const [rpcProfilePoints, setRpcProfilePoints] = useState(null);

  // Reset RPC points override when user identity changes
  useEffect(() => {
    setRpcProfilePoints(null);
  }, [currentUserId]);

  // When profile from auth catches up to or exceeds rpcProfilePoints, clear the override
  useEffect(() => {
    if (rpcProfilePoints !== null && typeof profile?.eco_points === 'number' && profile.eco_points >= rpcProfilePoints) {
      setRpcProfilePoints(null);
    }
  }, [profile?.eco_points, rpcProfilePoints]);

  // Authoritative eco points totals derived from verified actions & challenges
  const actionsPointsTotal = useMemo(() => {
    const list = ecoActions || [];
    if (isAuthenticated) {
      // For authenticated users, only genuinely system-validated actions count
      return list
        .filter(isSystemValidatedAction)
        .reduce((acc, a) => acc + (Number(a.points || getActionCanonicalPoints(a)) || 0), 0);
    }
    // Guest / demo mode only: local preview actions count towards preview metrics
    return list.reduce((acc, a) => acc + (Number(a.points || getActionCanonicalPoints(a)) || 0), 0);
  }, [ecoActions, isAuthenticated]);

  const challengePointsTotal = useMemo(() => {
    return (challenges || []).filter(c => c.isCompleted).reduce((acc, c) => acc + (Number(c.ecoPoints || c.points) || 0), 0);
  }, [challenges]);

  const totalEcoPoints = useMemo(() => {
    const effectiveDbPoints = typeof rpcProfilePoints === 'number'
      ? rpcProfilePoints
      : (typeof profile?.eco_points === 'number' ? profile.eco_points : 0);

    return calculateTotalEcoPoints({
      dbProfilePoints: effectiveDbPoints,
      ecoActions,
      challenges,
      bonusPoints,
      isAuthenticated
    });
  }, [isAuthenticated, rpcProfilePoints, profile?.eco_points, ecoActions, challenges, bonusPoints]);

  // Active user object derived from authenticated Supabase profile (or null if guest)
  const activeUser = useMemo(() => {
    if (isAuthenticated && profile) {
      return {
        id: profile.id,
        name: profile.full_name || profile.username || 'Eco Member',
        username: profile.username ? `@${profile.username}` : `@user_${profile.id.slice(0, 6)}`,
        avatar: profile.avatar_url || `https://ui-avatars.com/api/?name=${encodeURIComponent(profile.full_name || profile.username || 'User')}&background=16a34a&color=fff`,
        bio: profile.bio ?? '',
        city: profile.city ?? '',
        ecoPoints: totalEcoPoints,
        badges: profile.badges && profile.badges.length > 0 ? profile.badges : ['🌱 Eco Member'],
        createdAt: profile.created_at,
        isRealAuth: true
      };
    }
    if (isAuthenticated && authUser) {
      return {
        id: authUser.id,
        name: authUser.user_metadata?.full_name || authUser.email?.split('@')[0] || 'Eco Member',
        username: `@${authUser.user_metadata?.username || authUser.email?.split('@')[0] || 'user'}`,
        avatar: `https://ui-avatars.com/api/?name=${encodeURIComponent(authUser.email || 'User')}&background=16a34a&color=fff`,
        bio: '',
        city: '',
        ecoPoints: totalEcoPoints,
        badges: ['🌱 Eco Member'],
        createdAt: authUser.created_at,
        isRealAuth: true
      };
    }
    return null;
  }, [isAuthenticated, profile, authUser, totalEcoPoints]);

  const [ecoActionsLoading, setEcoActionsLoading] = useState(false);
  const [ecoActionsError, setEcoActionsError] = useState(null);
  const lastActionSubRef = useRef({ key: '', time: 0 });

  const setChallenges = useCallback((updater) => {
    setChallengesMap(prev => {
      const currentList = prev[currentUserId] || prev.guest || INITIAL_CHALLENGES;
      const nextList = typeof updater === 'function' ? updater(currentList) : updater;
      const nextMap = { ...prev, [currentUserId]: nextList };
      try {
        localStorage.setItem('eco_challenges_map', JSON.stringify(nextMap));
      } catch (e) {
        console.warn('Could not persist challenges map to localStorage', e);
      }
      return nextMap;
    });
  }, [currentUserId]);

  const setEcoActions = useCallback((updater) => {
    setEcoActionsMap(prev => {
      const currentList = prev[currentUserId] || (currentUserId === 'guest' ? INITIAL_ACTIONS : []);
      const nextList = typeof updater === 'function' ? updater(currentList) : updater;
      const nextMap = { ...prev, [currentUserId]: nextList };
      try {
        localStorage.setItem('eco_actions_map', JSON.stringify(nextMap));
      } catch (e) {
        console.warn('Could not persist eco actions map to localStorage', e);
      }
      return nextMap;
    });
  }, [currentUserId]);

  // Real-time Community Feed State & Range-Based Pagination
  const [posts, setPosts] = useState(() => (!isSupabaseConfigured || !supabase) ? INITIAL_POSTS : []);
  const [postsLoading, setPostsLoading] = useState(isSupabaseConfigured);
  const [postsLoadingMore, setPostsLoadingMore] = useState(false);
  const [postsPage, setPostsPage] = useState(0);
  const [hasMorePosts, setHasMorePosts] = useState(true);
  const [postsError, setPostsError] = useState(null);
  const [isDemoMode, setIsDemoMode] = useState(!isSupabaseConfigured);

  // Persistent Saved Posts State
  const [savedPostIds, setSavedPostIds] = useState(() => {
    try {
      const stored = localStorage.getItem('nisarg_saved_post_ids');
      return stored ? new Set(JSON.parse(stored)) : new Set();
    } catch {
      return new Set();
    }
  });
  const inFlightSaveIdsRef = useRef(new Set());
  const [savedPosts, setSavedPosts] = useState([]);
  const [savedPostsLoading, setSavedPostsLoading] = useState(false);
  const [savedPostsError, setSavedPostsError] = useState(null);

  // Sync savedPostIds to localStorage
  useEffect(() => {
    try {
      localStorage.setItem('nisarg_saved_post_ids', JSON.stringify(Array.from(savedPostIds)));
    } catch (e) {
      console.warn('Failed to persist savedPostIds to localStorage', e);
    }
  }, [savedPostIds]);

  // Persistent Likes State (Set of post IDs liked by current user)
  const [likedPostIds, setLikedPostIds] = useState(new Set());

  // Social Graph / Follows State (Set of profile IDs followed by current user)
  const [followingUserIds, setFollowingUserIds] = useState(new Set());
  const [userFollowCounts, setUserFollowCounts] = useState({ followersCount: 0, followingCount: 0 });

  // Community Issues State (for Nisarg Pulse & Environmental Reports)
  const [issues, setIssues] = useState(() => {
    try {
      const local = localStorage.getItem('eco_reported_issues');
      const parsedLocal = local ? JSON.parse(local) : [];
      return [...parsedLocal, ...INITIAL_ISSUES];
    } catch {
      return INITIAL_ISSUES;
    }
  });
  const [issuesLoading, setIssuesLoading] = useState(isSupabaseConfigured);
  const [issuesError, setIssuesError] = useState(null);

  const [campaignsMap, setCampaignsMap] = useState(() => {
    try {
      const saved = localStorage.getItem('eco_campaigns_map');
      if (saved) return JSON.parse(saved);
      const legacy = localStorage.getItem('eco_campaigns');
      return legacy ? { guest: JSON.parse(legacy) } : {};
    } catch {
      return {};
    }
  });

  // Persistent local comments store for offline/demo/seed posts
  const [localCommentsMap, setLocalCommentsMap] = useState(() => {
    try {
      const saved = localStorage.getItem('eco_comments_map');
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  const campaigns = useMemo(() => {
    return campaignsMap[currentUserId] || campaignsMap.guest || INITIAL_CAMPAIGNS;
  }, [campaignsMap, currentUserId]);

  const setCampaigns = useCallback((updater) => {
    setCampaignsMap(prev => {
      const currentList = prev[currentUserId] || prev.guest || INITIAL_CAMPAIGNS;
      const nextList = typeof updater === 'function' ? updater(currentList) : updater;
      const nextMap = { ...prev, [currentUserId]: nextList };
      try {
        localStorage.setItem('eco_campaigns_map', JSON.stringify(nextMap));
      } catch (e) {
        console.warn('Could not persist campaigns map to localStorage', e);
      }
      return nextMap;
    });
  }, [currentUserId]);

  // Instagram-style Community Stories State (24-hour visual environmental updates)
  const [stories, setStories] = useState(() => {
    try {
      const saved = sessionStorage.getItem('eco_community_stories');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // ignore session error
    }
    return INITIAL_STORIES;
  });

  const markStorySeen = useCallback((storyId) => {
    if (!storyId) return;
    setStories(prev => {
      const updated = prev.map(s => s.id === storyId ? { ...s, hasUnseen: false } : s);
      try {
        sessionStorage.setItem('eco_community_stories', JSON.stringify(updated));
      } catch {
        // ignore storage error
      }
      return updated;
    });
  }, []);

  const addStory = useCallback(({ imageUrl, caption, location, category }) => {
    const authorName = activeUser?.name || profile?.full_name || profile?.username || 'You';
    const authorHandle = activeUser?.username || (profile?.username ? `@${profile.username}` : '@you');
    const authorAvatar = activeUser?.avatar || profile?.avatar_url || `https://ui-avatars.com/api/?name=${encodeURIComponent(authorName)}&background=059669&color=fff`;

    const newStory = {
      id: `story-user-${Date.now()}`,
      userId: currentUserId || 'current-user',
      userName: authorName,
      userUsername: authorHandle,
      userAvatar: authorAvatar,
      location: location?.trim() || 'Pune, Maharashtra',
      category: category?.trim() || '🌱 Eco Action',
      imageUrl,
      caption: caption?.trim() || '',
      createdAt: new Date().toISOString(),
      hasUnseen: true,
      isUserStory: true,
      isSessionPreview: true
    };

    setStories(prev => {
      const updated = [newStory, ...prev];
      try {
        sessionStorage.setItem('eco_community_stories', JSON.stringify(updated));
      } catch {
        // ignore storage error
      }
      return updated;
    });

    return newStory;
  }, [activeUser, profile, currentUserId]);

  const [theme, setTheme] = useState(() => {
    try {
      const saved = localStorage.getItem('eco_theme');
      return saved || 'light';
    } catch {
      return 'light';
    }
  });

  const [notifications, setNotifications] = useState([]);
  const [isActionModalOpen, setActionModalOpen] = useState(false);
  const [isReportModalOpen, setReportModalOpen] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem('eco_theme', theme);
    } catch (e) {
      console.warn('Could not persist theme to localStorage', e);
    }
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [theme]);

  // Notifications (Transient toasts)
  const addNotification = useCallback((message) => {
    const newNotif = { id: Date.now().toString(), message, read: false };
    setNotifications(prev => [newNotif, ...prev]);
    setTimeout(() => {
      setNotifications(prev => prev.filter(n => n.id !== newNotif.id));
    }, 5000);
  }, []);

  // Persistent User Inbox Notifications
  const [inboxNotifications, setInboxNotifications] = useState([]);
  const [notificationsLoading, setNotificationsLoading] = useState(false);
  const [notificationsError, setNotificationsError] = useState(null);

  const fetchUserNotifications = useCallback(async () => {
    if (!activeUser?.id) {
      setInboxNotifications([]);
      return;
    }
    setNotificationsLoading(true);
    setNotificationsError(null);
    try {
      const data = await fetchDbNotifications(activeUser.id);
      setInboxNotifications(data || []);
    } catch (err) {
      console.error('[AppContext fetchUserNotifications error]:', err);
      setNotificationsError(err);
    } finally {
      setNotificationsLoading(false);
    }
  }, [activeUser?.id]);

  useEffect(() => {
    fetchUserNotifications();
  }, [fetchUserNotifications]);

  const unreadNotificationsCount = useMemo(() => {
    return inboxNotifications.filter(n => !n.is_read).length;
  }, [inboxNotifications]);

  const markNotificationAsRead = useCallback(async (notificationId) => {
    if (!notificationId || !activeUser?.id) return;
    setInboxNotifications(prev =>
      prev.map(n => n.id === notificationId ? { ...n, is_read: true } : n)
    );
    await markDbNotificationAsRead(notificationId, activeUser.id);
  }, [activeUser?.id]);

  const markAllNotificationsAsRead = useCallback(async () => {
    if (!activeUser?.id) return;
    setInboxNotifications(prev =>
      prev.map(n => ({ ...n, is_read: true }))
    );
    await markAllDbNotificationsAsRead(activeUser.id);
  }, [activeUser?.id]);

  const createInboxNotification = useCallback(async (payload) => {
    try {
      const res = await createDbNotification(payload);
      if (payload.userId === activeUser?.id && res.data) {
        setInboxNotifications(prev => [res.data, ...prev]);
      }
      return res;
    } catch (err) {
      console.warn('[AppContext createInboxNotification warning]:', err);
      return { error: err };
    }
  }, [activeUser?.id]);

  const FEED_PAGE_SIZE = 10;

  // Fetch real posts from Supabase ordered newest first with range-based pagination
  const fetchPosts = useCallback(async (options = {}) => {
    const isRefresh = typeof options === 'boolean' ? options : Boolean(options.isRefresh);
    const targetPage = typeof options === 'object' && typeof options.page === 'number' ? options.page : 0;
    const isFirstPage = targetPage === 0;

    if (!isSupabaseConfigured || !supabase) {
      if (isFirstPage) {
        setPosts(INITIAL_POSTS.slice(0, FEED_PAGE_SIZE));
        setHasMorePosts(INITIAL_POSTS.length > FEED_PAGE_SIZE);
        setPostsPage(0);
      } else {
        const start = targetPage * FEED_PAGE_SIZE;
        const end = start + FEED_PAGE_SIZE;
        const nextBatch = INITIAL_POSTS.slice(start, end);
        setPosts(prev => {
          const map = new Map(prev.map(p => [p.id, p]));
          nextBatch.forEach(p => map.set(p.id, p));
          return Array.from(map.values());
        });
        setHasMorePosts(end < INITIAL_POSTS.length);
        setPostsPage(targetPage);
      }
      setIsDemoMode(true);
      setPostsLoading(false);
      setPostsLoadingMore(false);
      return;
    }

    if (isFirstPage || isRefresh) {
      setPostsLoading(true);
      setPostsError(null);
    } else {
      setPostsLoadingMore(true);
    }

    const rangeStart = targetPage * FEED_PAGE_SIZE;
    const rangeEnd = rangeStart + FEED_PAGE_SIZE - 1;

    try {
      // First attempt querying posts with likes and comments relationships within pagination range
      let queryRes = await supabase
        .from('posts')
        .select(`
          id,
          author_id,
          content,
          image_url,
          category,
          language,
          created_at,
          profiles (
            id,
            username,
            full_name,
            avatar_url
          ),
          likes (
            id,
            user_id
          ),
          comments (
            id
          )
        `)
        .order('created_at', { ascending: false })
        .range(rangeStart, rangeEnd);

      // If likes or comments relations do not exist yet in schema cache, fallback to base query
      if (queryRes.error && (
        queryRes.error.code === 'PGRST200' || 
        queryRes.error.code === 'PGRST205' ||
        queryRes.error.message?.includes('likes') || 
        queryRes.error.message?.includes('comments')
      )) {
        queryRes = await supabase
          .from('posts')
          .select(`
            id,
            author_id,
            content,
            image_url,
            category,
            language,
            created_at,
            profiles (
              id,
              username,
              full_name,
              avatar_url
            )
          `)
          .order('created_at', { ascending: false })
          .range(rangeStart, rangeEnd);
      }

      const { data, error } = queryRes;

      if (error) {
        if (error.code === '42P01') {
          console.warn('Posts table not found in Supabase. Using demo posts as fallback.');
          setPosts(INITIAL_POSTS.slice(0, FEED_PAGE_SIZE));
          setIsDemoMode(true);
          setPostsError('Database table "posts" not found. Please run the Phase 3 SQL migration script in your Supabase SQL Editor.');
        } else {
          console.error('Error fetching community posts:', error.message);
          setPostsError(getPostErrorMessage(error, 'Failed to fetch community posts.'));
        }
        return;
      }

      const rows = data || [];
      const formatted = rows.map(row => formatSupabasePost(row));

      if (isFirstPage) {
        const uniquePostsMap = new Map();
        formatted.forEach(p => uniquePostsMap.set(p.id, p));
        setPosts(Array.from(uniquePostsMap.values()));
        setPostsPage(0);
      } else {
        setPosts(prev => {
          const map = new Map(prev.map(p => [p.id, p]));
          formatted.forEach(p => map.set(p.id, p));
          return Array.from(map.values());
        });
        setPostsPage(targetPage);
      }

      setHasMorePosts(rows.length >= FEED_PAGE_SIZE);
      setIsDemoMode(false);
      setPostsError(null);
    } catch (err) {
      console.error('Unexpected error loading community feed:', err);
      setPostsError(getPostErrorMessage(err, 'Failed to load community feed.'));
    } finally {
      setPostsLoading(false);
      setPostsLoadingMore(false);
    }
  }, []);

  // Load more posts for range-based pagination
  const loadMorePosts = useCallback(async () => {
    if (!hasMorePosts || postsLoading || postsLoadingMore) return;
    await fetchPosts({ page: postsPage + 1 });
  }, [hasMorePosts, postsLoading, postsLoadingMore, postsPage, fetchPosts]);

  // Load posts on mount
  useEffect(() => {
    fetchPosts({ page: 0 });
  }, [fetchPosts]);

  // Sync user's saved post IDs whenever authenticated user changes (mount, login, logout, switch)
  useEffect(() => {
    let ignore = false;

    async function loadUserBookmarkIds() {
      if (!activeUser?.id || !isSupabaseConfigured || !supabase) {
        if (!ignore) {
          setSavedPostIds(new Set());
          setSavedPosts([]);
        }
        return;
      }

      try {
        const { data, error } = await supabase
          .from('saved_posts')
          .select('post_id')
          .eq('user_id', activeUser.id);

        if (ignore) return;
        if (error) {
          // If table does not exist yet, don't spam errors
          const isTableMissing = error.code === '42P01' || error.code === 'PGRST205' || error.message?.includes('could not find the table');
          if (!isTableMissing) {
            console.error('Error fetching bookmark IDs:', error.message);
          }
          return;
        }

        const ids = new Set((data || []).map(r => r.post_id));
        setSavedPostIds(ids);
      } catch (err) {
        console.error('Unexpected error loading saved post IDs:', err);
      }
    }

    loadUserBookmarkIds();

    return () => {
      ignore = true;
    };
  }, [activeUser]);

  // Sync user's liked post IDs whenever authenticated user changes (mount, login, logout, switch)
  useEffect(() => {
    let ignore = false;

    async function loadUserLikedIds() {
      if (!activeUser?.id || !isSupabaseConfigured || !supabase) {
        if (!ignore) {
          setLikedPostIds(new Set());
        }
        return;
      }

      try {
        const { data, error } = await supabase
          .from('likes')
          .select('post_id')
          .eq('user_id', activeUser.id);

        if (ignore) return;
        if (error) {
          const isTableMissing = error.code === '42P01' || error.code === 'PGRST205' || error.message?.includes('could not find the table');
          if (!isTableMissing) {
            console.error('Error fetching liked post IDs:', error.message);
          }
          return;
        }

        const ids = new Set((data || []).map(r => r.post_id));
        setLikedPostIds(ids);
      } catch (err) {
        console.error('Unexpected error loading liked post IDs:', err);
      }
    }

    loadUserLikedIds();

    return () => {
      ignore = true;
    };
  }, [activeUser]);

  // Sync user's followed accounts and follow counts whenever authenticated user changes
  useEffect(() => {
    let ignore = false;

    async function loadUserFollowing() {
      if (!activeUser?.id || !isSupabaseConfigured || !supabase) {
        if (!ignore) {
          setFollowingUserIds(new Set());
          setUserFollowCounts({ followersCount: 0, followingCount: 0 });
        }
        return;
      }

      try {
        const [followingRes, followersCountRes, followingCountRes] = await Promise.all([
          supabase
            .from('follows')
            .select('following_id')
            .eq('follower_id', activeUser.id),
          supabase
            .from('follows')
            .select('*', { count: 'exact', head: true })
            .eq('following_id', activeUser.id),
          supabase
            .from('follows')
            .select('*', { count: 'exact', head: true })
            .eq('follower_id', activeUser.id)
        ]);

        if (ignore) return;

        if (followingRes.error) {
          const isTableMissing = followingRes.error.code === '42P01' || 
            followingRes.error.code === 'PGRST205' || 
            followingRes.error.message?.includes('could not find the table');
          if (!isTableMissing) {
            console.error('Error fetching followed user IDs:', followingRes.error.message);
          }
        } else {
          const ids = new Set((followingRes.data || []).map(r => r.following_id));
          setFollowingUserIds(ids);
        }

        setUserFollowCounts({
          followersCount: followersCountRes.count ?? 0,
          followingCount: followingCountRes.count ?? 0,
        });
      } catch (err) {
        console.error('Unexpected error loading following data:', err);
      }
    }

    loadUserFollowing();

    return () => {
      ignore = true;
    };
  }, [activeUser?.id]);

  // Fetch verified community issues from Supabase with graceful fallback
  const fetchIssues = useCallback(async () => {
    if (!isSupabaseConfigured || !supabase) {
      try {
        const local = localStorage.getItem('eco_reported_issues');
        const parsedLocal = local ? JSON.parse(local) : [];
        setIssues([...parsedLocal, ...INITIAL_ISSUES]);
      } catch {
        setIssues(INITIAL_ISSUES);
      }
      setIssuesLoading(false);
      return;
    }

    setIssuesLoading(true);
    setIssuesError(null);

    try {
      let queryRes = await supabase
        .from('issues')
        .select(`
          id,
          reporter_id,
          category,
          description,
          image_url,
          location_lat,
          location_lng,
          status,
          created_at,
          profiles (
            full_name,
            username,
            avatar_url
          )
        `)
        .order('created_at', { ascending: false });

      if (queryRes.error && (
        queryRes.error.code === 'PGRST200' || 
        queryRes.error.code === 'PGRST205' ||
        queryRes.error.message?.includes('profiles')
      )) {
        queryRes = await supabase
          .from('issues')
          .select(`
            id,
            reporter_id,
            category,
            description,
            image_url,
            location_lat,
            location_lng,
            status,
            created_at
          `)
          .order('created_at', { ascending: false });
      }

      const { data, error } = queryRes;
      if (error) {
        if (error.code === '42P01') {
          console.warn('Issues table not yet migrated in Supabase. Using local & seed community issues.');
          try {
            const local = localStorage.getItem('eco_reported_issues');
            const parsedLocal = local ? JSON.parse(local) : [];
            setIssues([...parsedLocal, ...INITIAL_ISSUES]);
          } catch {
            setIssues(INITIAL_ISSUES);
          }
          setIssuesError('Issues table is awaiting SQL migration in Supabase. Displaying local verified issues.');
        } else {
          setIssuesError(getIssueErrorMessage(error));
        }
        return;
      }

      const formattedSupabase = (data || []).map(formatSupabaseIssue);
      const combined = [...formattedSupabase];
      const seenIds = new Set(combined.map(i => i.id));
      INITIAL_ISSUES.forEach(seed => {
        if (!seenIds.has(seed.id)) {
          combined.push(seed);
        }
      });

      setIssues(combined);
      setIssuesError(null);
    } catch (err) {
      console.warn('Error loading issues from Supabase:', err);
      setIssuesError(getIssueErrorMessage(err));
    } finally {
      setIssuesLoading(false);
    }
  }, []);

  // Sync issues on mount and establish real-time subscription if configured
  useEffect(() => {
    fetchIssues();

    if (!isSupabaseConfigured || !supabase) return;

    let channel;
    try {
      channel = supabase
        .channel('public:issues')
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'issues' },
          (payload) => {
            if (payload.eventType === 'INSERT') {
              const newIssue = formatSupabaseIssue(payload.new);
              setIssues(prev => [newIssue, ...prev.filter(i => i.id !== newIssue.id)]);
            } else if (payload.eventType === 'UPDATE') {
              const updated = formatSupabaseIssue(payload.new);
              setIssues(prev => prev.map(i => i.id === updated.id ? updated : i));
            } else if (payload.eventType === 'DELETE') {
              setIssues(prev => prev.filter(i => i.id !== payload.old?.id));
            }
          }
        )
        .subscribe();
    } catch (e) {
      console.warn('Could not establish issues realtime channel:', e);
    }

    return () => {
      if (channel) {
        supabase.removeChannel(channel).catch(() => {});
      }
    };
  }, [fetchIssues]);

  // Fetch campaigns from Supabase with live participant counts and join statuses
  const fetchCampaigns = useCallback(async () => {
    if (!isSupabaseConfigured || !supabase) return;

    try {
      let queryRes = await supabase
        .from('campaigns')
        .select(`
          id,
          title,
          description,
          category,
          goal,
          image_url,
          creator_id,
          created_at,
          campaign_participants (
            user_id
          ),
          profiles:profiles!campaigns_creator_id_fkey (
            full_name,
            username
          )
        `)
        .order('created_at', { ascending: false });

      if (queryRes.error && (queryRes.error.code === 'PGRST201' || queryRes.error.code === 'PGRST200' || queryRes.error.message?.includes('profiles') || queryRes.error.code === '42703')) {
        queryRes = await supabase
          .from('campaigns')
          .select(`
            id,
            title,
            description,
            goal,
            image_url,
            creator_id,
            created_at,
            campaign_participants (
              user_id
            )
          `)
          .order('created_at', { ascending: false });
      }

      const { data, error } = queryRes;

      if (error) {
        if (error.code !== '42P01') {
          console.warn('Error querying campaigns from Supabase:', error.message);
        }
        return;
      }

      if (data && data.length > 0) {
        const formatted = data.map(row => formatSupabaseCampaign(row, activeUser?.id));
        setCampaigns(prev => {
          const liveIds = new Set(formatted.map(f => f.id));
          const existingMock = prev.filter(c => !liveIds.has(c.id));
          return [...formatted, ...existingMock];
        });
      }
    } catch (err) {
      console.warn('Unexpected error loading campaigns:', err);
    }
  }, [activeUser?.id, setCampaigns]);

  // Fetch challenges and user participation from Supabase
  const fetchChallenges = useCallback(async () => {
    if (!isSupabaseConfigured || !supabase) return;

    setChallengesLoading(true);
    setChallengesError(null);

    try {
      // 1. Query challenges table
      const { data: challengesData, error: challengesErr } = await supabase
        .from('challenges')
        .select('*')
        .order('id', { ascending: true });

      if (challengesErr) {
        if (challengesErr.code !== '42P01') {
          console.warn('[Challenges] Error querying challenges from Supabase:', challengesErr.message);
          setChallengesError(challengesErr.message);
        }
        return;
      }

      // 2. Query user_challenges if signed in
      let userChallengesMap = new Map();
      if (activeUser?.id) {
        try {
          const { data: partData, error: partErr } = await supabase
            .from('user_challenges')
            .select('*')
            .eq('user_id', activeUser.id);

          if (!partErr && partData) {
            partData.forEach(p => userChallengesMap.set(p.challenge_id, p));
          }
        } catch (partCatch) {
          console.warn('[Challenges] Error querying user_challenges:', partCatch);
        }
      }

      // 3. Format challenges with participation
      if (challengesData && challengesData.length > 0) {
        setChallenges(prev => {
          const prevMap = new Map((prev || []).map(p => [p.id, p]));
          return challengesData.map(row => {
            const part = userChallengesMap.get(row.id);
            const prevItem = prevMap.get(row.id);
            return {
              id: row.id,
              title: row.title,
              description: row.description,
              difficulty: row.difficulty || 'Medium',
              duration: row.duration || '7 Days',
              ecoPoints: row.eco_points ?? row.ecoPoints ?? 50,
              target: row.target || 1,
              icon: row.icon || 'Trophy',
              category: row.category || 'General',
              isActive: row.is_active !== undefined ? Boolean(row.is_active) : (row.isActive !== undefined ? Boolean(row.isActive) : true),
              isJoined: part ? true : (!activeUser?.id && prevItem ? prevItem.isJoined : false),
              progress: part ? part.progress : (!activeUser?.id && prevItem ? prevItem.progress : 0),
              isCompleted: part ? part.is_completed : (!activeUser?.id && prevItem ? prevItem.isCompleted : false),
              joinedAt: part?.joined_at || (!activeUser?.id && prevItem ? prevItem.joinedAt : null),
              completedAt: part?.completed_at || (!activeUser?.id && prevItem ? prevItem.completedAt : null),
              isRealSupabase: true
            };
          });
        });
      }
    } catch (err) {
      console.warn('[Challenges] Unexpected error loading challenges:', err);
      setChallengesError(err.message || 'Failed to load challenges.');
    } finally {
      setChallengesLoading(false);
    }
  }, [activeUser?.id, setChallenges]);

  // Fetch logged eco-actions for the authenticated user from Supabase
  const fetchEcoActions = useCallback(async () => {
    if (!activeUser?.id) {
      setEcoActionsLoading(false);
      return;
    }

    if (!isSupabaseConfigured || !supabase) {
      setEcoActionsLoading(false);
      return;
    }

    setEcoActionsLoading(true);
    setEcoActionsError(null);

    try {
      const { data, error } = await supabase
        .from('eco_actions')
        .select('id, user_id, action_type, points_earned, is_verified, created_at')
        .eq('user_id', activeUser.id)
        .order('created_at', { ascending: false });

      if (error) {
        if (error.code === '42P01') {
          console.warn('eco_actions table not found in Supabase.');
          setEcoActionsError('Database table "eco_actions" not found. Please run the SQL migration script.');
        } else {
          console.error('Error querying eco_actions from Supabase:', error.message);
          setEcoActionsError(error.message || 'Failed to load eco actions.');
        }
        return;
      }

      const formatted = (data || []).map(formatSupabaseEcoAction);
      setEcoActions(prev => {
        const remoteIds = new Set(formatted.map(f => f.id));
        const localOnly = (Array.isArray(prev) ? prev : []).filter(a => !remoteIds.has(a.id) && !a.isRealSupabase);
        return [...formatted, ...localOnly];
      });
      setEcoActionsError(null);
    } catch (err) {
      console.error('Unexpected error loading eco-actions:', err);
      setEcoActionsError(err.message || 'Failed to load eco-actions.');
    } finally {
      setEcoActionsLoading(false);
    }
  }, [activeUser?.id, setEcoActions]);

  // Load campaigns and challenges on mount
  useEffect(() => {
    fetchCampaigns();
    fetchChallenges();
  }, [fetchCampaigns, fetchChallenges]);

  // Reload challenges and eco-actions when authenticated user is established
  useEffect(() => {
    if (activeUser?.id) {
      fetchEcoActions();
      fetchChallenges();
    }
  }, [activeUser?.id, fetchEcoActions, fetchChallenges]);

  // Fetch full saved posts list from Supabase for SavedPosts page
  const fetchSavedPosts = useCallback(async () => {
    if (!activeUser?.id || !isSupabaseConfigured || !supabase) {
      setSavedPosts([]);
      setSavedPostsLoading(false);
      return;
    }

    setSavedPostsLoading(true);
    setSavedPostsError(null);

    try {
      let queryRes = await supabase
        .from('saved_posts')
        .select(`
          id,
          created_at,
          post:posts (
            id,
            author_id,
            content,
            image_url,
            category,
            language,
            created_at,
            profiles (
              id,
              username,
              full_name,
              avatar_url
            ),
            likes (
              id,
              user_id
            ),
            comments (
              id
            )
          )
        `)
        .eq('user_id', activeUser.id)
        .order('created_at', { ascending: false });

      if (queryRes.error && (
        queryRes.error.code === 'PGRST200' || 
        queryRes.error.code === 'PGRST205' ||
        queryRes.error.message?.includes('likes') || 
        queryRes.error.message?.includes('comments')
      )) {
        queryRes = await supabase
          .from('saved_posts')
          .select(`
            id,
            created_at,
            post:posts (
              id,
              author_id,
              content,
              image_url,
              category,
              language,
              created_at,
              profiles (
                id,
                username,
                full_name,
                avatar_url
              )
            )
          `)
          .eq('user_id', activeUser.id)
          .order('created_at', { ascending: false });
      }

      const { data, error } = queryRes;

      if (error) {
        const isTableMissing = error.code === '42P01' || error.code === 'PGRST205' || error.message?.includes('could not find the table');
        if (isTableMissing) {
          console.warn('saved_posts table not found in Supabase.');
          setSavedPostsError('Database table "saved_posts" not found. Please run the Phase 4 SQL migration script in your Supabase SQL Editor.');
        } else {
          setSavedPostsError(getSavedPostErrorMessage(error, 'Failed to fetch saved posts.'));
        }
        return;
      }

      // Filter out posts that might have been deleted from posts table
      const validPosts = (data || [])
        .filter(row => row.post !== null && row.post !== undefined)
        .map(row => formatSupabasePost(row.post, true));

      setSavedPosts(validPosts);
      setSavedPostIds(new Set(validPosts.map(p => p.id)));
      setSavedPostsError(null);
    } catch (err) {
      console.error('Unexpected error fetching saved posts:', err);
      setSavedPostsError(getSavedPostErrorMessage(err, 'Failed to load saved posts.'));
    } finally {
      setSavedPostsLoading(false);
    }
  }, [activeUser]);

  // Upload an image attachment for a post to Supabase Storage
  const uploadPostImage = async (file) => {
    if (!supabase || !activeUser?.id) {
      throw new Error('You must be signed in to upload photos.');
    }

    const ALLOWED_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
    if (!file || !ALLOWED_MIME_TYPES.includes(file.type)) {
      throw new Error('Please select a valid image file (JPEG, PNG, WEBP, GIF). SVG files are not permitted for security.');
    }

    const MAX_SIZE = 10 * 1024 * 1024; // 10 MB limit
    if (file.size > MAX_SIZE) {
      throw new Error('Image size exceeds 10 MB. Please select a smaller photo.');
    }

    const fileExt = file.name.split('.').pop()?.toLowerCase() || 'jpg';
    const sanitizedExt = fileExt.replace(/[^a-z0-9]/g, '') || 'jpg';
    if (sanitizedExt === 'svg') {
      throw new Error('SVG files are not permitted for security.');
    }
    const fileName = `post_${Date.now()}_${Math.floor(1000 + Math.random() * 9000)}.${sanitizedExt}`;
    const filePath = `${activeUser.id}/${fileName}`;

    let activeBucket = 'posts';
    let uploadRes = await supabase.storage
      .from('posts')
      .upload(filePath, file, { cacheControl: '3600', upsert: true });

    // Fallback to 'images' bucket if 'posts' bucket does not exist
    if (uploadRes.error) {
      const isNotFound = 
        uploadRes.error.message?.toLowerCase().includes('bucket not found') ||
        uploadRes.error.statusCode === '404' ||
        uploadRes.error.error === 'Bucket not found';

      if (isNotFound) {
        const fallbackRes = await supabase.storage
          .from('images')
          .upload(filePath, file, { cacheControl: '3600', upsert: true });

        if (!fallbackRes.error) {
          uploadRes = fallbackRes;
          activeBucket = 'images';
        }
      }
    }

    if (uploadRes.error) {
      throw new Error(getPostErrorMessage(uploadRes.error, 'Failed to upload photo to Supabase Storage.'));
    }

    const { data: publicUrlData } = supabase.storage
      .from(activeBucket)
      .getPublicUrl(filePath);

    return publicUrlData?.publicUrl || null;
  };

  // Dispatch notifications when users are @mentioned in a post
  const dispatchPostMentionNotifications = useCallback(async (targetPost, content) => {
    try {
      const mentions = extractMentions(content);
      if (!mentions || mentions.length === 0) return;

      // Deduplicate mentions within this post (case-insensitive)
      const uniqueHandles = Array.from(new Set(mentions.map(h => h.toLowerCase())));
      const myUsername = (activeUser?.username || '').replace(/^@/, '').toLowerCase();

      for (const handle of uniqueHandles) {
        // Exclude self-mention immediately
        if (handle === myUsername) continue;

        if (isSupabaseConfigured && supabase) {
          // In database-backed mode, invoke verified server-side RPC function.
          // The function validates that caller authored targetPost.id and that
          // @handle is genuinely in the post text.
          sendMentionNotification({
            postId: targetPost.id,
            commentId: null,
            username: handle,
          }).catch(() => {});
        } else {
          // Fallback in demo / session mode
          const loadedAuthor = posts.map(p => p.author).find(
            a => a?.username?.replace(/^@/, '')?.toLowerCase() === handle
          );
          if (loadedAuthor?.id && loadedAuthor.id !== activeUser?.id) {
            createDbNotification({
              userId: loadedAuthor.id,
              actorId: activeUser.id,
              type: 'mention',
              postId: targetPost.id,
              actor: {
                id: activeUser.id,
                name: activeUser.name,
                username: activeUser.username,
                avatar: activeUser.avatar,
              },
              post: {
                id: targetPost.id,
                content: targetPost.content,
                image_url: targetPost.image || targetPost.image_url,
              },
              message: `${activeUser.name || activeUser.username} mentioned you in a post: "${content.slice(0, 45)}"`,
            }).catch(() => {});
          }
        }
      }
    } catch (err) {
      console.warn('[dispatchPostMentionNotifications warning]:', err);
    }
  }, [activeUser, posts]);

  // Add / publish a post
  const addPost = async (contentOrObj, maybeCategory, maybeImage) => {
    if (!activeUser) {
      addNotification('Please sign in to publish a post.');
      return { data: null, error: new Error('Please sign in to publish a post.') };
    }

    let content, category, imageFile, imageUrl, location;
    if (typeof contentOrObj === 'object' && contentOrObj !== null) {
      content = contentOrObj.content;
      category = contentOrObj.category || 'General';
      imageFile = contentOrObj.imageFile || null;
      imageUrl = contentOrObj.imageUrl || null;
      location = contentOrObj.location || null;
    } else {
      content = contentOrObj;
      category = maybeCategory || 'General';
      if (typeof maybeImage === 'string') {
        imageUrl = maybeImage;
      } else if (maybeImage instanceof File || (maybeImage && maybeImage.name)) {
        imageFile = maybeImage;
      }
    }

    const trimmedContent = (content || '').trim();
    if (!trimmedContent) {
      return { data: null, error: new Error('Post content cannot be empty.') };
    }

    try {
      let finalImageUrl = imageUrl || null;
      if (imageFile) {
        finalImageUrl = await uploadPostImage(imageFile);
      }

      if (isSupabaseConfigured && supabase) {
        const { data, error } = await supabase
          .from('posts')
          .insert({
            author_id: activeUser.id,
            content: trimmedContent,
            category: category || 'General',
            image_url: finalImageUrl,
          })
          .select(`
            id,
            author_id,
            content,
            image_url,
            category,
            language,
            created_at,
            profiles (
              id,
              username,
              full_name,
              avatar_url
            )
          `)
          .single();

        if (error) {
          const formattedMsg = getPostErrorMessage(error);
          return { data: null, error: new Error(formattedMsg) };
        }

        const formatted = formatSupabasePost(data);
        if (location) {
          formatted.location = location;
        }

        // Prepend to posts state without duplicates
        setPosts(prev => {
          const map = new Map();
          map.set(formatted.id, formatted);
          prev.forEach(p => map.set(p.id, p));
          return Array.from(map.values());
        });

        setIsDemoMode(false);
        setPostsError(null);

        // Notify mentioned users in post
        dispatchPostMentionNotifications(formatted, trimmedContent);

        addNotification('Your post has been published successfully!');
        return { data: formatted, error: null };
      } else {
        // Fallback for unconfigured / demo mode
        const demoPost = {
          id: `demo_${Date.now()}`,
          authorId: activeUser.id,
          author: { name: activeUser.name, username: activeUser.username, avatar: activeUser.avatar },
          createdAt: new Date().toISOString(),
          category,
          content: trimmedContent,
          image: finalImageUrl,
          location: location || 'Pune, Maharashtra',
          likes: 0,
          comments: 0,
          isLiked: false,
          isSaved: false,
          isDemo: true,
        };
        setPosts(prev => [demoPost, ...prev]);

        // Notify mentioned users in demo post
        dispatchPostMentionNotifications(demoPost, trimmedContent);

        addNotification('Post published (Demo Mode)');
        return { data: demoPost, error: null };
      }
    } catch (err) {
      const formattedMsg = getPostErrorMessage(err);
      return { data: null, error: new Error(formattedMsg) };
    }
  };

  // Toggle saving / unsaving a post with Supabase persistence
  const toggleSavePost = async (postId) => {
    if (!postId) return { error: new Error('Post ID is required.') };

    if (!activeUser) {
      addNotification('Please sign in to bookmark posts.');
      return { error: new Error('User not authenticated') };
    }

    // Prevent duplicate concurrent requests for the same post ID
    if (inFlightSaveIdsRef.current.has(postId)) {
      return { error: null, inFlight: true };
    }
    inFlightSaveIdsRef.current.add(postId);

    const isCurrentlySaved = savedPostIds.has(postId);
    const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    const isSupabaseUuid = typeof postId === 'string' && UUID_REGEX.test(postId);

    try {
      if (!isCurrentlySaved) {
        // 1. Save post to Supabase if valid UUID
        if (isSupabaseConfigured && supabase && activeUser?.id && isSupabaseUuid) {
          const { error } = await supabase
            .from('saved_posts')
            .insert({
              user_id: activeUser.id,
              post_id: postId,
            });

          // Code 23505 is unique violation (already saved)
          if (error && error.code !== '23505') {
            const msg = getSavedPostErrorMessage(error, 'Failed to save post.');
            addNotification(msg);
            return { error };
          }
        }

        setSavedPostIds(prev => new Set([...prev, postId]));
        addNotification('Post saved to your bookmarks!');
        return { error: null, saved: true };
      } else {
        // 2. Unsave post from Supabase if valid UUID
        if (isSupabaseConfigured && supabase && activeUser?.id && isSupabaseUuid) {
          const { error } = await supabase
            .from('saved_posts')
            .delete()
            .eq('user_id', activeUser.id)
            .eq('post_id', postId);

          if (error) {
            const msg = getSavedPostErrorMessage(error, 'Failed to unsave post.');
            addNotification(msg);
            return { error };
          }
        }

        setSavedPostIds(prev => {
          const next = new Set(prev);
          next.delete(postId);
          return next;
        });
        setSavedPosts(prev => prev.filter(p => p.id !== postId));
        addNotification('Post removed from saved bookmarks.');
        return { error: null, saved: false };
      }
    } catch (err) {
      const msg = getSavedPostErrorMessage(err);
      addNotification(msg);
      return { error: err };
    } finally {
      inFlightSaveIdsRef.current.delete(postId);
    }
  };

  // Update a post (author-only)
  const updatePost = async (postId, updates = {}) => {
    if (!activeUser || !activeUser.id) {
      addNotification('You must be signed in to edit posts.');
      return { data: null, error: new Error('You must be signed in to edit posts.') };
    }

    if (!postId) {
      return { data: null, error: new Error('Post ID is required.') };
    }

    const trimmedContent = typeof updates.content === 'string' ? updates.content.trim() : null;
    if (trimmedContent === '') {
      addNotification('Post content cannot be empty.');
      return { data: null, error: new Error('Post content cannot be empty.') };
    }

    // Verify current user is author of the post
    const existingPost = posts.find(p => p.id === postId) || savedPosts.find(p => p.id === postId);
    const existingAuthorId = existingPost?.authorId || existingPost?.author?.id;
    if (existingAuthorId && existingAuthorId !== activeUser.id) {
      addNotification('You can only edit your own posts.');
      return { data: null, error: new Error('Unauthorized: only the author can edit this post.') };
    }

    // Payload to update in database
    const updatePayload = {};
    if (trimmedContent !== null) updatePayload.content = trimmedContent;
    if (updates.category) updatePayload.category = updates.category;
    if (updates.image !== undefined) updatePayload.image_url = updates.image;
    if (updates.image_url !== undefined) updatePayload.image_url = updates.image_url;
    if (updates.language) updatePayload.language = updates.language;

    // Snapshot for optimistic rollback
    const prevPosts = posts;
    const prevSavedPosts = savedPosts;

    const applyLocalUpdate = (list) =>
      list.map(p => {
        if (p.id === postId) {
          const nextImage = updates.image !== undefined 
            ? updates.image 
            : (updates.image_url !== undefined ? updates.image_url : (p.image || p.image_url));
          return {
            ...p,
            content: trimmedContent !== null ? trimmedContent : p.content,
            category: updates.category || p.category,
            image: nextImage,
            image_url: nextImage,
          };
        }
        return p;
      });

    setPosts(applyLocalUpdate);
    setSavedPosts(applyLocalUpdate);

    if (isSupabaseConfigured && supabase) {
      try {
        const { data, error } = await supabase
          .from('posts')
          .update(updatePayload)
          .eq('id', postId)
          .eq('author_id', activeUser.id)
          .select(`
            id,
            author_id,
            content,
            image_url,
            category,
            language,
            created_at,
            profiles (
              id,
              username,
              full_name,
              avatar_url
            )
          `)
          .single();

        if (error) {
          // Revert optimistic update
          setPosts(prevPosts);
          setSavedPosts(prevSavedPosts);
          const msg = getPostErrorMessage(error, 'Failed to update post.');
          addNotification(msg);
          return { data: null, error };
        }

        // Apply authoritative update from Supabase
        if (data) {
          const updatedFormatted = formatSupabasePost(data);
          setPosts(prev => prev.map(p => p.id === postId ? { ...p, ...updatedFormatted, likes: p.likes, comments: p.comments, isLiked: p.isLiked, isSaved: p.isSaved } : p));
          setSavedPosts(prev => prev.map(p => p.id === postId ? { ...p, ...updatedFormatted, likes: p.likes, comments: p.comments, isLiked: p.isLiked, isSaved: p.isSaved } : p));
        }

        addNotification('Post updated successfully!');
        return { data: { id: postId, ...updates }, error: null };
      } catch (err) {
        setPosts(prevPosts);
        setSavedPosts(prevSavedPosts);
        const msg = getPostErrorMessage(err, 'Failed to update post.');
        addNotification(msg);
        return { data: null, error: err };
      }
    } else {
      // Demo mode fallback
      addNotification('Post updated (Demo Mode)');
      return { data: { id: postId, ...updates }, error: null };
    }
  };

  // Delete a post
  const deletePost = async (postId) => {
    if (!activeUser) {
      addNotification('You must be signed in to delete posts.');
      return;
    }

    if (isSupabaseConfigured && supabase) {
      try {
        const { error } = await supabase
          .from('posts')
          .delete()
          .eq('id', postId)
          .eq('author_id', activeUser.id);

        if (error) {
          const formattedMsg = getPostErrorMessage(error, 'Failed to delete post.');
          addNotification(formattedMsg);
          return;
        }

        setPosts(prev => prev.filter(post => post.id !== postId));
        setSavedPostIds(prev => {
          const next = new Set(prev);
          next.delete(postId);
          return next;
        });
        setSavedPosts(prev => prev.filter(p => p.id !== postId));
        addNotification('Post deleted successfully.');
      } catch (err) {
        addNotification(`Error deleting post: ${err.message}`);
      }
    } else {
      setPosts(prev => prev.filter(post => post.id !== postId));
      setSavedPostIds(prev => {
        const next = new Set(prev);
        next.delete(postId);
        return next;
      });
      setSavedPosts(prev => prev.filter(p => p.id !== postId));
      addNotification('Post deleted.');
    }
  };

  const toggleTheme = () => {
    setTheme(prev => prev === 'light' ? 'dark' : 'light');
  };

  // Toggle liking / unliking a post with Supabase persistence
  const toggleLikePost = async (postId) => {
    if (!activeUser) {
      addNotification('Please sign in to like posts.');
      return { error: new Error('User not authenticated') };
    }

    const isCurrentlyLiked = likedPostIds.has(postId);

    if (!isCurrentlyLiked) {
      // 1. Like post in Supabase
      if (isSupabaseConfigured && supabase) {
        try {
          const { error } = await supabase
            .from('likes')
            .insert({
              user_id: activeUser.id,
              post_id: postId,
            });

          // Code 23505 is unique constraint violation (already liked)
          if (error && error.code !== '23505') {
            console.error('[Supabase likes.insert error]:', error);
            const msg = getLikeErrorMessage(error, 'Failed to like post.');
            addNotification(msg);
            return { error };
          }

          setLikedPostIds(prev => new Set([...prev, postId]));
          setPosts(prev => prev.map(p => p.id === postId ? { ...p, likes: (p.likes || 0) + 1 } : p));
          setSavedPosts(prev => prev.map(p => p.id === postId ? { ...p, likes: (p.likes || 0) + 1 } : p));

          // In database-backed mode, PostgreSQL trigger trg_notify_on_like
          // authoritatively creates the notification for the post author.
          return { error: null };
        } catch (err) {
          console.error('[Supabase toggleLikePost exception]:', err);
          const msg = getLikeErrorMessage(err);
          addNotification(msg);
          return { error: err };
        }
      } else {
        // Fallback for demo mode
        setLikedPostIds(prev => new Set([...prev, postId]));
        setPosts(prev => prev.map(p => p.id === postId ? { ...p, likes: (p.likes || 0) + 1 } : p));

        const targetPost = posts.find(p => p.id === postId);
        const postAuthorId = targetPost?.author?.id || targetPost?.author_id;
        if (postAuthorId && postAuthorId !== activeUser.id) {
          createDbNotification({
            userId: postAuthorId,
            actorId: activeUser.id,
            type: 'like',
            postId,
            actor: {
              id: activeUser.id,
              name: activeUser.name,
              username: activeUser.username,
              avatar: activeUser.avatar,
            },
            post: targetPost ? {
              id: targetPost.id,
              content: targetPost.content,
              image_url: targetPost.image || targetPost.image_url,
            } : null,
            message: `${activeUser.name || activeUser.username} liked your post`,
          }).catch(() => {});
        }

        return { error: null };
      }
    } else {
      // 2. Unlike post in Supabase
      if (isSupabaseConfigured && supabase) {
        try {
          const { error } = await supabase
            .from('likes')
            .delete()
            .eq('user_id', activeUser.id)
            .eq('post_id', postId);

          if (error) {
            console.error('[Supabase likes.delete error]:', error);
            const msg = getLikeErrorMessage(error, 'Failed to unlike post.');
            addNotification(msg);
            return { error };
          }

          setLikedPostIds(prev => {
            const next = new Set(prev);
            next.delete(postId);
            return next;
          });
          setPosts(prev => prev.map(p => p.id === postId ? { ...p, likes: Math.max(0, (p.likes || 0) - 1) } : p));
          setSavedPosts(prev => prev.map(p => p.id === postId ? { ...p, likes: Math.max(0, (p.likes || 0) - 1) } : p));
          return { error: null };
        } catch (err) {
          const msg = getLikeErrorMessage(err);
          addNotification(msg);
          return { error: err };
        }
      } else {
        setLikedPostIds(prev => {
          const next = new Set(prev);
          next.delete(postId);
          return next;
        });
        setPosts(prev => prev.map(p => p.id === postId ? { ...p, likes: Math.max(0, (p.likes || 0) - 1) } : p));
        return { error: null };
      }
    }
  };

  // Fetch comments for a specific post
  const fetchComments = useCallback(async (postId) => {
    if (!postId) return { data: [], error: null };

    const isValidUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(postId);
    const localComments = localCommentsMap[postId] || [];

    if (isSupabaseConfigured && supabase && isValidUuid) {
      let rawComments = null;
      let primaryError = null;

      // 1. Primary attempt: Explicit foreign key relationship (profiles!comments_author_id_fkey)
      try {
        let resA = await supabase
          .from('comments')
          .select(`
            id,
            post_id,
            author_id,
            content,
            parent_id,
            created_at,
            profiles:profiles!comments_author_id_fkey (
              id,
              username,
              full_name,
              avatar_url
            )
          `)
          .eq('post_id', postId)
          .order('created_at', { ascending: true });

        // If parent_id column does not exist yet, fallback to query without parent_id
        if (resA.error && (resA.error.code === '42703' || resA.error.message?.includes('parent_id'))) {
          resA = await supabase
            .from('comments')
            .select(`
              id,
              post_id,
              author_id,
              content,
              created_at,
              profiles:profiles!comments_author_id_fkey (
                id,
                username,
                full_name,
                avatar_url
              )
            `)
            .eq('post_id', postId)
            .order('created_at', { ascending: true });
        }

        if (!resA.error && resA.data) {
          rawComments = resA.data;
        } else {
          primaryError = resA.error;
        }
      } catch (errA) {
        primaryError = errA;
      }

      // 2. If primary attempt did not retrieve comments, fallback to flat query
      if (!rawComments) {
        try {
          let flatRes = await supabase
            .from('comments')
            .select('id, post_id, author_id, content, parent_id, created_at')
            .eq('post_id', postId)
            .order('created_at', { ascending: true });

          // Fallback if parent_id or author_id column is missing
          if (flatRes.error && (flatRes.error.code === '42703' || flatRes.error.message?.includes('parent_id') || flatRes.error.message?.includes('author_id'))) {
            flatRes = await supabase
              .from('comments')
              .select('id, post_id, author_id, content, created_at')
              .eq('post_id', postId)
              .order('created_at', { ascending: true });

            if (flatRes.error && (flatRes.error.code === '42703' || flatRes.error.message?.includes('author_id'))) {
              flatRes = await supabase
                .from('comments')
                .select('id, post_id, user_id, content, created_at')
                .eq('post_id', postId)
                .order('created_at', { ascending: true });
            }
          }

          if (flatRes.error) {
            console.error('[Supabase comments.select flat error]:', flatRes.error);
            const errToReport = flatRes.error || primaryError;
            const isTableMissing = errToReport.code === '42P01' || errToReport.code === 'PGRST205' || errToReport.message?.includes('could not find the table');
            if (isTableMissing) {
              return { 
                data: localComments, 
                error: new Error('Comments table not found in Supabase. Please run the Phase 5 migration script in your SQL Editor.') 
              };
            }
            return { data: localComments, error: new Error(getCommentErrorMessage(errToReport, 'Could not load comments.')) };
          }

          const commentsRows = flatRes.data || [];
          const authorIds = [...new Set(commentsRows.map(c => c.author_id || c.user_id).filter(Boolean))];

          let profilesMap = {};
          if (authorIds.length > 0) {
            try {
              const { data: profData } = await supabase
                .from('profiles')
                .select('id, username, full_name, avatar_url')
                .in('id', authorIds);

              if (profData) {
                profilesMap = Object.fromEntries(profData.map(p => [p.id, p]));
              }
            } catch (profErr) {
              console.warn('[Supabase profiles lookup warning]:', profErr);
            }
          }

          rawComments = commentsRows.map(row => ({
            ...row,
            profiles: profilesMap[row.author_id || row.user_id] || null,
          }));
        } catch (flatErr) {
          console.error('[Supabase flat fallback exception]:', flatErr);
          const finalErr = primaryError || flatErr;
          return { data: localComments, error: new Error(getCommentErrorMessage(finalErr, 'Could not load comments.')) };
        }
      }

      const formatted = (rawComments || []).map(row => {
        const profile = row.profiles || {};
        const authorId = row.author_id || row.user_id;
        const authorName = profile.full_name || profile.username || 'Eco Member';
        const authorHandle = profile.username ? `@${profile.username}` : `@member_${(authorId || '').slice(0, 6)}`;
        const authorAvatar = profile.avatar_url || `https://ui-avatars.com/api/?name=${encodeURIComponent(authorName)}&background=16a34a&color=fff`;

        return {
          id: row.id,
          postId: row.post_id,
          authorId,
          userId: authorId,
          content: row.content,
          parentId: row.parent_id || null,
          createdAt: row.created_at,
          author: {
            id: authorId,
            name: authorName,
            username: authorHandle,
            avatar: authorAvatar,
          },
          isRealSupabase: true,
        };
      });

      // Merge any local comments not yet present in remote
      const remoteIds = new Set(formatted.map(c => c.id));
      const merged = [...formatted, ...localComments.filter(c => !remoteIds.has(c.id))];

      return { data: merged, error: null };
    }

    // Demo/seed posts or offline mode
    return { data: localComments, error: null };
  }, [localCommentsMap]);

  // Helper to dispatch notifications for comments, replies, and mentions
  const dispatchCommentNotifications = useCallback((targetPostId, commentContent, parentCommentId, createdCommentId) => {
    try {
      const isDbBacked = Boolean(isSupabaseConfigured && supabase);
      const targetPost = posts.find(p => p.id === targetPostId) || savedPosts.find(p => p.id === targetPostId);
      const postAuthorId = targetPost?.author?.id || targetPost?.author_id;

      // In database-backed mode, PostgreSQL trigger trg_notify_on_comment
      // authoritatively creates comment and comment_reply notifications.
      // We only create comment/comment_reply notifications in demo / local fallback mode.
      if (!isDbBacked) {
        // 1. If this is a reply to another comment, notify the parent comment's author
        if (parentCommentId) {
          const localList = localCommentsMap[targetPostId] || [];
          const parentComment = localList.find(c => c.id === parentCommentId);
          const parentAuthorId = parentComment?.author?.id || parentComment?.authorId || parentComment?.author_id;
          if (parentAuthorId && parentAuthorId !== activeUser?.id) {
            createDbNotification({
              userId: parentAuthorId,
              actorId: activeUser.id,
              type: 'comment_reply',
              postId: targetPostId,
              commentId: createdCommentId,
              actor: {
                id: activeUser.id,
                name: activeUser.name,
                username: activeUser.username,
                avatar: activeUser.avatar,
              },
              post: targetPost ? {
                id: targetPost.id,
                content: targetPost.content,
                image_url: targetPost.image || targetPost.image_url,
              } : null,
              message: `${activeUser.name || activeUser.username} replied to your comment: "${commentContent.slice(0, 45)}"`,
            }).catch(() => {});
          }
        }

        // 2. Notify the post author (if not self and not already notified as parent author)
        if (postAuthorId && postAuthorId !== activeUser?.id) {
          createDbNotification({
            userId: postAuthorId,
            actorId: activeUser.id,
            type: 'comment',
            postId: targetPostId,
            commentId: createdCommentId,
            actor: {
              id: activeUser.id,
              name: activeUser.name,
              username: activeUser.username,
              avatar: activeUser.avatar,
            },
            post: targetPost ? {
              id: targetPost.id,
              content: targetPost.content,
              image_url: targetPost.image || targetPost.image_url,
            } : null,
            message: `${activeUser.name || activeUser.username} commented on your post: "${commentContent.slice(0, 45)}"`,
          }).catch(() => {});
        }
      }

      // 3. Mentions in comment text
      const mentions = extractMentions(commentContent);
      if (mentions.length > 0) {
        const uniqueHandles = Array.from(new Set(mentions.map(h => h.toLowerCase())));
        const myUsername = (activeUser?.username || '').replace(/^@/, '').toLowerCase();

        uniqueHandles.forEach(handle => {
          if (handle === myUsername) return; // skip self-mention

          if (isDbBacked) {
            // Server-side verified RPC invocation
            sendMentionNotification({
              postId: targetPostId,
              commentId: createdCommentId,
              username: handle,
            }).catch(() => {});
          } else {
            // Local fallback in demo mode
            const matchingUser = posts.map(p => p.author).find(a => a?.username?.replace(/^@/, '')?.toLowerCase() === handle);
            if (matchingUser?.id && matchingUser.id !== activeUser?.id) {
              createDbNotification({
                userId: matchingUser.id,
                actorId: activeUser.id,
                type: 'mention',
                postId: targetPostId,
                commentId: createdCommentId,
                actor: {
                  id: activeUser.id,
                  name: activeUser.name,
                  username: activeUser.username,
                  avatar: activeUser.avatar,
                },
                post: targetPost ? {
                  id: targetPost.id,
                  content: targetPost.content,
                  image_url: targetPost.image || targetPost.image_url,
                } : null,
                message: `${activeUser.name || activeUser.username} mentioned you in a comment`,
              }).catch(() => {});
            }
          }
        });
      }
    } catch (err) {
      console.warn('[dispatchCommentNotifications warning]:', err);
    }
  }, [activeUser, posts, savedPosts, localCommentsMap]);

  // Add a comment or reply to a post
  const addComment = async (postId, content, parentId = null) => {
    if (!activeUser) {
      addNotification('Please sign in to leave a comment.');
      return { data: null, error: new Error('Please sign in to leave a comment.') };
    }

    const trimmed = (content || '').trim();
    if (!trimmed) {
      addNotification('Comment cannot be empty.');
      return { data: null, error: new Error('Comment cannot be empty.') };
    }

    // Check one-level thread restriction and cross-post parentage in local map
    if (parentId) {
      const localComments = localCommentsMap[postId] || [];
      const parentInLocal = localComments.find(c => c.id === parentId);
      if (parentInLocal) {
        if (parentInLocal.parentId) {
          const msg = 'Nested replies are not allowed: comment replies are limited to 1 level depth.';
          addNotification(msg);
          return { data: null, error: new Error(msg) };
        }
        if (parentInLocal.postId && parentInLocal.postId !== postId) {
          const msg = 'Cross-post replies are not allowed: parent comment belongs to a different post.';
          addNotification(msg);
          return { data: null, error: new Error(msg) };
        }
      }
    }

    const isValidUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(postId);

    if (isSupabaseConfigured && supabase && isValidUuid) {
      try {
        if (parentId) {
          // Pre-validate parent comment exists, belongs to same post, and is not a reply
          try {
            const { data: parentCheck, error: parentCheckErr } = await supabase
              .from('comments')
              .select('id, post_id, parent_id')
              .eq('id', parentId)
              .maybeSingle();

            if (parentCheckErr) {
              if (parentCheckErr.code === '42703' || parentCheckErr.message?.includes('parent_id')) {
                const msg = 'Comment replies require database migration 20261104230000_one_level_comment_replies.sql to be applied.';
                addNotification(msg);
                return { data: null, error: new Error(msg) };
              }
            } else if (!parentCheck) {
              const msg = 'Referenced parent comment does not exist.';
              addNotification(msg);
              return { data: null, error: new Error(msg) };
            } else if (parentCheck.post_id && parentCheck.post_id !== postId) {
              const msg = 'Cross-post replies are not allowed: parent comment belongs to a different post.';
              addNotification(msg);
              return { data: null, error: new Error(msg) };
            } else if (parentCheck.parent_id) {
              const msg = 'Nested replies are not allowed: comment replies are limited to 1 level depth.';
              addNotification(msg);
              return { data: null, error: new Error(msg) };
            }
          } catch (pCheckEx) {
            console.warn('[addComment parent check warning]:', pCheckEx);
          }

          // Insert reply with parent_id. Never fall back to inserting an unparented comment if parent_id is missing!
          const { data, error } = await supabase
            .from('comments')
            .insert({
              post_id: postId,
              author_id: activeUser.id,
              content: trimmed,
              parent_id: parentId,
            })
            .select('id, post_id, author_id, content, parent_id, created_at')
            .single();

          if (error) {
            if (error.code === '42703' || error.message?.includes('parent_id')) {
              const msg = 'Comment replies require database migration 20261104230000_one_level_comment_replies.sql to be applied.';
              addNotification(msg);
              return { data: null, error: new Error(msg) };
            }
            console.error('[Supabase comments.insert reply error]:', error);
            const msg = getCommentErrorMessage(error, 'Failed to post reply.');
            addNotification(msg);
            return { data: null, error: new Error(msg) };
          }

          const authorId = data.author_id || activeUser.id;
          const newReply = {
            id: data.id,
            postId: data.post_id,
            authorId,
            userId: authorId,
            content: data.content,
            parentId: data.parent_id || parentId,
            createdAt: data.created_at || new Date().toISOString(),
            author: {
              id: authorId,
              name: activeUser.name,
              username: activeUser.username,
              avatar: activeUser.avatar,
            },
            isRealSupabase: true,
          };

          setPosts(prev => prev.map(p => p.id === postId ? { ...p, comments: (p.comments || 0) + 1 } : p));
          setSavedPosts(prev => prev.map(p => p.id === postId ? { ...p, comments: (p.comments || 0) + 1 } : p));
          addNotification('Reply posted!');
          dispatchCommentNotifications(postId, trimmed, parentId, data.id);
          return { data: newReply, error: null };
        }

        // Top-level comment insert (parentId === null)
        const insertPayload = {
          post_id: postId,
          author_id: activeUser.id,
          content: trimmed,
        };

        let queryRes = await supabase
          .from('comments')
          .insert(insertPayload)
          .select('id, post_id, author_id, content, parent_id, created_at')
          .single();

        // Fallback for pre-migration environment where parent_id column does not exist on table yet
        if (queryRes.error && (queryRes.error.code === '42703' || queryRes.error.message?.includes('parent_id'))) {
          queryRes = await supabase
            .from('comments')
            .insert(insertPayload)
            .select('id, post_id, author_id, content, created_at')
            .single();
        }

        const { data, error } = queryRes;

        if (error) {
          console.error('[Supabase comments.insert error]:', error);
          const msg = getCommentErrorMessage(error, 'Failed to post comment.');
          addNotification(msg);
          return { data: null, error: new Error(msg) };
        }

        const authorId = data.author_id || activeUser.id;
        const newComment = {
          id: data.id,
          postId: data.post_id,
          authorId,
          userId: authorId,
          content: data.content,
          parentId: data.parent_id || null,
          createdAt: data.created_at || new Date().toISOString(),
          author: {
            id: authorId,
            name: activeUser.name,
            username: activeUser.username,
            avatar: activeUser.avatar,
          },
          isRealSupabase: true,
        };

        setPosts(prev => prev.map(p => p.id === postId ? { ...p, comments: (p.comments || 0) + 1 } : p));
        setSavedPosts(prev => prev.map(p => p.id === postId ? { ...p, comments: (p.comments || 0) + 1 } : p));
        addNotification('Comment posted!');
        dispatchCommentNotifications(postId, trimmed, null, data.id);

        return { data: newComment, error: null };
      } catch (err) {
        console.error('[Supabase addComment exception]:', err);
        const msg = getCommentErrorMessage(err);
        addNotification(msg);
        return { data: null, error: err };
      }
    } else {
      // Demo / seed post or local fallback
      if (parentId) {
        const postComments = localCommentsMap[postId] || [];
        const parentInLocal = postComments.find(c => c.id === parentId);
        if (!parentInLocal) {
          const msg = 'Referenced parent comment does not exist.';
          addNotification(msg);
          return { data: null, error: new Error(msg) };
        }
        if (parentInLocal.parentId) {
          const msg = 'Nested replies are not allowed: comment replies are limited to 1 level depth.';
          addNotification(msg);
          return { data: null, error: new Error(msg) };
        }
        if (parentInLocal.postId && parentInLocal.postId !== postId) {
          const msg = 'Cross-post replies are not allowed: parent comment belongs to a different post.';
          addNotification(msg);
          return { data: null, error: new Error(msg) };
        }
      }

      const demoComment = {
        id: `c_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
        postId,
        authorId: activeUser.id,
        userId: activeUser.id,
        content: trimmed,
        parentId: parentId || null,
        createdAt: new Date().toISOString(),
        author: {
          id: activeUser.id,
          name: activeUser.name,
          username: activeUser.username,
          avatar: activeUser.avatar,
        },
        isRealSupabase: false,
      };

      setLocalCommentsMap(prev => {
        const postComments = prev[postId] || [];
        const nextMap = { ...prev, [postId]: [...postComments, demoComment] };
        try {
          localStorage.setItem('eco_comments_map', JSON.stringify(nextMap));
        } catch (e) {
          console.warn('Could not persist comment to localStorage:', e);
        }
        return nextMap;
      });

      setPosts(prev => prev.map(p => p.id === postId ? { ...p, comments: (p.comments || 0) + 1 } : p));
      setSavedPosts(prev => prev.map(p => p.id === postId ? { ...p, comments: (p.comments || 0) + 1 } : p));
      addNotification(parentId ? 'Reply posted!' : 'Comment posted!');
      dispatchCommentNotifications(postId, trimmed, parentId, demoComment.id);
      return { data: demoComment, error: null };
    }
  };

  // Delete a comment
  const deleteComment = async (commentId, postId) => {
    if (!activeUser) {
      addNotification('Please sign in to delete your comment.');
      return { error: new Error('User not authenticated') };
    }

    const isValidUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(commentId);

    if (isSupabaseConfigured && supabase && isValidUuid) {
      try {
        const { error } = await supabase
          .from('comments')
          .delete()
          .eq('id', commentId)
          .eq('author_id', activeUser.id);

        if (error) {
          console.error('[Supabase comments.delete error]:', error);
          const msg = getCommentErrorMessage(error, 'Failed to delete comment.');
          addNotification(msg);
          return { error: new Error(msg) };
        }

        setPosts(prev => prev.map(p => p.id === postId ? { ...p, comments: Math.max(0, (p.comments || 0) - 1) } : p));
        setSavedPosts(prev => prev.map(p => p.id === postId ? { ...p, comments: Math.max(0, (p.comments || 0) - 1) } : p));
        addNotification('Comment deleted.');
        return { error: null };
      } catch (err) {
        console.error('[Supabase deleteComment exception]:', err);
        const msg = getCommentErrorMessage(err);
        addNotification(msg);
        return { error: err };
      }
    } else {
      // Local / demo comment deletion
      let removedCount = 1;
      setLocalCommentsMap(prev => {
        const existing = prev[postId] || [];
        const postComments = existing.filter(c => c.id !== commentId && c.parentId !== commentId);
        removedCount = Math.max(1, existing.length - postComments.length);
        const nextMap = { ...prev, [postId]: postComments };
        try {
          localStorage.setItem('eco_comments_map', JSON.stringify(nextMap));
        } catch (e) {
          console.warn('Could not persist comment deletion to localStorage:', e);
        }
        return nextMap;
      });

      setPosts(prev => prev.map(p => p.id === postId ? { ...p, comments: Math.max(0, (p.comments || 0) - removedCount) } : p));
      setSavedPosts(prev => prev.map(p => p.id === postId ? { ...p, comments: Math.max(0, (p.comments || 0) - removedCount) } : p));
      addNotification('Comment deleted.');
      return { error: null };
    }
  };

  // Check if current user is following targetUserId
  const checkIsFollowing = useCallback((targetUserId) => {
    if (!targetUserId) return false;
    return followingUserIds.has(targetUserId);
  }, [followingUserIds]);

  // Follow a community user with optimistic updates, self-follow rejection, and idempotency
  const followUser = useCallback(async (targetUserId) => {
    if (!targetUserId) {
      return { error: new Error('User ID is required to follow.') };
    }

    if (!activeUser || !activeUser.id) {
      addNotification('Please sign in to follow community members.');
      return { error: new Error('Authentication required to follow members.') };
    }

    if (activeUser.id === targetUserId) {
      addNotification('You cannot follow yourself.');
      return { error: new Error('You cannot follow yourself.') };
    }

    if (followingUserIds.has(targetUserId)) {
      return { data: { following: true }, error: null };
    }

    // Optimistic update
    setFollowingUserIds(prev => new Set([...prev, targetUserId]));
    setUserFollowCounts(prev => ({ ...prev, followingCount: prev.followingCount + 1 }));

    if (!isSupabaseConfigured || !supabase) {
      addNotification('Followed user (Demo mode).');
      createDbNotification({
        userId: targetUserId,
        actorId: activeUser.id,
        type: 'follow',
        actor: {
          id: activeUser.id,
          name: activeUser.name,
          username: activeUser.username,
          avatar: activeUser.avatar,
        },
        message: `${activeUser.name || activeUser.username} started following you`,
      }).catch(() => {});
      return { data: { following: true }, error: null };
    }

    try {
      const { error } = await supabase
        .from('follows')
        .insert({
          follower_id: activeUser.id,
          following_id: targetUserId,
        });

      if (error) {
        // Postgres unique violation 23505 means already followed (idempotent)
        if (error.code === '23505') {
          return { data: { following: true }, error: null };
        }

        // Revert optimistic update
        setFollowingUserIds(prev => {
          const next = new Set(prev);
          next.delete(targetUserId);
          return next;
        });
        setUserFollowCounts(prev => ({
          ...prev,
          followingCount: Math.max(0, prev.followingCount - 1),
        }));

        const msg = error.message || 'Could not follow user.';
        addNotification(`Follow failed: ${msg}`);
        return { error };
      }

      addNotification('Successfully followed user!');
      // In database-backed mode, PostgreSQL trigger trg_notify_on_follow
      // authoritatively creates the follow notification for targetUserId.
      return { data: { following: true }, error: null };
    } catch (err) {
      // Revert optimistic update
      setFollowingUserIds(prev => {
        const next = new Set(prev);
        next.delete(targetUserId);
        return next;
      });
      setUserFollowCounts(prev => ({
        ...prev,
        followingCount: Math.max(0, prev.followingCount - 1),
      }));

      addNotification(`Follow error: ${err.message || 'Network error'}`);
      return { error: err };
    }
  }, [activeUser, followingUserIds, addNotification]);

  // Unfollow a community user with optimistic updates
  const unfollowUser = useCallback(async (targetUserId) => {
    if (!targetUserId) {
      return { error: new Error('User ID is required to unfollow.') };
    }

    if (!activeUser || !activeUser.id) {
      addNotification('Please sign in to manage follows.');
      return { error: new Error('Authentication required to unfollow.') };
    }

    if (!followingUserIds.has(targetUserId)) {
      return { data: { following: false }, error: null };
    }

    // Optimistic update
    setFollowingUserIds(prev => {
      const next = new Set(prev);
      next.delete(targetUserId);
      return next;
    });
    setUserFollowCounts(prev => ({
      ...prev,
      followingCount: Math.max(0, prev.followingCount - 1),
    }));

    if (!isSupabaseConfigured || !supabase) {
      addNotification('Unfollowed user (Demo mode).');
      return { data: { following: false }, error: null };
    }

    try {
      const { error } = await supabase
        .from('follows')
        .delete()
        .eq('follower_id', activeUser.id)
        .eq('following_id', targetUserId);

      if (error) {
        // Revert optimistic update
        setFollowingUserIds(prev => new Set([...prev, targetUserId]));
        setUserFollowCounts(prev => ({ ...prev, followingCount: prev.followingCount + 1 }));

        const msg = error.message || 'Could not unfollow user.';
        addNotification(`Unfollow failed: ${msg}`);
        return { error };
      }

      addNotification('Unfollowed user.');
      return { data: { following: false }, error: null };
    } catch (err) {
      // Revert optimistic update
      setFollowingUserIds(prev => new Set([...prev, targetUserId]));
      setUserFollowCounts(prev => ({ ...prev, followingCount: prev.followingCount + 1 }));

      addNotification(`Unfollow error: ${err.message || 'Network error'}`);
      return { error: err };
    }
  }, [activeUser, followingUserIds, addNotification]);

  // Fetch follower and following counts for any target user
  const fetchFollowCounts = useCallback(async (targetUserId) => {
    if (!targetUserId) {
      return { followersCount: 0, followingCount: 0, error: null };
    }

    if (!isSupabaseConfigured || !supabase) {
      return { followersCount: 0, followingCount: 0, error: null };
    }

    try {
      const [followersRes, followingRes] = await Promise.all([
        supabase
          .from('follows')
          .select('*', { count: 'exact', head: true })
          .eq('following_id', targetUserId),
        supabase
          .from('follows')
          .select('*', { count: 'exact', head: true })
          .eq('follower_id', targetUserId)
      ]);

      return {
        followersCount: typeof followersRes.count === 'number' ? followersRes.count : 0,
        followingCount: typeof followingRes.count === 'number' ? followingRes.count : 0,
        error: followersRes.error || followingRes.error || null,
      };
    } catch (err) {
      console.error('Error fetching follow counts:', err);
      return { followersCount: 0, followingCount: 0, error: err };
    }
  }, []);

  const joinCampaign = async (campaignId) => {
    if (!activeUser && !isDemoMode) {
      addNotification('Please sign in to join campaigns.');
      return;
    }

    setCampaigns(prev => prev.map(c => {
      if (c.id === campaignId && !c.isJoined) {
        addNotification(`You joined ${c.title}!`);
        return { ...c, isJoined: true, participants: (c.participants || 0) + 1 };
      }
      return c;
    }));

    const isValidUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(campaignId);
    if (isSupabaseConfigured && supabase && activeUser?.id && isValidUuid) {
      try {
        await supabase
          .from('campaign_participants')
          .insert({
            campaign_id: campaignId,
            user_id: activeUser.id,
          });
      } catch (err) {
        console.warn('Could not persist campaign_participant to database:', err);
      }
    }
  };

  const leaveCampaign = async (campaignId) => {
    if (!activeUser && !isDemoMode) {
      addNotification('Please sign in to manage campaign participation.');
      return;
    }

    let campaignTitle = '';
    setCampaigns(prev => prev.map(c => {
      if (c.id === campaignId && c.isJoined) {
        campaignTitle = c.title;
        return { ...c, isJoined: false, participants: Math.max(0, (c.participants || 1) - 1) };
      }
      return c;
    }));

    if (campaignTitle) {
      addNotification(`You left ${campaignTitle}.`);
    }

    const isValidUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(campaignId);
    if (isSupabaseConfigured && supabase && activeUser?.id && isValidUuid) {
      try {
        await supabase
          .from('campaign_participants')
          .delete()
          .match({
            campaign_id: campaignId,
            user_id: activeUser.id,
          });
      } catch (err) {
        console.warn('Could not remove campaign_participant from database:', err);
      }
    }
  };

  const createCampaign = async ({ title, description, goal, category, imageFile, imageUrl }) => {
    if (!activeUser && !isDemoMode) {
      throw new Error('Please sign in to launch an environmental campaign.');
    }

    if (!title || !title.trim()) {
      throw new Error('Please provide a title for the campaign.');
    }

    if (!description || !description.trim()) {
      throw new Error('Please provide a description for the campaign.');
    }

    let finalImageUrl = imageUrl || null;
    if (imageFile) {
      try {
        finalImageUrl = await uploadPostImage(imageFile);
      } catch (err) {
        console.warn('Could not upload campaign image, continuing with default:', err);
      }
    }

    let createdRecord = null;
    if (isSupabaseConfigured && supabase && activeUser?.id) {
      try {
        let { data, error } = await supabase
          .from('campaigns')
          .insert({
            title: title.trim(),
            description: description.trim(),
            category: category || 'Environmental Action',
            goal: Math.max(10, Number(goal) || 1000),
            image_url: finalImageUrl,
            creator_id: activeUser.id,
          })
          .select()
          .single();

        if (error && error.code === '42703') {
          // Column category does not exist yet on remote table: fall back to description prefix
          const fallbackRes = await supabase
            .from('campaigns')
            .insert({
              title: title.trim(),
              description: category ? `[${category}] ${description.trim()}` : description.trim(),
              goal: Math.max(10, Number(goal) || 1000),
              image_url: finalImageUrl,
              creator_id: activeUser.id,
            })
            .select()
            .single();
          data = fallbackRes.data;
          error = fallbackRes.error;
        }

        if (error) {
          if (error.code !== '42P01') {
            console.error('Supabase campaign creation error:', error);
            throw new Error(error.message || 'Failed to create campaign in database.');
          }
        } else if (data) {
          createdRecord = data;
          try {
            await supabase
              .from('campaign_participants')
              .insert({
                campaign_id: data.id,
                user_id: activeUser.id,
              });
          } catch (joinErr) {
            console.warn('Could not auto-record creator participation:', joinErr);
          }
        }
      } catch (err) {
        if (!createdRecord && isSupabaseConfigured) {
          console.warn('Campaign creation falling back to local session state:', err.message);
        }
      }
    }

    const newCampaign = {
      id: createdRecord?.id || `local-camp-${Date.now()}`,
      title: title.trim(),
      description: description.trim(),
      category: category || 'Environmental Action',
      goal: Math.max(10, Number(goal) || 1000),
      participants: 1,
      image: finalImageUrl || 'https://images.unsplash.com/photo-1542601906990-b4d3fb778b09?w=600&q=80',
      isJoined: true,
      creator: activeUser?.name || 'Local Organizer',
      created_at: new Date().toISOString(),
      isRealSupabase: Boolean(createdRecord?.id),
    };

    setCampaigns(prev => [newCampaign, ...prev]);
    addNotification(`Campaign "${title.trim()}" launched successfully!`);
    return { success: true, data: newCampaign };
  };

  const joinChallenge = async (challengeId) => {
    if (!activeUser && !isDemoMode) {
      addNotification('Please sign in to join eco challenges.');
      return { success: false, error: 'Sign in required' };
    }

    const targetChallenge = (challenges || []).find(c => c.id === challengeId);
    if (targetChallenge && targetChallenge.isActive === false) {
      addNotification('This challenge is currently inactive and cannot be joined.');
      return { success: false, error: 'Challenge is inactive' };
    }

    let challengeTitle = '';
    setChallenges(prev => prev.map(c => {
      if (c.id === challengeId) {
        challengeTitle = c.title;
        return {
          ...c,
          isJoined: true,
          progress: c.progress || 0,
          isCompleted: false,
          joinedAt: new Date().toISOString()
        };
      }
      return c;
    }));

    if (challengeTitle) {
      addNotification(`Joined challenge: ${challengeTitle}!`);
    }

    if (isSupabaseConfigured && supabase && activeUser?.id) {
      try {
        const { error } = await supabase
          .from('user_challenges')
          .upsert({
            challenge_id: challengeId,
            user_id: activeUser.id,
            progress: 0,
            is_completed: false,
            joined_at: new Date().toISOString()
          }, { onConflict: 'challenge_id,user_id' });

        if (error && error.code !== '42P01') {
          console.warn('[Challenges] Error persisting challenge join:', error.message);
        }
      } catch (err) {
        console.warn('[Challenges] Failed to persist user_challenge to database:', err);
      }
    }
  };

  const leaveChallenge = async (challengeId) => {
    if (!activeUser && !isDemoMode) {
      addNotification('Please sign in to manage eco challenges.');
      return;
    }

    let challengeTitle = '';
    setChallenges(prev => prev.map(c => {
      if (c.id === challengeId) {
        challengeTitle = c.title;
        return {
          ...c,
          isJoined: false,
          progress: 0,
          isCompleted: false,
          joinedAt: null,
          completedAt: null
        };
      }
      return c;
    }));

    if (challengeTitle) {
      addNotification(`Left challenge: ${challengeTitle}.`);
    }

    if (isSupabaseConfigured && supabase && activeUser?.id) {
      try {
        const { error } = await supabase
          .from('user_challenges')
          .delete()
          .match({
            challenge_id: challengeId,
            user_id: activeUser.id
          });

        if (error && error.code !== '42P01') {
          console.warn('[Challenges] Error persisting challenge leave:', error.message);
        }
      } catch (err) {
        console.warn('[Challenges] Failed to remove user_challenge from database:', err);
      }
    }
  };

  const progressChallenge = async (challengeId, increment = 1) => {
    const targetChallenge = (challenges || []).find(c => c.id === challengeId);
    if (targetChallenge && targetChallenge.isActive === false && !targetChallenge.isJoined) {
      addNotification('This challenge is currently inactive.');
      return { success: false, error: 'Challenge is inactive' };
    }

    let completedTitle = '';
    let isNowCompleted = false;
    let newProg = 0;

    setChallenges(prev => prev.map(c => {
      if (c.id === challengeId) {
        newProg = Math.min(c.target, (c.progress || 0) + increment);
        isNowCompleted = newProg >= c.target;
        if (isNowCompleted && !c.isCompleted) {
          completedTitle = c.title;
        }
        return {
          ...c,
          isJoined: true,
          progress: newProg,
          isCompleted: isNowCompleted,
          completedAt: isNowCompleted ? new Date().toISOString() : c.completedAt
        };
      }
      return c;
    }));

    if (completedTitle) {
      addNotification(`Challenge completed: ${completedTitle}! (Self-reported habit goal reached)`);
    } else {
      addNotification(`Habit progress logged (self-reported)!`);
    }

    if (isSupabaseConfigured && supabase && activeUser?.id) {
      try {
        const { error } = await supabase
          .from('user_challenges')
          .upsert({
            challenge_id: challengeId,
            user_id: activeUser.id,
            progress: newProg,
            is_completed: isNowCompleted,
            completed_at: isNowCompleted ? new Date().toISOString() : null
          }, { onConflict: 'challenge_id,user_id' });

        if (error && error.code !== '42P01') {
          console.warn('[Challenges] Error updating progress in database:', error.message);
        }
      } catch (err) {
        console.warn('[Challenges] Failed to persist progress to database:', err);
      }
    }
  };

  const completeChallenge = (challengeId) => {
    const targetChallenge = (challenges || []).find(c => c.id === challengeId);
    if (!targetChallenge || targetChallenge.isCompleted) return;
    const remaining = (targetChallenge.target || 1) - (targetChallenge.progress || 0);
    progressChallenge(challengeId, Math.max(1, remaining));
  };

  const recordAction = async (action, options = {}) => {
    if (!activeUser && !isDemoMode) {
      const err = new Error('Please sign in to record eco actions.');
      addNotification('Please sign in to record eco actions.');
      setActionModalOpen(false);
      return { success: false, error: err };
    }

    if (!action || (!action.id && !action.title)) {
      const err = new Error('Please select an eco action to record.');
      addNotification('Please select an eco action to record.');
      return { success: false, error: err };
    }

    // 1. Resolve canonical action key and verify catalog approval
    const resolution = resolveCanonicalActionKey(action);
    if (!resolution || !resolution.canonicalKey) {
      const err = new Error('Invalid or unapproved eco action.');
      addNotification(err.message);
      return { success: false, error: err };
    }
    if (!resolution.isApproved) {
      const err = new Error(resolution.reason || 'Action does not have an approved point-awarding catalog entry.');
      addNotification(err.message);
      return { success: false, error: err, isUnapprovedAction: true };
    }

    const rawTitle = (action.title || action.id || 'Environmental Action').trim();
    const notes = typeof action.notes === 'string' ? action.notes.trim() : '';
    const kolkataDate = getAsiaKolkataDateString();

    // 2. Acquire or reuse idempotency record from user-scoped sessionStorage
    // Reuses the key on explicit retry of the same clientSubmissionId; generates fresh nonce on intentional new submission
    const pendingRecord = acquirePendingSubmission({
      userId: activeUser?.id || 'anon',
      actionKey: resolution.canonicalKey,
      notes,
      kolkataDate,
      clientSubmissionId: options.clientSubmissionId || action.clientSubmissionId,
    });

    // 3. Prevent rapid duplicate submission clicks within 3.5 seconds
    const submissionKey = `${activeUser?.id || 'anon'}:${resolution.canonicalKey}:${pendingRecord.idempotencyKey}`;
    const now = Date.now();
    if (lastActionSubRef.current.key === submissionKey && (now - lastActionSubRef.current.time) < 3500) {
      const duplicateMsg = 'Action submission already in progress. Please wait a moment.';
      addNotification(duplicateMsg);
      return { success: false, error: new Error(duplicateMsg) };
    }
    lastActionSubRef.current = { key: submissionKey, time: now };

    // 4. Offline / Demo Mode fallback
    if (!isSupabaseConfigured || !supabase || !activeUser?.id) {
      clearPendingSubmission(activeUser?.id || 'anon', pendingRecord.idempotencyKey);
      const localAction = {
        id: `local-act-${Date.now()}`,
        actionId: resolution.canonicalKey,
        title: rawTitle,
        notes,
        points: resolution.points,
        date: new Date().toISOString(),
        isVerified: false,
        isRealSupabase: false,
        badgeType: 'local_preview',
        badgeLabel: 'Local Preview'
      };

      setEcoActions(prev => [localAction, ...(Array.isArray(prev) ? prev : [])]);
      addNotification(`Awesome! You recorded: ${rawTitle} (+${resolution.points} pts)`);
      setActionModalOpen(false);
      return { success: true, data: localAction, isDemo: true };
    }

    // 5. Evaluate deployment transition configuration
    if (ECO_ACTIONS_CONFIG.USE_RECORD_ECO_ACTION_RPC) {
      // TARGET POST-MIGRATION PATH (Stage 2/3): Trusted SECURITY DEFINER RPC
      try {
        const { data: rpcData, error: rpcError } = await supabase.rpc('record_eco_action', {
          p_action_key: resolution.canonicalKey,
          p_description: notes || null,
          p_idempotency_key: pendingRecord.idempotencyKey,
        });

        if (rpcError) {
          // Check if error is a confirmed business rejection (transaction aborted on server).
          // Note: PostgreSQL 23505 (unique_violation) is treated as an UNCERTAIN outcome to preserve
          // the idempotency key for safe retry and reconciliation, rather than prematurely clearing storage.
          const isConfirmedRejection = rpcError.code === 'P0001';
          if (isConfirmedRejection) {
            console.error('[recordAction RPC confirmed business rejection]:', rpcError);
            clearPendingSubmission(activeUser.id, pendingRecord.idempotencyKey);
            const msg = rpcError.message || 'Action rejected by server rules.';
            addNotification(msg);
            return { success: false, error: new Error(msg), isTerminal: true };
          }

          // All other errors are UNCERTAIN outcomes (timeouts, 500/504, connection drops, 42883).
          // FAIL SAFELY: NEVER fall back to legacy direct insert. Preserve key for retry.
          console.error('[recordAction RPC uncertain error response]:', rpcError);
          markPendingSubmissionUncertain(activeUser.id, pendingRecord.idempotencyKey, rpcError);
          const uncertainMsg = 'Network or server timeout while recording action. Your key has been preserved. Please retry.';
          addNotification(uncertainMsg);
          return {
            success: false,
            error: new Error(uncertainMsg),
            canRetry: true,
            idempotencyKey: pendingRecord.idempotencyKey,
            clientSubmissionId: pendingRecord.clientSubmissionId
          };
        }

        // Validate RPC response against authoritative schema contract BEFORE mutating storage or UI state
        const validation = validateRecordEcoActionResponse(rpcData, resolution.canonicalKey);
        if (!validation.isValid) {
          console.error('[recordAction RPC invalid/malformed response]:', validation.error, rpcData);
          markPendingSubmissionUncertain(activeUser.id, pendingRecord.idempotencyKey, new Error(validation.error));
          const malformedMsg = 'Server response could not be verified. Your submission key has been preserved. Please retry.';
          addNotification(malformedMsg);
          return {
            success: false,
            error: new Error(validation.error),
            canRetry: true,
            idempotencyKey: pendingRecord.idempotencyKey,
            clientSubmissionId: pendingRecord.clientSubmissionId
          };
        }

        // On Validation Success:
        // 1. Authoritative response confirmed: safe to clear pending submission key
        clearPendingSubmission(activeUser.id, pendingRecord.idempotencyKey);

        // 2. Build local action strictly using server-provided fields (no local fallback values)
        const serverAction = {
          id: rpcData.action_id,
          actionId: rpcData.action_key,
          title: rpcData.action_title || rawTitle,
          notes,
          points: rpcData.points_awarded,
          date: rpcData.created_at,
          isVerified: true,
          isRealSupabase: true,
          badgeType: 'system_validated',
          badgeLabel: 'System-Validated'
        };

        // 3. Update local state safely (prevent duplicate list entries on already_recorded replays)
        setEcoActions(prev => {
          const list = Array.isArray(prev) ? prev : [];
          if (list.some(a => a.id === serverAction.id)) {
            return list;
          }
          return [serverAction, ...list];
        });

        // 4. Update local profile eco_points immediately using validated rpcData.total_eco_points
        if (typeof rpcData.total_eco_points === 'number' && Number.isInteger(rpcData.total_eco_points) && rpcData.total_eco_points >= 0) {
          setRpcProfilePoints(rpcData.total_eco_points);
        }

        // 5. Trigger secondary profile refresh to reconcile authoritative profile state from database
        if (typeof refreshProfile === 'function') {
          refreshProfile().catch(e => console.warn('Profile refresh after eco-action:', e));
        }

        // 5. Notify user with appropriate messaging distinguishing new records from replays
        if (rpcData.already_recorded) {
          addNotification(`Action already recorded previously: ${serverAction.title} (${serverAction.points} pts already credited)`);
        } else {
          addNotification(`Awesome! You recorded: ${serverAction.title} (+${serverAction.points} pts)`);
        }

        setActionModalOpen(false);
        return {
          success: true,
          data: serverAction,
          dbSuccess: true,
          alreadyRecorded: rpcData.already_recorded
        };
      } catch (networkErr) {
        // FAIL SAFELY on exceptions: Never fall back to direct insert.
        console.error('[recordAction RPC network exception]:', networkErr);
        markPendingSubmissionUncertain(activeUser.id, pendingRecord.idempotencyKey, networkErr);
        const netMsg = 'Network connection interrupted. Your submission key has been preserved. Please retry.';
        addNotification(netMsg);
        return {
          success: false,
          error: new Error(netMsg),
          canRetry: true,
          idempotencyKey: pendingRecord.idempotencyKey,
          clientSubmissionId: pendingRecord.clientSubmissionId
        };
      }
    } else {
      // =========================================================================
      // TEMPORARY INSECURE LEGACY DIRECT INSERT BRIDGE (Stage 1 pre-migration)
      // WARNING: This path permits client-supplied points_earned and remains
      // vulnerable until Stage 2/3 deploys record_eco_action and revokes INSERT.
      // Selected strictly because ECO_ACTIONS_CONFIG.USE_RECORD_ECO_ACTION_RPC === false.
      // =========================================================================
      const actionTypePayload = notes ? `${rawTitle} (${notes})` : rawTitle;

      try {
        const { data, error } = await supabase
          .from('eco_actions')
          .insert({
            user_id: activeUser.id,
            action_type: actionTypePayload,
            points_earned: resolution.points,
          })
          .select()
          .single();

        if (error) {
          console.error('[Supabase eco_actions legacy insert error]:', error);
          markPendingSubmissionUncertain(activeUser.id, pendingRecord.idempotencyKey, error);
          const errorMsg = error.message || 'Failed to record eco action in database.';
          addNotification(errorMsg);
          return {
            success: false,
            error: new Error(errorMsg),
            canRetry: true,
            idempotencyKey: pendingRecord.idempotencyKey,
            clientSubmissionId: pendingRecord.clientSubmissionId
          };
        }

        if (data) {
          clearPendingSubmission(activeUser.id, pendingRecord.idempotencyKey);
          const formatted = formatSupabaseEcoAction(data, 'legacy_direct');

          setEcoActions(prev => [formatted, ...(Array.isArray(prev) ? prev : [])]);
          if (typeof refreshProfile === 'function') {
            refreshProfile().catch(e => console.warn('Profile refresh after eco-action:', e));
          }

          addNotification(`Awesome! You recorded: ${rawTitle} (+${resolution.points} pts)`);
          setActionModalOpen(false);
          return {
            success: true,
            data: formatted,
            dbSuccess: true,
            transientOrigin: 'legacy_direct'
          };
        }
      } catch (err) {
        console.error('[Supabase recordAction legacy exception]:', err);
        markPendingSubmissionUncertain(activeUser.id, pendingRecord.idempotencyKey, err);
        const errorMsg = err.message || 'An unexpected error occurred while saving eco action.';
        addNotification(errorMsg);
        return {
          success: false,
          error: err,
          canRetry: true,
          idempotencyKey: pendingRecord.idempotencyKey,
          clientSubmissionId: pendingRecord.clientSubmissionId
        };
      }
    }
  };

  // Report an environmental issue (with optional photo and Supabase persistence)
  const reportIssue = async ({ category, description, location, imageFile }) => {
    if (!activeUser && !isDemoMode) {
      const err = new Error('Please sign in to report an environmental issue.');
      addNotification('Please sign in to report an environmental issue.');
      throw err;
    }

    let finalImageUrl = null;
    if (imageFile) {
      try {
        finalImageUrl = await uploadPostImage(imageFile);
      } catch (err) {
        console.warn('Failed to upload issue image:', err);
        throw new Error(err.message || 'Failed to upload photo for the issue report.');
      }
    }

    let createdRecord = null;

    if (isSupabaseConfigured && supabase && activeUser?.id) {
      const { data, error } = await supabase
        .from('issues')
        .insert({
          reporter_id: activeUser.id,
          category: category || 'General',
          description: `${description}${location ? ` (Location: ${location})` : ''}`,
          image_url: finalImageUrl,
          status: 'Submitted',
        })
        .select()
        .single();

      if (error) {
        const friendlyMsg = getIssueErrorMessage(error);
        console.error('Supabase issues insert error:', error);
        throw new Error(friendlyMsg);
      }

      createdRecord = data;
      addNotification('Environmental issue reported to Supabase successfully. Thank you!');
    } else {
      // Demo Mode or unconfigured backend fallback
      addNotification('Environmental issue recorded (Demo Mode - local preview only).');
    }

    // Immediately reflect new report in local issues state
    const localItem = {
      id: createdRecord?.id || `local-iss-${Date.now()}`,
      reporter_id: activeUser?.id || 'guest',
      reporter_name: activeUser?.name || 'Local Reporter',
      category: category || 'General',
      description: description.trim(),
      location: location ? location.trim() : 'Pune Metropolitan Region',
      image_url: finalImageUrl,
      status: 'Submitted',
      created_at: new Date().toISOString(),
      verificationCount: 1,
      isRealSupabase: Boolean(createdRecord?.id),
    };

    setIssues(prev => [localItem, ...prev.filter(i => i.id !== localItem.id)]);
    try {
      const stored = localStorage.getItem('eco_reported_issues');
      const list = stored ? JSON.parse(stored) : [];
      localStorage.setItem('eco_reported_issues', JSON.stringify([localItem, ...list.slice(0, 50)]));
    } catch (e) {
      console.warn('Could not persist issue to localStorage:', e);
    }

    return { success: true, data: createdRecord, isDemo: !createdRecord };
  };

  // Search and Category Filter States
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');

  // Derive reactive posts with correct isSaved and isLiked state for the current user
  const postsWithInteractions = useMemo(() => {
    return posts.map(p => ({
      ...p,
      isSaved: savedPostIds.has(p.id),
      isLiked: likedPostIds.has(p.id),
    }));
  }, [posts, savedPostIds, likedPostIds]);

  // Derive reactive saved posts with interactions
  const savedPostsWithInteractions = useMemo(() => {
    const allAvailable = [...savedPosts, ...posts, ...INITIAL_POSTS];
    const seenIds = new Set();
    const combined = [];
    for (const p of allAvailable) {
      if (savedPostIds.has(p.id) && !seenIds.has(p.id)) {
        seenIds.add(p.id);
        combined.push({
          ...p,
          isSaved: true,
          isLiked: likedPostIds.has(p.id),
        });
      }
    }
    return combined;
  }, [savedPosts, posts, savedPostIds, likedPostIds]);

  // Derive search/category filtered posts
  const filteredPosts = useMemo(() => {
    return postsWithInteractions.filter(post => {
      const matchesCategory = selectedCategory === 'All' || !selectedCategory || 
        post.category?.toLowerCase() === selectedCategory.toLowerCase();

      const q = searchQuery.trim().toLowerCase();
      if (!q) return matchesCategory;

      const matchesSearch = 
        post.content?.toLowerCase().includes(q) ||
        post.category?.toLowerCase().includes(q) ||
        post.author?.name?.toLowerCase().includes(q) ||
        post.author?.username?.toLowerCase().includes(q);

      return matchesCategory && matchesSearch;
    });
  }, [postsWithInteractions, selectedCategory, searchQuery]);

  const value = {
    user: activeUser,
    isAuthenticated,
    posts: postsWithInteractions,
    filteredPosts,
    postsLoading,
    postsLoadingMore,
    postsPage,
    hasMorePosts,
    postsError,
    isDemoMode,
    refreshPosts: fetchPosts,
    loadMorePosts,
    uploadPostImage,
    savedPosts: savedPostsWithInteractions,
    savedPostsLoading,
    savedPostsError,
    savedPostIds,
    likedPostIds,
    followingUserIds,
    checkIsFollowing,
    followUser,
    unfollowUser,
    fetchFollowCounts,
    userFollowCounts,
    fetchSavedPosts,
    toggleSavePost,
    toggleLikePost,
    fetchComments,
    addComment,
    deleteComment,
    campaigns,
    refreshCampaigns: fetchCampaigns,
    joinCampaign,
    leaveCampaign,
    createCampaign,
    challenges,
    challengesLoading,
    challengesError,
    refreshChallenges: fetchChallenges,
    joinChallenge,
    leaveChallenge,
    progressChallenge,
    completeChallenge,
    ecoActions,
    ecoActionsLoading,
    ecoActionsError,
    refreshEcoActions: fetchEcoActions,
    theme,
    notifications,
    inboxNotifications,
    unreadNotificationsCount,
    notificationsLoading,
    notificationsError,
    fetchUserNotifications,
    markNotificationAsRead,
    markAllNotificationsAsRead,
    createInboxNotification,
    isActionModalOpen,
    setActionModalOpen,
    isReportModalOpen,
    setReportModalOpen,
    toggleTheme,
    addPost,
    updatePost,
    deletePost,
    recordAction,
    reportIssue,
    issues,
    issuesLoading,
    issuesError,
    refreshIssues: fetchIssues,
    searchQuery,
    setSearchQuery,
    selectedCategory,
    setSelectedCategory,
    bonusPoints,
    addBonusPoints,
    totalEcoPoints,
    ecoPoints: activeUser ? activeUser.ecoPoints : totalEcoPoints,
    stories,
    addStory,
    markStorySeen,
    addNotification
  };

  return (
    <AppContext.Provider value={value}>
      {children}
    </AppContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export const useAppContext = () => useContext(AppContext);
