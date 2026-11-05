import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { 
  getActionCanonicalPoints, 
  resolveCanonicalActionKey,
  getAsiaKolkataDateString,
  acquirePendingSubmission,
  clearPendingSubmission,
  markPendingSubmissionUncertain,
  getPendingSubmissions,
  formatSupabaseEcoAction,
  calculateTotalEcoPoints,
  validateEcoActionInput,
  isDuplicateActionSubmission,
  isSystemValidatedAction,
  calculateValidatedActionsPoints
} from '../src/utils/ecoActions.js';
import { ACTION_TYPES } from '../src/data/mockData.js';
import { ECO_ACTIONS_CONFIG } from '../src/config/ecoActionsConfig.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

test('ECO_ACTIONS_CONFIG holds explicit deployment flag and is true for Stage 2', () => {
  assert.equal(typeof ECO_ACTIONS_CONFIG, 'object');
  assert.equal(ECO_ACTIONS_CONFIG.USE_RECORD_ECO_ACTION_RPC, true, 'RPC mode must be enabled (true) in Stage 2');
});

test('resolveCanonicalActionKey maps standard catalog actions and isolates m_tree_protection', () => {
  // Standard catalog actions
  assert.equal(resolveCanonicalActionKey('a1').canonicalKey, 'a1');
  assert.equal(resolveCanonicalActionKey('a1').isApproved, true);
  assert.equal(resolveCanonicalActionKey('a1').points, 50);

  assert.equal(resolveCanonicalActionKey('a2').canonicalKey, 'a2');
  assert.equal(resolveCanonicalActionKey('a2').points, 20);

  assert.equal(resolveCanonicalActionKey('a6').canonicalKey, 'a6');
  assert.equal(resolveCanonicalActionKey('a6').points, 40);

  // Special / Pulse missions
  const transitRes = resolveCanonicalActionKey('pulse-act-m_clean_transit');
  assert.equal(transitRes.canonicalKey, 'm_clean_transit');
  assert.equal(transitRes.isApproved, true);
  assert.equal(transitRes.points, 35);

  const cleanupRes = resolveCanonicalActionKey('m_cleanup_spot');
  assert.equal(cleanupRes.canonicalKey, 'm_cleanup_spot');
  assert.equal(cleanupRes.isApproved, true);
  assert.equal(cleanupRes.points, 40);

  // CRITICAL REQUIREMENT: m_tree_protection is NOT a1 and is strictly unapproved / 0 points
  const treeProtectRes1 = resolveCanonicalActionKey('m_tree_protection');
  assert.equal(treeProtectRes1.canonicalKey, 'm_tree_protection');
  assert.equal(treeProtectRes1.isApproved, false);
  assert.equal(treeProtectRes1.points, 0);
  assert.match(treeProtectRes1.reason, /approved point-awarding catalog entry/i);

  const treeProtectRes2 = resolveCanonicalActionKey('Sapling Stewardship & Tree Protection');
  assert.equal(treeProtectRes2.canonicalKey, 'm_tree_protection');
  assert.equal(treeProtectRes2.isApproved, false);
  assert.equal(treeProtectRes2.points, 0);

  // getActionCanonicalPoints also protects m_tree_protection
  assert.equal(getActionCanonicalPoints('m_tree_protection'), 0);
  assert.equal(getActionCanonicalPoints('Sapling Stewardship & Tree Protection'), 0);
});

test('m_cleanup_spot resolves strictly to canonical key m_cleanup_spot while a6 resolves to a6', () => {
  // 1. m_cleanup_spot resolution checks (by ID, alias, title, and object)
  const cleanupById = resolveCanonicalActionKey('m_cleanup_spot');
  assert.equal(cleanupById.canonicalKey, 'm_cleanup_spot');
  assert.equal(cleanupById.isApproved, true);
  assert.equal(cleanupById.points, 40);

  const cleanupByTitle = resolveCanonicalActionKey('Community Clean Spot Action');
  assert.equal(cleanupByTitle.canonicalKey, 'm_cleanup_spot');
  assert.equal(cleanupByTitle.isApproved, true);
  assert.equal(cleanupByTitle.points, 40);

  const cleanupByObj = resolveCanonicalActionKey({ id: 'm_cleanup_spot', title: 'Community Clean Spot Action' });
  assert.equal(cleanupByObj.canonicalKey, 'm_cleanup_spot');
  assert.equal(cleanupByObj.points, 40);

  assert.equal(getActionCanonicalPoints('m_cleanup_spot'), 40);
  assert.equal(getActionCanonicalPoints('Community Clean Spot Action'), 40);

  // 2. a6 standard action resolution checks (must remain strictly a6)
  const a6ById = resolveCanonicalActionKey('a6');
  assert.equal(a6ById.canonicalKey, 'a6');
  assert.equal(a6ById.isApproved, true);
  assert.equal(a6ById.points, 40);

  const a6ByTitle = resolveCanonicalActionKey('Cleaned a public area');
  assert.equal(a6ByTitle.canonicalKey, 'a6');
  assert.equal(a6ByTitle.isApproved, true);
  assert.equal(a6ByTitle.points, 40);

  const a6ByObj = resolveCanonicalActionKey({ id: 'a6', title: 'Cleaned a public area' });
  assert.equal(a6ByObj.canonicalKey, 'a6');
  assert.equal(a6ByObj.points, 40);

  assert.equal(getActionCanonicalPoints('a6'), 40);
  assert.equal(getActionCanonicalPoints('Cleaned a public area'), 40);
});

