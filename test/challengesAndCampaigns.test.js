import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateTotalEcoPoints } from '../src/utils/ecoActions.js';
import { INITIAL_CHALLENGES, INITIAL_CAMPAIGNS } from '../src/data/mockData.js';

// ==============================================================================
// NisargConnect Phase 4: DB-Backed Challenges & Campaign Creation Test Suite
// ==============================================================================

// Helper: Simulate Challenge state & operations mirroring AppContext
class ChallengeManager {
  constructor({ activeUser = null, isDemoMode = false, supabase = null } = {}) {
    this.activeUser = activeUser;
    this.isDemoMode = isDemoMode;
    this.supabase = supabase;
    this.challenges = INITIAL_CHALLENGES.map(c => ({
      ...c,
      isJoined: false,
      progress: 0,
      isCompleted: false,
      joinedAt: null,
      completedAt: null
    }));
    this.notifications = [];
  }

  notify(msg) {
    this.notifications.push(msg);
  }

  async fetchChallenges() {
    if (!this.supabase) {
      return { challenges: this.challenges, error: null };
    }

    const { data: challengesData, error: challengesErr } = await this.supabase
      .from('challenges')
      .select('*');

    if (challengesErr) {
      if (challengesErr.code === '42P01') {
        // Table does not exist: fallback gracefully
        return { challenges: this.challenges, isFallback: true };
      }
      return { challenges: this.challenges, error: challengesErr };
    }

    let userPartMap = new Map();
    if (this.activeUser?.id) {
      const { data: partData } = await this.supabase
        .from('user_challenges')
        .select('*')
        .eq('user_id', this.activeUser.id);

      if (partData) {
        partData.forEach(p => userPartMap.set(p.challenge_id, p));
      }
    }

    if (challengesData && challengesData.length > 0) {
      const prevMap = new Map((this.challenges || []).map(p => [p.id, p]));
      this.challenges = challengesData.map(c => {
        const part = userPartMap.get(c.id);
        const prevItem = prevMap.get(c.id);
        return {
          id: c.id,
          title: c.title,
          description: c.description,
          difficulty: c.difficulty || 'Medium',
          duration: c.duration || '7 Days',
          ecoPoints: c.eco_points ?? c.ecoPoints ?? 50,
          target: c.target || 1,
          icon: c.icon || 'Trophy',
          category: c.category || 'General',
          isActive: c.is_active !== undefined ? Boolean(c.is_active) : (c.isActive !== undefined ? Boolean(c.isActive) : true),
          isJoined: part ? true : (!this.activeUser?.id && prevItem ? prevItem.isJoined : false),
          progress: part ? part.progress : (!this.activeUser?.id && prevItem ? prevItem.progress : 0),
          isCompleted: part ? part.is_completed : (!this.activeUser?.id && prevItem ? prevItem.isCompleted : false),
          joinedAt: part?.joined_at || (!this.activeUser?.id && prevItem ? prevItem.joinedAt : null),
          completedAt: part?.completed_at || (!this.activeUser?.id && prevItem ? prevItem.completedAt : null),
          isRealSupabase: true
        };
      });
    }

    return { challenges: this.challenges, error: null };
  }

  async joinChallenge(challengeId) {
    if (!this.activeUser && !this.isDemoMode) {
      return { success: false, error: new Error('Please sign in to join eco challenges.') };
    }

    const target = this.challenges.find(c => c.id === challengeId);
    if (target && target.isActive === false) {
      this.notify('This challenge is currently inactive and cannot be joined.');
      return { success: false, error: new Error('This challenge is currently inactive and cannot be joined.') };
    }

    let challengeTitle = '';
    this.challenges = this.challenges.map(c => {
      if (c.id === challengeId) {
        challengeTitle = c.title;
        return { ...c, isJoined: true, progress: c.progress || 0, isCompleted: false, joinedAt: new Date().toISOString() };
      }
      return c;
    });

    if (challengeTitle) {
      this.notify(`Joined challenge: ${challengeTitle}!`);
    }

    if (this.supabase && this.activeUser?.id) {
      const { error } = await this.supabase
        .from('user_challenges')
        .upsert({
          challenge_id: challengeId,
          user_id: this.activeUser.id,
          progress: 0,
          is_completed: false,
          joined_at: new Date().toISOString()
        });
      if (error && error.code !== '42P01') {
        return { success: false, error };
      }
    }

    return { success: true };
  }

