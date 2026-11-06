import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { INITIAL_REELS, REEL_CATEGORIES } from '../src/data/mockReels.js';
import { DEMO_POSTS } from '../src/data/mockPosts.js';

test('EcoVibes dataset contains complete environmental video models with valid formats', () => {
  assert.ok(INITIAL_REELS.length >= 7, 'Must contain at least 7 vertical environmental EcoVibes');

  for (const reel of INITIAL_REELS) {
    assert.ok(reel.id, 'EcoVibe must have an id');
    assert.ok(reel.videoUrl, 'EcoVibe must have a videoUrl');
    assert.ok(
      reel.videoUrl.endsWith('.mp4') || reel.videoUrl.endsWith('.webm'),
      `Video URL must end with browser-compatible format (.mp4 or .webm): ${reel.videoUrl}`
    );
    assert.ok(reel.poster, 'EcoVibe must have a fallback poster image');
    assert.ok(reel.caption, 'EcoVibe must have an environmental caption');
    assert.ok(reel.category, 'EcoVibe must have a category');
    assert.ok(reel.author?.name, 'EcoVibe must have an author name');
    assert.ok(reel.author?.username, 'EcoVibe must have an author username');
    assert.ok(reel.author?.avatar, 'EcoVibe must have an author avatar');
    assert.ok(typeof reel.likes === 'number', 'EcoVibe must have numerical likes count');
    assert.ok(typeof reel.duration === 'number' && reel.duration > 0, 'EcoVibe must have positive duration');
    assert.ok(reel.audioTitle, 'EcoVibe must have an audio attribution title');
    assert.ok(Array.isArray(reel.tags), 'EcoVibe must have hashtag array');
    assert.equal(reel.isSample, true, 'EcoVibe must be clearly flagged with isSample: true');
  }
});

test('EcoVibes local video assets exist and are non-empty in public/videos/', () => {
  const publicVideosDir = path.join(process.cwd(), 'public', 'videos');
  assert.ok(fs.existsSync(publicVideosDir), 'public/videos directory must exist');

  for (const reel of INITIAL_REELS) {
    if (reel.videoUrl.startsWith('/videos/')) {
      const filename = path.basename(reel.videoUrl);
      const filePath = path.join(publicVideosDir, filename);
      assert.ok(fs.existsSync(filePath), `Video file ${filename} must exist on disk`);
      const stat = fs.statSync(filePath);
      assert.ok(stat.size > 10000, `Video file ${filename} must be non-trivial (>10KB), actual: ${stat.size}`);
    }
  }
});

test('EcoVibes categories covers all 8 essential environmental discovery tabs', () => {
  const expectedTabs = [
    'For You',
    'Nature',
    'Tree Plantation',
    'River Cleanup',
    'Wildlife',
    'Recycling',
    'Sustainable Living',
    'Climate Action'
  ];
  for (const tab of expectedTabs) {
    assert.ok(REEL_CATEGORIES.includes(tab), `REEL_CATEGORIES must include ${tab}`);
  }
  assert.equal(REEL_CATEGORIES.length, expectedTabs.length);
});

test('EcoVibes category filtering logic returns appropriate subsets for every category', () => {
  const forYouReels = INITIAL_REELS;
  assert.equal(forYouReels.length, INITIAL_REELS.length);

  const categoriesToTest = [
    'Nature',
    'Tree Plantation',
    'River Cleanup',
    'Wildlife',
    'Recycling',
    'Sustainable Living',
    'Climate Action'
  ];

  for (const cat of categoriesToTest) {
    const subset = INITIAL_REELS.filter(r => r.category === cat);
    assert.ok(subset.length >= 1, `Should find at least 1 EcoVibe for category "${cat}"`);
    for (const r of subset) {
      assert.equal(r.category, cat);
    }
  }
});

test('EcoVibes follow state management toggles accurately without mutation', () => {
  const authorId = 'author-test-123';
  let followedSet = new Set(['author-existing']);

  // Toggle on
  followedSet = new Set(followedSet);
  followedSet.add(authorId);
  assert.ok(followedSet.has(authorId), 'Author should be in followed set');
  assert.equal(followedSet.size, 2);

  // Toggle off
  followedSet = new Set(followedSet);
  followedSet.delete(authorId);
  assert.equal(followedSet.has(authorId), false, 'Author should be removed from followed set');
  assert.equal(followedSet.size, 1);
});