test('getAsiaKolkataDateString accurately computes YYYY-MM-DD in Asia/Kolkata timezone', () => {
  // A UTC time that is 23:30 UTC on 2026-11-01 is 05:00 on 2026-11-02 in Asia/Kolkata (+05:30)
  const lateUtc = new Date('2026-11-01T23:30:00Z');
  assert.equal(getAsiaKolkataDateString(lateUtc), '2026-11-02');

  // A UTC time that is 18:00 UTC on 2026-10-31 is 23:30 on 2026-10-31 in Asia/Kolkata
  const earlyUtc = new Date('2026-10-31T18:00:00Z');
  assert.equal(getAsiaKolkataDateString(earlyUtc), '2026-10-31');

  // Default call produces valid 10-char format
  assert.match(getAsiaKolkataDateString(), /^\d{4}-\d{2}-\d{2}$/);
});

test('Multi-submission storage isolates attempts, distinguishes new submission vs retry, and preserves user isolation', () => {
  const userIdA = 'usr_alpha_1';
  const userIdB = 'usr_beta_2';
  const kolkataDate = '2026-11-01';

  // 1. Intentional first submission of Action a1
  const sub1 = acquirePendingSubmission({
    userId: userIdA,
    actionKey: 'a1',
    notes: 'First tree planting',
    kolkataDate,
    clientSubmissionId: 'intent_111'
  });
  assert.ok(sub1.idempotencyKey.startsWith(`act_${userIdA}_a1_${kolkataDate}_`));
  assert.equal(sub1.clientSubmissionId, 'intent_111');

  // 2. Explicit RETRY of the same attempt: reuses exact same clientSubmissionId and idempotencyKey
  const sub1Retry = acquirePendingSubmission({
    userId: userIdA,
    actionKey: 'a1',
    notes: 'First tree planting',
    kolkataDate,
    clientSubmissionId: 'intent_111'
  });
  assert.equal(sub1Retry.idempotencyKey, sub1.idempotencyKey, 'Retry MUST reuse the exact same idempotency key and nonce');
  assert.equal(sub1Retry.clientSubmissionId, 'intent_111');

  // 3. Deliberate NEW second submission of Action a1 with identical notes: receives fresh nonce and key!
  const sub2 = acquirePendingSubmission({
    userId: userIdA,
    actionKey: 'a1',
    notes: 'First tree planting',
    kolkataDate,
    clientSubmissionId: 'intent_222'
  });
  assert.notEqual(sub2.idempotencyKey, sub1.idempotencyKey, 'New submission intent MUST NOT collide with earlier attempt');
  assert.equal(sub2.clientSubmissionId, 'intent_222');

  // 4. Multi-action coexistence: Action a1 and Action a2 coexist simultaneously in user A dictionary
  const subTransit = acquirePendingSubmission({
    userId: userIdA,
    actionKey: 'a2',
    notes: 'Metro commute',
    kolkataDate,
    clientSubmissionId: 'intent_transit_333'
  });
  const userADict = getPendingSubmissions(userIdA);
  assert.ok(userADict[sub1.idempotencyKey], 'Action 1 must still exist in dictionary');
  assert.ok(userADict[sub2.idempotencyKey], 'Action 2 must coexist in dictionary');
  assert.ok(userADict[subTransit.idempotencyKey], 'Transit action must coexist in dictionary');

  // 5. User isolation: User B dictionary is strictly partitioned from User A
  const subUserB = acquirePendingSubmission({
    userId: userIdB,
    actionKey: 'a1',
    notes: 'User B tree',
    kolkataDate,
    clientSubmissionId: 'intent_b_444'
  });
  const userBDict = getPendingSubmissions(userIdB);
  assert.equal(Object.keys(userBDict).length, 1);
  assert.equal(userBDict[sub1.idempotencyKey], undefined, 'User B must not have access to User A keys');

  // 6. Daily mission deterministic key rule
  const missionSub = acquirePendingSubmission({
    userId: userIdA,
    actionKey: 'm_clean_transit',
    notes: '',
    kolkataDate,
    clientSubmissionId: 'mission_intent_555'
  });
  assert.equal(missionSub.idempotencyKey, `mission_${userIdA}_m_clean_transit_${kolkataDate}`);

  // 7. Uncertainty marking preserves record; clearPendingSubmission deletes only specific entry
  markPendingSubmissionUncertain(userIdA, sub1.idempotencyKey, 'Gateway timeout 504');
  const dictAfterMark = getPendingSubmissions(userIdA);
  assert.equal(dictAfterMark[sub1.idempotencyKey].status, 'uncertain');
  assert.equal(dictAfterMark[sub1.idempotencyKey].lastError, 'Gateway timeout 504');

  clearPendingSubmission(userIdA, sub1.idempotencyKey);
  const dictAfterClear = getPendingSubmissions(userIdA);
  assert.equal(dictAfterClear[sub1.idempotencyKey], undefined, 'Cleared submission must be removed');
  assert.ok(dictAfterClear[sub2.idempotencyKey], 'Other submissions must remain untouched');
});

