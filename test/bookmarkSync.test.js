import test from 'node:test';
import assert from 'node:assert/strict';

// Helper to validate UUID v4 regex matching Supabase column constraints
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Mock implementation of toggleSavePost logic from AppContext
function createSavePostManager(options = {}) {
  const {
    activeUser = { id: '00000000-0000-0000-0000-000000000001', name: 'Eco Activist' },
    initialSavedIds = new Set(),
    mockSupabase = null,
    isSupabaseConfigured = Boolean(mockSupabase)
  } = options;

  let savedPostIds = new Set(initialSavedIds);
  let savedPosts = [];
  const inFlightSaveIds = new Set();
  const notifications = [];

  const addNotification = (msg) => notifications.push(msg);

  const toggleSavePost = async (postId) => {
    if (!postId) return { error: new Error('Post ID is required.') };

    if (!activeUser) {
      addNotification('Please sign in to bookmark posts.');
      return { error: new Error('User not authenticated') };
    }

    // Prevent duplicate concurrent requests for the same post ID
    if (inFlightSaveIds.has(postId)) {
      return { error: null, inFlight: true };
    }
    inFlightSaveIds.add(postId);

    const isCurrentlySaved = savedPostIds.has(postId);
    const isSupabaseUuid = typeof postId === 'string' && UUID_REGEX.test(postId);

    try {
      if (!isCurrentlySaved) {
        if (isSupabaseConfigured && mockSupabase && activeUser?.id && isSupabaseUuid) {
          const { error } = await mockSupabase
            .from('saved_posts')
            .insert({
              user_id: activeUser.id,
              post_id: postId,
            });

          if (error && error.code !== '23505') {
            addNotification('Failed to save post.');
            return { error };
          }
        }

        savedPostIds = new Set([...savedPostIds, postId]);
        addNotification('Post saved to your bookmarks!');
        return { error: null, saved: true };
      } else {
        if (isSupabaseConfigured && mockSupabase && activeUser?.id && isSupabaseUuid) {
          const { error } = await mockSupabase
            .from('saved_posts')
            .delete()
            .eq('user_id', activeUser.id)
            .eq('post_id', postId);

          if (error) {
            addNotification('Failed to unsave post.');
            return { error };
          }
        }

        const next = new Set(savedPostIds);
        next.delete(postId);
        savedPostIds = next;
        savedPosts = savedPosts.filter(p => p.id !== postId);
        addNotification('Post removed from saved bookmarks.');
        return { error: null, saved: false };
      }
    } catch (err) {
      addNotification('An unexpected error occurred.');
      return { error: err };
    } finally {
      inFlightSaveIds.delete(postId);
    }
  };

  return {
    getSavedPostIds: () => savedPostIds,
    getSavedPosts: () => savedPosts,
    getNotifications: () => notifications,
    inFlightSaveIds,
    toggleSavePost
  };
}

// UI Bookmark Presentation Helper reflecting PostCard, ReelCard, Explore, CommentModal logic
function getBookmarkPresentation(isSaved) {
  return {
    ariaLabel: isSaved ? 'Remove saved post' : 'Save post',
    title: isSaved ? 'Remove saved post' : 'Save post',
    iconClasses: isSaved
      ? 'fill-eco-600 text-eco-600 dark:fill-eco-400 dark:text-eco-400'
      : 'text-slate-700 dark:text-slate-200 hover:text-eco-600',
    isFilled: isSaved,
    isGreen: isSaved
  };
}

test('1. Bookmark presentation in unsaved state has neutral styles and "Save post" label', () => {
  const presentation = getBookmarkPresentation(false);

  assert.equal(presentation.ariaLabel, 'Save post');
  assert.equal(presentation.title, 'Save post');
  assert.equal(presentation.isFilled, false);
  assert.equal(presentation.isGreen, false);
  assert.ok(presentation.iconClasses.includes('text-slate-700'));
});

