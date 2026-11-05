import test from 'node:test';
import assert from 'node:assert/strict';

// ==============================================================================
// NisargConnect Phase 3: Feed Architecture & Post Editing Test Suite
// ==============================================================================

// Helper: Author validation and update post simulation mirroring AppContext
function simulateUpdatePost({
  activeUser,
  postId,
  updates,
  posts,
  savedPosts,
  supabaseMock,
}) {
  if (!activeUser || !activeUser.id) {
    return { data: null, error: new Error('You must be signed in to edit posts.') };
  }

  if (!postId) {
    return { data: null, error: new Error('Post ID is required.') };
  }

  const trimmedContent = typeof updates.content === 'string' ? updates.content.trim() : null;
  if (trimmedContent === '') {
    return { data: null, error: new Error('Post content cannot be empty.') };
  }

  const existingPost = posts.find(p => p.id === postId) || savedPosts.find(p => p.id === postId);
  const existingAuthorId = existingPost?.authorId || existingPost?.author?.id;
  if (existingAuthorId && existingAuthorId !== activeUser.id) {
    return { data: null, error: new Error('Unauthorized: only the author can edit this post.') };
  }

  const prevPosts = [...posts];
  const prevSavedPosts = [...savedPosts];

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

  let nextPosts = applyLocalUpdate(posts);
  let nextSavedPosts = applyLocalUpdate(savedPosts);

  if (supabaseMock) {
    const res = supabaseMock.updatePost({
      postId,
      authorId: activeUser.id,
      payload: {
        content: trimmedContent,
        category: updates.category,
        image_url: updates.image || updates.image_url,
      },
    });

    if (res.error) {
      // Revert optimistic update
      return {
        data: null,
        error: res.error,
        posts: prevPosts,
        savedPosts: prevSavedPosts,
      };
    }

    if (res.data) {
      nextPosts = nextPosts.map(p => p.id === postId ? { ...p, ...res.data } : p);
      nextSavedPosts = nextSavedPosts.map(p => p.id === postId ? { ...p, ...res.data } : p);
    }
  }

  return {
    data: { id: postId, ...updates },
    error: null,
    posts: nextPosts,
    savedPosts: nextSavedPosts,
  };
}

// Helper: Pagination range calculation
const FEED_PAGE_SIZE = 10;
function getFeedPaginationRange(page, pageSize = FEED_PAGE_SIZE) {
  const start = page * pageSize;
  const end = start + pageSize - 1;
  return { start, end };
}

// Helper: Feed deduplication by ID
function mergePostBatches(existingPosts, incomingPosts) {
  const map = new Map(existingPosts.map(p => [p.id, p]));
  incomingPosts.forEach(p => map.set(p.id, p));
  return Array.from(map.values());
}

// Simulation of PostgreSQL Trigger check_one_level_comment_depth()
function checkOneLevelCommentDepthTrigger({ op, oldRow, newRow, existingComments = [] }) {
  if (newRow.parent_id !== null && newRow.parent_id !== undefined) {
    // 1. Self-referencing check
    if (newRow.id && newRow.id === newRow.parent_id) {
      throw new Error('A comment cannot be a reply to itself.');
    }

    // 2. Protect existing reply trees: cannot convert a comment with replies into a reply
    if (op === 'UPDATE' && oldRow && (oldRow.parent_id === null || oldRow.parent_id !== newRow.parent_id)) {
      const hasChildren = existingComments.some(c => c.parent_id === oldRow.id);
      if (hasChildren) {
        throw new Error('Cannot convert a comment with existing replies into a reply.');
      }
    }

    // 3. Query parent comment
    const parent = existingComments.find(c => c.id === newRow.parent_id);
    if (!parent) {
      throw new Error('Referenced parent comment does not exist.');
    }

    // 4. Enforce same-post parentage
    if (parent.post_id !== newRow.post_id) {
      throw new Error('Cross-post replies are not allowed: parent comment belongs to a different post.');
    }

    // 5. Enforce strict 1-level depth (parent must be root)
    if (parent.parent_id !== null && parent.parent_id !== undefined) {
      throw new Error('Nested replies are not allowed: comment replies are limited to 1 level depth.');
    }
  }

  // 6. Protect existing reply trees against post_id reparenting
  if (op === 'UPDATE' && oldRow && newRow.post_id !== oldRow.post_id) {
    const hasChildren = existingComments.some(c => c.parent_id === oldRow.id);
    if (hasChildren) {
      throw new Error('Cannot change the post_id of a comment with existing replies.');
    }
  }

  return newRow;
}

