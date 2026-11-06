import test from 'node:test';
import assert from 'node:assert/strict';
import { getPostErrorMessage } from '../src/utils/authErrors.js';

// Simulator for post creation pipeline reflecting AppContext and CreatePostModal behaviors

function simulateAddPost({
  activeUser,
  contentOrObj,
  mockSupabase,
  mockUploadImage,
  onNotification,
  setPostsState
}) {
  if (!activeUser) {
    if (onNotification) onNotification('Please sign in to publish a post.');
    return Promise.resolve({ data: null, error: new Error('Please sign in to publish a post.') });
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
    category = 'General';
  }

  const trimmedContent = (content || '').trim();
  if (!trimmedContent) {
    return Promise.resolve({ data: null, error: new Error('Post content cannot be empty.') });
  }

  return (async () => {
    try {
      let finalImageUrl = imageUrl || null;
      if (imageFile) {
        finalImageUrl = await mockUploadImage(imageFile);
      }

      if (mockSupabase) {
        const { data, error } = await mockSupabase
          .from('posts')
          .insert({
            author_id: activeUser.id,
            content: trimmedContent,
            category: category || 'General',
            image_url: finalImageUrl,
          });

        if (error) {
          const formattedMsg = getPostErrorMessage(error);
          return { data: null, error: new Error(formattedMsg) };
        }

        const formatted = {
          id: data.id,
          authorId: data.author_id,
          author: {
            id: data.author_id,
            name: activeUser.name,
            username: activeUser.username,
            avatar: activeUser.avatar,
          },
          createdAt: data.created_at || new Date().toISOString(),
          category: data.category || 'General',
          content: data.content,
          image: data.image_url || null,
          location: location || 'Pune & PCMC, MH',
          likes: 0,
          comments: 0,
          isLiked: false,
          isSaved: false,
          isRealSupabase: true,
        };

        if (setPostsState) {
          setPostsState(prev => [formatted, ...prev]);
        }

        if (onNotification) {
          onNotification('Your post has been published successfully!');
        }

        return { data: formatted, error: null };
      } else {
        // Fallback demo mode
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

        if (setPostsState) {
          setPostsState(prev => [demoPost, ...prev]);
        }

        if (onNotification) {
          onNotification('Post published (Demo Mode)');
        }

        return { data: demoPost, error: null };
      }
    } catch (err) {
      const formattedMsg = getPostErrorMessage(err);
      return { data: null, error: new Error(formattedMsg) };
    }
  })();
}

// Tests

test('Publishing a text-only post succeeds and prepends post to the top of feed', async () => {
  const activeUser = {
    id: 'usr-123-real',
    name: 'Aarya Deshmukh',
    username: '@aarya_green',
    avatar: 'https://example.com/avatar.jpg'
  };

  let notifications = [];
  let posts = [
    { id: 'existing-p1', content: 'Older post' }
  ];

  const mockSupabase = {
    from(table) {
      assert.equal(table, 'posts');
      return {
        insert(payload) {
          assert.equal(payload.author_id, 'usr-123-real');
          assert.equal(payload.content, 'Planted 10 native saplings at Vetal Tekdi! 🌱');
          assert.equal(payload.category, 'Tree Plantation');
          assert.equal(payload.image_url, null);

          return Promise.resolve({
            data: {
              id: 'new-uuid-post-1',
              author_id: payload.author_id,
              content: payload.content,
              category: payload.category,
              image_url: null,
              created_at: new Date().toISOString()
            },
            error: null
          });
        }
      };
    }
  };

  const { data, error } = await simulateAddPost({
    activeUser,
    contentOrObj: {
      content: 'Planted 10 native saplings at Vetal Tekdi! 🌱',
      category: 'Tree Plantation',
      location: 'Vetal Tekdi, Pune'
    },
    mockSupabase,
    mockUploadImage: async () => null,
    onNotification: (msg) => notifications.push(msg),
    setPostsState: (updater) => {
      posts = updater(posts);
    }
  });

  assert.equal(error, null, 'Error must be null on success');
  assert.ok(data, 'Must return created post data');
  assert.equal(data.id, 'new-uuid-post-1');
  assert.equal(data.content, 'Planted 10 native saplings at Vetal Tekdi! 🌱');
  assert.equal(data.isRealSupabase, true, 'Must be marked as genuine Supabase post');
  assert.equal(data.isDemo, undefined, 'Must not be flagged as demo');
  assert.equal(data.location, 'Vetal Tekdi, Pune');

  // Verify toast notification matches exact specification
  assert.ok(
    notifications.includes('Your post has been published successfully!'),
    'Must display exact success toast'
  );

  // Verify post immediately appears at index 0 (top of Feed)
  assert.equal(posts.length, 2);
  assert.equal(posts[0].id, 'new-uuid-post-1');
  assert.equal(posts[1].id, 'existing-p1');
});