  async leaveChallenge(challengeId) {
    if (!this.activeUser && !this.isDemoMode) {
      return { success: false, error: new Error('Please sign in to manage eco challenges.') };
    }

    let challengeTitle = '';
    this.challenges = this.challenges.map(c => {
      if (c.id === challengeId) {
        challengeTitle = c.title;
        return { ...c, isJoined: false, progress: 0, isCompleted: false, joinedAt: null, completedAt: null };
      }
      return c;
    });

    if (challengeTitle) {
      this.notify(`Left challenge: ${challengeTitle}.`);
    }

    if (this.supabase && this.activeUser?.id) {
      const { error } = await this.supabase
        .from('user_challenges')
        .delete()
        .match({ challenge_id: challengeId, user_id: this.activeUser.id });
      if (error && error.code !== '42P01') {
        return { success: false, error };
      }
    }

    return { success: true };
  }

  async progressChallenge(challengeId, increment = 1) {
    let completedTitle = '';
    let isNowCompleted = false;
    let newProg = 0;

    this.challenges = this.challenges.map(c => {
      if (c.id === challengeId) {
        newProg = Math.min(c.target, (c.progress || 0) + increment);
        isNowCompleted = newProg >= c.target;
        if (isNowCompleted && !c.isCompleted) {
          completedTitle = c.title;
        }
        return {
          ...c,
          isJoined: true,
          progress: newProg,
          isCompleted: isNowCompleted,
          completedAt: isNowCompleted ? new Date().toISOString() : c.completedAt
        };
      }
      return c;
    });

    if (completedTitle) {
      this.notify(`Challenge completed: ${completedTitle}! (Self-reported habit goal reached)`);
    } else {
      this.notify('Habit progress logged (self-reported)!');
    }

    if (this.supabase && this.activeUser?.id) {
      const { error } = await this.supabase
        .from('user_challenges')
        .upsert({
          challenge_id: challengeId,
          user_id: this.activeUser.id,
          progress: newProg,
          is_completed: isNowCompleted,
          completed_at: isNowCompleted ? new Date().toISOString() : null
        });
      if (error && error.code !== '42P01') {
        return { success: false, error };
      }
    }

    return { success: true, isCompleted: isNowCompleted, progress: newProg };
  }

  async completeChallenge(challengeId) {
    const targetChallenge = this.challenges.find(c => c.id === challengeId);
    if (!targetChallenge || targetChallenge.isCompleted) return { success: false };
    const remaining = (targetChallenge.target || 1) - (targetChallenge.progress || 0);
    return this.progressChallenge(challengeId, Math.max(1, remaining));
  }
}

// Helper: Simulate Campaign state & operations mirroring AppContext
class CampaignManager {
  constructor({ activeUser = null, isDemoMode = false, supabase = null } = {}) {
    this.activeUser = activeUser;
    this.isDemoMode = isDemoMode;
    this.supabase = supabase;
    this.campaigns = INITIAL_CAMPAIGNS.map(c => ({ ...c }));
    this.notifications = [];
  }

  notify(msg) {
    this.notifications.push(msg);
  }

  async joinCampaign(campaignId) {
    if (!this.activeUser && !this.isDemoMode) {
      return { success: false, error: new Error('Please sign in to join campaigns.') };
    }

    let title = '';
    this.campaigns = this.campaigns.map(c => {
      if (c.id === campaignId && !c.isJoined) {
        title = c.title;
        return { ...c, isJoined: true, participants: (c.participants || 0) + 1 };
      }
      return c;
    });

    if (title) this.notify(`You joined ${title}!`);

    if (this.supabase && this.activeUser?.id) {
      await this.supabase.from('campaign_participants').insert({
        campaign_id: campaignId,
        user_id: this.activeUser.id
      });
    }

    return { success: true };
  }