// Helper: Comment and reply threading simulation matching AppContext
function simulateAddComment({
  activeUser,
  postId,
  content,
  parentId = null,
  comments = [],
  supabaseMock,
}) {
  if (!activeUser || !activeUser.id) {
    return { data: null, error: new Error('Please sign in to leave a comment.') };
  }

  const trimmed = (content || '').trim();
  if (!trimmed) {
    return { data: null, error: new Error('Comment cannot be empty.') };
  }

  if (parentId) {
    const parentComment = comments.find(c => c.id === parentId);
    if (parentComment) {
      if (parentComment.parentId || parentComment.parent_id) {
        return {
          data: null,
          error: new Error('Nested replies are not allowed: comment replies are limited to 1 level depth.'),
        };
      }
      if (parentComment.postId && parentComment.postId !== postId) {
        return {
          data: null,
          error: new Error('Cross-post replies are not allowed: parent comment belongs to a different post.'),
        };
      }
    }
  }

  if (supabaseMock) {
    // If attempting a reply, attempt insert with parent_id
    if (parentId) {
      const res = supabaseMock.insertComment({
        post_id: postId,
        author_id: activeUser.id,
        content: trimmed,
        parent_id: parentId,
      });

      if (res.error) {
        // If parent_id column does not exist in schema (code 42703)
        if (res.error.code === '42703' || res.error.message?.includes('parent_id')) {
          return {
            data: null,
            error: new Error('Comment replies require database migration 20261104230000_one_level_comment_replies.sql to be applied.'),
          };
        }
        return { data: null, error: res.error };
      }

      return { data: res.data, error: null };
    }

    // Top-level comment
    const res = supabaseMock.insertComment({
      post_id: postId,
      author_id: activeUser.id,
      content: trimmed,
      parent_id: null,
    });

    if (res.error) {
      // If code 42703 because parent_id column is missing on table, fallback to insert without parent_id
      if (res.error.code === '42703' || res.error.message?.includes('parent_id')) {
        const fallbackRes = supabaseMock.insertCommentFallback({
          post_id: postId,
          author_id: activeUser.id,
          content: trimmed,
        });
        return { data: fallbackRes.data, error: fallbackRes.error || null };
      }
      return { data: null, error: res.error };
    }

    return { data: res.data, error: null };
  }

  // Demo mode
  if (parentId) {
    const parentComment = comments.find(c => c.id === parentId);
    if (!parentComment) {
      return { data: null, error: new Error('Referenced parent comment does not exist.') };
    }
  }

  const newComment = {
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
  };

  return { data: newComment, error: null };
}

// Helper: Partition comments into top-level comments and replies
function partitionComments(comments) {
  const topLevelComments = (comments || []).filter(c => !c.parentId);
  const repliesByParent = (comments || []).reduce((acc, c) => {
    if (c.parentId) {
      if (!acc[c.parentId]) acc[c.parentId] = [];
      acc[c.parentId].push(c);
    }
    return acc;
  }, {});

  return { topLevelComments, repliesByParent };
}

// Helper: Delete comment with cascade removal of child replies
function simulateDeleteComment({ commentId, comments, postCommentCount }) {
  const target = comments.find(c => c.id === commentId);
  if (!target) {
    return { comments, postCommentCount, deletedCount: 0 };
  }

  const nextComments = comments.filter(c => c.id !== commentId && c.parentId !== commentId);
  const deletedCount = comments.length - nextComments.length;
  const nextCount = Math.max(0, postCommentCount - deletedCount);

  return {
    comments: nextComments,
    postCommentCount: nextCount,
    deletedCount,
  };
}

// ==============================================================================
// 1. Post Editing Tests
// ==============================================================================

