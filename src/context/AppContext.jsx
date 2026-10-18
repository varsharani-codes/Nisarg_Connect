import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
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
  INITIAL_ACTIONS
} from '../data/mockData';

const AppContext = createContext();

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
  const { user: authUser, profile, isAuthenticated } = useAuth();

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
        ecoPoints: (profile.eco_points ?? 0) + bonusPoints,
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
        ecoPoints: bonusPoints,
        badges: ['🌱 Eco Member'],
        createdAt: authUser.created_at,
        isRealAuth: true
      };
    }
    return null;
  }, [isAuthenticated, profile, authUser, bonusPoints]);

  // Real-time Community Feed State
  const [posts, setPosts] = useState(() => (!isSupabaseConfigured || !supabase) ? INITIAL_POSTS : []);
  const [postsLoading, setPostsLoading] = useState(isSupabaseConfigured);
  const [postsError, setPostsError] = useState(null);
  const [isDemoMode, setIsDemoMode] = useState(!isSupabaseConfigured);

  // Persistent Saved Posts State
  const [savedPostIds, setSavedPostIds] = useState(new Set());
  const [savedPosts, setSavedPosts] = useState([]);
  const [savedPostsLoading, setSavedPostsLoading] = useState(false);
  const [savedPostsError, setSavedPostsError] = useState(null);

  // Persistent Likes State (Set of post IDs liked by current user)
  const [likedPostIds, setLikedPostIds] = useState(new Set());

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

  const campaigns = useMemo(() => {
    return campaignsMap[currentUserId] || campaignsMap.guest || INITIAL_CAMPAIGNS;
  }, [campaignsMap, currentUserId]);

  const challenges = useMemo(() => {
    return challengesMap[currentUserId] || challengesMap.guest || INITIAL_CHALLENGES;
  }, [challengesMap, currentUserId]);

  const ecoActions = useMemo(() => {
    return ecoActionsMap[currentUserId] || ecoActionsMap.guest || INITIAL_ACTIONS;
  }, [ecoActionsMap, currentUserId]);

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
      const currentList = prev[currentUserId] || prev.guest || INITIAL_ACTIONS;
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

  // Notifications
  const addNotification = useCallback((message) => {
    const newNotif = { id: Date.now().toString(), message, read: false };
    setNotifications(prev => [newNotif, ...prev]);
    setTimeout(() => {
      setNotifications(prev => prev.filter(n => n.id !== newNotif.id));
    }, 5000);
  }, []);

  // Fetch real posts from Supabase ordered newest first
  const fetchPosts = useCallback(async (isRefresh = false) => {
    if (!isSupabaseConfigured || !supabase) {
      setPosts(INITIAL_POSTS);
      setIsDemoMode(true);
      return;
    }

    if (isRefresh) {
      setPostsLoading(true);
      setPostsError(null);
    }

    try {
      // First attempt querying posts with likes and comments relationships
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
        .order('created_at', { ascending: false });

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
          .order('created_at', { ascending: false });
      }

      const { data, error } = queryRes;

      if (error) {
        if (error.code === '42P01') {
          console.warn('Posts table not found in Supabase. Using demo posts as fallback.');
          setPosts(INITIAL_POSTS);
          setIsDemoMode(true);
          setPostsError('Database table "posts" not found. Please run the Phase 3 SQL migration script in your Supabase SQL Editor.');
        } else {
          console.error('Error fetching community posts:', error.message);
          setPostsError(getPostErrorMessage(error, 'Failed to fetch community posts.'));
        }
        return;
      }

      // Format and deduplicate posts
      const uniquePostsMap = new Map();
      (data || []).forEach(row => {
        const formatted = formatSupabasePost(row);
        uniquePostsMap.set(formatted.id, formatted);
      });

      setPosts(Array.from(uniquePostsMap.values()));
      setIsDemoMode(false);
      setPostsError(null);
    } catch (err) {
      console.error('Unexpected error loading community feed:', err);
      setPostsError(getPostErrorMessage(err, 'Failed to load community feed.'));
    } finally {
      setPostsLoading(false);
    }
  }, []);

  // Load posts on mount
  useEffect(() => {
    let ignore = false;
    if (!isSupabaseConfigured || !supabase) return;

    async function loadInitialFeed() {
      try {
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
          .order('created_at', { ascending: false });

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
            .order('created_at', { ascending: false });
        }

        if (ignore) return;
        const { data, error } = queryRes;

        if (error) {
          if (error.code === '42P01') {
            setPosts(INITIAL_POSTS);
            setIsDemoMode(true);
            setPostsError('Database table "posts" not found. Please run the Phase 3 SQL migration script in your Supabase SQL Editor.');
          } else {
            setPostsError(getPostErrorMessage(error, 'Failed to fetch community posts.'));
          }
          return;
        }

        const uniquePostsMap = new Map();
        (data || []).forEach(row => {
          const formatted = formatSupabasePost(row);
          uniquePostsMap.set(formatted.id, formatted);
        });

        setPosts(Array.from(uniquePostsMap.values()));
        setIsDemoMode(false);
        setPostsError(null);
      } catch (err) {
        if (!ignore) {
          setPostsError(getPostErrorMessage(err, 'Failed to load community feed.'));
        }
      } finally {
        if (!ignore) {
          setPostsLoading(false);
        }
      }
    }

    loadInitialFeed();

    return () => {
      ignore = true;
    };
  }, []);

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

    if (!file.type.startsWith('image/')) {
      throw new Error('Please select a valid image file (PNG, JPG, WEBP, GIF, SVG).');
    }

    const MAX_SIZE = 10 * 1024 * 1024; // 10 MB limit
    if (file.size > MAX_SIZE) {
      throw new Error('Image size exceeds 10 MB. Please select a smaller photo.');
    }

    const fileExt = file.name.split('.').pop()?.toLowerCase() || 'jpg';
    const sanitizedExt = fileExt.replace(/[^a-z0-9]/g, '') || 'jpg';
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

  // Add / publish a post
  const addPost = async (contentOrObj, maybeCategory, maybeImage) => {
    if (!activeUser) {
      addNotification('Please sign in to publish a post.');
      return { data: null, error: new Error('Please sign in to publish a post.') };
    }

    let content, category, imageFile, imageUrl;
    if (typeof contentOrObj === 'object' && contentOrObj !== null) {
      content = contentOrObj.content;
      category = contentOrObj.category || 'General';
      imageFile = contentOrObj.imageFile || null;
      imageUrl = contentOrObj.imageUrl || null;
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

        // Prepend to posts state without duplicates
        setPosts(prev => {
          const map = new Map();
          map.set(formatted.id, formatted);
          prev.forEach(p => map.set(p.id, p));
          return Array.from(map.values());
        });

        addNotification('Post published to community feed!');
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
          likes: 0,
          comments: 0,
          isLiked: false,
          isSaved: false,
          isDemo: true,
        };
        setPosts(prev => [demoPost, ...prev]);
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
    if (!activeUser) {
      addNotification('Please sign in to bookmark posts.');
      return { error: new Error('User not authenticated') };
    }

    const isCurrentlySaved = savedPostIds.has(postId);

    if (!isCurrentlySaved) {
      // 1. Save post to Supabase
      if (isSupabaseConfigured && supabase) {
        try {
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

          setSavedPostIds(prev => new Set([...prev, postId]));
          addNotification('Post saved to your bookmarks!');
          return { error: null };
        } catch (err) {
          const msg = getSavedPostErrorMessage(err);
          addNotification(msg);
          return { error: err };
        }
      } else {
        // Fallback for demo mode
        setSavedPostIds(prev => new Set([...prev, postId]));
        addNotification('Post saved (Demo Mode)');
        return { error: null };
      }
    } else {
      // 2. Unsave post from Supabase
      if (isSupabaseConfigured && supabase) {
        try {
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

          setSavedPostIds(prev => {
            const next = new Set(prev);
            next.delete(postId);
            return next;
          });
          setSavedPosts(prev => prev.filter(p => p.id !== postId));
          addNotification('Post removed from saved bookmarks.');
          return { error: null };
        } catch (err) {
          const msg = getSavedPostErrorMessage(err);
          addNotification(msg);
          return { error: err };
        }
      } else {
        setSavedPostIds(prev => {
          const next = new Set(prev);
          next.delete(postId);
          return next;
        });
        setSavedPosts(prev => prev.filter(p => p.id !== postId));
        addNotification('Post removed from saved bookmarks.');
        return { error: null };
      }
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
    if (!isSupabaseConfigured || !supabase) {
      return { data: [], error: null };
    }

    try {
      const { data, error } = await supabase
        .from('comments')
        .select(`
          id,
          post_id,
          author_id,
          content,
          created_at,
          profiles (
            id,
            username,
            full_name,
            avatar_url
          )
        `)
        .eq('post_id', postId)
        .order('created_at', { ascending: true });

      if (error) {
        console.error('[Supabase comments.select error]:', error);
        const isTableMissing = error.code === '42P01' || error.code === 'PGRST205' || error.message?.includes('could not find the table');
        if (isTableMissing) {
          return { 
            data: [], 
            error: new Error('Comments table not found in Supabase. Please run the Phase 5 migration script in your SQL Editor.') 
          };
        }
        return { data: [], error: new Error(getCommentErrorMessage(error, 'Could not load comments.')) };
      }

      const formatted = (data || []).map(row => {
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
          createdAt: row.created_at,
          author: {
            id: authorId,
            name: authorName,
            username: authorHandle,
            avatar: authorAvatar,
          },
        };
      });

      return { data: formatted, error: null };
    } catch (err) {
      console.error('[Supabase fetchComments exception]:', err);
      return { data: [], error: err };
    }
  }, []);

  // Add a comment to a post
  const addComment = async (postId, content) => {
    if (!activeUser) {
      addNotification('Please sign in to leave a comment.');
      return { data: null, error: new Error('User not authenticated') };
    }

    const trimmed = (content || '').trim();
    if (!trimmed) {
      addNotification('Comment cannot be empty.');
      return { data: null, error: new Error('Comment cannot be empty.') };
    }

    if (isSupabaseConfigured && supabase) {
      try {
        const { data, error } = await supabase
          .from('comments')
          .insert({
            post_id: postId,
            author_id: activeUser.id,
            content: trimmed,
          })
          .select(`
            id,
            post_id,
            author_id,
            content,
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
          console.error('[Supabase comments.insert error]:', error);
          const msg = getCommentErrorMessage(error, 'Failed to post comment.');
          addNotification(msg);
          return { data: null, error: new Error(msg) };
        }

        const authorId = data.author_id || data.user_id || activeUser.id;
        const profile = data.profiles || {};
        const authorName = profile.full_name || profile.username || activeUser.name || 'Eco Member';
        const authorHandle = profile.username ? `@${profile.username}` : activeUser.username;
        const authorAvatar = profile.avatar_url || activeUser.avatar;

        const newComment = {
          id: data.id,
          postId: data.post_id,
          authorId,
          userId: authorId,
          content: data.content,
          createdAt: data.created_at,
          author: {
            id: authorId,
            name: authorName,
            username: authorHandle,
            avatar: authorAvatar,
          },
        };

        // Increment comments count on post in feed and saved posts
        setPosts(prev => prev.map(p => p.id === postId ? { ...p, comments: (p.comments || 0) + 1 } : p));
        setSavedPosts(prev => prev.map(p => p.id === postId ? { ...p, comments: (p.comments || 0) + 1 } : p));
        addNotification('Comment posted!');

        return { data: newComment, error: null };
      } catch (err) {
        console.error('[Supabase addComment exception]:', err);
        const msg = getCommentErrorMessage(err);
        addNotification(msg);
        return { data: null, error: err };
      }
    } else {
      // Demo fallback
      const demoComment = {
        id: `demo_c_${Date.now()}`,
        postId,
        authorId: activeUser.id,
        userId: activeUser.id,
        content: trimmed,
        createdAt: new Date().toISOString(),
        author: {
          id: activeUser.id,
          name: activeUser.name,
          username: activeUser.username,
          avatar: activeUser.avatar,
        },
      };

      setPosts(prev => prev.map(p => p.id === postId ? { ...p, comments: (p.comments || 0) + 1 } : p));
      setSavedPosts(prev => prev.map(p => p.id === postId ? { ...p, comments: (p.comments || 0) + 1 } : p));
      addNotification('Comment posted (Demo Mode)');
      return { data: demoComment, error: null };
    }
  };

  // Delete a comment
  const deleteComment = async (commentId, postId) => {
    if (!activeUser) {
      addNotification('Please sign in to delete your comment.');
      return { error: new Error('User not authenticated') };
    }

    if (isSupabaseConfigured && supabase) {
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
      setPosts(prev => prev.map(p => p.id === postId ? { ...p, comments: Math.max(0, (p.comments || 0) - 1) } : p));
      setSavedPosts(prev => prev.map(p => p.id === postId ? { ...p, comments: Math.max(0, (p.comments || 0) - 1) } : p));
      addNotification('Comment deleted (Demo Mode)');
      return { error: null };
    }
  };

  const joinCampaign = async (campaignId) => {
    if (!activeUser && !isDemoMode) {
      addNotification('Please sign in to join campaigns.');
      return;
    }

    setCampaigns(prev => prev.map(c => {
      if (c.id === campaignId && !c.isJoined) {
        addNotification(`You joined ${c.title}!`);
        return { ...c, isJoined: true, participants: c.participants + 1 };
      }
      return c;
    }));

    if (isSupabaseConfigured && supabase && activeUser) {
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

  const completeChallenge = (challengeId) => {
    let pointsAwarded = 0;
    let challengeTitle = '';

    setChallenges(prev => {
      const targetChallenge = prev.find(c => c.id === challengeId);
      if (!targetChallenge || targetChallenge.isCompleted) return prev;

      pointsAwarded = targetChallenge.ecoPoints || targetChallenge.points || 50;
      challengeTitle = targetChallenge.title;

      return prev.map(c => 
        c.id === challengeId 
          ? { ...c, isCompleted: true, progress: c.target }
          : c
      );
    });

    if (pointsAwarded > 0) {
      addBonusPoints(pointsAwarded);
      addNotification(`Challenge completed: ${challengeTitle}! (+${pointsAwarded} pts)`);
    }
  };

  const recordAction = async (action) => {
    if (!activeUser && !isDemoMode) {
      addNotification('Please sign in to record eco actions.');
      setActionModalOpen(false);
      return { error: new Error('Please sign in to record eco actions.') };
    }

    const points = action.points || 15;
    addBonusPoints(points);

    const newAction = {
      id: Date.now().toString(),
      actionId: action.id,
      title: action.title,
      points,
      date: new Date().toISOString(),
    };
    setEcoActions(prev => [newAction, ...prev]);

    let dbSuccess = false;
    let dbError = null;

    // Persist to Supabase eco_actions table if available
    if (isSupabaseConfigured && supabase && activeUser?.id) {
      try {
        const { error } = await supabase
          .from('eco_actions')
          .insert({
            user_id: activeUser.id,
            action_type: action.title || action.id,
            points_earned: points,
          });

        if (error) {
          dbError = error;
          console.warn('Eco-action could not be saved to Supabase (saved locally):', error.message);
        } else {
          dbSuccess = true;
        }
      } catch (err) {
        dbError = err;
        console.warn('Exception recording eco-action to Supabase:', err);
      }
    }

    if (dbSuccess) {
      addNotification(`Awesome! You recorded: ${action.title} (+${points} pts synced)`);
    } else if (dbError) {
      addNotification(`Recorded locally: ${action.title} (+${points} pts). Note: offline/unverified database state.`);
    } else {
      addNotification(`Awesome! You recorded: ${action.title} (+${points} pts)`);
    }

    setActionModalOpen(false);
    return { success: true, dbSuccess, error: dbError };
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

      addNotification('Environmental issue reported to Supabase successfully. Thank you!');
      return { success: true, data };
    } else {
      // Demo Mode or unconfigured backend fallback
      addNotification('Environmental issue recorded (Demo Mode - local preview only).');
      return { success: true, isDemo: true };
    }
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
    return savedPosts.map(p => ({
      ...p,
      isSaved: savedPostIds.has(p.id),
      isLiked: likedPostIds.has(p.id),
    }));
  }, [savedPosts, savedPostIds, likedPostIds]);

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
    postsError,
    isDemoMode,
    refreshPosts: fetchPosts,
    uploadPostImage,
    savedPosts: savedPostsWithInteractions,
    savedPostsLoading,
    savedPostsError,
    savedPostIds,
    likedPostIds,
    fetchSavedPosts,
    toggleSavePost,
    toggleLikePost,
    fetchComments,
    addComment,
    deleteComment,
    campaigns,
    challenges,
    ecoActions,
    theme,
    notifications,
    isActionModalOpen,
    setActionModalOpen,
    isReportModalOpen,
    setReportModalOpen,
    toggleTheme,
    addPost,
    deletePost,
    joinCampaign,
    completeChallenge,
    recordAction,
    reportIssue,
    searchQuery,
    setSearchQuery,
    selectedCategory,
    setSelectedCategory,
    bonusPoints,
    addBonusPoints,
    ecoPoints: activeUser ? activeUser.ecoPoints : bonusPoints,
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