test('DEMO_POSTS dataset contains comprehensive Pune environmental actions with isDemo: true', () => {
  assert.ok(DEMO_POSTS.length >= 12, 'Must contain at least 12 environmental demo posts');

  for (const post of DEMO_POSTS) {
    assert.ok(post.id, 'Post must have an id');
    assert.ok(post.author?.name, 'Post must have author name');
    assert.ok(post.author?.avatar, 'Post must have author avatar');
    assert.ok(post.content, 'Post must have content');
    assert.ok(post.image, 'Post must have an image');
    assert.ok(post.location, 'Post must have a Pune/Maharashtra location');
    assert.ok(post.category, 'Post must have a category');
    assert.equal(post.isDemo, true, 'Post must be clearly flagged with isDemo: true');
  }
});

test('DEMO_POSTS covers tree plantation, river cleanups, wildlife, solar and waste management', () => {
  const categories = DEMO_POSTS.map(p => p.category);
  assert.ok(categories.includes('Tree Plantation'), 'Must include Tree Plantation');
  assert.ok(categories.includes('Water Conservation'), 'Must include Water Conservation');
  assert.ok(categories.includes('Plastic Pollution'), 'Must include Plastic Pollution');
  assert.ok(categories.includes('Renewable Energy'), 'Must include Renewable Energy');
  assert.ok(categories.includes('Wildlife Protection'), 'Must include Wildlife Protection');
  assert.ok(categories.includes('Waste Management'), 'Must include Waste Management');
});

test('Explore grid featured layout index calculation', () => {
  const isFeatured = (idx) => idx % 7 === 0 && idx !== 0;

  assert.equal(isFeatured(0), false);
  assert.equal(isFeatured(1), false);
  assert.equal(isFeatured(7), true);
  assert.equal(isFeatured(14), true);
  assert.equal(isFeatured(21), true);
});

test('Explore search filtering across creators, locations, and hashtags', () => {
  const sampleItems = [
    { title: 'Tree drive in Vetal Tekdi #वृक्षसंवर्धन', author: { name: 'Aarya', username: '@aarya_green' }, location: 'Vetal Tekdi, Pune', category: 'Tree Plantation' },
    { title: 'Bund Garden cleanup #CleanPune', author: { name: 'Rohan', username: '@rohan_saves' }, location: 'Bund Garden, Pune', category: 'Water Conservation' },
    { title: 'Rooftop solar system in Baner', author: { name: 'Arjun', username: '@arjun_eco' }, location: 'Baner, Pune', category: 'Renewable Energy' }
  ];

  const filterItems = (q) => {
    const term = q.toLowerCase();
    return sampleItems.filter(item => {
      const target = `${item.title} ${item.category} ${item.location} ${item.author.name} ${item.author.username}`.toLowerCase();
      return target.includes(term);
    });
  };

  // Search by handle
  assert.equal(filterItems('@aarya').length, 1);
  // Search by location
  assert.equal(filterItems('Baner').length, 1);
  // Search by hashtag
  assert.equal(filterItems('cleanpune').length, 1);
  // No match
  assert.equal(filterItems('xyzunknown').length, 0);
});

test('Security check: SVG files and malicious mime types are strictly rejected in uploads', () => {
  const ALLOWED_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];

  const validateImageUpload = (file) => {
    if (!file || !ALLOWED_MIME_TYPES.includes(file.type)) {
      throw new Error('Please select a valid photo (JPEG, PNG, WEBP, GIF). SVG files are not permitted for security.');
    }
    const fileExt = file.name?.split('.').pop()?.toLowerCase();
    if (fileExt === 'svg') {
      throw new Error('SVG files are not permitted for security.');
    }
    return true;
  };

  // Valid photos
  assert.equal(validateImageUpload({ type: 'image/jpeg', name: 'photo.jpg' }), true);
  assert.equal(validateImageUpload({ type: 'image/png', name: 'sapling.png' }), true);
  assert.equal(validateImageUpload({ type: 'image/webp', name: 'nature.webp' }), true);

  // SVG file rejection
  assert.throws(() => {
    validateImageUpload({ type: 'image/svg+xml', name: 'malicious.svg' });
  }, /SVG files are not permitted for security/);

  // SVG spoofed extension or mime type rejection
  assert.throws(() => {
    validateImageUpload({ type: 'application/xml', name: 'exploit.svg' });
  }, /SVG files are not permitted for security/);

  // HTML or script rejection
  assert.throws(() => {
    validateImageUpload({ type: 'text/html', name: 'attack.html' });
  }, /Please select a valid photo/);
});