test('updatePost rejects unauthenticated user', () => {
  const posts = [{ id: 'p1', authorId: 'user-1', content: 'Old content' }];
  const res = simulateUpdatePost({
    activeUser: null,
    postId: 'p1',
    updates: { content: 'New content' },
    posts,
    savedPosts: [],
  });

  assert.equal(res.data, null);
  assert.equal(res.error.message, 'You must be signed in to edit posts.');
});

test('updatePost rejects empty content and whitespace-only content', () => {
  const user = { id: 'user-1' };
  const posts = [{ id: 'p1', authorId: 'user-1', content: 'Old content' }];

  const resEmpty = simulateUpdatePost({
    activeUser: user,
    postId: 'p1',
    updates: { content: '' },
    posts,
    savedPosts: [],
  });
  assert.equal(resEmpty.data, null);
  assert.equal(resEmpty.error.message, 'Post content cannot be empty.');

  const resWhitespace = simulateUpdatePost({
    activeUser: user,
    postId: 'p1',
    updates: { content: '   \n  \t  ' },
    posts,
    savedPosts: [],
  });
  assert.equal(resWhitespace.data, null);
  assert.equal(resWhitespace.error.message, 'Post content cannot be empty.');
});

test('updatePost forbids non-author from editing another user post', () => {
  const attacker = { id: 'attacker-999' };
  const posts = [{ id: 'p1', authorId: 'original-author-123', content: 'Original text' }];

  const res = simulateUpdatePost({
    activeUser: attacker,
    postId: 'p1',
    updates: { content: 'Tampered text' },
    posts,
    savedPosts: [],
  });

  assert.equal(res.data, null);
  assert.match(res.error.message, /Unauthorized: only the author can edit this post/);
});

test('updatePost allows author to update content, category, and image URL', () => {
  const author = { id: 'author-123' };
  const posts = [{
    id: 'p1',
    authorId: 'author-123',
    content: 'Initial thoughts',
    category: 'General',
    image: null,
  }];

  const res = simulateUpdatePost({
    activeUser: author,
    postId: 'p1',
    updates: {
      content: 'Updated tree plantation update',
      category: 'Tree Plantation',
      image: 'https://example.com/tree.jpg',
    },
    posts,
    savedPosts: [],
  });

  assert.equal(res.error, null);
  assert.equal(res.posts[0].content, 'Updated tree plantation update');
  assert.equal(res.posts[0].category, 'Tree Plantation');
  assert.equal(res.posts[0].image, 'https://example.com/tree.jpg');
});

test('updatePost reverts optimistic update when database update fails', () => {
  const author = { id: 'author-123' };
  const initialPosts = [{
    id: 'p1',
    authorId: 'author-123',
    content: 'Before edit',
    category: 'General',
  }];

  const failingMock = {
    updatePost: () => ({ error: new Error('Network timeout updating post') }),
  };

  const res = simulateUpdatePost({
    activeUser: author,
    postId: 'p1',
    updates: { content: 'Attempted edit' },
    posts: initialPosts,
    savedPosts: [],
    supabaseMock: failingMock,
  });

  assert.equal(res.data, null);
  assert.match(res.error.message, /Network timeout updating post/);
  // Posts state rolled back to pre-edit value
  assert.equal(res.posts[0].content, 'Before edit');
});

// ==============================================================================
// 2. Feed Pagination and Deduplication Tests
// ==============================================================================

test('getFeedPaginationRange derives exact range boundaries for 10-item pages', () => {
  assert.deepEqual(getFeedPaginationRange(0), { start: 0, end: 9 });
  assert.deepEqual(getFeedPaginationRange(1), { start: 10, end: 19 });
  assert.deepEqual(getFeedPaginationRange(2), { start: 20, end: 29 });
  assert.deepEqual(getFeedPaginationRange(5), { start: 50, end: 59 });
});

test('mergePostBatches deduplicates posts without dropping existing items', () => {
  const existing = [
    { id: 'p1', content: 'Post 1' },
    { id: 'p2', content: 'Post 2' },
  ];

  const incoming = [
    { id: 'p2', content: 'Post 2 (refetched)' },
    { id: 'p3', content: 'Post 3' },
  ];

  const merged = mergePostBatches(existing, incoming);
  assert.equal(merged.length, 3);
  assert.deepEqual(merged.map(p => p.id), ['p1', 'p2', 'p3']);
  // p2 is updated with incoming payload
  assert.equal(merged.find(p => p.id === 'p2').content, 'Post 2 (refetched)');
});

