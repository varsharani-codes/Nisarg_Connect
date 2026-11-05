import test from 'node:test';
import assert from 'node:assert/strict';
import { EXPLORE_TOPICS, TRENDING_TAGS } from '../src/data/exploreTopics.js';

test('EXPLORE_TOPICS dataset contains complete category descriptors', () => {
  assert.equal(EXPLORE_TOPICS.length >= 6, true);
  for (const topic of EXPLORE_TOPICS) {
    assert.ok(topic.id, 'Topic must have an ID');
    assert.ok(topic.key, 'Topic must have a key');
    assert.ok(topic.name, 'Topic must have a name');
    assert.ok(Array.isArray(topic.categoryMatch) && topic.categoryMatch.length > 0, 'Topic must have match keywords');
    assert.ok(topic.image, 'Topic must have an image');
  }
});

test('TRENDING_TAGS contains valid hashtag identifiers', () => {
  assert.ok(TRENDING_TAGS.length >= 5);
  for (const tag of TRENDING_TAGS) {
    assert.match(tag, /^#[A-Za-z0-9_-]+$/);
  }
});

test('Topic category matching correctly isolates matching posts and community reports', () => {
  const samplePosts = [
    { id: 'p1', category: '🌳 वृक्षसंवर्धन – Tree Conservation', content: 'Planting 50 native banyan trees' },
    { id: 'p2', category: '💧 जलसंवर्धन – Water Conservation', content: 'Cleaning the Pawana riverbank' },
    { id: 'p3', category: '♻️ कचरा व्यवस्थापन – Waste Management', content: 'Segregating wet and dry plastic waste' },
    { id: 'p4', category: 'General', content: 'General community meeting' }
  ];

  const sampleIssues = [
    { id: 'i1', category: 'Tree Cutting', description: 'Illegal tree pruning', location: 'Nigdi' },
    { id: 'i2', category: 'Water Pollution', description: 'Foam observed in river', location: 'Chinchwad' },
    { id: 'i3', category: 'Plastic Waste', description: 'Litter on footpath', location: 'Kothrud' }
  ];

  const treeTopic = EXPLORE_TOPICS.find(t => t.key === 'trees');
  assert.ok(treeTopic);

  const matchedTreePosts = samplePosts.filter(p => {
    const text = `${p.category || ''} ${p.content || ''}`.toLowerCase();
    return treeTopic.categoryMatch.some(k => text.includes(k));
  });
  assert.equal(matchedTreePosts.length, 1);
  assert.equal(matchedTreePosts[0].id, 'p1');

  const matchedTreeIssues = sampleIssues.filter(i => {
    const text = `${i.category || ''} ${i.description || ''} ${i.location || ''}`.toLowerCase();
    return treeTopic.categoryMatch.some(k => text.includes(k));
  });
  assert.equal(matchedTreeIssues.length, 1);
  assert.equal(matchedTreeIssues[0].id, 'i1');
});

test('Explore search filtering across content, author, and location', () => {
  const samplePosts = [
    { id: 'p1', content: 'Solar rooftop installed in Nigdi', author: { name: 'Aarya', username: '@aarya' } },
    { id: 'p2', content: 'Bicycle commuting to Hinjewadi IT park', author: { name: 'Rohan', username: '@rohan' } },
  ];

  const sampleIssues = [
    { id: 'i1', description: 'River foam discharge', location: 'Pawana River', reporter_name: 'Pooja' },
    { id: 'i2', description: 'Overflowing dumpster', location: 'Bhosari', reporter_name: 'Vikas' },
  ];

  // Search by location
  const qLocation = 'hinjewadi';
  const postLocMatch = samplePosts.filter(p => `${p.content} ${p.author?.name}`.toLowerCase().includes(qLocation));
  assert.equal(postLocMatch.length, 1);
  assert.equal(postLocMatch[0].id, 'p2');

  // Search by report location
  const qRiver = 'pawana';
  const issueLocMatch = sampleIssues.filter(i => `${i.description} ${i.location}`.toLowerCase().includes(qRiver));
  assert.equal(issueLocMatch.length, 1);
  assert.equal(issueLocMatch[0].id, 'i1');

  // Search query with no match triggers empty state count (0)
  const qNonExistent = 'xyznonexistentterm123';
  const emptyPosts = samplePosts.filter(p => `${p.content}`.toLowerCase().includes(qNonExistent));
  const emptyIssues = sampleIssues.filter(i => `${i.description}`.toLowerCase().includes(qNonExistent));
  assert.equal(emptyPosts.length + emptyIssues.length, 0);
});