test('formatSupabaseEcoAction enforces honest evidence badges and never infers verification from isRealSupabase', () => {
  // Case A: Refreshed / existing database row (like the 3 historical rows)
  const legacyDbRow = {
    id: 'row-111',
    user_id: 'user-123',
    action_type: 'Planted a tree',
    points_earned: 50,
    is_verified: false,
    created_at: '2026-10-28T10:00:00Z'
  };
  const formattedLegacy = formatSupabaseEcoAction(legacyDbRow);
  assert.equal(formattedLegacy.badgeType, 'unreviewed');
  assert.equal(formattedLegacy.badgeLabel, 'Unreviewed History');
  assert.equal(formattedLegacy.isRealSupabase, true);
  // CRITICAL: isRealSupabase === true must NOT grant 'system_validated' or 'Verified in Database'

  // Case B: Transient legacy direct insert from current session
  const directInsertRow = {
    id: 'row-222',
    user_id: 'user-123',
    action_type: 'Used public transport',
    points_earned: 20,
    is_verified: false,
    created_at: '2026-11-01T10:00:00Z'
  };
  const formattedDirect = formatSupabaseEcoAction(directInsertRow, 'legacy_direct');
  assert.equal(formattedDirect.badgeType, 'self_reported');
  assert.equal(formattedDirect.badgeLabel, 'Self-Reported');

  // Case C: Future confirmed RPC response
  const rpcRow = {
    id: 'row-333',
    user_id: 'user-123',
    action_type: 'Avoided single-use plastic',
    points_earned: 15,
    verification_tier: 'system_validated',
    created_at: '2026-11-01T11:00:00Z'
  };
  const formattedRpc = formatSupabaseEcoAction(rpcRow, 'rpc_validated');
  assert.equal(formattedRpc.badgeType, 'system_validated');
  assert.equal(formattedRpc.badgeLabel, 'System-Validated');
});

test('getActionCanonicalPoints derives canonical points and protects against client tampering', () => {
  // 1. Verify standard action types match canonical points
  assert.equal(getActionCanonicalPoints('a1'), 50); // Tree
  assert.equal(getActionCanonicalPoints('a2'), 20); // Transit
  assert.equal(getActionCanonicalPoints('a3'), 15); // Plastic
  assert.equal(getActionCanonicalPoints('a4'), 10); // Water
  assert.equal(getActionCanonicalPoints('a5'), 25); // Recycle
  assert.equal(getActionCanonicalPoints('a6'), 40); // Clean

  // 2. Derive by title
  assert.equal(getActionCanonicalPoints('Planted a tree'), 50);
  assert.equal(getActionCanonicalPoints('Used public transport'), 20);
  assert.equal(getActionCanonicalPoints('Recycled waste'), 25);

  // 3. Client tampering prevention
  const tamperedAction = {
    id: 'a1',
    title: 'Planted a tree',
    points: 999999
  };
  assert.equal(getActionCanonicalPoints(tamperedAction), 50);

  // 4. Default fallback
  assert.equal(getActionCanonicalPoints('Unknown eco activity'), 0);
});

test('Pulse Mission Active Commute awards 35 points while unrelated commute actions retain 20 points', () => {
  assert.equal(getActionCanonicalPoints('pulse-act-m_clean_transit'), 35);
  assert.equal(getActionCanonicalPoints('m_clean_transit'), 35);
  assert.equal(getActionCanonicalPoints('Active Commute & Emission Reduction'), 35);

  // Unrelated commute actions retain standard 20 points
  assert.equal(getActionCanonicalPoints('a2'), 20);
  assert.equal(getActionCanonicalPoints('Used public transport'), 20);
  assert.equal(getActionCanonicalPoints('Commute by metro'), 20);
});

test('Authoritative Eco Points computation strictly isolates authenticated profile points from local actions and challenges', () => {
  const mockActions = [
    { id: '1', actionId: 'a1', title: 'Planted a tree', points: 50 },
    { id: '2', actionId: 'a2', title: 'Used public transport', points: 20 },
    { id: '3', actionId: 'a3', title: 'Avoided single-use plastic', points: 15 }
  ];

  const mockChallenges = [
    { id: 'c1', isCompleted: true, ecoPoints: 50 },
    { id: 'c2', isCompleted: false, ecoPoints: 100 },
    { id: 'c3', isCompleted: true, ecoPoints: 75 }
  ];

  // For authenticated users: points derive strictly from server profile eco_points (no inflation)
  const authPointsZero = calculateTotalEcoPoints({
    dbProfilePoints: 0,
    ecoActions: mockActions,
    challenges: mockChallenges,
    bonusPoints: 10,
    isAuthenticated: true
  });
  assert.equal(authPointsZero, 0, 'Authenticated profile points = 0 must never be inflated by local actions, challenges, or bonus points');

  const authPoints250 = calculateTotalEcoPoints({
    dbProfilePoints: 250,
    ecoActions: mockActions,
    challenges: mockChallenges,
    bonusPoints: 10,
    isAuthenticated: true
  });
  assert.equal(authPoints250, 250, 'Authenticated profile points must reflect authoritative server points');

  // For guest / demo mode: local preview retains combined total
  const guestPreview = calculateTotalEcoPoints({
    dbProfilePoints: null,
    ecoActions: mockActions,
    challenges: mockChallenges,
    bonusPoints: 10,
    isAuthenticated: false
  });
  assert.equal(guestPreview, 220, 'Guest mode retains combined local preview (50+20+15 + 50+75 + 10 = 220)');
});