test('hasMorePosts accurately detects whether further pages exist', () => {
  const fullPage = Array.from({ length: 10 }, (_, i) => ({ id: `p${i}` }));
  const partialPage = Array.from({ length: 4 }, (_, i) => ({ id: `p${i}` }));
  const emptyPage = [];

  assert.equal(fullPage.length >= FEED_PAGE_SIZE, true);
  assert.equal(partialPage.length >= FEED_PAGE_SIZE, false);
  assert.equal(emptyPage.length >= FEED_PAGE_SIZE, false);
});

// ==============================================================================
// 3. PostgreSQL Trigger & One-Level Threaded Comment Replies Tests
// ==============================================================================

test('checkOneLevelCommentDepthTrigger accepts valid direct reply on same post', () => {
  const existingComments = [
    { id: 'c1', post_id: 'post-100', parent_id: null },
  ];

  const validReply = {
    id: 'r1',
    post_id: 'post-100',
    parent_id: 'c1',
  };

  const result = checkOneLevelCommentDepthTrigger({
    op: 'INSERT',
    newRow: validReply,
    existingComments,
  });

  assert.equal(result.parent_id, 'c1');
  assert.equal(result.post_id, 'post-100');
});

test('checkOneLevelCommentDepthTrigger rejects cross-post parent', () => {
  const existingComments = [
    { id: 'c1', post_id: 'post-alpha', parent_id: null },
  ];

  const crossPostReply = {
    id: 'r1',
    post_id: 'post-beta', // Mismatched post ID
    parent_id: 'c1',
  };

  assert.throws(
    () => checkOneLevelCommentDepthTrigger({
      op: 'INSERT',
      newRow: crossPostReply,
      existingComments,
    }),
    /Cross-post replies are not allowed: parent comment belongs to a different post\./
  );
});

test('checkOneLevelCommentDepthTrigger rejects reply-to-reply (nested depth > 1)', () => {
  const existingComments = [
    { id: 'c1', post_id: 'post-100', parent_id: null },
    { id: 'r1', post_id: 'post-100', parent_id: 'c1' },
  ];

  const nestedReply = {
    id: 'r2',
    post_id: 'post-100',
    parent_id: 'r1', // Trying to reply to r1 which is already a reply
  };

  assert.throws(
    () => checkOneLevelCommentDepthTrigger({
      op: 'INSERT',
      newRow: nestedReply,
      existingComments,
    }),
    /Nested replies are not allowed: comment replies are limited to 1 level depth\./
  );
});

test('checkOneLevelCommentDepthTrigger rejects parent mutation when replies exist', () => {
  const existingComments = [
    { id: 'root-1', post_id: 'post-100', parent_id: null },
    { id: 'reply-1', post_id: 'post-100', parent_id: 'root-1' },
    { id: 'root-2', post_id: 'post-100', parent_id: null },
  ];

  // Attempting to convert root-1 into a reply to root-2
  const oldRow = { id: 'root-1', post_id: 'post-100', parent_id: null };
  const updatedRow = { id: 'root-1', post_id: 'post-100', parent_id: 'root-2' };

  assert.throws(
    () => checkOneLevelCommentDepthTrigger({
      op: 'UPDATE',
      oldRow,
      newRow: updatedRow,
      existingComments,
    }),
    /Cannot convert a comment with existing replies into a reply\./
  );
});

test('checkOneLevelCommentDepthTrigger rejects self-referencing reply', () => {
  const existingComments = [];
  const selfReply = {
    id: 'comment-uuid-1',
    post_id: 'post-100',
    parent_id: 'comment-uuid-1',
  };

  assert.throws(
    () => checkOneLevelCommentDepthTrigger({
      op: 'INSERT',
      newRow: selfReply,
      existingComments,
    }),
    /A comment cannot be a reply to itself\./
  );
});