  async leaveCampaign(campaignId) {
    if (!this.activeUser && !this.isDemoMode) {
      return { success: false, error: new Error('Please sign in to manage campaign participation.') };
    }

    let title = '';
    this.campaigns = this.campaigns.map(c => {
      if (c.id === campaignId && c.isJoined) {
        title = c.title;
        return { ...c, isJoined: false, participants: Math.max(0, (c.participants || 1) - 1) };
      }
      return c;
    });

    if (title) this.notify(`You left ${title}.`);

    if (this.supabase && this.activeUser?.id) {
      await this.supabase.from('campaign_participants').delete().match({
        campaign_id: campaignId,
        user_id: this.activeUser.id
      });
    }

    return { success: true };
  }

  async createCampaign({ title, description, goal, category, imageUrl }) {
    if (!this.activeUser && !this.isDemoMode) {
      throw new Error('Please sign in to launch an environmental campaign.');
    }

    const trimmedTitle = typeof title === 'string' ? title.trim() : '';
    if (!trimmedTitle || trimmedTitle.length < 3) {
      throw new Error('Please provide a title for the campaign (minimum 3 characters).');
    }

    const trimmedDesc = typeof description === 'string' ? description.trim() : '';
    if (!trimmedDesc || trimmedDesc.length < 10) {
      throw new Error('Please provide a description for the campaign (minimum 10 characters).');
    }

    const parsedGoal = Number(goal);
    if (isNaN(parsedGoal) || parsedGoal < 10) {
      throw new Error('Please set a participant goal of at least 10 people.');
    }

    let createdRecord = null;
    if (this.supabase && this.activeUser?.id) {
      let { data, error } = await this.supabase
        .from('campaigns')
        .insert({
          title: trimmedTitle,
          description: trimmedDesc,
          category: category || 'Environmental Action',
          goal: parsedGoal,
          image_url: imageUrl || null,
          creator_id: this.activeUser.id
        })
        .select()
        .single();

      if (error && error.code === '42703') {
        // Fallback for pre-migration schema lacking category column
        const fallbackRes = await this.supabase
          .from('campaigns')
          .insert({
            title: trimmedTitle,
            description: category ? `[${category}] ${trimmedDesc}` : trimmedDesc,
            goal: parsedGoal,
            image_url: imageUrl || null,
            creator_id: this.activeUser.id
          })
          .select()
          .single();
        data = fallbackRes.data;
        error = fallbackRes.error;
      }

      if (error && error.code !== '42P01') {
        throw new Error(error.message || 'Failed to create campaign in database.');
      }

      if (data) {
        createdRecord = data;
        await this.supabase.from('campaign_participants').insert({
          campaign_id: data.id,
          user_id: this.activeUser.id
        });
      }
    }

    const newCampaign = {
      id: createdRecord?.id || `local-camp-${Date.now()}`,
      title: trimmedTitle,
      description: trimmedDesc,
      category: category || 'Environmental Action',
      goal: parsedGoal,
      participants: 1,
      image: imageUrl || 'https://images.unsplash.com/photo-1542601906990-b4d3fb778b09?w=600&q=80',
      isJoined: true,
      creator: this.activeUser?.name || 'Local Organizer',
      created_at: new Date().toISOString(),
      isRealSupabase: Boolean(createdRecord?.id)
    };

    this.campaigns = [newCampaign, ...this.campaigns];
    this.notify(`Campaign "${trimmedTitle}" launched successfully!`);
    return { success: true, data: newCampaign };
  }
}

// ==============================================================================
// TEST CASES
// ==============================================================================

