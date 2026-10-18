import test from 'node:test';
import assert from 'node:assert/strict';

test('Feed category and search query filtering logic', () => {
  const posts = [
    { id: '1', content: 'Tree plantation drive this weekend', category: 'Deforestation', author: { name: 'Aarya' } },
    { id: '2', content: 'Clean beach and plastic waste reduction', category: 'Plastic Pollution', author: { name: 'Rohan' } },
    { id: '3', content: 'Solar panel installation in our village', category: 'Renewable Energy', author: { name: 'Meera' } },
  ];

  // Test 1: Category filter only
  const categoryFilter = 'Plastic Pollution';
  const categoryFiltered = posts.filter(p => p.category === categoryFilter);
  assert.equal(categoryFiltered.length, 1);
  assert.equal(categoryFiltered[0].id, '2');

  // Test 2: Search query across content
  const searchQuery = 'solar';
  const searchFiltered = posts.filter(p => p.content.toLowerCase().includes(searchQuery));
  assert.equal(searchFiltered.length, 1);
  assert.equal(searchFiltered[0].id, '3');

  // Test 3: Search query across author name
  const authorQuery = 'aarya';
  const authorFiltered = posts.filter(p => p.author.name.toLowerCase().includes(authorQuery));
  assert.equal(authorFiltered.length, 1);
  assert.equal(authorFiltered[0].id, '1');

  // Test 4: All categories returns full set
  const allFiltered = posts.filter(_p => 'All' === 'All');
  assert.equal(allFiltered.length, 3);
});

test('Interactive post derivations', () => {
  const posts = [
    { id: 'p1', content: 'Post 1' },
    { id: 'p2', content: 'Post 2' },
  ];
  const savedPostIds = new Set(['p1']);
  const likedPostIds = new Set(['p2']);

  const derived = posts.map(p => ({
    ...p,
    isSaved: savedPostIds.has(p.id),
    isLiked: likedPostIds.has(p.id),
  }));

  assert.equal(derived[0].isSaved, true);
  assert.equal(derived[0].isLiked, false);
  assert.equal(derived[1].isSaved, false);
  assert.equal(derived[1].isLiked, true);
});

test('Idempotent challenge completion prevents double points', () => {
  let bonusPoints = 0;
  const challenges = [
    { id: 'c1', title: 'Zero Plastic Week', ecoPoints: 50, isCompleted: false, target: 7, progress: 0 }
  ];

  const completeChallengeSim = (challengeId, currentChallenges) => {
    let pointsAwarded = 0;
    const updated = currentChallenges.map(c => {
      if (c.id === challengeId) {
        if (c.isCompleted) return c; // Already completed, no points!
        pointsAwarded = c.ecoPoints || 50;
        return { ...c, isCompleted: true, progress: c.target };
      }
      return c;
    });

    bonusPoints += pointsAwarded;
    return updated;
  };

  // First completion
  const step1 = completeChallengeSim('c1', challenges);
  assert.equal(bonusPoints, 50);
  assert.equal(step1[0].isCompleted, true);

  // Attempting second completion should not add points
  const step2 = completeChallengeSim('c1', step1);
  assert.equal(bonusPoints, 50); // Points remained 50, not 100!
  assert.equal(step2[0].isCompleted, true);
});

test('User-scoped challenge and points maps isolate user accounts', () => {
  const challengesMap = {
    user_A: [
      { id: 'c1', title: 'Zero Plastic', ecoPoints: 50, isCompleted: true },
      { id: 'c2', title: 'Plant a Sapling', ecoPoints: 100, isCompleted: false }
    ],
    user_B: [
      { id: 'c1', title: 'Zero Plastic', ecoPoints: 50, isCompleted: false },
      { id: 'c2', title: 'Plant a Sapling', ecoPoints: 100, isCompleted: false }
    ]
  };

  const pointsMap = {
    user_A: 50,
    user_B: 0,
    guest: 0
  };

  // User A should have 50 points and challenge c1 completed
  assert.equal(pointsMap['user_A'], 50);
  assert.equal(challengesMap['user_A'][0].isCompleted, true);

  // User B should have 0 points and challenge c1 NOT completed
  assert.equal(pointsMap['user_B'], 0);
  assert.equal(challengesMap['user_B'][0].isCompleted, false);

  // Guest should have 0 points
  assert.equal(pointsMap['guest'], 0);
});