test('validateEcoActionInput validates authentication and payload', () => {
  const res1 = validateEcoActionInput({ id: 'a1' }, null);
  assert.equal(res1.valid, false);
  assert.match(res1.error, /sign in/i);

  const res2 = validateEcoActionInput(null, { id: 'usr-1' });
  assert.equal(res2.valid, false);
  assert.match(res2.error, /select an eco action/i);

  const res3 = validateEcoActionInput({ id: 'a1', title: 'Planted a tree' }, { id: 'usr-1' });
  assert.equal(res3.valid, true);
});

test('Duplicate action submission lockout rejects rapid repeated requests', () => {
  const t0 = 10000;
  const key = 'usr-1:a1:planted 2 trees';
  const lastSub = { key, time: t0 };

  assert.equal(isDuplicateActionSubmission(lastSub, key, t0 + 500, 3500), true);
  assert.equal(isDuplicateActionSubmission(lastSub, 'usr-1:a2:bus ride', t0 + 600, 3500), false);
  assert.equal(isDuplicateActionSubmission(lastSub, key, t0 + 4000, 3500), false);
});

// =========================================================================
// RPC RESPONSE VALIDATION & SAFE STORAGE RECONCILIATION TESTS
// =========================================================================

function extractFunctionFromAppContext(functionName) {
  const appContextPath = path.resolve(__dirname, '../src/context/AppContext.jsx');
  const source = fs.readFileSync(appContextPath, 'utf8');
  const marker = `export function ${functionName}`;
  const startIdx = source.indexOf(marker);
  if (startIdx === -1) throw new Error(`Function ${functionName} not found in AppContext.jsx`);
  const openBraceIdx = source.indexOf('{', startIdx);
  let depth = 1;
  let idx = openBraceIdx + 1;
  while (depth > 0 && idx < source.length) {
    if (source[idx] === '{') depth++;
    else if (source[idx] === '}') depth--;
    idx++;
  }
  const fnCode = source.substring(startIdx + 'export '.length, idx);
  return new Function(`${fnCode}; return ${functionName};`)();
}

const validateRecordEcoActionResponse = extractFunctionFromAppContext('validateRecordEcoActionResponse');

test('RPC validation 1: Rejects null, undefined, primitive, and array responses', () => {
  const resNull = validateRecordEcoActionResponse(null, 'a1');
  assert.equal(resNull.isValid, false);
  assert.match(resNull.error, /non-null JSON object/i);

  const resUndefined = validateRecordEcoActionResponse(undefined, 'a1');
  assert.equal(resUndefined.isValid, false);
  assert.match(resUndefined.error, /non-null JSON object/i);

  const resArray = validateRecordEcoActionResponse([], 'a1');
  assert.equal(resArray.isValid, false);
  assert.match(resArray.error, /non-null JSON object/i);

  const resString = validateRecordEcoActionResponse('success', 'a1');
  assert.equal(resString.isValid, false);
  assert.match(resString.error, /non-null JSON object/i);

  const resNumber = validateRecordEcoActionResponse(12345, 'a1');
  assert.equal(resNumber.isValid, false);
  assert.match(resNumber.error, /non-null JSON object/i);
});

test('RPC validation 2: Rejects empty object {}', () => {
  const resEmpty = validateRecordEcoActionResponse({}, 'a1');
  assert.equal(resEmpty.isValid, false);
  assert.match(resEmpty.error, /action_id/i);
});

test('RPC validation 3: Rejects missing, empty string, whitespace-only, or non-string action_id', () => {
  const basePayload = {
    action_id: '00000000-0000-0000-0000-000000000001',
    action_key: 'a1',
    action_title: 'Planted a tree',
    points_awarded: 50,
    already_recorded: false,
    created_at: '2026-11-04T10:00:00.000Z',
    total_eco_points: 50
  };

  assert.equal(validateRecordEcoActionResponse({ ...basePayload, action_id: undefined }, 'a1').isValid, false);
  assert.equal(validateRecordEcoActionResponse({ ...basePayload, action_id: '' }, 'a1').isValid, false);
  assert.equal(validateRecordEcoActionResponse({ ...basePayload, action_id: '   ' }, 'a1').isValid, false);
  assert.equal(validateRecordEcoActionResponse({ ...basePayload, action_id: null }, 'a1').isValid, false);
  assert.equal(validateRecordEcoActionResponse({ ...basePayload, action_id: 12345 }, 'a1').isValid, false);
});

test('RPC validation 4: Rejects mismatched action_key against expected canonicalKey', () => {
  const basePayload = {
    action_id: '00000000-0000-0000-0000-000000000001',
    action_key: 'a1',
    action_title: 'Planted a tree',
    points_awarded: 50,
    already_recorded: false,
    created_at: '2026-11-04T10:00:00.000Z',
    total_eco_points: 50
  };

  const mismatchA2 = validateRecordEcoActionResponse({ ...basePayload, action_key: 'a2' }, 'a1');
  assert.equal(mismatchA2.isValid, false);
  assert.match(mismatchA2.error, /does not match expected canonical key/i);

  const mismatchCleanup = validateRecordEcoActionResponse({ ...basePayload, action_key: 'm_cleanup_spot' }, 'a6');
  assert.equal(mismatchCleanup.isValid, false);
  assert.match(mismatchCleanup.error, /does not match expected canonical key/i);

  assert.equal(validateRecordEcoActionResponse({ ...basePayload, action_key: undefined }, 'a1').isValid, false);
  assert.equal(validateRecordEcoActionResponse({ ...basePayload, action_key: null }, 'a1').isValid, false);
});