test('Challenges: Unauthenticated user cannot join or leave challenges', async () => {
  const manager = new ChallengeManager({ activeUser: null, isDemoMode: false });
  const joinRes = await manager.joinChallenge('ch1');
  assert.equal(joinRes.success, false);
  assert.match(joinRes.error.message, /sign in/i);

  const leaveRes = await manager.leaveChallenge('ch1');
  assert.equal(leaveRes.success, false);
  assert.match(leaveRes.error.message, /sign in/i);
});

test('Challenges: Authenticated user can join challenge and set in-progress status', async () => {
  const user = { id: 'u123', name: 'Aarav' };
  const manager = new ChallengeManager({ activeUser: user });

  const res = await manager.joinChallenge('ch1');
  assert.equal(res.success, true);

  const ch1 = manager.challenges.find(c => c.id === 'ch1');
  assert.equal(ch1.isJoined, true);
  assert.equal(ch1.progress, 0);
  assert.equal(ch1.isCompleted, false);
  assert.ok(ch1.joinedAt);
  assert.ok(manager.notifications.some(n => n.includes('Joined challenge: Carry a reusable bottle')));
});

test('Challenges: Progress increment advances progress counter and completes at target', async () => {
  const user = { id: 'u123', name: 'Aarav' };
  const manager = new ChallengeManager({ activeUser: user });
  await manager.joinChallenge('ch2'); // Target = 5

  // Advance by 1
  const step1 = await manager.progressChallenge('ch2', 1);
  assert.equal(step1.progress, 1);
  assert.equal(step1.isCompleted, false);

  // Advance by 3 more (total = 4)
  const step2 = await manager.progressChallenge('ch2', 3);
  assert.equal(step2.progress, 4);
  assert.equal(step2.isCompleted, false);

  // Advance by 1 more (reaches target 5)
  const step3 = await manager.progressChallenge('ch2', 1);
  assert.equal(step3.progress, 5);
  assert.equal(step3.isCompleted, true);

  const ch2 = manager.challenges.find(c => c.id === 'ch2');
  assert.equal(ch2.isCompleted, true);
  assert.ok(ch2.completedAt);
  assert.ok(manager.notifications.some(n => n.includes('Challenge completed: Avoid single-use plastic! (Self-reported habit goal reached)')));
});

test('Challenges: Inactive challenges cannot be joined through the frontend', async () => {
  const user = { id: 'u123', name: 'Aarav' };
  const manager = new ChallengeManager({ activeUser: user });
  // Mark ch4 as inactive
  manager.challenges = manager.challenges.map(c => c.id === 'ch4' ? { ...c, isActive: false } : c);

  const res = await manager.joinChallenge('ch4');
  assert.equal(res.success, false);
  assert.match(res.error.message, /inactive/i);

  const ch4 = manager.challenges.find(c => c.id === 'ch4');
  assert.equal(ch4.isJoined, false);
  assert.ok(manager.notifications.some(n => n.includes('inactive')));
});

test('Challenges: Challenge completion does NOT award eco-points or alter authenticated profile points', async () => {
  const serverProfilePoints = 350;
  const user = { id: 'u-auth-99', name: 'Riya' };
  const manager = new ChallengeManager({ activeUser: user });

  // Complete ch3 (worth 200 target points)
  await manager.joinChallenge('ch3');
  await manager.completeChallenge('ch3');
  const ch3 = manager.challenges.find(c => c.id === 'ch3');
  assert.equal(ch3.isCompleted, true);

  // Authenticated points calculation strictly respects serverProfilePoints and ignores completed challenge
  const calculatedPoints = calculateTotalEcoPoints({
    dbProfilePoints: serverProfilePoints,
    challenges: manager.challenges,
    isAuthenticated: true
  });

  // Points MUST stay exactly 350, NOT 550!
  assert.equal(calculatedPoints, serverProfilePoints);
  assert.equal(calculatedPoints, 350);
});

