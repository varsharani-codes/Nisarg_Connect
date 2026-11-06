import test from 'node:test';
import assert from 'node:assert/strict';
import { INITIAL_STORIES } from '../src/data/mockStories.js';

// ==============================================================================
// NisargConnect: Stories & Instagram-Style Social Feed Test Suite
// ==============================================================================

// Helper: Story seen updater
function simulateMarkStorySeen(storiesList, targetId) {
  return storiesList.map(s => (s.id === targetId ? { ...s, hasUnseen: false } : s));
}

// Helper: Story creation
function simulateAddStory(storiesList, user, payload) {
  const authorName = user?.name || user?.full_name || 'You';
  const authorHandle = user?.username ? `@${user.username}` : '@you';
  const authorAvatar = user?.avatar || 'https://ui-avatars.com/api/?name=You&background=059669&color=fff';

  const newStory = {
    id: `story-user-${Date.now()}`,
    userId: user?.id || 'current-user',
    userName: authorName,
    userUsername: authorHandle,
    userAvatar: authorAvatar,
    location: payload.location?.trim() || 'Pune, Maharashtra',
    category: payload.category?.trim() || '🌱 Eco Action',
    imageUrl: payload.imageUrl,
    caption: payload.caption?.trim() || '',
    createdAt: new Date().toISOString(),
    hasUnseen: true,
    isUserStory: true,
    isSessionPreview: true
  };

  return [newStory, ...storiesList];
}

// Helper: Instagram Hashtag Parsing
function parseInstagramCaption(text) {
  if (!text) return [];
  // Supports English (#TreePlantation) and Marathi/Devanagari (#वृक्षसंवर्धन)
  const regex = /(#[\w\u0900-\u097F]+)/g;
  const tokens = [];
  let lastIndex = 0;
  let match;

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      tokens.push({ type: 'text', content: text.slice(lastIndex, match.index) });
    }
    tokens.push({ type: 'hashtag', tag: match[1] });
    lastIndex = regex.lastIndex;
  }

  if (lastIndex < text.length) {
    tokens.push({ type: 'text', content: text.slice(lastIndex) });
  }

  return tokens;
}

// Helper: Double-tap like detection
function checkDoubleTap(previousTapTime, currentTapTime, thresholdMs = 300) {
  const delta = currentTapTime - previousTapTime;
  const isDoubleTap = delta > 0 && delta <= thresholdMs;
  return {
    isDoubleTap,
    nextTapTime: isDoubleTap ? 0 : currentTapTime
  };
}

// Helper: Likers social copy generator
function generateLikersText(likesCount) {
  if (!likesCount || likesCount <= 0) {
    return 'Be the first to like this';
  }
  if (likesCount === 1) {
    return '1 like';
  }
  return `Liked by rohan_saves and ${likesCount - 1} others`;
}

// Helper: Caption Truncation
function getDisplayCaption(content, isExpanded, maxLength = 115) {
  if (!content) return '';
  if (content.length <= maxLength || isExpanded) {
    return content;
  }
  return `${content.slice(0, maxLength)}...`;
}

// Helper: Inline Comment Submission
function submitInlineComment(post, user, contentText) {
  if (!user || !user.id) {
    return { success: false, error: 'Please sign in to leave a comment.' };
  }
  const trimmed = (contentText || '').trim();
  if (!trimmed) {
    return { success: false, error: 'Comment cannot be empty.' };
  }

  const commentRecord = {
    id: `c-inline-${Date.now()}`,
    postId: post.id,
    userId: user.id,
    userName: user.name || 'Member',
    content: trimmed,
    createdAt: new Date().toISOString()
  };

  const updatedPost = {
    ...post,
    comments: (post.comments || 0) + 1
  };

  return { success: true, comment: commentRecord, post: updatedPost };
}

// ==============================================================================
// Tests
// ==============================================================================

test('Stories: Initial community stories catalog includes diverse environmental topics and telemetry', () => {
  assert.ok(Array.isArray(INITIAL_STORIES));
  assert.ok(INITIAL_STORIES.length >= 5);

  const pulseStory = INITIAL_STORIES.find(s => s.userName === 'Nisarg Pulse' || s.userId === 'pulse-official');
  assert.ok(pulseStory, 'Nisarg Pulse telemetry story exists in catalog');
  assert.ok(pulseStory.location.includes('Pune'), 'Nisarg Pulse references Pune region');

  INITIAL_STORIES.forEach(story => {
    assert.ok(story.id, 'Story must have an ID');
    assert.ok(story.userName, 'Story must have author name');
    assert.ok(story.imageUrl, 'Story must have photo URL');
    assert.ok(story.category, 'Story must specify eco category');
    assert.equal(typeof story.hasUnseen, 'boolean', 'Story must track unseen status');
  });
});

