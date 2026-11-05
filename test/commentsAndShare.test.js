import test from 'node:test';
import assert from 'node:assert/strict';
import { getCommentErrorMessage } from '../src/utils/authErrors.js';

// Helper validator replicating AppContext and PostCard logic
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function validateCommentInput(content, user) {
  if (!user || !user.id) {
    return { valid: false, error: 'Please sign in to leave a comment.' };
  }
  const trimmed = (content || '').trim();
  if (!trimmed) {
    return { valid: false, error: 'Comment cannot be empty.' };
  }
  return { valid: true, content: trimmed, authorId: user.id };
}

function updateCommentCount(posts, postId, delta) {
  return posts.map(p => {
    if (p.id === postId) {
      const current = p.comments || 0;
      return { ...p, comments: Math.max(0, current + delta) };
    }
    return p;
  });
}

function generateShareData(origin, post, authorName) {
  const shareUrl = `${origin}/?post=${encodeURIComponent(post.id)}`;
  const shareTitle = `${authorName || 'Eco Member'} on NisargConnect`;
  const shareText = post.content 
    ? (post.content.length > 100 ? `${post.content.slice(0, 100)}...` : post.content)
    : 'Check out this environmental post on NisargConnect';

  return { shareUrl, shareTitle, shareText };
}

function canDeleteComment(user, comment) {
  if (!user || !user.id || !comment) return false;
  return user.id === comment.authorId || user.id === comment.userId;
}

test('UUID validation accurately identifies Supabase UUIDs vs demo post IDs', () => {
  assert.equal(UUID_REGEX.test('550e8400-e29b-41d4-a716-446655440000'), true);
  assert.equal(UUID_REGEX.test('a1b2c3d4-e5f6-7890-abcd-ef1234567890'), true);
  assert.equal(UUID_REGEX.test('p1'), false);
  assert.equal(UUID_REGEX.test('post-123'), false);
  assert.equal(UUID_REGEX.test(''), false);
});

test('Comment validation rejects unauthenticated users', () => {
  const res = validateCommentInput('Great post!', null);
  assert.equal(res.valid, false);
  assert.equal(res.error, 'Please sign in to leave a comment.');
});

test('Comment validation rejects empty and whitespace-only submissions', () => {
  const user = { id: 'u1', name: 'Varsha' };
  
  assert.equal(validateCommentInput('', user).valid, false);
  assert.equal(validateCommentInput('   ', user).valid, false);
  assert.equal(validateCommentInput('\n\t  \n', user).valid, false);
  assert.equal(validateCommentInput(null, user).valid, false);
});

test('Comment validation trims and binds author ID to current authenticated user', () => {
  const user = { id: 'u-123', name: 'Varsha' };
  const res = validateCommentInput('   Plant more trees!   ', user);

  assert.equal(res.valid, true);
  assert.equal(res.content, 'Plant more trees!');
  assert.equal(res.authorId, 'u-123');
});

test('Comment count increment updates feed and saved posts reactively', () => {
  const initialPosts = [
    { id: 'p1', comments: 2 },
    { id: 'p2', comments: 0 },
  ];

  const afterAdd = updateCommentCount(initialPosts, 'p2', 1);
  assert.equal(afterAdd.find(p => p.id === 'p2').comments, 1);
  assert.equal(afterAdd.find(p => p.id === 'p1').comments, 2);
});

test('Comment count decrement decreases count and never goes below zero', () => {
  const initialPosts = [
    { id: 'p1', comments: 1 },
    { id: 'p2', comments: 0 },
  ];

  const afterDeleteP1 = updateCommentCount(initialPosts, 'p1', -1);
  assert.equal(afterDeleteP1.find(p => p.id === 'p1').comments, 0);

  const afterDeleteP2 = updateCommentCount(initialPosts, 'p2', -1);
  assert.equal(afterDeleteP2.find(p => p.id === 'p2').comments, 0);
});

test('Comment deletion permission checks comment author strictly against current user', () => {
  const userA = { id: 'user-aaa' };
  const userB = { id: 'user-bbb' };
  const comment = { id: 'c1', authorId: 'user-aaa' };

  assert.equal(canDeleteComment(userA, comment), true);
  assert.equal(canDeleteComment(userB, comment), false);
  assert.equal(canDeleteComment(null, comment), false);
});

test('Share metadata generation constructs correct query URLs and text previews', () => {
  const post = {
    id: 'post-99',
    content: 'We organized a beach cleanup drive today and collected over 50kg of plastic waste from the coastline!',
  };
  const share = generateShareData('https://nisargconnect.org', post, 'Priya Sharma');

  assert.equal(share.shareUrl, 'https://nisargconnect.org/?post=post-99');
  assert.equal(share.shareTitle, 'Priya Sharma on NisargConnect');
  assert.ok(share.shareText.includes('beach cleanup drive'));
});

test('Share metadata handles long text truncation gracefully', () => {
  const longText = 'A'.repeat(150);
  const post = { id: 'p-long', content: longText };
  const share = generateShareData('https://nisargconnect.org', post, 'Green Club');

  assert.equal(share.shareText.length, 103); // 100 chars + '...'
  assert.ok(share.shareText.endsWith('...'));
});

test('getCommentErrorMessage accurately diagnoses database codes without masking as network error', () => {
  const pgrst201 = {
    code: 'PGRST201',
    message: "Could not embed because more than one relationship was found for 'comments' and 'profiles'",
  };
  assert.match(getCommentErrorMessage(pgrst201), /relationship ambiguity/i);

  const uuidErr = {
    code: '22P02',
    message: 'invalid input syntax for type uuid: "p1"',
  };
  assert.match(getCommentErrorMessage(uuidErr), /invalid post identifier/i);

  const rlsErr = {
    code: '42501',
    message: 'permission denied for table comments',
  };
  assert.match(getCommentErrorMessage(rlsErr), /permission denied/i);
});