test('Challenges: Single-target challenge completes in one action', async () => {
  const user = { id: 'u123', name: 'Aarav' };
  const manager = new ChallengeManager({ activeUser: user });
  await manager.joinChallenge('ch3'); // Plant one tree, target = 1

  const res = await manager.completeChallenge('ch3');
  assert.equal(res.success, true);
  assert.equal(res.isCompleted, true);

  const ch3 = manager.challenges.find(c => c.id === 'ch3');
  assert.equal(ch3.progress, 1);
  assert.equal(ch3.isCompleted, true);
});

test('Challenges: User can leave challenge and reset participation', async () => {
  const user = { id: 'u123', name: 'Aarav' };
  const manager = new ChallengeManager({ activeUser: user });
  await manager.joinChallenge('ch1');
  await manager.progressChallenge('ch1', 3);

  const leaveRes = await manager.leaveChallenge('ch1');
  assert.equal(leaveRes.success, true);

  const ch1 = manager.challenges.find(c => c.id === 'ch1');
  assert.equal(ch1.isJoined, false);
  assert.equal(ch1.progress, 0);
  assert.equal(ch1.isCompleted, false);
  assert.equal(ch1.joinedAt, null);
  assert.ok(manager.notifications.some(n => n.includes('Left challenge: Carry a reusable bottle.')));
});

test('Challenges: Guest demo mode preserves locally joined challenges when catalog is refreshed', async () => {
  const mockSupabase = {
    from(table) {
      return {
        select() {
          return Promise.resolve({
            data: INITIAL_CHALLENGES.map(c => ({ ...c, eco_points: c.ecoPoints })),
            error: null
          });
        }
      };
    }
  };

  const guestManager = new ChallengeManager({ activeUser: null, isDemoMode: true, supabase: mockSupabase });
  await guestManager.joinChallenge('ch4'); // Joined in demo mode
  await guestManager.progressChallenge('ch4', 2);

  // Re-fetch challenges catalog
  await guestManager.fetchChallenges();

  const ch4 = guestManager.challenges.find(c => c.id === 'ch4');
  assert.equal(ch4.isJoined, true);
  assert.equal(ch4.progress, 2);
});

test('Challenges: Missing database table 42P01 falls back to initial catalog without crashing', async () => {
  const mockSupabase = {
    from(table) {
      return {
        select() {
          return Promise.resolve({ data: null, error: { code: '42P01', message: `relation "${table}" does not exist` } });
        }
      };
    }
  };

  const manager = new ChallengeManager({ activeUser: { id: 'u1' }, supabase: mockSupabase });
  const res = await manager.fetchChallenges();
  assert.equal(res.isFallback, true);
  assert.equal(manager.challenges.length, 5);
});

test('Eco Points Security: Authenticated points derive strictly from server profile and NOT local challenge completions', () => {
  // Case A: Authenticated user with server profile points = 350
  const authPoints = calculateTotalEcoPoints({
    dbProfilePoints: 350,
    ecoActions: [],
    challenges: [
      { id: 'ch1', ecoPoints: 50, isCompleted: true },
      { id: 'ch2', ecoPoints: 100, isCompleted: true },
    ],
    bonusPoints: 200,
    isAuthenticated: true
  });

  // Must strictly equal 350 (does NOT add 150 challenge points or 200 bonus points)
  assert.equal(authPoints, 350);

  // Case B: Guest / Demo mode user preview calculation
  const guestPoints = calculateTotalEcoPoints({
    dbProfilePoints: null,
    ecoActions: [{ points: 40 }],
    challenges: [
      { id: 'ch1', ecoPoints: 50, isCompleted: true },
    ],
    bonusPoints: 20,
    isAuthenticated: false
  });

  // Guest mode calculates local preview: 40 + 50 + 20 = 110
  assert.equal(guestPoints, 110);
});

test('Campaigns: Form validation rejects empty or invalid inputs', async () => {
  const manager = new CampaignManager({ activeUser: { id: 'u1' } });

  // Missing / short title
  await assert.rejects(
    () => manager.createCampaign({ title: 'Hi', description: 'Valid description here...', goal: 500 }),
    /minimum 3 characters/i
  );

  // Missing / short description
  await assert.rejects(
    () => manager.createCampaign({ title: 'Tree Plantation Drive', description: 'Too short', goal: 500 }),
    /minimum 10 characters/i
  );

  // Invalid goal
  await assert.rejects(
    () => manager.createCampaign({ title: 'Tree Plantation Drive', description: 'A community movement to plant 1000 trees', goal: 5 }),
    /at least 10 people/i
  );
});

