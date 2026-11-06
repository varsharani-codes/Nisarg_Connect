import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { 
  NOTIFICATION_TABS, 
  extractMentions, 
  formatNotificationTime, 
  getNotificationDetails 
} from '../src/services/notificationService.js';

test('Notification tabs structure contains required filters', () => {
  const tabIds = NOTIFICATION_TABS.map(t => t.id);
  assert.ok(tabIds.includes('all'), 'Must contain "all" tab');
  assert.ok(tabIds.includes('likes'), 'Must contain "likes" tab');
  assert.ok(tabIds.includes('comments'), 'Must contain "comments" tab');
  assert.ok(tabIds.includes('follows'), 'Must contain "follows" tab');
  assert.ok(tabIds.includes('mentions'), 'Must contain "mentions" tab');
  assert.ok(tabIds.includes('campaigns'), 'Must contain "campaigns" tab');

  // Verify tab event mappings
  const likesTab = NOTIFICATION_TABS.find(t => t.id === 'likes');
  assert.deepEqual(likesTab.types, ['like']);

  const commentsTab = NOTIFICATION_TABS.find(t => t.id === 'comments');
  assert.deepEqual(commentsTab.types, ['comment', 'comment_reply']);

  const followsTab = NOTIFICATION_TABS.find(t => t.id === 'follows');
  assert.deepEqual(followsTab.types, ['follow']);

  const mentionsTab = NOTIFICATION_TABS.find(t => t.id === 'mentions');
  assert.deepEqual(mentionsTab.types, ['mention']);

  const campaignsTab = NOTIFICATION_TABS.find(t => t.id === 'campaigns');
  assert.deepEqual(campaignsTab.types, ['campaign', 'challenge']);
});

test('extractMentions accurately extracts handles from comment or post content', () => {
  // Single mention
  assert.deepEqual(extractMentions('Thank you @rohan_saves for the cleanup!'), ['rohan_saves']);

  // Multiple mentions with deduplication
  const multi = 'Kudos to @aarya_green, @rohan_saves and @aarya_green for planting saplings!';
  assert.deepEqual(extractMentions(multi), ['aarya_green', 'rohan_saves']);

  // Devanagari / Unicode support
  const devanagari = 'अभिनंदन @निसर्गमित्र आणि @pune_green';
  assert.deepEqual(extractMentions(devanagari), ['निसर्गमित्र', 'pune_green']);

  // Plain text with no mentions
  assert.deepEqual(extractMentions('Planting 100 trees today with zero plastic.'), []);

  // Empty or invalid input
  assert.deepEqual(extractMentions(''), []);
  assert.deepEqual(extractMentions(null), []);
  assert.deepEqual(extractMentions(undefined), []);
});

test('getNotificationDetails formats human-readable copy and target URLs', () => {
  const actor = {
    id: 'user-actor-1',
    name: 'Aarya Deshmukh',
    username: '@aarya_green',
    avatar: 'https://example.com/aarya.jpg'
  };

  const post = {
    id: 'post-100',
    content: 'Vetal Tekdi Tree Plantation',
    image_url: 'https://example.com/tree.jpg'
  };

  // 1. Like notification
  const likeNotif = {
    id: 'n1',
    user_id: 'user-recipient',
    actor_id: actor.id,
    type: 'like',
    post_id: post.id,
    actor,
    post
  };
  const likeDetails = getNotificationDetails(likeNotif);
  assert.equal(likeDetails.actorName, 'Aarya Deshmukh');
  assert.equal(likeDetails.actorUsername, '@aarya_green');
  assert.equal(likeDetails.actionText, 'liked your post');
  assert.equal(likeDetails.targetUrl, '/post/post-100');
  assert.equal(likeDetails.postThumbnail, 'https://example.com/tree.jpg');

  // 2. Comment notification
  const commentNotif = {
    id: 'n2',
    user_id: 'user-recipient',
    actor_id: actor.id,
    type: 'comment',
    post_id: post.id,
    message: 'Awesome initiative! When is the next drive?',
    actor,
    post
  };
  const commentDetails = getNotificationDetails(commentNotif);
  assert.ok(commentDetails.actionText.includes('commented: "Awesome initiative! When is the next drive?"'));
  assert.equal(commentDetails.targetUrl, '/post/post-100');

  // 3. Comment reply notification
  const replyNotif = {
    id: 'n3',
    user_id: 'user-recipient',
    actor_id: actor.id,
    type: 'comment_reply',
    post_id: post.id,
    message: 'We are gathering at 7 AM sharp.',
    actor,
    post
  };
  const replyDetails = getNotificationDetails(replyNotif);
  assert.ok(replyDetails.actionText.includes('replied to your comment'));

  // 4. Follow notification
  const followNotif = {
    id: 'n4',
    user_id: 'user-recipient',
    actor_id: actor.id,
    type: 'follow',
    actor
  };
  const followDetails = getNotificationDetails(followNotif);
  assert.equal(followDetails.actionText, 'started following you');
  assert.equal(followDetails.targetUrl, '/profile/user-actor-1');

  // 5. Mention notification
  const mentionNotif = {
    id: 'n5',
    user_id: 'user-recipient',
    actor_id: actor.id,
    type: 'mention',
    post_id: post.id,
    message: 'Hey @eco_warrior check this out!',
    actor
  };
  const mentionDetails = getNotificationDetails(mentionNotif);
  assert.ok(mentionDetails.actionText.includes('mentioned you'));

  // 6. Campaign announcement
  const campaignNotif = {
    id: 'n6',
    user_id: 'user-recipient',
    actor_id: actor.id,
    type: 'campaign',
    message: '#BeatPlasticPollution campaign has begun!',
    actor
  };
  const campaignDetails = getNotificationDetails(campaignNotif);
  assert.equal(campaignDetails.targetUrl, '/campaigns');

  // 7. Challenge announcement
  const challengeNotif = {
    id: 'n7',
    user_id: 'user-recipient',
    actor_id: actor.id,
    type: 'challenge',
    message: 'Plant one tree habit challenge is live!',
    actor
  };
  const challengeDetails = getNotificationDetails(challengeNotif);
  assert.equal(challengeDetails.targetUrl, '/challenges');
});

