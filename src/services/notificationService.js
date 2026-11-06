// NisargConnect Notification Service
// Provides real-time synchronization, Supabase database persistence,
// deduplication, mention parsing, and resilient local caching fallbacks.

import { supabase, isSupabaseConfigured } from '../lib/supabase.js';

export const NOTIFICATION_TABS = [
  { id: 'all', label: 'All', types: [] },
  { id: 'likes', label: 'Likes', types: ['like'] },
  { id: 'comments', label: 'Comments', types: ['comment', 'comment_reply'] },
  { id: 'follows', label: 'Follows', types: ['follow'] },
  { id: 'mentions', label: 'Mentions', types: ['mention'] },
  { id: 'campaigns', label: 'Campaigns', types: ['campaign', 'challenge'] },
];

const LOCAL_STORAGE_PREFIX = 'eco_notifications_';

/**
 * Safely read cached notifications for a specific user ID
 */
export function getLocalNotifications(userId) {
  if (!userId) return [];
  try {
    const raw = localStorage.getItem(`${LOCAL_STORAGE_PREFIX}${userId}`);
    return raw ? JSON.parse(raw) : [];
  } catch (err) {
    console.warn('[NotificationService getLocalNotifications]:', err);
    return [];
  }
}

/**
 * Safely persist cached notifications for a specific user ID
 */
export function setLocalNotifications(userId, notifications) {
  if (!userId) return;
  try {
    localStorage.setItem(
      `${LOCAL_STORAGE_PREFIX}${userId}`,
      JSON.stringify(notifications.slice(0, 100))
    );
  } catch (err) {
    console.warn('[NotificationService setLocalNotifications]:', err);
  }
}

/**
 * Extract unique @usernames mentioned within text
 * Example: "Great work @rohan_saves and @aarya_green!" -> ["rohan_saves", "aarya_green"]
 */
export function extractMentions(text) {
  if (!text || typeof text !== 'string') return [];
  const matches = text.match(/@([a-zA-Z0-9_\u0900-\u097F]+)/g);
  if (!matches) return [];
  const clean = matches.map(m => m.slice(1).trim()).filter(Boolean);
  return Array.from(new Set(clean));
}

/**
 * Format relative timestamps gracefully
 */
export function formatNotificationTime(timestamp) {
  if (!timestamp) return 'Just now';
  try {
    const date = new Date(timestamp);
    if (isNaN(date.getTime())) return 'Recently';

    const now = Date.now();
    const diffMs = now - date.getTime();
    const diffSec = Math.floor(diffMs / 1000);
    const diffMin = Math.floor(diffSec / 60);
    const diffHr = Math.floor(diffMin / 60);
    const diffDays = Math.floor(diffHr / 24);

    if (diffSec < 60) return 'Just now';
    if (diffMin < 60) return `${diffMin}m ago`;
    if (diffHr < 24) return `${diffHr}h ago`;
    if (diffDays === 1) return 'Yesterday';
    if (diffDays < 7) return `${diffDays}d ago`;
    return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  } catch {
    return 'Recently';
  }
}

/**
 * Format human-readable details and icon attributes for a notification item
 */
export function getNotificationDetails(notif) {
  if (!notif) {
    return {
      actionText: 'interacted with your profile',
      targetUrl: '/',
      actorName: 'Eco Member',
      actorUsername: '@member',
      actorAvatar: 'https://ui-avatars.com/api/?name=Eco+Member&background=10b981&color=fff',
    };
  }

  const actorName = notif.actor?.name || notif.actor?.full_name || notif.actor?.username || 'Eco Member';
  const actorUsername = notif.actor?.username 
    ? (notif.actor.username.startsWith('@') ? notif.actor.username : `@${notif.actor.username}`)
    : '@member';
  const actorAvatar = notif.actor?.avatar || notif.actor?.avatar_url || `https://ui-avatars.com/api/?name=${encodeURIComponent(actorName)}&background=10b981&color=fff`;

  let actionText = '';
  let targetUrl = '/';

  switch (notif.type) {
    case 'like':
      actionText = 'liked your post';
      targetUrl = notif.post_id ? `/post/${notif.post_id}` : '/';
      break;

    case 'comment':
      actionText = notif.message 
        ? `commented: "${notif.message.slice(0, 50)}${notif.message.length > 50 ? '...' : ''}"`
        : 'commented on your post';
      targetUrl = notif.post_id ? `/post/${notif.post_id}` : '/';
      break;

    case 'comment_reply':
      actionText = notif.message 
        ? `replied to your comment: "${notif.message.slice(0, 50)}${notif.message.length > 50 ? '...' : ''}"`
        : 'replied to your comment';
      targetUrl = notif.post_id ? `/post/${notif.post_id}` : '/';
      break;

    case 'follow':
      actionText = 'started following you';
      targetUrl = notif.actor_id ? `/profile/${notif.actor_id}` : '/profile';
      break;

    case 'mention':
      actionText = notif.message 
        ? `mentioned you: "${notif.message.slice(0, 50)}${notif.message.length > 50 ? '...' : ''}"`
        : 'mentioned you in a post';
      targetUrl = notif.post_id ? `/post/${notif.post_id}` : '/';
      break;

    case 'campaign':
      actionText = notif.message || 'New environmental campaign announced';
      targetUrl = '/campaigns';
      break;

    case 'challenge':
      actionText = notif.message || 'New eco habit challenge launched';
      targetUrl = '/challenges';
      break;

    default:
      actionText = notif.message || 'sent you an update';
      targetUrl = notif.post_id ? `/post/${notif.post_id}` : '/';
  }

  return {
    actionText,
    targetUrl,
    actorName,
    actorUsername,
    actorAvatar,
    postThumbnail: notif.post?.image_url || notif.post?.image || null,
  };
}