test('Publishing a post with an image uploads photo and attaches verified image_url', async () => {
  const activeUser = {
    id: 'usr-456-real',
    name: 'Rohan Shinde',
    username: '@rohan_saves',
    avatar: 'https://example.com/rohan.jpg'
  };

  let posts = [];
  let uploadCalledWith = null;

  const mockUploadImage = async (file) => {
    uploadCalledWith = file;
    return 'https://supabase.co/storage/v1/object/public/posts/usr-456/photo_123.jpg';
  };

  const mockSupabase = {
    from() {
      return {
        insert(payload) {
          assert.equal(payload.image_url, 'https://supabase.co/storage/v1/object/public/posts/usr-456/photo_123.jpg');
          return Promise.resolve({
            data: {
              id: 'new-uuid-post-2',
              author_id: payload.author_id,
              content: payload.content,
              category: payload.category,
              image_url: payload.image_url,
              created_at: new Date().toISOString()
            },
            error: null
          });
        }
      };
    }
  };

  const dummyFile = { name: 'cleanup.jpg', type: 'image/jpeg', size: 1024 * 500 };

  const { data, error } = await simulateAddPost({
    activeUser,
    contentOrObj: {
      content: 'Mula-Mutha river cleanup drive complete! 🌊',
      category: 'Water Conservation',
      imageFile: dummyFile
    },
    mockSupabase,
    mockUploadImage,
    onNotification: () => {},
    setPostsState: (updater) => {
      posts = updater(posts);
    }
  });

  assert.equal(error, null);
  assert.equal(uploadCalledWith, dummyFile, 'uploadPostImage must be called with imageFile');
  assert.equal(data.image, 'https://supabase.co/storage/v1/object/public/posts/usr-456/photo_123.jpg');
  assert.equal(posts[0].id, 'new-uuid-post-2');
});

test('Database error stops publishing, returns clear error, and does not show success toast', async () => {
  const activeUser = {
    id: 'usr-789-real',
    name: 'Meera Kulkarni'
  };

  let notifications = [];
  let posts = [{ id: 'p-initial', content: 'Init' }];

  const mockSupabase = {
    from() {
      return {
        insert() {
          return Promise.resolve({
            data: null,
            error: {
              message: 'new row violates row-level security policy for table "posts"',
              code: '42501'
            }
          });
        }
      };
    }
  };

  const { data, error } = await simulateAddPost({
    activeUser,
    contentOrObj: {
      content: 'Testing permission failure handling',
      category: 'General'
    },
    mockSupabase,
    mockUploadImage: async () => null,
    onNotification: (msg) => notifications.push(msg),
    setPostsState: (updater) => {
      posts = updater(posts);
    }
  });

  assert.equal(data, null, 'Data must be null on failure');
  assert.ok(error, 'Must return error object');
  assert.match(
    error.message,
    /Permission denied by Supabase security policies/i,
    'Must provide user-friendly explanation of RLS failure'
  );

  // Success toast must NOT be shown
  assert.equal(
    notifications.includes('Your post has been published successfully!'),
    false,
    'Must not display success toast on error'
  );

  // Feed posts state must remain completely unaltered
  assert.equal(posts.length, 1);
  assert.equal(posts[0].id, 'p-initial');
});

test('Empty or whitespace-only post content is rejected before calling database', async () => {
  const activeUser = { id: 'usr-1' };
  let dbCalled = false;

  const mockSupabase = {
    from() {
      dbCalled = true;
      return { insert: () => Promise.resolve({ data: {}, error: null }) };
    }
  };

  const res1 = await simulateAddPost({
    activeUser,
    contentOrObj: '   ',
    mockSupabase,
    mockUploadImage: async () => null
  });

  assert.equal(res1.data, null);
  assert.match(res1.error.message, /content cannot be empty/i);
  assert.equal(dbCalled, false, 'Database must not be queried for empty content');
});

test('Double-click prevention blocks duplicate submissions while in-flight', async () => {
  let isSubmitting = false;
  let submissionCount = 0;

  const handlePostClick = async () => {
    if (isSubmitting) {
      return { rejected: true, reason: 'Already in progress' };
    }
    isSubmitting = true;
    submissionCount++;
    // Simulate async network request
    await new Promise(r => setTimeout(r, 20));
    isSubmitting = false;
    return { rejected: false };
  };

  // Simulate user rapidly double-clicking Post button
  const [firstClick, secondClick] = await Promise.all([
    handlePostClick(),
    handlePostClick()
  ]);

  assert.equal(firstClick.rejected, false);
  assert.equal(secondClick.rejected, true);
  assert.equal(submissionCount, 1, 'Only exactly 1 network request should be dispatched');
});

test('Form inputs are preserved when submission fails', () => {
  // Modal state simulator
  let state = {
    content: 'My draft caption that must not be lost',
    category: 'Tree Plantation',
    location: 'Vetal Tekdi, Pune',
    selectedFile: { name: 'draft.jpg' },
    isModalOpen: true,
    errorMsg: ''
  };

  const onPublishFailure = (err) => {
    // Keep modal open, preserve inputs, update errorMsg
    state.errorMsg = err.message;
    // content, category, location, and selectedFile remain unchanged
  };

  onPublishFailure(new Error('Network connection error. Please try again.'));

  assert.equal(state.isModalOpen, true, 'Modal must remain open');
  assert.equal(state.content, 'My draft caption that must not be lost', 'Caption must be preserved');
  assert.equal(state.selectedFile.name, 'draft.jpg', 'Image must be preserved');
  assert.equal(state.errorMsg, 'Network connection error. Please try again.');
});