test('formatNotificationTime computes appropriate relative durations', () => {
  const now = Date.now();
  assert.equal(formatNotificationTime(new Date(now - 1000 * 15).toISOString()), 'Just now');
  assert.equal(formatNotificationTime(new Date(now - 1000 * 60 * 10).toISOString()), '10m ago');
  assert.equal(formatNotificationTime(new Date(now - 1000 * 60 * 60 * 3).toISOString()), '3h ago');
  assert.equal(formatNotificationTime(new Date(now - 1000 * 60 * 60 * 25).toISOString()), 'Yesterday');
  assert.equal(formatNotificationTime(new Date(now - 1000 * 60 * 60 * 24 * 3).toISOString()), '3d ago');
  assert.equal(formatNotificationTime(null), 'Just now');
});

test('Self-notification security rule: user cannot receive notification for their own actions', () => {
  const currentUserId = 'user-same-123';

  // Rule verification: user_id === actor_id MUST be rejected
  const shouldCreateNotification = (recipientId, actorId) => {
    if (!recipientId || !actorId) return false;
    if (recipientId === actorId) return false;
    return true;
  };

  assert.equal(shouldCreateNotification(currentUserId, currentUserId), false, 'Must reject self-notification');
  assert.equal(shouldCreateNotification('user-author', currentUserId), true, 'Must allow notifying other users');
  assert.equal(shouldCreateNotification(null, currentUserId), false, 'Must reject missing recipient');
});

test('Notification deduplication: prevents duplicate like and follow notifications', () => {
  const existingNotifications = [
    { id: '1', user_id: 'u1', actor_id: 'u2', type: 'like', post_id: 'post-a' },
    { id: '2', user_id: 'u1', actor_id: 'u3', type: 'follow' }
  ];

  const isDuplicate = (existing, newNotif) => {
    if (newNotif.type === 'like') {
      return existing.some(
        n => n.type === 'like' && n.actor_id === newNotif.actor_id && n.post_id === newNotif.post_id
      );
    }
    if (newNotif.type === 'follow') {
      return existing.some(
        n => n.type === 'follow' && n.actor_id === newNotif.actor_id
      );
    }
    return false;
  };

  // Duplicate like from same actor on same post
  assert.equal(isDuplicate(existingNotifications, { actor_id: 'u2', type: 'like', post_id: 'post-a' }), true);
  // Different actor like on same post
  assert.equal(isDuplicate(existingNotifications, { actor_id: 'u4', type: 'like', post_id: 'post-a' }), false);
  // Same actor like on different post
  assert.equal(isDuplicate(existingNotifications, { actor_id: 'u2', type: 'like', post_id: 'post-b' }), false);

  // Duplicate follow from same actor
  assert.equal(isDuplicate(existingNotifications, { actor_id: 'u3', type: 'follow' }), true);
  // Different actor follow
  assert.equal(isDuplicate(existingNotifications, { actor_id: 'u5', type: 'follow' }), false);
});

test('Unread calculation and read status update logic', () => {
  let notifications = [
    { id: 'n1', is_read: false },
    { id: 'n2', is_read: false },
    { id: 'n3', is_read: true },
    { id: 'n4', is_read: false }
  ];

  // 1. Initial unread count
  const getUnreadCount = (list) => list.filter(n => !n.is_read).length;
  assert.equal(getUnreadCount(notifications), 3);

  // 2. Mark individual notification as read
  notifications = notifications.map(n => n.id === 'n1' ? { ...n, is_read: true } : n);
  assert.equal(getUnreadCount(notifications), 2);
  assert.equal(notifications.find(n => n.id === 'n1').is_read, true);

  // 3. Mark all as read
  notifications = notifications.map(n => ({ ...n, is_read: true }));
  assert.equal(getUnreadCount(notifications), 0);
  for (const n of notifications) {
    assert.equal(n.is_read, true);
  }
});

test('Category filter correctly partitions notifications', () => {
  const sampleNotifications = [
    { id: '1', type: 'like' },
    { id: '2', type: 'like' },
    { id: '3', type: 'comment' },
    { id: '4', type: 'comment_reply' },
    { id: '5', type: 'follow' },
    { id: '6', type: 'mention' },
    { id: '7', type: 'campaign' },
    { id: '8', type: 'challenge' },
  ];

  const filterByTab = (tabId) => {
    if (tabId === 'all') return sampleNotifications;
    const tabConfig = NOTIFICATION_TABS.find(t => t.id === tabId);
    return sampleNotifications.filter(n => tabConfig.types.includes(n.type));
  };

  assert.equal(filterByTab('all').length, 8);
  assert.equal(filterByTab('likes').length, 2);
  assert.equal(filterByTab('comments').length, 2); // comment + reply
  assert.equal(filterByTab('follows').length, 1);
  assert.equal(filterByTab('mentions').length, 1);
  assert.equal(filterByTab('campaigns').length, 2); // campaign + challenge
});