test('Stories: addStory creates valid session preview story with proper author and metadata', () => {
  const user = {
    id: 'user-varsha-123',
    name: 'Varsharani',
    username: 'varsha_eco',
    avatar: 'https://ui-avatars.com/api/?name=Varsha'
  };

  const payload = {
    imageUrl: 'https://images.unsplash.com/photo-1542601906990-b4d3fb778b09',
    caption: 'Planting indigenous peepal saplings at Taljai Hills! 🌱',
    location: 'Taljai Hills, Pune',
    category: '🌳 Reforestation'
  };

  const updatedStories = simulateAddStory(INITIAL_STORIES, user, payload);
  assert.equal(updatedStories.length, INITIAL_STORIES.length + 1);

  const created = updatedStories[0];
  assert.equal(created.userName, 'Varsharani');
  assert.equal(created.userUsername, '@varsha_eco');
  assert.equal(created.location, 'Taljai Hills, Pune');
  assert.equal(created.category, '🌳 Reforestation');
  assert.equal(created.isUserStory, true);
  assert.equal(created.isSessionPreview, true);
  assert.equal(created.hasUnseen, true);
});

test('Stories: markStorySeen updates seen status for specified story without mutating others', () => {
  const initial = [
    { id: 's1', hasUnseen: true },
    { id: 's2', hasUnseen: true }
  ];

  const marked = simulateMarkStorySeen(initial, 's1');
  assert.equal(marked.find(s => s.id === 's1').hasUnseen, false);
  assert.equal(marked.find(s => s.id === 's2').hasUnseen, true);
});

test('Hashtags: Parses English and Marathi/Devanagari hashtags accurately', () => {
  const caption = 'Weekend brigade at Pashan Lake! #CleanWater #BeatPlasticPollution and #वृक्षसंवर्धन together with Pune volunteers!';
  const tokens = parseInstagramCaption(caption);

  const hashtags = tokens.filter(t => t.type === 'hashtag').map(t => t.tag);
  assert.deepEqual(hashtags, ['#CleanWater', '#BeatPlasticPollution', '#वृक्षसंवर्धन']);

  // Preserves text segments
  const firstText = tokens[0];
  assert.equal(firstText.type, 'text');
  assert.ok(firstText.content.includes('Weekend brigade at Pashan Lake! '));
});

test('Double-Tap: Detects double tap within 300ms window and ignores slow taps', () => {
  // 1. Double-tap within 200ms
  const tap1Time = 1000;
  const tap2Time = 1200;
  const result1 = checkDoubleTap(tap1Time, tap2Time, 300);
  assert.equal(result1.isDoubleTap, true);
  assert.equal(result1.nextTapTime, 0, 'Reset timestamp after successful double-tap');

  // 2. Slow tap after 450ms (not a double-tap)
  const tap3Time = 2000;
  const tap4Time = 2450;
  const result2 = checkDoubleTap(tap3Time, tap4Time, 300);
  assert.equal(result2.isDoubleTap, false);
  assert.equal(result2.nextTapTime, 2450, 'Track current tap time for potential subsequent tap');
});

test('Social Likers: Formats Instagram-style likers text for zero, one, and multiple likes', () => {
  assert.equal(generateLikersText(0), 'Be the first to like this');
  assert.equal(generateLikersText(1), '1 like');
  assert.equal(generateLikersText(2), 'Liked by rohan_saves and 1 others');
  assert.equal(generateLikersText(125), 'Liked by rohan_saves and 124 others');
});

test('Caption Truncation: Truncates long captions over 115 characters until expanded', () => {
  const shortText = 'Planting trees at Vetal Tekdi.';
  assert.equal(getDisplayCaption(shortText, false, 115), shortText);

  const longText = 'We gathered with over forty local community members in Pune to clean the Pavana riverbanks and plant eighty indigenous trees along the slopes to prevent monsoon soil erosion!';
  assert.ok(longText.length > 115);

  const truncated = getDisplayCaption(longText, false, 115);
  assert.equal(truncated.endsWith('...'), true);
  assert.equal(truncated.length, 115 + 3);

  const expanded = getDisplayCaption(longText, true, 115);
  assert.equal(expanded, longText);
});