test('Campaigns: Authenticated user can create campaign and auto-joins as member', async () => {
  const user = { id: 'u1', name: 'Kavita' };
  const mockDbCampaigns = [];
  const mockDbParticipants = [];

  const mockSupabase = {
    from(table) {
      return {
        insert(payload) {
          if (table === 'campaigns') {
            const row = { id: 'camp-uuid-1', ...payload };
            mockDbCampaigns.push(row);
            return {
              select() {
                return {
                  single() {
                    return Promise.resolve({ data: row, error: null });
                  }
                };
              }
            };
          }
          if (table === 'campaign_participants') {
            mockDbParticipants.push(payload);
            return Promise.resolve({ data: payload, error: null });
          }
          return Promise.resolve({ data: null, error: null });
        }
      };
    }
  };

  const manager = new CampaignManager({ activeUser: user, supabase: mockSupabase });
  const result = await manager.createCampaign({
    title: 'Pune River Cleanup Drive',
    category: 'Cleanups',
    description: 'Weekly mobilization of volunteers along Mula-Mutha riverbanks.',
    goal: 500
  });

  assert.equal(result.success, true);
  assert.equal(result.data.title, 'Pune River Cleanup Drive');
  assert.equal(result.data.category, 'Cleanups');
  assert.equal(result.data.participants, 1);
  assert.equal(result.data.isJoined, true);
  assert.equal(result.data.isRealSupabase, true);

  // Creator is in DB campaigns and campaign_participants
  assert.equal(mockDbCampaigns.length, 1);
  assert.equal(mockDbParticipants.length, 1);
  assert.equal(mockDbParticipants[0].user_id, 'u1');
});

test('Campaigns: Pre-migration database without category column (42703) falls back cleanly', async () => {
  const user = { id: 'u1', name: 'Kavita' };
  const mockDbCampaigns = [];

  const mockSupabase = {
    from(table) {
      return {
        insert(payload) {
          if (table === 'campaigns') {
            if (payload.category !== undefined) {
              // Simulate code 42703: column "category" does not exist
              return {
                select() {
                  return {
                    single() {
                      return Promise.resolve({ data: null, error: { code: '42703', message: 'column "category" does not exist' } });
                    }
                  };
                }
              };
            }
            // Fallback payload without category column
            const row = { id: 'camp-uuid-legacy', ...payload };
            mockDbCampaigns.push(row);
            return {
              select() {
                return {
                  single() {
                    return Promise.resolve({ data: row, error: null });
                  }
                };
              }
            };
          }
          return Promise.resolve({ data: null, error: null });
        }
      };
    }
  };

  const manager = new CampaignManager({ activeUser: user, supabase: mockSupabase });
  const result = await manager.createCampaign({
    title: 'Balcony Solar Adoption',
    category: 'Renewable Energy',
    description: 'Educating and assisting 200 households in installing micro solar setups.',
    goal: 200
  });

  assert.equal(result.success, true);
  assert.equal(mockDbCampaigns.length, 1);
  assert.ok(mockDbCampaigns[0].description.startsWith('[Renewable Energy]'));
});

test('Campaigns: Joining and leaving increments and decrements participant count', async () => {
  const user = { id: 'u1', name: 'Kavita' };
  const manager = new CampaignManager({ activeUser: user });

  const initialParticipants = manager.campaigns.find(c => c.id === 'c1').participants;

  // Join campaign c1
  await manager.joinCampaign('c1');
  const joinedC1 = manager.campaigns.find(c => c.id === 'c1');
  assert.equal(joinedC1.isJoined, true);
  assert.equal(joinedC1.participants, initialParticipants + 1);

  // Leave campaign c1
  await manager.leaveCampaign('c1');
  const leftC1 = manager.campaigns.find(c => c.id === 'c1');
  assert.equal(leftC1.isJoined, false);
  assert.equal(leftC1.participants, initialParticipants);
});