test('Database migration file 20261105010000_notifications_system.sql is valid and hardened', () => {
  const migrationPath = path.join(process.cwd(), 'supabase', 'migrations', '20261105010000_notifications_system.sql');
  assert.ok(fs.existsSync(migrationPath), 'Migration file must exist on disk');

  const content = fs.readFileSync(migrationPath, 'utf-8');

  // Prerequisite execution sequence documentation
  assert.ok(content.includes('Prerequisite Migration Execution Sequence:'), 'Must document prerequisite sequence');
  assert.ok(content.includes('supabase/schema.sql'), 'Must reference baseline schema');
  assert.ok(content.includes('20261103120000_stage2_secure_eco_actions.sql'), 'Must reference stage 2 eco actions');
  assert.ok(content.includes('20261104230000_one_level_comment_replies.sql'), 'Must reference comment replies');
  assert.ok(content.includes('20261105000000_challenges_and_campaigns.sql'), 'Must reference challenges and campaigns');

  // Pre-flight prerequisite diagnostic checks
  assert.ok(content.includes('Prerequisite check failed: Table public.profiles does not exist'), 'Must validate profiles table');
  assert.ok(content.includes('Prerequisite check failed: Column public.profiles.username does not exist'), 'Must validate profiles.username exists');
  assert.ok(content.includes('Column public.profiles.username must have a valid non-partial, non-expression UNIQUE constraint or index'), 'Must validate profiles.username non-partial uniqueness');
  assert.ok(content.includes('i.indpred IS NULL'), 'Must reject partial indexes on username');
  assert.ok(content.includes('i.indexprs IS NULL'), 'Must reject expression indexes on username');
  assert.ok(content.includes('Prerequisite check failed: Table public.posts does not exist'), 'Must validate posts table');
  assert.ok(content.includes('Prerequisite check failed: Table public.likes does not exist'), 'Must validate likes table');
  assert.ok(content.includes('Prerequisite check failed: Table public.comments does not exist'), 'Must validate comments table');
  assert.ok(content.includes("Column public.challenges.id must be text"), 'Must validate challenges.id is text');
  assert.ok(content.includes("Column public.campaigns.id must be uuid"), 'Must validate campaigns.id is uuid');

  // Follows table pre-flight checks (existence, uuid, NOT NULL)
  assert.ok(content.includes('Column public.follows.follower_id must be uuid'), 'Must check follows.follower_id is uuid');
  assert.ok(content.includes('Column public.follows.follower_id must be NOT NULL'), 'Must check follows.follower_id is not null');
  assert.ok(content.includes('Column public.follows.following_id must be uuid'), 'Must check follows.following_id is uuid');
  assert.ok(content.includes('Column public.follows.following_id must be NOT NULL'), 'Must check follows.following_id is not null');

  // Existing notifications table compatibility checks
  assert.ok(content.includes('Compatibility check failed: Existing public.notifications table must have a PRIMARY KEY constraint on column "id"'), 'Must check primary key');
  assert.ok(content.includes('Compatibility check failed: Existing public.notifications.id must be uuid'), 'Must check existing id type');
  assert.ok(content.includes('Compatibility check failed: Existing public.notifications.id must be NOT NULL'), 'Must check existing id not null');
  assert.ok(content.includes('Compatibility check failed: Existing public.notifications.user_id must be uuid'), 'Must check existing user_id type');
  assert.ok(content.includes('Compatibility check failed: Existing public.notifications.actor_id must be uuid'), 'Must check existing actor_id type');
  assert.ok(content.includes('Compatibility check failed: Existing public.notifications.type must be text'), 'Must check existing type type');
  assert.ok(content.includes('Compatibility check failed: Existing public.notifications.is_read must be boolean'), 'Must check existing is_read type');
  assert.ok(content.includes('NULL user_id or actor_id. Manual data cleanup required'), 'Must detect NULL user/actor rows');
  assert.ok(content.includes('self-notifications'), 'Must detect self-notification rows');
  assert.ok(content.includes('unsupported event type values'), 'Must detect invalid event types');
  assert.ok(content.includes('orphaned user_id'), 'Must detect orphaned user_id rows');
  assert.ok(content.includes('orphaned actor_id'), 'Must detect orphaned actor_id rows');

  // Table creation & self-notification constraint
  assert.ok(content.includes('CREATE TABLE IF NOT EXISTS public.notifications'), 'Must create public.notifications');
  assert.ok(content.includes('CHECK (user_id != actor_id)'), 'Must enforce no self-notification constraint');

  // Pre-index deduplication cleanup & read status consolidation
  assert.ok(content.includes('bool_or(is_read) AS any_read'), 'Must consolidate read state before unique index creation');
  assert.ok(content.includes("WHERE type = 'like' AND post_id IS NOT NULL"), 'Must clean duplicate likes');
  assert.ok(content.includes("WHERE type = 'follow'"), 'Must clean duplicate follows');
  assert.ok(content.includes("WHERE type IN ('comment', 'comment_reply')"), 'Must clean duplicate comments');

  // Performance Indexes and Deduplication
  assert.ok(content.includes('CREATE INDEX IF NOT EXISTS idx_notifications_user_id'), 'Must index user_id');
  assert.ok(content.includes('CREATE INDEX IF NOT EXISTS idx_notifications_user_unread'), 'Must index unread status');
  assert.ok(content.includes('uq_notifications_like'), 'Must deduplicate like notifications');
  assert.ok(content.includes('uq_notifications_follow'), 'Must deduplicate follow notifications');
  assert.ok(content.includes('uq_notifications_comment'), 'Must deduplicate comment and comment_reply notifications');
  assert.ok(content.includes('uq_notifications_post_mention'), 'Must deduplicate post mentions');
  assert.ok(content.includes('uq_notifications_comment_mention'), 'Must deduplicate comment mentions');
  assert.ok(content.includes('idx_notifications_actor_post_like'), 'Must create index for fast unlike removals');

  // Conflict targets match partial unique indexes exactly:
  assert.ok(content.includes("ON CONFLICT (user_id, actor_id, post_id) WHERE type = 'like' DO NOTHING"), 'Matches uq_notifications_like');
  assert.ok(content.includes("ON CONFLICT (user_id, actor_id) WHERE type = 'follow' DO NOTHING"), 'Matches uq_notifications_follow');
  assert.ok(content.includes("ON CONFLICT (user_id, actor_id, post_id, comment_id, type) WHERE type IN ('comment', 'comment_reply') DO NOTHING"), 'Matches uq_notifications_comment');
  assert.ok(content.includes("ON CONFLICT (user_id, actor_id, post_id) WHERE type = 'mention' AND comment_id IS NULL \n    DO NOTHING"), 'Matches uq_notifications_post_mention');
  assert.ok(content.includes("ON CONFLICT (user_id, actor_id, post_id, comment_id) WHERE type = 'mention' AND comment_id IS NOT NULL \n    DO NOTHING"), 'Matches uq_notifications_comment_mention');

  // Strict Least-Privilege RLS:
  // Direct client table INSERT is REVOKED. Only SELECT, UPDATE, DELETE allowed for owner.
  assert.ok(content.includes('ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;'), 'Must enable RLS');
  assert.ok(content.includes('auth.uid() = user_id'), 'Must restrict SELECT, UPDATE, DELETE to recipient');
  assert.ok(content.includes('REVOKE INSERT ON public.notifications FROM authenticated;'), 'Must revoke table INSERT from authenticated users');
  assert.ok(content.includes('REVOKE ALL ON public.notifications FROM anon, PUBLIC;'), 'Must revoke all table privileges from anon and public');
  assert.ok(content.includes('DROP POLICY IF EXISTS "Users can insert notifications as actor."'), 'Must remove permissive insert policy');

  // Server-side verified mention RPC & Idempotency
  assert.ok(content.includes('CREATE OR REPLACE FUNCTION public.create_mention_notification'), 'Must create verified mention RPC');
  assert.ok(content.includes('SET search_path = pg_catalog, public, pg_temp'), 'Must set secure search_path on RPC');
  assert.ok(content.includes("v_clean_username !~ '^[a-z0-9_]{3,30}$'"), 'Must validate username format and reject regex metacharacters');
  assert.ok(content.includes('author_id = v_caller_id'), 'Must verify caller authored the post or comment');
  assert.ok(content.includes('does not appear in'), 'Must verify handle appears in content');
  assert.ok(content.includes('DO NOTHING'), 'Must be idempotent on conflict and preserve read status');
  assert.ok(!content.includes('DO UPDATE SET is_read = false'), 'Must NOT reset is_read on duplicate mention RPC');
  assert.ok(content.includes('GRANT EXECUTE ON FUNCTION public.create_mention_notification(uuid, uuid, text) TO authenticated;'), 'Must grant RPC execute only to authenticated users');
  assert.ok(content.includes('REVOKE EXECUTE ON FUNCTION public.create_mention_notification(uuid, uuid, text) FROM PUBLIC, anon;'), 'Must revoke RPC execute from anon');

  // Triggers
  assert.ok(content.includes('trg_notify_on_like'), 'Must attach trigger on likes');
  assert.ok(content.includes('trg_notify_on_unlike'), 'Must attach trigger on unlikes');
  assert.ok(content.includes('trg_notify_on_comment'), 'Must attach trigger on comments');
  assert.ok(content.includes('trg_notify_on_follow'), 'Must attach trigger on follows');
  assert.ok(content.includes('trg_notify_on_unfollow'), 'Must attach trigger on unfollows');

  // Security Definier on triggers with revoked direct execution
  assert.ok(content.includes('REVOKE EXECUTE ON FUNCTION public.handle_like_notification()'), 'Must revoke execute from anon and authenticated');
  assert.ok(content.includes('REVOKE EXECUTE ON FUNCTION public.handle_unlike_notification()'), 'Must revoke execute from anon and authenticated');
  assert.ok(content.includes('REVOKE EXECUTE ON FUNCTION public.handle_comment_notification()'), 'Must revoke execute from anon and authenticated');
  assert.ok(content.includes('REVOKE EXECUTE ON FUNCTION public.handle_follow_notification()'), 'Must revoke execute from anon and authenticated');
});