/**
 * Fetch all notifications for the authenticated user
 */
export async function fetchUserNotifications(userId) {
  if (!userId) return [];

  // Read local cache first for instant rendering
  const cached = getLocalNotifications(userId);

  if (!isSupabaseConfigured || !supabase) {
    return cached;
  }

  try {
    const { data, error } = await supabase
      .from('notifications')
      .select(`
        id,
        user_id,
        actor_id,
        type,
        post_id,
        comment_id,
        campaign_id,
        challenge_id,
        message,
        is_read,
        created_at,
        actor:profiles!actor_id (
          id,
          full_name,
          username,
          avatar_url
        ),
        post:posts!post_id (
          id,
          content,
          image_url,
          category
        )
      `)
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(60);

    if (error) {
      // 42P01 / PGRST205 indicates table not yet migrated on Supabase
      if (error.code === '42P01' || error.code === 'PGRST205' || error.message?.includes('could not find the table')) {
        console.warn('[notificationService]: notifications table not yet migrated. Using session store.');
        return cached;
      }
      console.error('[notificationService.fetchUserNotifications error]:', error);
      return cached;
    }

    if (Array.isArray(data)) {
      // Normalize actors and posts for uniform presentation
      const normalized = data.map(item => ({
        ...item,
        actor: {
          id: item.actor?.id || item.actor_id,
          name: item.actor?.full_name || item.actor?.username || 'Eco Member',
          username: item.actor?.username ? `@${item.actor.username.replace(/^@/, '')}` : '@member',
          avatar: item.actor?.avatar_url || `https://ui-avatars.com/api/?name=${encodeURIComponent(item.actor?.full_name || 'Member')}&background=10b981&color=fff`,
        },
        post: item.post ? {
          id: item.post.id,
          content: item.post.content,
          image_url: item.post.image_url,
          category: item.post.category,
        } : null
      }));

      setLocalNotifications(userId, normalized);
      return normalized;
    }

    return cached;
  } catch (err) {
    console.error('[notificationService.fetchUserNotifications exception]:', err);
    return cached;
  }
}

/**
 * Create a new notification for a user
 * Ensures:
 * 1. user_id != actor_id (never notify oneself)
 * 2. Deduplicates likes and follows
 */