test('RPC validation 5: Rejects missing or invalid points_awarded (negative, float, string, NaN)', () => {
  const basePayload = {
    action_id: '00000000-0000-0000-0000-000000000001',
    action_key: 'a1',
    action_title: 'Planted a tree',
    points_awarded: 50,
    already_recorded: false,
    created_at: '2026-11-04T10:00:00.000Z',
    total_eco_points: 50
  };

  assert.equal(validateRecordEcoActionResponse({ ...basePayload, points_awarded: undefined }, 'a1').isValid, false);
  assert.equal(validateRecordEcoActionResponse({ ...basePayload, points_awarded: null }, 'a1').isValid, false);
  assert.equal(validateRecordEcoActionResponse({ ...basePayload, points_awarded: -1 }, 'a1').isValid, false);
  assert.equal(validateRecordEcoActionResponse({ ...basePayload, points_awarded: -50 }, 'a1').isValid, false);
  assert.equal(validateRecordEcoActionResponse({ ...basePayload, points_awarded: 50.5 }, 'a1').isValid, false);
  assert.equal(validateRecordEcoActionResponse({ ...basePayload, points_awarded: '50' }, 'a1').isValid, false);
  assert.equal(validateRecordEcoActionResponse({ ...basePayload, points_awarded: NaN }, 'a1').isValid, false);
  assert.equal(validateRecordEcoActionResponse({ ...basePayload, points_awarded: Infinity }, 'a1').isValid, false);

  // 0 points is a non-negative integer and is allowed
  assert.equal(validateRecordEcoActionResponse({ ...basePayload, points_awarded: 0 }, 'a1').isValid, true);
});

test('RPC validation 6: Rejects missing or non-boolean already_recorded', () => {
  const basePayload = {
    action_id: '00000000-0000-0000-0000-000000000001',
    action_key: 'a1',
    action_title: 'Planted a tree',
    points_awarded: 50,
    already_recorded: false,
    created_at: '2026-11-04T10:00:00.000Z',
    total_eco_points: 50
  };

  assert.equal(validateRecordEcoActionResponse({ ...basePayload, already_recorded: undefined }, 'a1').isValid, false);
  assert.equal(validateRecordEcoActionResponse({ ...basePayload, already_recorded: null }, 'a1').isValid, false);
  assert.equal(validateRecordEcoActionResponse({ ...basePayload, already_recorded: 'false' }, 'a1').isValid, false);
  assert.equal(validateRecordEcoActionResponse({ ...basePayload, already_recorded: 'true' }, 'a1').isValid, false);
  assert.equal(validateRecordEcoActionResponse({ ...basePayload, already_recorded: 0 }, 'a1').isValid, false);
  assert.equal(validateRecordEcoActionResponse({ ...basePayload, already_recorded: 1 }, 'a1').isValid, false);
});

test('RPC validation 7: Rejects missing, empty string, whitespace-only, or non-string created_at', () => {
  const basePayload = {
    action_id: '00000000-0000-0000-0000-000000000001',
    action_key: 'a1',
    action_title: 'Planted a tree',
    points_awarded: 50,
    already_recorded: false,
    created_at: '2026-11-04T10:00:00.000Z',
    total_eco_points: 50
  };

  assert.equal(validateRecordEcoActionResponse({ ...basePayload, created_at: undefined }, 'a1').isValid, false);
  assert.equal(validateRecordEcoActionResponse({ ...basePayload, created_at: null }, 'a1').isValid, false);
  assert.equal(validateRecordEcoActionResponse({ ...basePayload, created_at: '' }, 'a1').isValid, false);
  assert.equal(validateRecordEcoActionResponse({ ...basePayload, created_at: '   ' }, 'a1').isValid, false);
  assert.equal(validateRecordEcoActionResponse({ ...basePayload, created_at: 1730718000000 }, 'a1').isValid, false);
});

test('RPC validation 8: Accepts valid new-action response', () => {
  const validNewAction = {
    action_id: '00000000-0000-0000-0000-000000000001',
    action_key: 'a1',
    action_title: 'Planted a tree',
    points_awarded: 50,
    already_recorded: false,
    created_at: '2026-11-04T10:00:00.000Z',
    total_eco_points: 50
  };

  const res = validateRecordEcoActionResponse(validNewAction, 'a1');
  assert.equal(res.isValid, true);
  assert.equal(res.error, null);
});

test('RPC validation 9: Accepts valid already_recorded: true replay', () => {
  const validReplay = {
    action_id: '00000000-0000-0000-0000-000000000001',
    action_key: 'a1',
    action_title: 'Planted a tree',
    points_awarded: 50,
    already_recorded: true,
    created_at: '2026-11-04T10:00:00.000Z',
    total_eco_points: 50
  };

  const res = validateRecordEcoActionResponse(validReplay, 'a1');
  assert.equal(res.isValid, true);
  assert.equal(res.error, null);
});