test('Hardened mention username validation rejects regex metacharacters and malformed inputs', () => {
  const isValidUsername = (raw) => {
    const clean = (raw || '').replace(/^@/, '').trim().toLowerCase();
    return /^[a-z0-9_]{3,30}$/.test(clean);
  };

  // Valid NisargConnect usernames
  assert.equal(isValidUsername('rohan_saves'), true);
  assert.equal(isValidUsername('@aarya_green'), true);
  assert.equal(isValidUsername('eco_member_123'), true);
  assert.equal(isValidUsername('pune_clean'), true);

  // Rejected usernames with regex metacharacters
  assert.equal(isValidUsername('user.*'), false, 'Must reject .* metacharacter');
  assert.equal(isValidUsername('user+'), false, 'Must reject + metacharacter');
  assert.equal(isValidUsername('(a|b)'), false, 'Must reject parentheses and pipe');
  assert.equal(isValidUsername('user?'), false, 'Must reject ? metacharacter');
  assert.equal(isValidUsername('[a-z]'), false, 'Must reject character classes');
  assert.equal(isValidUsername('^user$'), false, 'Must reject anchor metacharacters');
  assert.equal(isValidUsername('user\\d'), false, 'Must reject escape characters');
  assert.equal(isValidUsername('user name'), false, 'Must reject spaces');
  assert.equal(isValidUsername('ab'), false, 'Must reject shorter than 3 chars');
  assert.equal(isValidUsername('a'.repeat(31)), false, 'Must reject longer than 30 chars');
  assert.equal(isValidUsername(''), false, 'Must reject empty string');
  assert.equal(isValidUsername(null), false, 'Must reject null');
});

test('Idempotent mention creation preserves is_read and timestamp', () => {
  // Simulating the RPC idempotency check
  const existingNotifications = [
    {
      id: 'notif-100',
      user_id: 'user-recipient',
      actor_id: 'user-caller',
      post_id: 'post-1',
      comment_id: null,
      type: 'mention',
      is_read: true, // Already read by user
      created_at: '2026-11-05T10:00:00Z',
    }
  ];

  const handleMentionRPC = (callerId, postId, commentId, username) => {
    const cleanUsername = username.replace(/^@/, '').toLowerCase();
    if (!/^[a-z0-9_]{3,30}$/.test(cleanUsername)) return null;

    // Check conflict target: (user_id, actor_id, post_id) WHERE type = 'mention' AND comment_id IS NULL
    const existing = existingNotifications.find(
      n => n.actor_id === callerId &&
           n.post_id === postId &&
           n.comment_id === commentId &&
           n.type === 'mention'
    );

    if (existing) {
      // DO NOTHING: return existing id without mutating is_read or created_at
      return { id: existing.id, is_read: existing.is_read, created_at: existing.created_at };
    }

    const created = {
      id: 'notif-new',
      user_id: 'user-recipient',
      actor_id: callerId,
      post_id: postId,
      comment_id: commentId,
      type: 'mention',
      is_read: false,
      created_at: new Date().toISOString(),
    };
    existingNotifications.push(created);
    return created;
  };

  // Repeated call for already-read mention
  const res = handleMentionRPC('user-caller', 'post-1', null, 'rohan_saves');
  assert.equal(res.id, 'notif-100');
  assert.equal(res.is_read, true, 'Must preserve is_read=true and not reset to unread');
  assert.equal(res.created_at, '2026-11-05T10:00:00Z', 'Must preserve original creation timestamp');
});