test('2. Bookmark presentation in saved state has green fill and "Remove saved post" label', () => {
  const presentation = getBookmarkPresentation(true);

  assert.equal(presentation.ariaLabel, 'Remove saved post');
  assert.equal(presentation.title, 'Remove saved post');
  assert.equal(presentation.isFilled, true);
  assert.equal(presentation.isGreen, true);
  assert.ok(presentation.iconClasses.includes('fill-eco-600'));
  assert.ok(presentation.iconClasses.includes('text-eco-600'));
});

test('3. toggleSavePost saves an unsaved post, updates savedPostIds, and sends success notification', async () => {
  const manager = createSavePostManager();
  const postId = 'a1b2c3d4-e5f6-7890-abcd-ef1234567890';

  assert.equal(manager.getSavedPostIds().has(postId), false);

  const res = await manager.toggleSavePost(postId);
  assert.equal(res.error, null);
  assert.equal(res.saved, true);
  assert.equal(manager.getSavedPostIds().has(postId), true);
  assert.ok(manager.getNotifications().includes('Post saved to your bookmarks!'));
});

test('4. toggleSavePost unsaves a saved post, removes from savedPostIds, and sends removal notification', async () => {
  const postId = 'a1b2c3d4-e5f6-7890-abcd-ef1234567890';
  const manager = createSavePostManager({ initialSavedIds: new Set([postId]) });

  assert.equal(manager.getSavedPostIds().has(postId), true);

  const res = await manager.toggleSavePost(postId);
  assert.equal(res.error, null);
  assert.equal(res.saved, false);
  assert.equal(manager.getSavedPostIds().has(postId), false);
  assert.ok(manager.getNotifications().includes('Post removed from saved bookmarks.'));
});

test('5. Duplicate concurrent in-flight save requests for the same post ID are guarded', async () => {
  let resolveDb;
  const dbPromise = new Promise((resolve) => {
    resolveDb = resolve;
  });

  const mockSupabase = {
    from: () => ({
      insert: async () => {
        await dbPromise;
        return { error: null };
      }
    })
  };

  const manager = createSavePostManager({ mockSupabase });
  const postId = '11111111-2222-3333-4444-555555555555';

  // Trigger first save (remains in flight)
  const req1 = manager.toggleSavePost(postId);

  // Trigger duplicate immediate save while first is in flight
  const req2 = await manager.toggleSavePost(postId);
  assert.equal(req2.inFlight, true, 'Second concurrent call must be detected as in-flight');

  // Complete first request
  resolveDb();
  const res1 = await req1;
  assert.equal(res1.saved, true);
  assert.equal(manager.inFlightSaveIds.has(postId), false, 'inFlight state must be cleared');
});

test('6. Non-UUID demo posts and reels save locally without attempting invalid database queries', async () => {
  let dbQueried = false;
  const mockSupabase = {
    from: () => {
      dbQueried = true;
      return {
        insert: async () => ({ error: null }),
        delete: () => ({ eq: () => ({ eq: async () => ({ error: null }) }) })
      };
    }
  };

  const manager = createSavePostManager({ mockSupabase });
  const demoPostId = 'demo-p1';

  const res = await manager.toggleSavePost(demoPostId);
  assert.equal(res.error, null);
  assert.equal(res.saved, true);
  assert.equal(manager.getSavedPostIds().has(demoPostId), true);
  assert.equal(dbQueried, false, 'Database must not be queried for non-UUID demo post IDs');
});