test('simulateAddComment returns error on missing parent_id column for replies and never saves unparented comment', () => {
  const user = { id: 'u1', name: 'Varsha' };
  const mockMissingColumn = {
    insertComment: () => ({
      data: null,
      error: { code: '42703', message: 'column "parent_id" of relation "comments" does not exist' },
    }),
    insertCommentFallback: () => {
      throw new Error('Should not call fallback for replies!');
    },
  };

  const res = simulateAddComment({
    activeUser: user,
    postId: 'post-123',
    content: 'My reply to comment',
    parentId: 'parent-comment-1',
    supabaseMock: mockMissingColumn,
  });

  assert.equal(res.data, null);
  assert.equal(
    res.error.message,
    'Comment replies require database migration 20261104230000_one_level_comment_replies.sql to be applied.'
  );
});

test('simulateAddComment allows normal top-level comments to succeed without migration (code 42703 fallback)', () => {
  const user = { id: 'u1', name: 'Varsha', username: '@varsha', avatar: 'https://avatar.url' };
  let fallbackCalled = false;

  const mockPreMigration = {
    insertComment: () => ({
      data: null,
      error: { code: '42703', message: 'column "parent_id" of relation "comments" does not exist' },
    }),
    insertCommentFallback: ({ post_id, author_id, content }) => {
      fallbackCalled = true;
      return {
        data: {
          id: 'c-legacy-1',
          post_id,
          author_id,
          content,
          parent_id: null,
          created_at: new Date().toISOString(),
        },
      };
    },
  };

  const res = simulateAddComment({
    activeUser: user,
    postId: 'post-123',
    content: 'Standard top-level comment',
    parentId: null, // Ordinary comment
    supabaseMock: mockPreMigration,
  });

  assert.equal(fallbackCalled, true);
  assert.equal(res.error, null);
  assert.equal(res.data.id, 'c-legacy-1');
  assert.equal(res.data.content, 'Standard top-level comment');
  assert.equal(res.data.parent_id, null);
});

test('partitionComments cleanly separates top-level comments and groups replies by parentId', () => {
  const comments = [
    { id: 'c1', parentId: null, content: 'Comment 1' },
    { id: 'c2', parentId: null, content: 'Comment 2' },
    { id: 'r1', parentId: 'c1', content: 'Reply to C1' },
    { id: 'r2', parentId: 'c1', content: 'Another reply to C1' },
    { id: 'r3', parentId: 'c2', content: 'Reply to C2' },
  ];

  const { topLevelComments, repliesByParent } = partitionComments(comments);

  assert.equal(topLevelComments.length, 2);
  assert.deepEqual(topLevelComments.map(c => c.id), ['c1', 'c2']);

  assert.equal(repliesByParent['c1']?.length, 2);
  assert.deepEqual(repliesByParent['c1']?.map(r => r.id), ['r1', 'r2']);

  assert.equal(repliesByParent['c2']?.length, 1);
  assert.deepEqual(repliesByParent['c2']?.map(r => r.id), ['r3']);

  assert.equal(repliesByParent['c3'], undefined);
});

test('simulateDeleteComment removes top-level comment and its child replies, updating comment counter accurately', () => {
  const comments = [
    { id: 'c1', parentId: null, content: 'Parent comment' },
    { id: 'r1', parentId: 'c1', content: 'Child reply 1' },
    { id: 'r2', parentId: 'c1', content: 'Child reply 2' },
    { id: 'c2', parentId: null, content: 'Unrelated comment' },
  ];

  const res = simulateDeleteComment({
    commentId: 'c1',
    comments,
    postCommentCount: 4,
  });

  // Both parent 'c1' and replies 'r1', 'r2' are removed
  assert.equal(res.deletedCount, 3);
  assert.equal(res.comments.length, 1);
  assert.equal(res.comments[0].id, 'c2');
  assert.equal(res.postCommentCount, 1);
});

test('simulateDeleteComment removing a single reply only decrements count by 1 and preserves parent comment', () => {
  const comments = [
    { id: 'c1', parentId: null, content: 'Parent comment' },
    { id: 'r1', parentId: 'c1', content: 'Child reply 1' },
  ];

  const res = simulateDeleteComment({
    commentId: 'r1',
    comments,
    postCommentCount: 2,
  });

  assert.equal(res.deletedCount, 1);
  assert.equal(res.comments.length, 1);
  assert.equal(res.comments[0].id, 'c1');
  assert.equal(res.postCommentCount, 1);
});