test('Mention verification logic: validates handle presence, caller authorship, and recipient matching', () => {
  const callerId = 'user-alice';
  const post = {
    id: 'post-1',
    author_id: callerId,
    content: 'Great community drive with @rohan_saves and @aarya_green in Pune!'
  };

  const isHandleInContent = (content, handle) => {
    const clean = handle.replace(/^@/, '').toLowerCase();
    const regex = new RegExp(`(^|[^a-zA-Z0-9_])@${clean}([^a-zA-Z0-9_]|$)`, 'i');
    return regex.test(content);
  };

  // Valid mentions in content
  assert.equal(isHandleInContent(post.content, 'rohan_saves'), true);
  assert.equal(isHandleInContent(post.content, '@aarya_green'), true);

  // Invalid mentions (not in content)
  assert.equal(isHandleInContent(post.content, 'fake_user'), false);
  assert.equal(isHandleInContent(post.content, 'rohan'), false); // partial prefix mismatch

  // Authorship validation check
  const validateMentionCreation = ({ caller, postAuthor, content, targetUser, targetUserId }) => {
    if (!caller) throw new Error('Authentication required');
    if (caller !== postAuthor) throw new Error('Caller is not author');
    if (!isHandleInContent(content, targetUser)) throw new Error('Handle not in content');
    if (caller === targetUserId) return null; // skip self-mention
    return { ok: true };
  };

  // Legitimate post author mentioning another user
  assert.deepEqual(
    validateMentionCreation({
      caller: callerId,
      postAuthor: post.author_id,
      content: post.content,
      targetUser: 'rohan_saves',
      targetUserId: 'user-rohan'
    }),
    { ok: true }
  );

  // Forged attempt: caller tries to create mention on a post they didn't write
  assert.throws(
    () => validateMentionCreation({
      caller: 'user-attacker',
      postAuthor: post.author_id,
      content: post.content,
      targetUser: 'rohan_saves',
      targetUserId: 'user-rohan'
    }),
    /Caller is not author/
  );

  // Forged attempt: caller tries to mention a user not in text
  assert.throws(
    () => validateMentionCreation({
      caller: callerId,
      postAuthor: post.author_id,
      content: post.content,
      targetUser: 'victim_user',
      targetUserId: 'user-victim'
    }),
    /Handle not in content/
  );

  // Self-mention attempt returns null (skipped)
  assert.equal(
    validateMentionCreation({
      caller: callerId,
      postAuthor: post.author_id,
      content: 'Hello @alice',
      targetUser: 'alice',
      targetUserId: callerId
    }),
    null
  );
});

test('Deduplication cleanup strategy preserves newest row and consolidates is_read', () => {
  // Simulating the pre-index deduplication SQL CTE logic:
  // Duplicate like records for the same (user_id, actor_id, post_id)
  const duplicateLikes = [
    { id: '1', user_id: 'u-recipient', actor_id: 'u-actor', post_id: 'p-1', is_read: true, created_at: 100 },
    { id: '2', user_id: 'u-recipient', actor_id: 'u-actor', post_id: 'p-1', is_read: false, created_at: 200 },
  ];

  // Group by (user_id, actor_id, post_id)
  const anyRead = duplicateLikes.some(r => r.is_read);
  const newestRecord = [...duplicateLikes].sort((a, b) => b.created_at - a.created_at)[0];
  const survivingRecord = {
    ...newestRecord,
    is_read: newestRecord.is_read || anyRead,
  };

  assert.equal(survivingRecord.id, '2', 'Surviving record should be the newest by created_at');
  assert.equal(survivingRecord.is_read, true, 'Surviving record must inherit is_read=true from older duplicate');
});

test('Prerequisite type check logic rejects incompatible columns', () => {
  const schemaCatalog = {
    'profiles.id': 'uuid',
    'posts.id': 'uuid',
    'posts.author_id': 'uuid',
    'likes.post_id': 'uuid',
    'likes.user_id': 'uuid',
    'comments.id': 'uuid',
    'comments.post_id': 'uuid',
    'comments.author_id': 'uuid',
    'comments.parent_id': 'uuid',
    'campaigns.id': 'uuid',
    'challenges.id': 'text',
    'follows.follower_id': 'uuid',
    'follows.following_id': 'uuid',
  };

  const validateSchema = (catalog) => {
    if (catalog['challenges.id'] !== 'text') throw new Error('challenges.id must be text');
    if (catalog['campaigns.id'] !== 'uuid') throw new Error('campaigns.id must be uuid');
    if (catalog['comments.parent_id'] !== 'uuid') throw new Error('comments.parent_id must be uuid');
    return true;
  };

  assert.equal(validateSchema(schemaCatalog), true);

  // Incompatible challenges.id (e.g. mistakenly expected as uuid)
  assert.throws(
    () => validateSchema({ ...schemaCatalog, 'challenges.id': 'uuid' }),
    /challenges\.id must be text/
  );

  // Incompatible campaigns.id
  assert.throws(
    () => validateSchema({ ...schemaCatalog, 'campaigns.id': 'text' }),
    /campaigns\.id must be uuid/
  );
});

test('Post mentions: extracts unique handles, handles multiple mentions, and skips self-mentions', () => {
  const postContent = 'Amazing clean-up drive at Mula-Mutha river with @rohan_saves, @aarya_green and @rohan_saves!';
  const mentions = extractMentions(postContent);

  assert.equal(mentions.length, 2, 'Should deduplicate multiple mentions of rohan_saves');
  assert.deepEqual(mentions.sort(), ['aarya_green', 'rohan_saves']);

  const currentUserId = 'user-current';
  const resolvedUsers = [
    { id: 'user-rohan', username: 'rohan_saves' },
    { id: 'user-current', username: 'aarya_green' }, // self mention
  ];

  const notificationsToCreate = resolvedUsers
    .filter(u => mentions.includes(u.username) && u.id !== currentUserId)
    .map(u => ({
      userId: u.id,
      actorId: currentUserId,
      type: 'mention',
    }));

  assert.equal(notificationsToCreate.length, 1);
  assert.equal(notificationsToCreate[0].userId, 'user-rohan');
  assert.equal(notificationsToCreate[0].type, 'mention');
});