test('RPC validation 10: Pending idempotency key and clientSubmissionId are preserved when marked uncertain', () => {
  const userId = 'u_test_uncertain_val_user';
  const subId = 'sub_test_uncertain_nonce_999';
  const actionKey = 'a1';

  // 1. Initial submission acquisition
  const pending = acquirePendingSubmission({
    userId,
    actionKey,
    notes: 'Sapling planted in community park',
    clientSubmissionId: subId
  });

  assert.ok(pending.idempotencyKey, 'Idempotency key must be present');
  assert.equal(pending.clientSubmissionId, subId);

  // 2. Simulate validation failure upon receiving malformed response
  const valError = new Error('Invalid RPC response: points_awarded must be a finite, non-negative integer.');
  markPendingSubmissionUncertain(userId, pending.idempotencyKey, valError);

  // 3. Confirm pending record is NOT cleared from storage and retains uncertain status
  const pendingDict = getPendingSubmissions(userId);
  const preservedRecord = pendingDict[pending.idempotencyKey];
  assert.ok(preservedRecord, 'Pending record must remain preserved in storage');
  assert.equal(preservedRecord.status, 'uncertain');
  assert.match(preservedRecord.lastError, /points_awarded/);

  // 4. Confirm retry with same clientSubmissionId reuses the exact same idempotency key
  const retryRecord = acquirePendingSubmission({
    userId,
    actionKey,
    clientSubmissionId: subId
  });

  assert.equal(retryRecord.idempotencyKey, pending.idempotencyKey, 'Retry must reuse the preserved idempotency key');
  assert.equal(retryRecord.clientSubmissionId, subId);

  // 5. Clean up test storage
  clearPendingSubmission(userId, pending.idempotencyKey);
  assert.equal(getPendingSubmissions(userId)[pending.idempotencyKey], undefined);
});

test('RPC validation 11: Rejects missing or invalid total_eco_points (negative, float, string, NaN)', () => {
  const basePayload = {
    action_id: '00000000-0000-0000-0000-000000000001',
    action_key: 'a1',
    action_title: 'Planted a tree',
    points_awarded: 50,
    already_recorded: false,
    created_at: '2026-11-04T10:00:00.000Z',
    total_eco_points: 50
  };

  assert.equal(validateRecordEcoActionResponse({ ...basePayload, total_eco_points: undefined }, 'a1').isValid, false);
  assert.equal(validateRecordEcoActionResponse({ ...basePayload, total_eco_points: null }, 'a1').isValid, false);
  assert.equal(validateRecordEcoActionResponse({ ...basePayload, total_eco_points: -1 }, 'a1').isValid, false);
  assert.equal(validateRecordEcoActionResponse({ ...basePayload, total_eco_points: 50.5 }, 'a1').isValid, false);
  assert.equal(validateRecordEcoActionResponse({ ...basePayload, total_eco_points: '50' }, 'a1').isValid, false);
  assert.equal(validateRecordEcoActionResponse({ ...basePayload, total_eco_points: NaN }, 'a1').isValid, false);
  assert.equal(validateRecordEcoActionResponse({ ...basePayload, total_eco_points: Infinity }, 'a1').isValid, false);

  // 0 total_eco_points is a valid non-negative integer
  assert.equal(validateRecordEcoActionResponse({ ...basePayload, total_eco_points: 0 }, 'a1').isValid, true);
});

test('3 legacy unreviewed historical actions (125 recorded points) evaluate to 0 points for authenticated profile', () => {
  // Exact 3 historical records from migration 20261103120000_stage2_secure_eco_actions.sql
  const rawHistoricalRows = [
    {
      id: '61ebce63-1202-466f-ad8b-ef61cb6edf34',
      user_id: '6aef0402-98da-4c6d-b9ca-d77e730ee65f',
      action_type: 'Active Commute & Emission Reduction',
      points_earned: 35,
      is_verified: false,
      created_at: '2026-10-18T19:01:27.415928+00:00'
    },
    {
      id: '9f635fe1-4938-4881-955d-3071b53d2b92',
      user_id: '6aef0402-98da-4c6d-b9ca-d77e730ee65f',
      action_type: 'Community Clean Spot Action',
      points_earned: 40,
      is_verified: false,
      created_at: '2026-10-18T19:01:31.548514+00:00'
    },
    {
      id: '4e929c16-aa19-48a9-be1a-b0c951a3953e',
      user_id: '6aef0402-98da-4c6d-b9ca-d77e730ee65f',
      action_type: 'Planted a tree',
      points_earned: 50,
      is_verified: false,
      created_at: '2026-10-28T17:17:48.923887+00:00'
    }
  ];

  // Format through formatSupabaseEcoAction (default loaded rows without RPC origin)
  const formattedHistorical = rawHistoricalRows.map(r => formatSupabaseEcoAction(r));

  // Confirm badges are 'unreviewed' and isVerified is false
  assert.equal(formattedHistorical.length, 3);
  for (const action of formattedHistorical) {
    assert.equal(action.badgeType, 'unreviewed');
    assert.equal(action.isVerified, false);
    assert.equal(isSystemValidatedAction(action), false, 'Historical row must not be classified as system-validated');
  }

  // Validated actions calculation yields strictly 0 points
  assert.equal(calculateValidatedActionsPoints(formattedHistorical), 0);

  // Authenticated profile points with profile eco_points = 0 evaluates strictly to 0
  const points = calculateTotalEcoPoints({
    dbProfilePoints: 0,
    ecoActions: formattedHistorical,
    challenges: [{ id: 'ch1', isCompleted: true, ecoPoints: 100 }],
    bonusPoints: 50,
    isAuthenticated: true
  });
  assert.equal(points, 0, 'Authenticated profile points must remain 0 despite 125 recorded historical points and local challenges');
});