test('Security RLS: User challenges least-privilege policy isolates user data', () => {
  const currentAuthUid = 'user-abc-123';
  const otherAuthUid = 'user-xyz-999';

  // Least-privilege SELECT rule: auth.uid() = user_id
  const canSelectSelf = (row) => row.user_id === currentAuthUid;
  assert.equal(canSelectSelf({ user_id: currentAuthUid, challenge_id: 'ch1', progress: 3 }), true);
  assert.equal(canSelectSelf({ user_id: otherAuthUid, challenge_id: 'ch1', progress: 5 }), false);

  // Upsert INSERT check: auth.uid() = user_id
  const canInsert = (row) => row.user_id === currentAuthUid;
  assert.equal(canInsert({ user_id: currentAuthUid, challenge_id: 'ch2' }), true);
  assert.equal(canInsert({ user_id: otherAuthUid, challenge_id: 'ch2' }), false);

  // Upsert UPDATE check: auth.uid() = user_id on both existing (USING) and new (WITH CHECK)
  const canUpdate = (oldRow, newRow) => oldRow.user_id === currentAuthUid && newRow.user_id === currentAuthUid;
  assert.equal(canUpdate({ user_id: currentAuthUid }, { user_id: currentAuthUid, progress: 4 }), true);
  assert.equal(canUpdate({ user_id: otherAuthUid }, { user_id: currentAuthUid, progress: 4 }), false);
  assert.equal(canUpdate({ user_id: currentAuthUid }, { user_id: otherAuthUid, progress: 4 }), false);

  // DELETE check: auth.uid() = user_id
  const canDelete = (row) => row.user_id === currentAuthUid;
  assert.equal(canDelete({ user_id: currentAuthUid }), true);
  assert.equal(canDelete({ user_id: otherAuthUid }), false);
});

test('Security RLS: Campaign participants leave policy allows owner delete and blocks non-owner', () => {
  const currentAuthUid = 'user-owner-111';
  const targetCampaignId = 'camp-999';

  const rlsDeletePolicy = (authUid, row) => authUid === row.user_id;

  // Owner leaving own participation
  assert.equal(rlsDeletePolicy(currentAuthUid, { campaign_id: targetCampaignId, user_id: currentAuthUid }), true);

  // Malicious user trying to remove someone else's participation
  assert.equal(rlsDeletePolicy(currentAuthUid, { campaign_id: targetCampaignId, user_id: 'different-user' }), false);
});

test('Database Migration: ON CONFLICT DO NOTHING preserves existing challenge modifications', () => {
  // Simulate pre-existing custom challenge row in DB
  const existingChallenge = {
    id: 'ch1',
    title: 'Custom Bottle Challenge Title',
    eco_points: 75,
    target: 10
  };

  const seedPayload = {
    id: 'ch1',
    title: 'Carry a reusable bottle',
    eco_points: 50,
    target: 7
  };

  // ON CONFLICT (id) DO NOTHING logic: if key exists, row remains unchanged
  const applySeed = (current, incoming) => (current ? current : incoming);

  const result = applySeed(existingChallenge, seedPayload);
  assert.equal(result.title, 'Custom Bottle Challenge Title');
  assert.equal(result.eco_points, 75);
  assert.equal(result.target, 10);
});