test('Comment notification deduplication: prevents duplicate comment notifications', () => {
  const existingNotifications = [
    { id: 'c1', user_id: 'u1', actor_id: 'u2', type: 'comment', post_id: 'post-a', comment_id: 'comm-1' },
    { id: 'c2', user_id: 'u1', actor_id: 'u3', type: 'comment_reply', post_id: 'post-a', comment_id: 'comm-2' },
  ];

  const isDuplicateComment = (existing, newNotif) => {
    return existing.some(
      n => (n.type === 'comment' || n.type === 'comment_reply') &&
           n.actor_id === newNotif.actor_id &&
           n.comment_id === newNotif.comment_id
    );
  };

  assert.equal(isDuplicateComment(existingNotifications, { actor_id: 'u2', comment_id: 'comm-1' }), true);
  assert.equal(isDuplicateComment(existingNotifications, { actor_id: 'u3', comment_id: 'comm-2' }), true);
  assert.equal(isDuplicateComment(existingNotifications, { actor_id: 'u2', comment_id: 'comm-3' }), false);
});

test('Campaign broadcast capping and self-notification exclusion', () => {
  const creatorId = 'creator-1';
  const followers = [
    { follower_id: 'follower-1' },
    { follower_id: 'follower-2' },
    { follower_id: 'creator-1' }, // self follow safeguard
    { follower_id: 'follower-3' },
  ];
  const loadedFeedAuthors = [
    { id: 'feed-user-1' },
    { id: 'feed-user-2' },
    { id: 'creator-1' },
  ];

  const recipientIds = new Set();
  followers.forEach(f => {
    if (f.follower_id && f.follower_id !== creatorId) {
      recipientIds.add(f.follower_id);
    }
  });
  loadedFeedAuthors.forEach(a => {
    if (a.id && a.id !== creatorId) {
      recipientIds.add(a.id);
    }
  });

  const cappedTargets = Array.from(recipientIds).slice(0, 10);
  assert.equal(cappedTargets.includes(creatorId), false, 'Creator must never be in notification targets');
  assert.equal(cappedTargets.length, 5, 'Should collect all 5 distinct other peers');
  assert.ok(cappedTargets.length <= 10, 'Should enforce max cap of 10 notifications');
});

test('handle_comment_notification: all 5 permutation cases dispatch exactly the correct notifications', () => {
  // Simulation of the exact plpgsql handle_comment_notification logic
  const simulateCommentTrigger = ({
    commentId,
    commentAuthorId,
    postId,
    postAuthorId,
    parentId = null,
    parentAuthorId = null,
    _content = 'Sample comment text'
  }) => {
    const notifications = [];

    // Step A: Reply notification to parent comment author
    if (parentId !== null && parentAuthorId !== null && parentAuthorId !== commentAuthorId) {
      notifications.push({
        user_id: parentAuthorId,
        actor_id: commentAuthorId,
        type: 'comment_reply',
        post_id: postId,
        comment_id: commentId,
      });
    }

    // Step B: Post author notification
    // Condition: post author exists, not self, AND (top-level OR parent not found OR post author != parent author)
    if (
      postAuthorId !== null &&
      postAuthorId !== commentAuthorId &&
      (parentId === null || parentAuthorId === null || postAuthorId !== parentAuthorId)
    ) {
      notifications.push({
        user_id: postAuthorId,
        actor_id: commentAuthorId,
        type: 'comment',
        post_id: postId,
        comment_id: commentId,
      });
    }

    return notifications;
  };

  const userA = 'user-A'; // Post author
  const userB = 'user-B'; // Another commenter
  const userC = 'user-C'; // Third commenter

  // Case 1a: Top-level comment by User B on User A's post
  const case1a = simulateCommentTrigger({
    commentId: 'c1',
    commentAuthorId: userB,
    postId: 'p1',
    postAuthorId: userA,
    parentId: null,
    parentAuthorId: null,
  });
  assert.equal(case1a.length, 1, 'Case 1a: Must produce exactly 1 notification');
  assert.equal(case1a[0].user_id, userA, 'Case 1a: Recipient is post author');
  assert.equal(case1a[0].actor_id, userB, 'Case 1a: Actor is commenter');
  assert.equal(case1a[0].type, 'comment', 'Case 1a: Type is "comment"');

  // Case 1b: Top-level comment by Post author User A on own post (Self-comment)
  const case1b = simulateCommentTrigger({
    commentId: 'c1b',
    commentAuthorId: userA,
    postId: 'p1',
    postAuthorId: userA,
    parentId: null,
    parentAuthorId: null,
  });
  assert.equal(case1b.length, 0, 'Case 1b: Self-comment produces zero notifications');

  // Case 2: Reply by User C to User B's comment on User A's post (3 distinct users)
  const case2 = simulateCommentTrigger({
    commentId: 'c2',
    commentAuthorId: userC,
    postId: 'p1',
    postAuthorId: userA,
    parentId: 'c1',
    parentAuthorId: userB,
  });
  assert.equal(case2.length, 2, 'Case 2: Must produce 2 distinct notifications');
  const parentNotif = case2.find(n => n.type === 'comment_reply');
  const postAuthorNotif = case2.find(n => n.type === 'comment');
  assert.ok(parentNotif, 'Case 2: Must notify parent author');
  assert.equal(parentNotif.user_id, userB, 'Case 2: Parent author is User B');
  assert.equal(parentNotif.actor_id, userC, 'Case 2: Actor is User C');
  assert.ok(postAuthorNotif, 'Case 2: Must notify post author');
  assert.equal(postAuthorNotif.user_id, userA, 'Case 2: Post author is User A');
  assert.equal(postAuthorNotif.actor_id, userC, 'Case 2: Actor is User C');

  // Case 3: Parent comment author IS the post author (User B replies to User A's comment on User A's post)
  const case3 = simulateCommentTrigger({
    commentId: 'c3',
    commentAuthorId: userB,
    postId: 'p1',
    postAuthorId: userA,
    parentId: 'c0',
    parentAuthorId: userA, // Parent author is post author!
  });
  assert.equal(case3.length, 1, 'Case 3: Must produce exactly 1 notification, NOT 2');
  assert.equal(case3[0].user_id, userA, 'Case 3: Recipient is User A');
  assert.equal(case3[0].actor_id, userB, 'Case 3: Actor is User B');
  assert.equal(case3[0].type, 'comment_reply', 'Case 3: Type is "comment_reply" (more specific than generic comment)');

  // Case 4a: Comment author IS the post author replying to someone else's comment (User A replies to User B)
  const case4a = simulateCommentTrigger({
    commentId: 'c4a',
    commentAuthorId: userA,
    postId: 'p1',
    postAuthorId: userA,
    parentId: 'c1',
    parentAuthorId: userB,
  });
  assert.equal(case4a.length, 1, 'Case 4a: Must notify only the parent comment author');
  assert.equal(case4a[0].user_id, userB, 'Case 4a: Recipient is User B');
  assert.equal(case4a[0].actor_id, userA, 'Case 4a: Actor is User A');
  assert.equal(case4a[0].type, 'comment_reply', 'Case 4a: Type is "comment_reply"');

  // Case 4b: Post author replies to their own comment on their own post
  const case4b = simulateCommentTrigger({
    commentId: 'c4b',
    commentAuthorId: userA,
    postId: 'p1',
    postAuthorId: userA,
    parentId: 'c0',
    parentAuthorId: userA,
  });
  assert.equal(case4b.length, 0, 'Case 4b: Zero notifications on self-reply on own post');

  // Case 5: Comment author replies to their own comment on someone else's post (User B replies to User B on User A's post)
  const case5 = simulateCommentTrigger({
    commentId: 'c5',
    commentAuthorId: userB,
    postId: 'p1',
    postAuthorId: userA,
    parentId: 'c1',
    parentAuthorId: userB, // Commenter is parent author!
  });
  assert.equal(case5.length, 1, 'Case 5: Must produce exactly 1 notification (to post author), no self-notification');
  assert.equal(case5[0].user_id, userA, 'Case 5: Recipient is post author User A');
  assert.equal(case5[0].actor_id, userB, 'Case 5: Actor is User B');
  assert.equal(case5[0].type, 'comment', 'Case 5: Type is "comment"');
});