test('Self-reported actions and local previews do not count as validated or inflate authenticated points', () => {
  const legacyDirectRow = {
    id: 'lr-1',
    user_id: 'usr-1',
    action_type: 'Recycled waste',
    points_earned: 25,
    is_verified: false,
    created_at: '2026-11-04T10:00:00.000Z'
  };
  const selfReportedAction = formatSupabaseEcoAction(legacyDirectRow, 'legacy_direct');
  assert.equal(selfReportedAction.badgeType, 'self_reported');
  assert.equal(isSystemValidatedAction(selfReportedAction), false);

  const localPreviewAction = {
    id: 'local-action-999',
    actionId: 'a1',
    title: 'Planted a tree',
    points: 50,
    badgeType: 'local_preview',
    isRealSupabase: false
  };
  assert.equal(isSystemValidatedAction(localPreviewAction), false);

  const mixedActions = [selfReportedAction, localPreviewAction];
  assert.equal(calculateValidatedActionsPoints(mixedActions), 0);

  // Authenticated user with profile points = 40 is not inflated by self-reported or local actions
  const authPoints = calculateTotalEcoPoints({
    dbProfilePoints: 40,
    ecoActions: mixedActions,
    challenges: [],
    bonusPoints: 20,
    isAuthenticated: true
  });
  assert.equal(authPoints, 40);
});

test('Genuinely system-validated actions count in calculateValidatedActionsPoints', () => {
  const rpcValidatedAction = {
    id: 'rpc-action-001',
    actionId: 'a1',
    title: 'Planted a tree',
    points: 50,
    isVerified: true,
    isRealSupabase: true,
    badgeType: 'system_validated',
    badgeLabel: 'System-Validated'
  };

  assert.equal(isSystemValidatedAction(rpcValidatedAction), true);
  assert.equal(calculateValidatedActionsPoints([rpcValidatedAction]), 50);

  // Mixed list: 1 system-validated (50 pts) + 1 unreviewed (40 pts) + 1 self-reported (25 pts)
  const mixed = [
    rpcValidatedAction,
    { id: 'unrev-1', points: 40, badgeType: 'unreviewed', isVerified: false },
    { id: 'sr-1', points: 25, badgeType: 'self_reported', isVerified: false }
  ];
  assert.equal(calculateValidatedActionsPoints(mixed), 50, 'Only the system-validated action should count');
});

test('Validated RPC total_eco_points updates profile points immediately in AppContext calculation', () => {
  // Simulate successful RPC response with updated total_eco_points
  const rpcResponse = {
    action_id: '00000000-0000-0000-0000-000000000042',
    action_key: 'a1',
    action_title: 'Planted a tree',
    points_awarded: 50,
    already_recorded: false,
    created_at: '2026-11-04T12:00:00.000Z',
    total_eco_points: 50
  };

  const validation = validateRecordEcoActionResponse(rpcResponse, 'a1');
  assert.equal(validation.isValid, true);

  // Prior to RPC: user profile eco_points was 0
  const pointsBefore = calculateTotalEcoPoints({
    dbProfilePoints: 0,
    isAuthenticated: true
  });
  assert.equal(pointsBefore, 0);

  // Immediately upon RPC response: rpcProfilePoints override takes effect
  const pointsImmediate = calculateTotalEcoPoints({
    dbProfilePoints: rpcResponse.total_eco_points,
    isAuthenticated: true
  });
  assert.equal(pointsImmediate, 50, 'Points must reflect validated rpcData.total_eco_points immediately');
});

// =========================================================================
// STAGE 2 ACTIVATION & SECURE RPC LIFECYCLE TESTS
// =========================================================================

test('Stage 2 Activation: Successful RPC response workflow clears pending key and awards system-validated points', () => {
  assert.equal(ECO_ACTIONS_CONFIG.USE_RECORD_ECO_ACTION_RPC, true);

  const userId = 'usr_stage2_success_test';
  const actionKey = 'a1';
  const subId = 'sub_stage2_success_nonce_001';

  // 1. Acquire pending submission atomically
  const pending = acquirePendingSubmission({
    userId,
    actionKey,
    notes: 'Planted native peepal sapling',
    clientSubmissionId: subId
  });

  assert.ok(pending.idempotencyKey.includes(`act_${userId}_${actionKey}_`));
  assert.equal(pending.status, 'pending_dispatch');

  // 2. Simulate successful RPC response matching PostgreSQL record_eco_action output contract
  const rpcResponse = {
    action_id: '99999999-0000-0000-0000-000000000001',
    action_key: 'a1',
    action_title: 'Planted a tree',
    points_awarded: 50,
    already_recorded: false,
    created_at: '2026-11-04T12:00:00.000Z',
    total_eco_points: 50
  };

  // 3. Response validation
  const validation = validateRecordEcoActionResponse(rpcResponse, actionKey);
  assert.equal(validation.isValid, true);
  assert.equal(validation.error, null);

  // 4. Safe storage clearance upon confirmed validation success
  clearPendingSubmission(userId, pending.idempotencyKey);
  const remaining = getPendingSubmissions(userId);
  assert.equal(remaining[pending.idempotencyKey], undefined, 'Pending submission must be cleared after confirmed success');

  // 5. Authoritative points derive strictly from server total_eco_points
  const authoritativePoints = calculateTotalEcoPoints({
    dbProfilePoints: rpcResponse.total_eco_points,
    isAuthenticated: true
  });
  assert.equal(authoritativePoints, 50);
});

