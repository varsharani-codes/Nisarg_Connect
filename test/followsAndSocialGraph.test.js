import test from 'node:test';
import assert from 'node:assert/strict';

// Core logic helpers mirroring AppContext, Home.jsx, and Profile.jsx

function checkIsFollowing(followingUserIds, targetUserId) {
  if (!targetUserId || !(followingUserIds instanceof Set)) return false;
  return followingUserIds.has(targetUserId);
}

async function simulateFollowUser({
  activeUser,
  targetUserId,
  followingUserIds,
  setFollowingUserIds,
  supabaseMock,
}) {
  if (!targetUserId) {
    return { error: new Error('User ID is required to follow.') };
  }

  if (!activeUser || !activeUser.id) {
    return { error: new Error('Authentication required to follow members.') };
  }

  if (activeUser.id === targetUserId) {
    return { error: new Error('You cannot follow yourself.') };
  }

  if (followingUserIds.has(targetUserId)) {
    return { data: { following: true }, error: null };
  }

  // Optimistic update
  setFollowingUserIds(prev => new Set([...prev, targetUserId]));

  if (!supabaseMock) {
    return { data: { following: true }, error: null };
  }

  try {
    const { error } = await supabaseMock.insertFollow({
      follower_id: activeUser.id,
      following_id: targetUserId,
    });

    if (error) {
      if (error.code === '23505') {
        // Unique violation means already recorded (idempotent)
        return { data: { following: true }, error: null };
      }

      // Revert optimistic update
      setFollowingUserIds(prev => {
        const next = new Set(prev);
        next.delete(targetUserId);
        return next;
      });

      return { error };
    }

    return { data: { following: true }, error: null };
  } catch (err) {
    setFollowingUserIds(prev => {
      const next = new Set(prev);
      next.delete(targetUserId);
      return next;
    });
    return { error: err };
  }
}