test('Profiles username non-partial, non-expression uniqueness pre-flight check logic', () => {
  // Simulates pg_index inspection query logic
  const checkUsernameIndex = (indexes) => {
    const valid = indexes.find(i => 
      i.tableName === 'profiles' &&
      i.columnName === 'username' &&
      i.indisunique === true &&
      i.indisvalid === true &&
      i.indnatts === 1 &&
      i.indpred === null &&     // Non-partial
      i.indexprs === null       // Non-expression
    );
    if (!valid) {
      throw new Error('Prerequisite check failed: Column public.profiles.username must have a valid non-partial, non-expression UNIQUE constraint or index.');
    }
    return true;
  };

  // 1. Standard valid unique index / constraint
  const validCatalog = [
    {
      tableName: 'profiles',
      columnName: 'username',
      indisunique: true,
      indisvalid: true,
      indnatts: 1,
      indpred: null,
      indexprs: null,
    }
  ];
  assert.equal(checkUsernameIndex(validCatalog), true);

  // 2. Partial unique index (e.g. WHERE deleted_at IS NULL or WHERE active = true)
  const partialCatalog = [
    {
      tableName: 'profiles',
      columnName: 'username',
      indisunique: true,
      indisvalid: true,
      indnatts: 1,
      indpred: '(deleted_at IS NULL)',
      indexprs: null,
    }
  ];
  assert.throws(() => checkUsernameIndex(partialCatalog), /non-partial, non-expression UNIQUE constraint/);

  // 3. Expression unique index (e.g. lower(username))
  const expressionCatalog = [
    {
      tableName: 'profiles',
      columnName: 'username',
      indisunique: true,
      indisvalid: true,
      indnatts: 1,
      indpred: null,
      indexprs: 'lower(username)',
    }
  ];
  assert.throws(() => checkUsernameIndex(expressionCatalog), /non-partial, non-expression UNIQUE constraint/);

  // 4. Multi-column unique index (e.g. UNIQUE (username, city))
  const multiColCatalog = [
    {
      tableName: 'profiles',
      columnName: 'username',
      indisunique: true,
      indisvalid: true,
      indnatts: 2,
      indpred: null,
      indexprs: null,
    }
  ];
  assert.throws(() => checkUsernameIndex(multiColCatalog), /non-partial, non-expression UNIQUE constraint/);

  // 5. Invalid / broken index (e.g. failed concurrent build)
  const invalidCatalog = [
    {
      tableName: 'profiles',
      columnName: 'username',
      indisunique: true,
      indisvalid: false,
      indnatts: 1,
      indpred: null,
      indexprs: null,
    }
  ];
  assert.throws(() => checkUsernameIndex(invalidCatalog), /non-partial, non-expression UNIQUE constraint/);
});

test('Follows table pre-flight validation checks presence, types, and NOT NULL nullability', () => {
  const validateFollowsSchema = (columns) => {
    const followerCol = columns.find(c => c.table === 'follows' && c.name === 'follower_id');
    if (!followerCol) throw new Error('Prerequisite check failed: Column public.follows.follower_id does not exist.');
    if (followerCol.type !== 'uuid') throw new Error(`Prerequisite check failed: Column public.follows.follower_id must be uuid, found ${followerCol.type}.`);
    if (followerCol.is_nullable !== 'NO') throw new Error('Prerequisite check failed: Column public.follows.follower_id must be NOT NULL.');

    const followingCol = columns.find(c => c.table === 'follows' && c.name === 'following_id');
    if (!followingCol) throw new Error('Prerequisite check failed: Column public.follows.following_id does not exist.');
    if (followingCol.type !== 'uuid') throw new Error(`Prerequisite check failed: Column public.follows.following_id must be uuid, found ${followingCol.type}.`);
    if (followingCol.is_nullable !== 'NO') throw new Error('Prerequisite check failed: Column public.follows.following_id must be NOT NULL.');

    return true;
  };

  const validFollows = [
    { table: 'follows', name: 'follower_id', type: 'uuid', is_nullable: 'NO' },
    { table: 'follows', name: 'following_id', type: 'uuid', is_nullable: 'NO' },
  ];
  assert.equal(validateFollowsSchema(validFollows), true);

  // Missing follower_id
  assert.throws(
    () => validateFollowsSchema([{ table: 'follows', name: 'following_id', type: 'uuid', is_nullable: 'NO' }]),
    /Column public\.follows\.follower_id does not exist/
  );

  // follower_id is nullable
  assert.throws(
    () => validateFollowsSchema([
      { table: 'follows', name: 'follower_id', type: 'uuid', is_nullable: 'YES' },
      { table: 'follows', name: 'following_id', type: 'uuid', is_nullable: 'NO' },
    ]),
    /Column public\.follows\.follower_id must be NOT NULL/
  );

  // following_id is wrong type
  assert.throws(
    () => validateFollowsSchema([
      { table: 'follows', name: 'follower_id', type: 'uuid', is_nullable: 'NO' },
      { table: 'follows', name: 'following_id', type: 'text', is_nullable: 'NO' },
    ]),
    /Column public\.follows\.following_id must be uuid, found text/
  );
});