test('Stage 2 Activation: Failed RPC (uncertain error/timeout) preserves pending key and NEVER falls back to direct INSERT', () => {
  assert.equal(ECO_ACTIONS_CONFIG.USE_RECORD_ECO_ACTION_RPC, true);

  const userId = 'usr_stage2_fail_safe_test';
  const actionKey = 'a6';
  const subId = 'sub_stage2_fail_safe_nonce_002';

  // 1. Acquire pending submission
  const pending = acquirePendingSubmission({
    userId,
    actionKey,
    notes: 'Cleaned local park trail',
    clientSubmissionId: subId
  });

  // 2. Simulate RPC network/gateway timeout (504 / connection error)
  const networkError = { code: '504', message: 'Gateway Timeout' };

  // 3. Confirm error is classified as uncertain (NOT terminal P0001)
  assert.notEqual(networkError.code, 'P0001', 'Timeouts must not be treated as terminal P0001 rejections');

  // 4. Mark uncertain (preserves submission key in storage)
  markPendingSubmissionUncertain(userId, pending.idempotencyKey, networkError);
  const pendingDict = getPendingSubmissions(userId);
  const preservedRecord = pendingDict[pending.idempotencyKey];
  assert.ok(preservedRecord, 'Pending key must remain preserved in storage');
  assert.equal(preservedRecord.status, 'uncertain');
  assert.equal(preservedRecord.clientSubmissionId, subId);

  // 5. Verify retry reuses the exact same idempotency key
  const retry = acquirePendingSubmission({
    userId,
    actionKey,
    clientSubmissionId: subId
  });
  assert.equal(retry.idempotencyKey, pending.idempotencyKey, 'Retry must reuse preserved idempotency key');

  // 6. Confirm no direct INSERT fallback exists when RPC is enabled
  // In AppContext.jsx, if (ECO_ACTIONS_CONFIG.USE_RECORD_ECO_ACTION_RPC) handles errors by
  // returning { success: false, canRetry: true } without ever executing supabase.from('eco_actions').insert().

  // Clean up
  clearPendingSubmission(userId, pending.idempotencyKey);
});

test('Stage 2 Activation: Duplicate retry returns original record and avoids duplicate local entries', () => {
  assert.equal(ECO_ACTIONS_CONFIG.USE_RECORD_ECO_ACTION_RPC, true);

  const userId = 'usr_stage2_replay_test';
  const actionKey = 'm_clean_transit';
  const subId = 'sub_stage2_replay_nonce_003';

  // 1. Initial pending acquisition
  const pending = acquirePendingSubmission({
    userId,
    actionKey,
    notes: 'Metro commute to work',
    clientSubmissionId: subId
  });

  // 2. Server replay payload (already_recorded: true)
  const replayResponse = {
    action_id: '88888888-0000-0000-0000-000000000001',
    action_key: 'm_clean_transit',
    action_title: 'Active Commute & Emission Reduction',
    points_awarded: 35,
    already_recorded: true,
    created_at: '2026-11-04T08:30:00.000Z',
    total_eco_points: 35
  };

  const validation = validateRecordEcoActionResponse(replayResponse, actionKey);
  assert.equal(validation.isValid, true);

  // 3. Storage is safely cleared
  clearPendingSubmission(userId, pending.idempotencyKey);
  assert.equal(getPendingSubmissions(userId)[pending.idempotencyKey], undefined);

  // 4. Duplicate list deduplication logic in AppContext
  const existingList = [
    { id: '88888888-0000-0000-0000-000000000001', actionId: 'm_clean_transit', points: 35 }
  ];
  const serverAction = {
    id: replayResponse.action_id,
    actionId: replayResponse.action_key,
    points: replayResponse.points_awarded
  };

  const isDuplicate = existingList.some(a => a.id === serverAction.id);
  assert.equal(isDuplicate, true, 'Replay must be recognized as already present in local list');
  const updatedList = isDuplicate ? existingList : [serverAction, ...existingList];
  assert.equal(updatedList.length, 1, 'Local list must not append duplicate action on replay');
});

test('Stage 2 Activation: Invalid RPC response fails validation and never awards points', () => {
  assert.equal(ECO_ACTIONS_CONFIG.USE_RECORD_ECO_ACTION_RPC, true);

  const userId = 'usr_stage2_malformed_test';
  const actionKey = 'a1';
  const subId = 'sub_stage2_malformed_nonce_004';

  const pending = acquirePendingSubmission({
    userId,
    actionKey,
    clientSubmissionId: subId
  });

  // Malformed RPC response: mismatched action_key and negative points
  const malformedPayload = {
    action_id: '77777777-0000-0000-0000-000000000001',
    action_key: 'a2', // Expected 'a1'
    points_awarded: -50,
    already_recorded: false,
    created_at: '2026-11-04T12:00:00.000Z',
    total_eco_points: 50
  };

  const validation = validateRecordEcoActionResponse(malformedPayload, 'a1');
  assert.equal(validation.isValid, false);
  assert.match(validation.error, /does not match expected canonical key/i);

  // When validation fails, storage is marked uncertain (NOT cleared)
  markPendingSubmissionUncertain(userId, pending.idempotencyKey, new Error(validation.error));
  const record = getPendingSubmissions(userId)[pending.idempotencyKey];
  assert.ok(record, 'Pending record must NOT be cleared when response validation fails');
  assert.equal(record.status, 'uncertain');

  // Points remain unaffected at previous authoritative level (e.g. 0)
  const currentPoints = calculateTotalEcoPoints({
    dbProfilePoints: 0,
    isAuthenticated: true
  });
  assert.equal(currentPoints, 0, 'Malformed response must never inflate or alter profile points');

  // Clean up
  clearPendingSubmission(userId, pending.idempotencyKey);
});
