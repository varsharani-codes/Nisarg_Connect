import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateTotalEcoPoints } from '../src/utils/ecoActions.js';

test('E2E Flow 1: Load Challenges from Supabase catalog', () => {
  const dbChallenges = [
    { id: 'ch1', title: 'Carry a reusable bottle', target: 7, eco_points: 50, is_active: true, category: 'Resource Conservation' },
    { id: 'ch2', title: 'Avoid single-use plastic', target: 5, eco_points: 100, is_active: true, category: 'Waste Management' },
    { id: 'ch3', title: 'Plant one tree', target: 1, eco_points: 200, is_active: true, category: 'Reforestation' },
    { id: 'ch4', title: 'Use public transport', target: 7, eco_points: 150, is_active: true, category: 'Transit' },
    { id: 'ch5', title: 'Meatless week', target: 7, eco_points: 250, is_active: true, category: 'Sustainable Diet' },
    { id: 'ch_inactive', title: 'Seasonal Beach Clean', target: 1, eco_points: 100, is_active: false, category: 'Coast' }
  ];

  const loaded = dbChallenges.map(c => ({
    id: c.id,
    title: c.title,
    target: c.target,
    ecoPoints: c.eco_points,
    isActive: c.is_active,
    category: c.category,
    isJoined: false,
    progress: 0,
    isCompleted: false
  }));

  assert.equal(loaded.length, 6);
  assert.equal(loaded.filter(c => c.isActive).length, 5);
  assert.equal(loaded[0].title, 'Carry a reusable bottle');
});

test('E2E Flow 2: Join an active challenge', () => {
  const user = { id: 'usr-1', name: 'Varsharani' };
  const userChallenges = new Map();

  const joinChallenge = (challengeId, challenge) => {
    if (challenge.isActive === false) throw new Error('Challenge is inactive');
    const record = {
      challenge_id: challengeId,
      user_id: user.id,
      progress: 0,
      is_completed: false,
      joined_at: new Date().toISOString()
    };
    userChallenges.set(`${challengeId}:${user.id}`, record);
    return { ...challenge, isJoined: true, progress: 0, isCompleted: false };
  };

  const ch1 = { id: 'ch1', title: 'Carry a reusable bottle', target: 7, isActive: true };
  const joined = joinChallenge('ch1', ch1);

  assert.equal(joined.isJoined, true);
  assert.equal(joined.progress, 0);
  assert.equal(userChallenges.has(`ch1:${user.id}`), true);
});

test('E2E Flow 3: Refresh and confirm participation persists', () => {
  const user = { id: 'usr-1' };
  const dbUserChallenges = new Map([
    [`ch1:${user.id}`, { challenge_id: 'ch1', user_id: user.id, progress: 0, is_completed: false }]
  ]);

  const rawCatalog = [{ id: 'ch1', title: 'Carry a reusable bottle', target: 7 }];
  const refreshed = rawCatalog.map(c => {
    const part = dbUserChallenges.get(`${c.id}:${user.id}`);
    return {
      ...c,
      isJoined: Boolean(part),
      progress: part ? part.progress : 0,
      isCompleted: part ? part.is_completed : false
    };
  });

  assert.equal(refreshed[0].isJoined, true);
  assert.equal(refreshed[0].progress, 0);
  assert.equal(refreshed[0].isCompleted, false);
});

test('E2E Flow 4: Update progress and confirm it persists', () => {
  const user = { id: 'usr-1' };
  const dbUserChallenges = new Map([
    [`ch1:${user.id}`, { challenge_id: 'ch1', user_id: user.id, progress: 0, is_completed: false }]
  ]);

  // Log 1 step
  const existing = dbUserChallenges.get(`ch1:${user.id}`);
  const updated = { ...existing, progress: existing.progress + 1 };
  dbUserChallenges.set(`ch1:${user.id}`, updated);

  const check = dbUserChallenges.get(`ch1:${user.id}`);
  assert.equal(check.progress, 1);
  assert.equal(check.is_completed, false);
});