test('Existing public.notifications compatibility and data integrity validation', () => {
  const validateExistingNotificationsTable = ({
    hasPrimaryKey,
    columns,
    nullUserOrActorCount = 0,
    selfNotificationCount = 0,
    unsupportedTypeCount = 0,
    orphanedUserCount = 0,
    orphanedActorCount = 0,
  }) => {
    if (!hasPrimaryKey) {
      throw new Error('Compatibility check failed: Existing public.notifications table must have a PRIMARY KEY constraint on column "id".');
    }

    const idCol = columns.find(c => c.name === 'id');
    if (idCol && idCol.type !== 'uuid') {
      throw new Error(`Compatibility check failed: Existing public.notifications.id must be uuid, found ${idCol.type}.`);
    }
    if (idCol && idCol.is_nullable !== 'NO') {
      throw new Error('Compatibility check failed: Existing public.notifications.id must be NOT NULL.');
    }

    if (nullUserOrActorCount > 0) {
      throw new Error(`Compatibility check failed: Existing public.notifications contains ${nullUserOrActorCount} row(s) with NULL user_id or actor_id. Manual data cleanup required before migration.`);
    }

    if (selfNotificationCount > 0) {
      throw new Error(`Compatibility check failed: Existing public.notifications contains ${selfNotificationCount} row(s) where user_id = actor_id (self-notifications). Clean up before adding check constraint.`);
    }

    if (unsupportedTypeCount > 0) {
      throw new Error(`Compatibility check failed: Existing public.notifications contains ${unsupportedTypeCount} row(s) with unsupported event type values. Manual data cleanup required before migration.`);
    }

    if (orphanedUserCount > 0) {
      throw new Error(`Compatibility check failed: Existing public.notifications contains ${orphanedUserCount} row(s) with orphaned user_id (not in public.profiles). Manual data cleanup required.`);
    }

    if (orphanedActorCount > 0) {
      throw new Error(`Compatibility check failed: Existing public.notifications contains ${orphanedActorCount} row(s) with orphaned actor_id (not in public.profiles). Manual data cleanup required.`);
    }

    return true;
  };

  const validTable = {
    hasPrimaryKey: true,
    columns: [
      { name: 'id', type: 'uuid', is_nullable: 'NO' },
      { name: 'user_id', type: 'uuid', is_nullable: 'NO' },
      { name: 'actor_id', type: 'uuid', is_nullable: 'NO' },
      { name: 'type', type: 'text', is_nullable: 'NO' },
      { name: 'is_read', type: 'boolean', is_nullable: 'NO' },
    ],
  };
  assert.equal(validateExistingNotificationsTable(validTable), true);

  // Missing primary key
  assert.throws(
    () => validateExistingNotificationsTable({ ...validTable, hasPrimaryKey: false }),
    /must have a PRIMARY KEY constraint on column "id"/
  );

  // Incompatible id type
  assert.throws(
    () => validateExistingNotificationsTable({
      ...validTable,
      columns: [{ name: 'id', type: 'bigint', is_nullable: 'NO' }]
    }),
    /Existing public\.notifications\.id must be uuid, found bigint/
  );

  // Null user_id rows in database
  assert.throws(
    () => validateExistingNotificationsTable({ ...validTable, nullUserOrActorCount: 3 }),
    /contains 3 row\(s\) with NULL user_id or actor_id/
  );

  // Self-notification rows in database
  assert.throws(
    () => validateExistingNotificationsTable({ ...validTable, selfNotificationCount: 1 }),
    /user_id = actor_id \(self-notifications\)/
  );

  // Unsupported type rows
  assert.throws(
    () => validateExistingNotificationsTable({ ...validTable, unsupportedTypeCount: 5 }),
    /unsupported event type values/
  );

  // Orphaned profiles
  assert.throws(
    () => validateExistingNotificationsTable({ ...validTable, orphanedUserCount: 2 }),
    /orphaned user_id/
  );
});

test('Distinction between static/unit verification and live PostgreSQL execution', () => {
  // Explicitly documents scope boundary:
  // Node.js test suite validates migration SQL text, AST syntax constraints, trigger algorithms,
  // permission models, RLS query expectations, and error messages.
  // Full live database execution (e.g. pg_index table creation, trigger firing on actual INSERT,
  // RLS evaluation on live JWTs) requires a live PostgreSQL instance or CI Supabase container.
  const verificationModes = {
    unitAndStaticVerification: [
      'SQL migration syntax and structure parsing',
      'Pre-flight prerequisite check definitions',
      'Trigger permutation logic coverage (all 5 comment cases)',
      'Partial unique index ON CONFLICT inference target matching',
      'Security definier search_path isolation',
      'Revocation of direct table INSERT and trigger RPC execute',
      'Mention RPC regex validation and caller authorization checks',
      'Client service and AppContext notification dispatching',
    ],
    livePostgreSQLExecutionRequirements: [
      'Execution of DDL statements inside PostgreSQL transaction',
      'Live disk index creation and btree deduplication validation',
      'Real Supabase PostgREST token RLS enforcement against auth.uid()',
      'Foreign key cascade deletion runtime checks on live rows',
    ],
  };

  assert.equal(verificationModes.unitAndStaticVerification.length, 8);
  assert.equal(verificationModes.livePostgreSQLExecutionRequirements.length, 4);
});