test('7. Valid Supabase UUID posts invoke database insert and delete with correct parameters', async () => {
  const executedCalls = [];
  const validUuid = '12345678-1234-5678-1234-567812345678';
  const userId = '00000000-0000-0000-0000-000000000001';

  const mockSupabase = {
    from: (table) => ({
      insert: async (payload) => {
        executedCalls.push({ action: 'insert', table, payload });
        return { error: null };
      },
      delete: () => ({
        eq: (col1, val1) => ({
          eq: async (col2, val2) => {
            executedCalls.push({ action: 'delete', table, filters: { [col1]: val1, [col2]: val2 } });
            return { error: null };
          }
        })
      })
    })
  };

  const manager = createSavePostManager({ mockSupabase, activeUser: { id: userId } });

  // Save
  await manager.toggleSavePost(validUuid);
  assert.equal(executedCalls.length, 1);
  assert.equal(executedCalls[0].action, 'insert');
  assert.equal(executedCalls[0].payload.post_id, validUuid);
  assert.equal(executedCalls[0].payload.user_id, userId);

  // Unsave
  await manager.toggleSavePost(validUuid);
  assert.equal(executedCalls.length, 2);
  assert.equal(executedCalls[1].action, 'delete');
  assert.equal(executedCalls[1].filters.post_id, validUuid);
  assert.equal(executedCalls[1].filters.user_id, userId);
});

test('8. Database error restores state and displays error notification', async () => {
  const validUuid = '12345678-1234-5678-1234-567812345678';
  const mockSupabase = {
    from: () => ({
      insert: async () => ({
        error: { code: '42501', message: 'permission denied for table saved_posts' }
      })
    })
  };

  const manager = createSavePostManager({ mockSupabase });
  const res = await manager.toggleSavePost(validUuid);

  assert.ok(res.error, 'Should return error object');
  assert.equal(manager.getSavedPostIds().has(validUuid), false, 'Post must not be saved on DB failure');
  assert.ok(manager.getNotifications().includes('Failed to save post.'));
});

test('9. Supabase duplicate key error (code 23505) is treated idempotently as success', async () => {
  const validUuid = '12345678-1234-5678-1234-567812345678';
  const mockSupabase = {
    from: () => ({
      insert: async () => ({
        error: { code: '23505', message: 'duplicate key value violates unique constraint' }
      })
    })
  };

  const manager = createSavePostManager({ mockSupabase });
  const res = await manager.toggleSavePost(validUuid);

  assert.equal(res.error, null);
  assert.equal(res.saved, true);
  assert.equal(manager.getSavedPostIds().has(validUuid), true);
});

test('10. Cross-component synchronization: saved state reflects consistently in Feed, SavedPosts, Reels and Explore', () => {
  const savedPostIds = new Set(['post-sync-1', 'reel-sync-2']);

  const feedPost = { id: 'post-sync-1', title: 'Pune Tree Plantation' };
  const unsavedPost = { id: 'post-sync-99', title: 'Solar Roof' };
  const exploreItem = { raw: { id: 'post-sync-1' } };
  const reelItem = { id: 'reel-sync-2' };

  // Feed PostCard derivation
  const isFeedPostSaved = savedPostIds.has(feedPost.id);
  assert.equal(isFeedPostSaved, true);
  assert.equal(getBookmarkPresentation(isFeedPostSaved).ariaLabel, 'Remove saved post');

  // Unsaved post derivation
  const isUnsavedPostSaved = savedPostIds.has(unsavedPost.id);
  assert.equal(isUnsavedPostSaved, false);
  assert.equal(getBookmarkPresentation(isUnsavedPostSaved).ariaLabel, 'Save post');

  // Explore grid derivation
  const isExploreItemSaved = savedPostIds.has(exploreItem.raw.id);
  assert.equal(isExploreItemSaved, true);
  assert.equal(getBookmarkPresentation(isExploreItemSaved).isGreen, true);

  // Reel derivation
  const isReelSaved = savedPostIds.has(reelItem.id);
  assert.equal(isReelSaved, true);
  assert.equal(getBookmarkPresentation(isReelSaved).ariaLabel, 'Remove saved post');
});

test('11. Unauthenticated users cannot save and receive sign-in prompt notification', async () => {
  const manager = createSavePostManager({ activeUser: null });
  const res = await manager.toggleSavePost('some-post-id');

  assert.ok(res.error);
  assert.ok(manager.getNotifications().includes('Please sign in to bookmark posts.'));
  assert.equal(manager.getSavedPostIds().size, 0);
});