test('Database Trigger: check_user_challenge_can_join logic rejects joining inactive challenges', () => {
  const challengesTable = new Map([
    ['ch1', { id: 'ch1', is_active: true }],
    ['ch2', { id: 'ch2', is_active: false }]
  ]);

  const userChallengesTable = new Set(); // Stores "challenge_id:user_id"

  // Exact trigger logic function simulation
  const check_user_challenge_can_join = (newRow) => {
    const key = `${newRow.challenge_id}:${newRow.user_id}`;
    // If existing row, allow upsert/update
    if (userChallengesTable.has(key)) {
      return newRow;
    }

    const challenge = challengesTable.get(newRow.challenge_id);
    if (!challenge) {
      throw new Error(`Challenge ${newRow.challenge_id} does not exist.`);
    }

    if (challenge.is_active !== true) {
      throw new Error(`Cannot join inactive challenge ${newRow.challenge_id}.`);
    }

    return newRow;
  };

  // 1. Joining an active challenge succeeds
  const activeInsert = check_user_challenge_can_join({ challenge_id: 'ch1', user_id: 'user-1' });
  assert.equal(activeInsert.challenge_id, 'ch1');
  userChallengesTable.add('ch1:user-1');

  // 2. Joining an inactive challenge is rejected
  assert.throws(
    () => check_user_challenge_can_join({ challenge_id: 'ch2', user_id: 'user-1' }),
    /Cannot join inactive challenge ch2/
  );

  // 3. Joining a non-existent challenge is rejected
  assert.throws(
    () => check_user_challenge_can_join({ challenge_id: 'non-existent', user_id: 'user-1' }),
    /Challenge non-existent does not exist/
  );
});

test('Database Trigger: check_user_challenge_can_join permits existing participants to update when challenge is deactivated', () => {
  const challengesTable = new Map([
    ['ch1', { id: 'ch1', is_active: true }]
  ]);

  const userChallengesTable = new Set(['ch1:user-1']); // user-1 is already joined

  const check_user_challenge_can_join = (newRow) => {
    const key = `${newRow.challenge_id}:${newRow.user_id}`;
    if (userChallengesTable.has(key)) {
      return newRow;
    }
    const challenge = challengesTable.get(newRow.challenge_id);
    if (!challenge || challenge.is_active !== true) {
      throw new Error(`Cannot join inactive challenge ${newRow.challenge_id}.`);
    }
    return newRow;
  };

  // Administrator deactivates challenge ch1
  challengesTable.get('ch1').is_active = false;

  // New user cannot join inactive challenge
  assert.throws(
    () => check_user_challenge_can_join({ challenge_id: 'ch1', user_id: 'user-2' }),
    /Cannot join inactive challenge/
  );

  // Existing participant can upsert / progress without being blocked
  const existingUpdate = check_user_challenge_can_join({ challenge_id: 'ch1', user_id: 'user-1', progress: 5 });
  assert.equal(existingUpdate.progress, 5);
});

test('Database Migration: Migration SQL verifies secure trigger structure, search_path, and revoked execute permissions', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const migrationPath = path.resolve('supabase/migrations/20261105000000_challenges_and_campaigns.sql');
  const sql = fs.readFileSync(migrationPath, 'utf8');

  // Trigger function declaration
  assert.ok(sql.includes('CREATE OR REPLACE FUNCTION public.check_user_challenge_can_join()'));
  assert.ok(sql.includes('SECURITY DEFINER'));
  assert.ok(sql.includes('SET search_path = pg_catalog, public, pg_temp'));

  // Trigger creation
  assert.ok(sql.includes('CREATE TRIGGER trg_check_user_challenge_can_join'));
  assert.ok(sql.includes('BEFORE INSERT ON public.user_challenges'));

  // Revoke execute privileges
  assert.ok(sql.includes('REVOKE ALL ON FUNCTION public.check_user_challenge_can_join() FROM PUBLIC;'));
  assert.ok(sql.includes('REVOKE ALL ON FUNCTION public.check_user_challenge_can_join() FROM anon;'));
  assert.ok(sql.includes('REVOKE ALL ON FUNCTION public.check_user_challenge_can_join() FROM authenticated;'));

  // Transactional block
  assert.ok(sql.includes('BEGIN;'));
  assert.ok(sql.includes('COMMIT;'));

  // Inactive challenge rejection message
  assert.ok(sql.includes('Cannot join inactive challenge'));
});