async function simulateUnfollowUser({
  activeUser,
  targetUserId,
  followingUserIds,
  setFollowingUserIds,
  supabaseMock,
}) {
  if (!targetUserId) {
    return { error: new Error('User ID is required to unfollow.') };
  }

  if (!activeUser || !activeUser.id) {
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

  if (!supabaseMock) {
    return { data: { following: false }, error: null };
  }

  try {
    const { error } = await supabaseMock.deleteFollow({
      follower_id: activeUser.id,
      following_id: targetUserId,
    });

    if (error) {
      // Revert optimistic update
      setFollowingUserIds(prev => new Set([...prev, targetUserId]));
      return { error };
    }

    return { data: { following: false }, error: null };
  } catch (err) {
    setFollowingUserIds(prev => new Set([...prev, targetUserId]));
    return { error: err };
  }
}

function filterPostsByFeedTab(posts, feedTab, followingUserIds) {
  if (feedTab !== 'following') return posts;
  return posts.filter(post => {
    const authorId = post.authorId || post.author?.id;
    return Boolean(authorId && followingUserIds?.has(authorId));
  });
}

function deriveProfileMode(routeUserId, activeUserId) {
  const isOwnProfile = !routeUserId || Boolean(activeUserId && routeUserId === activeUserId);
  return {
    isOwnProfile,
    showEditProfile: isOwnProfile,
    showSignOut: isOwnProfile,
    showPreferences: isOwnProfile,
    showFollowButton: !isOwnProfile,
  };
}

function computeFollowCounts(followsTable, targetUserId) {
  const followersCount = followsTable.filter(r => r.following_id === targetUserId).length;
  const followingCount = followsTable.filter(r => r.follower_id === targetUserId).length;
  return { followersCount, followingCount };
}

// Tests

test('checkIsFollowing accurately reports follow status', () => {
  const following = new Set(['user-1', 'user-2']);
  assert.equal(checkIsFollowing(following, 'user-1'), true);
  assert.equal(checkIsFollowing(following, 'user-2'), true);
  assert.equal(checkIsFollowing(following, 'user-3'), false);
  assert.equal(checkIsFollowing(following, null), false);
  assert.equal(checkIsFollowing(following, undefined), false);
  assert.equal(checkIsFollowing(new Set(), 'user-1'), false);
});

test('followUser rejects unauthenticated user', async () => {
  let following = new Set();
  const setFollowing = fn => { following = fn(following); };

  const res = await simulateFollowUser({
    activeUser: null,
    targetUserId: 'target-1',
    followingUserIds: following,
    setFollowingUserIds: setFollowing,
  });

  assert.equal(res.error?.message, 'Authentication required to follow members.');
  assert.equal(following.has('target-1'), false);
});

test('followUser rejects self-following with exact error', async () => {
  let following = new Set();
  const setFollowing = fn => { following = fn(following); };

  const res = await simulateFollowUser({
    activeUser: { id: 'user-self' },
    targetUserId: 'user-self',
    followingUserIds: following,
    setFollowingUserIds: setFollowing,
  });

  assert.equal(res.error?.message, 'You cannot follow yourself.');
  assert.equal(following.has('user-self'), false);
});

test('followUser prevents duplicate follows and returns idempotent success', async () => {
  let following = new Set(['target-1']);
  let insertCalled = false;
  const setFollowing = fn => { following = fn(following); };

  const supabaseMock = {
    insertFollow: async () => {
      insertCalled = true;
      return { error: null };
    }
  };

  const res = await simulateFollowUser({
    activeUser: { id: 'user-active' },
    targetUserId: 'target-1',
    followingUserIds: following,
    setFollowingUserIds: setFollowing,
    supabaseMock,
  });

  assert.equal(res.data?.following, true);
  assert.equal(res.error, null);
  assert.equal(insertCalled, false, 'Should not execute redundant DB insert for already-followed user');
  assert.equal(following.size, 1);
});

test('followUser optimistically adds user and persists to database', async () => {
  let following = new Set();
  const setFollowing = fn => { following = fn(following); };
  let insertedRecord = null;

  const supabaseMock = {
    insertFollow: async payload => {
      insertedRecord = payload;
      return { error: null };
    }
  };

  const res = await simulateFollowUser({
    activeUser: { id: 'user-100' },
    targetUserId: 'user-200',
    followingUserIds: following,
    setFollowingUserIds: setFollowing,
    supabaseMock,
  });

  assert.equal(res.data?.following, true);
  assert.equal(following.has('user-200'), true);
  assert.deepEqual(insertedRecord, {
    follower_id: 'user-100',
    following_id: 'user-200',
  });
});

test('followUser handles database unique violation 23505 as idempotent success', async () => {
  let following = new Set();
  const setFollowing = fn => { following = fn(following); };

  const supabaseMock = {
    insertFollow: async () => {
      return { error: { code: '23505', message: 'duplicate key value violates unique constraint' } };
    }
  };

  const res = await simulateFollowUser({
    activeUser: { id: 'user-100' },
    targetUserId: 'user-200',
    followingUserIds: following,
    setFollowingUserIds: setFollowing,
    supabaseMock,
  });

  assert.equal(res.data?.following, true);
  assert.equal(res.error, null);
  assert.equal(following.has('user-200'), true, 'Should preserve optimistic follow on 23505');
});

test('followUser reverts optimistic update on non-duplicate database error', async () => {
  let following = new Set();
  const setFollowing = fn => { following = fn(following); };

  const supabaseMock = {
    insertFollow: async () => {
      return { error: { code: '42501', message: 'permission denied' } };
    }
  };

  const res = await simulateFollowUser({
    activeUser: { id: 'user-100' },
    targetUserId: 'user-200',
    followingUserIds: following,
    setFollowingUserIds: setFollowing,
    supabaseMock,
  });

  assert.notEqual(res.error, null);
  assert.equal(following.has('user-200'), false, 'Should revert optimistic update on DB failure');
});

test('unfollowUser rejects unauthenticated user', async () => {
  let following = new Set(['user-200']);
  const setFollowing = fn => { following = fn(following); };

  const res = await simulateUnfollowUser({
    activeUser: null,
    targetUserId: 'user-200',
    followingUserIds: following,
    setFollowingUserIds: setFollowing,
  });

  assert.equal(res.error?.message, 'Authentication required to unfollow.');
  assert.equal(following.has('user-200'), true);
});

test('unfollowUser succeeds idempotently when user is not followed', async () => {
  let following = new Set(['user-100']);
  let deleteCalled = false;
  const setFollowing = fn => { following = fn(following); };

  const supabaseMock = {
    deleteFollow: async () => {
      deleteCalled = true;
      return { error: null };
    }
  };

  const res = await simulateUnfollowUser({
    activeUser: { id: 'user-active' },
    targetUserId: 'user-999',
    followingUserIds: following,
    setFollowingUserIds: setFollowing,
    supabaseMock,
  });

  assert.equal(res.data?.following, false);
  assert.equal(deleteCalled, false);
  assert.equal(following.has('user-100'), true);
});

test('unfollowUser optimistically removes user and deletes from database', async () => {
  let following = new Set(['user-200', 'user-300']);
  const setFollowing = fn => { following = fn(following); };
  let deletedRecord = null;

  const supabaseMock = {
    deleteFollow: async payload => {
      deletedRecord = payload;
      return { error: null };
    }
  };

  const res = await simulateUnfollowUser({
    activeUser: { id: 'user-100' },
    targetUserId: 'user-200',
    followingUserIds: following,
    setFollowingUserIds: setFollowing,
    supabaseMock,
  });

  assert.equal(res.data?.following, false);
  assert.equal(following.has('user-200'), false);
  assert.equal(following.has('user-300'), true);
  assert.deepEqual(deletedRecord, {
    follower_id: 'user-100',
    following_id: 'user-200',
  });
});

test('unfollowUser reverts optimistic removal if database delete fails', async () => {
  let following = new Set(['user-200']);
  const setFollowing = fn => { following = fn(following); };

  const supabaseMock = {
    deleteFollow: async () => {
      return { error: { code: '500', message: 'database connection error' } };
    }
  };

  const res = await simulateUnfollowUser({
    activeUser: { id: 'user-100' },
    targetUserId: 'user-200',
    followingUserIds: following,
    setFollowingUserIds: setFollowing,
    supabaseMock,
  });

  assert.notEqual(res.error, null);
  assert.equal(following.has('user-200'), true, 'Should revert optimistic removal on failure');
});

test('computeFollowCounts accurately calculates followers and following', () => {
  const followsTable = [
    { follower_id: 'user-A', following_id: 'user-B' },
    { follower_id: 'user-C', following_id: 'user-B' },
    { follower_id: 'user-B', following_id: 'user-D' },
    { follower_id: 'user-B', following_id: 'user-E' },
    { follower_id: 'user-B', following_id: 'user-F' },
  ];

  const countsB = computeFollowCounts(followsTable, 'user-B');
  assert.equal(countsB.followersCount, 2, 'user-B has 2 followers (A and C)');
  assert.equal(countsB.followingCount, 3, 'user-B follows 3 users (D, E, F)');

  const countsA = computeFollowCounts(followsTable, 'user-A');
  assert.equal(countsA.followersCount, 0);
  assert.equal(countsA.followingCount, 1);
});

test('filterPostsByFeedTab accurately isolates followed posts', () => {
  const posts = [
    { id: 'p1', authorId: 'user-1', content: 'Tree plantation drive' },
    { id: 'p2', author: { id: 'user-2' }, content: 'Solar energy facts' },
    { id: 'p3', authorId: 'user-3', content: 'Beach cleanup' },
    { id: 'p4', author: { id: 'user-4' }, content: 'Composting at home' },
  ];

  const following = new Set(['user-1', 'user-3']);

  // When feedTab is 'all'
  const allPosts = filterPostsByFeedTab(posts, 'all', following);
  assert.equal(allPosts.length, 4);

  // When feedTab is 'following'
  const followedPosts = filterPostsByFeedTab(posts, 'following', following);
  assert.equal(followedPosts.length, 2);
  assert.equal(followedPosts[0].id, 'p1');
  assert.equal(followedPosts[1].id, 'p3');

  // When following empty set
  const emptyFollowed = filterPostsByFeedTab(posts, 'following', new Set());
  assert.equal(emptyFollowed.length, 0);
});

test('deriveProfileMode distinguishes own profile vs public profile', () => {
  // 1. Viewing own profile without route param (/profile)
  const ownNoParam = deriveProfileMode(undefined, 'my-uuid');
  assert.equal(ownNoParam.isOwnProfile, true);
  assert.equal(ownNoParam.showEditProfile, true);
  assert.equal(ownNoParam.showSignOut, true);
  assert.equal(ownNoParam.showPreferences, true);
  assert.equal(ownNoParam.showFollowButton, false);

  // 2. Viewing own profile with route param (/profile/my-uuid)
  const ownWithParam = deriveProfileMode('my-uuid', 'my-uuid');
  assert.equal(ownWithParam.isOwnProfile, true);
  assert.equal(ownWithParam.showEditProfile, true);
  assert.equal(ownWithParam.showSignOut, true);
  assert.equal(ownWithParam.showFollowButton, false);

  // 3. Viewing another member's profile (/profile/other-uuid)
  const publicView = deriveProfileMode('other-uuid', 'my-uuid');
  assert.equal(publicView.isOwnProfile, false);
  assert.equal(publicView.showEditProfile, false);
  assert.equal(publicView.showSignOut, false);
  assert.equal(publicView.showPreferences, false);
  assert.equal(publicView.showFollowButton, true);

  // 4. Viewing public profile while logged out
  const publicLoggedOut = deriveProfileMode('other-uuid', null);
  assert.equal(publicLoggedOut.isOwnProfile, false);
  assert.equal(publicLoggedOut.showFollowButton, true);
  assert.equal(publicLoggedOut.showEditProfile, false);
});