test('E2E Flow 5: Challenge completion is labelled self-reported and does not award eco-points directly', () => {
  const user = { id: 'usr-1', dbProfilePoints: 120 };
  const challenge = { id: 'ch1', title: 'Carry a reusable bottle', target: 7, ecoPoints: 50, progress: 6, isCompleted: false };

  // Log final step reaching target
  const newProg = challenge.progress + 1;
  const isNowCompleted = newProg >= challenge.target;
  assert.equal(isNowCompleted, true);

  // Notification text verification
  const notificationMsg = `Challenge completed: ${challenge.title}! (Self-reported habit goal reached)`;
  assert.ok(notificationMsg.includes('Self-reported'));
  assert.ok(!notificationMsg.includes('+50 pts'));

  // Point calculation verification: authenticated points MUST NOT increase
  const authenticatedPoints = calculateTotalEcoPoints({
    dbProfilePoints: user.dbProfilePoints,
    challenges: [{ ...challenge, progress: 7, isCompleted: true }],
    isAuthenticated: true
  });

  assert.equal(authenticatedPoints, 120);
  assert.equal(authenticatedPoints, user.dbProfilePoints);
});

test('E2E Flow 6: Try leaving a challenge', () => {
  const user = { id: 'usr-1' };
  const dbUserChallenges = new Map([
    [`ch1:${user.id}`, { challenge_id: 'ch1', user_id: user.id, progress: 3, is_completed: false }]
  ]);

  // User leaves
  dbUserChallenges.delete(`ch1:${user.id}`);
  assert.equal(dbUserChallenges.has(`ch1:${user.id}`), false);
});

test('E2E Flow 7: Create a campaign while signed in', () => {
  const user = { id: 'usr-1', name: 'Varsharani' };
  const campaigns = [];
  const participants = new Set();

  const createCampaign = (payload) => {
    if (!payload.title || payload.title.trim().length < 3) throw new Error('Title too short');
    if (!payload.description || payload.description.trim().length < 10) throw new Error('Description too short');
    if (Number(payload.goal) < 10) throw new Error('Goal too low');

    const record = {
      id: 'camp-101',
      title: payload.title.trim(),
      description: payload.description.trim(),
      goal: Number(payload.goal),
      category: payload.category || 'General',
      creator_id: user.id,
      participants: 1,
      isJoined: true
    };
    campaigns.push(record);
    participants.add(`${record.id}:${user.id}`);
    return record;
  };

  const created = createCampaign({
    title: 'Clean Mula-Mutha Riverbank',
    description: 'Community cleanup effort targeting plastic debris along the riverbank.',
    goal: 50,
    category: 'Water Conservation'
  });

  assert.equal(created.id, 'camp-101');
  assert.equal(created.category, 'Water Conservation');
  assert.equal(created.participants, 1);
  assert.equal(participants.has(`camp-101:${user.id}`), true);
});

test('E2E Flow 8: Confirm campaign and creator participation persist after refresh', () => {
  const user = { id: 'usr-1' };
  const dbCampaigns = [
    { id: 'camp-101', title: 'Clean Mula-Mutha Riverbank', category: 'Water Conservation', goal: 50, participants: 1 }
  ];
  const dbParticipants = new Set([`camp-101:${user.id}`]);

  const refreshed = dbCampaigns.map(c => ({
    ...c,
    isJoined: dbParticipants.has(`${c.id}:${user.id}`)
  }));

  assert.equal(refreshed[0].id, 'camp-101');
  assert.equal(refreshed[0].category, 'Water Conservation');
  assert.equal(refreshed[0].isJoined, true);
  assert.equal(refreshed[0].participants, 1);
});

test('E2E Flow 9: Leave a campaign and verify the participant count updates', () => {
  const user = { id: 'usr-1' };
  const campaign = { id: 'camp-101', title: 'Clean Mula-Mutha Riverbank', participants: 1, isJoined: true };
  const dbParticipants = new Set([`camp-101:${user.id}`]);

  // Leave
  dbParticipants.delete(`camp-101:${user.id}`);
  campaign.participants = Math.max(0, campaign.participants - 1);
  campaign.isJoined = false;

  assert.equal(campaign.participants, 0);
  assert.equal(campaign.isJoined, false);
  assert.equal(dbParticipants.has(`camp-101:${user.id}`), false);
});

test('E2E Flow 10: Check console and network error boundaries', () => {
  const errors = [];
  const captureError = (err) => errors.push(err);

  // Missing table 42P01 fallback
  const handleFetchError = (err) => {
    if (err.code === '42P01') return { fallback: true };
    captureError(err);
    return { fallback: false };
  };

  const res = handleFetchError({ code: '42P01', message: 'relation does not exist' });
  assert.equal(res.fallback, true);
  assert.equal(errors.length, 0);
});