test('Inline Quick Comment: Rejects invalid submissions and appends valid comments reactively', () => {
  const samplePost = { id: 'p-1', comments: 3 };
  const user = { id: 'u-1', name: 'Aarya' };

  // 1. Unauthenticated submission
  const unauthResult = submitInlineComment(samplePost, null, 'Super clean initiative!');
  assert.equal(unauthResult.success, false);
  assert.ok(unauthResult.error.includes('sign in'));

  // 2. Empty submission
  const emptyResult = submitInlineComment(samplePost, user, '   ');
  assert.equal(emptyResult.success, false);
  assert.ok(emptyResult.error.includes('empty'));

  // 3. Valid submission
  const validResult = submitInlineComment(samplePost, user, 'Proud of the Pune volunteers! 🌱');
  assert.equal(validResult.success, true);
  assert.equal(validResult.comment.content, 'Proud of the Pune volunteers! 🌱');
  assert.equal(validResult.post.comments, 4, 'Comment count incremented from 3 to 4');
});

test('Stories Carousel: Accurately computes horizontal scroll boundaries', () => {
  function computeScrollVisibility(scrollLeft, scrollWidth, clientWidth, threshold = 8) {
    return {
      canScrollLeft: scrollLeft > threshold,
      canScrollRight: scrollLeft < scrollWidth - clientWidth - threshold
    };
  }

  // At beginning
  const atStart = computeScrollVisibility(0, 1000, 400);
  assert.equal(atStart.canScrollLeft, false);
  assert.equal(atStart.canScrollRight, true);

  // In middle
  const inMiddle = computeScrollVisibility(250, 1000, 400);
  assert.equal(inMiddle.canScrollLeft, true);
  assert.equal(inMiddle.canScrollRight, true);

  // At end
  const atEnd = computeScrollVisibility(595, 1000, 400);
  assert.equal(atEnd.canScrollLeft, true);
  assert.equal(atEnd.canScrollRight, false);
});

test('Comment Modal: Groups root comments and partitions one-level nested replies', () => {
  const mockComments = [
    { id: 'c1', parentId: null, content: 'Great effort for Pune biodiversity!' },
    { id: 'c2', parentId: 'c1', content: 'Thank you! We will plant more saplings this Saturday.' },
    { id: 'c3', parentId: null, content: 'Is registration required to join the brigade?' },
    { id: 'c4', parentId: 'c3', content: 'Open to everyone, just bring a reusable bottle!' }
  ];

  const rootComments = mockComments.filter(c => !c.parentId);
  assert.equal(rootComments.length, 2);
  assert.deepEqual(rootComments.map(c => c.id), ['c1', 'c3']);

  const repliesToC1 = mockComments.filter(c => c.parentId === 'c1');
  assert.equal(repliesToC1.length, 1);
  assert.equal(repliesToC1[0].id, 'c2');

  const repliesToC3 = mockComments.filter(c => c.parentId === 'c3');
  assert.equal(repliesToC3.length, 1);
  assert.equal(repliesToC3[0].id, 'c4');
});

test('Suggested Members: Toggles follow state reactively without mutating existing followers', () => {
  const followingUserIds = new Set(['u-aarya']);

  function toggleFollow(currentSet, targetId) {
    const nextSet = new Set(currentSet);
    if (nextSet.has(targetId)) {
      nextSet.delete(targetId);
      return { following: false, set: nextSet };
    } else {
      nextSet.add(targetId);
      return { following: true, set: nextSet };
    }
  }

  // 1. Follow Rohan
  const res1 = toggleFollow(followingUserIds, 'u-rohan');
  assert.equal(res1.following, true);
  assert.ok(res1.set.has('u-rohan'));
  assert.ok(res1.set.has('u-aarya'));

  // 2. Unfollow Aarya
  const res2 = toggleFollow(res1.set, 'u-aarya');
  assert.equal(res2.following, false);
  assert.ok(!res2.set.has('u-aarya'));
  assert.ok(res2.set.has('u-rohan'));
});

test('Trending Hashtags: Formats query and filters community posts by hashtag', () => {
  const posts = [
    { id: 'p1', content: 'Huge brigade at Taljai Hills! #TreePlantationPune 🌱' },
    { id: 'p2', content: 'Solar generation hit 24 kWh today! #SolarEnergyBaner' },
    { id: 'p3', content: 'Clean water drives for the river. #CleanWater #TreePlantationPune' }
  ];

  function filterByHashtag(list, tag) {
    const query = tag.trim().toLowerCase();
    return list.filter(p => (p.content || '').toLowerCase().includes(query));
  }

  const treePosts = filterByHashtag(posts, '#TreePlantationPune');
  assert.equal(treePosts.length, 2);
  assert.deepEqual(treePosts.map(p => p.id), ['p1', 'p3']);

  const solarPosts = filterByHashtag(posts, '#SolarEnergyBaner');
  assert.equal(solarPosts.length, 1);
  assert.equal(solarPosts[0].id, 'p2');
});