export async function createNotification(payload) {
  const {
    userId,
    actorId,
    type,
    postId = null,
    commentId = null,
    campaignId = null,
    challengeId = null,
    message = '',
    actor = null,
    post = null,
  } = payload || {};

  // Rule 1: Never notify user for their own action
  if (!userId || !actorId || userId === actorId) {
    return { data: null, error: null };
  }

  const existingList = getLocalNotifications(userId);

  // Rule 2: Deduplicate notifications to prevent duplicates
  if (type === 'like' && postId) {
    const alreadyLiked = existingList.some(
      n => n.type === 'like' && n.actor_id === actorId && n.post_id === postId
    );
    if (alreadyLiked) {
      return { data: null, error: null };
    }
  }

  if (type === 'follow') {
    const alreadyFollowed = existingList.some(
      n => n.type === 'follow' && n.actor_id === actorId
    );
    if (alreadyFollowed) {
      return { data: null, error: null };
    }
  }

  if ((type === 'comment' || type === 'comment_reply') && commentId) {
    const alreadyCommented = existingList.some(
      n => (n.type === 'comment' || n.type === 'comment_reply') && n.actor_id === actorId && n.comment_id === commentId
    );
    if (alreadyCommented) {
      return { data: null, error: null };
    }
  }

  if (type === 'mention' && (postId || commentId)) {
    const alreadyMentioned = existingList.some(
      n => n.type === 'mention' && n.actor_id === actorId && (
        (postId && n.post_id === postId) || (commentId && n.comment_id === commentId)
      )
    );
    if (alreadyMentioned) {
      return { data: null, error: null };
    }
  }

  const localItem = {
    id: `notif-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
    user_id: userId,
    actor_id: actorId,
    type,
    post_id: postId,
    comment_id: commentId,
    campaign_id: campaignId,
    challenge_id: challengeId,
    message,
    is_read: false,
    created_at: new Date().toISOString(),
    actor: actor || {
      id: actorId,
      name: 'Eco Member',
      username: '@member',
      avatar: `https://ui-avatars.com/api/?name=Member&background=10b981&color=fff`,
    },
    post: post || null,
  };

  // Prepend to local storage for immediate reactivity in demo / session mode
  setLocalNotifications(userId, [localItem, ...existingList]);

  return { data: localItem, error: null };
}

/**
 * Create a server-side verified mention notification via secure RPC.
 * The PostgreSQL function validates caller authorship, actual content text,
 * existence of recipient, and prevents self-mentions.
 */
export async function sendMentionNotification({ postId, commentId = null, username }) {
  if (!username || !postId) return { data: null, error: null };
  const cleanUsername = username.replace(/^@/, '').trim();
  if (!cleanUsername) return { data: null, error: null };

  if (isSupabaseConfigured && supabase) {
    try {
      const { data, error } = await supabase.rpc('create_mention_notification', {
        p_post_id: postId,
        p_comment_id: commentId || null,
        p_mentioned_username: cleanUsername,
      });

      if (error) {
        // Log non-routine errors (ignore routine missing RPC code 42883 during pre-migration)
        if (error.code !== '42883' && error.code !== 'P0001' && error.code !== '42501') {
          console.warn('[notificationService.sendMentionNotification RPC warning]:', error.message);
        }
        return { data: null, error };
      }

      return { data, error: null };
    } catch (err) {
      console.warn('[notificationService.sendMentionNotification exception]:', err);
      return { data: null, error: err };
    }
  }

  return { data: null, error: null };
}

/**
 * Mark a single notification as read
 */
export async function markNotificationAsRead(notificationId, userId) {
  if (!notificationId || !userId) return;

  // 1. Update local cache
  const localList = getLocalNotifications(userId);
  const updated = localList.map(item => 
    item.id === notificationId ? { ...item, is_read: true } : item
  );
  setLocalNotifications(userId, updated);

  // 2. Update Supabase if valid UUID
  const isValidUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(notificationId);
  if (isSupabaseConfigured && supabase && isValidUuid) {
    try {
      await supabase
        .from('notifications')
        .update({ is_read: true })
        .eq('id', notificationId)
        .eq('user_id', userId);
    } catch (err) {
      console.warn('[notificationService.markNotificationAsRead warning]:', err);
    }
  }

  return updated;
}

/**
 * Mark all unread notifications as read for a user
 */
export async function markAllNotificationsAsRead(userId) {
  if (!userId) return [];

  // 1. Update local cache
  const localList = getLocalNotifications(userId);
  const updated = localList.map(item => ({ ...item, is_read: true }));
  setLocalNotifications(userId, updated);

  // 2. Update Supabase
  if (isSupabaseConfigured && supabase) {
    try {
      await supabase
        .from('notifications')
        .update({ is_read: true })
        .eq('user_id', userId)
        .eq('is_read', false);
    } catch (err) {
      console.warn('[notificationService.markAllNotificationsAsRead warning]:', err);
    }
  }

  return updated;
}

/**
 * Remove a notification
 */
export async function deleteNotification(notificationId, userId) {
  if (!notificationId || !userId) return;

  const localList = getLocalNotifications(userId);
  const updated = localList.filter(item => item.id !== notificationId);
  setLocalNotifications(userId, updated);

  const isValidUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(notificationId);
  if (isSupabaseConfigured && supabase && isValidUuid) {
    try {
      await supabase
        .from('notifications')
        .delete()
        .eq('id', notificationId)
        .eq('user_id', userId);
    } catch (err) {
      console.warn('[notificationService.deleteNotification warning]:', err);
    }
  }

  return updated;
}
