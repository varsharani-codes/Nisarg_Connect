import { ACTION_TYPES } from '../data/mockData.js';

/**
 * Explicit canonical mapping for special environmental actions and Pulse missions.
 * Prevents broad keyword matching from overriding approved rewards.
 */
export const SPECIAL_ACTION_TYPES = [
  {
    id: 'pulse-act-m_clean_transit',
    aliases: ['pulse-act-m_clean_transit', 'm_clean_transit'],
    canonicalKey: 'm_clean_transit',
    title: 'Active Commute & Emission Reduction',
    points: 35,
    category: 'Transit',
    isApproved: true
  },
  {
    id: 'm_cleanup_spot',
    aliases: ['m_cleanup_spot'],
    canonicalKey: 'm_cleanup_spot',
    title: 'Community Clean Spot Action',
    points: 40,
    category: 'Waste Management',
    isApproved: true
  },
  {
    id: 'pulse-act-m_tree_protection',
    aliases: ['pulse-act-m_tree_protection', 'm_tree_protection'],
    canonicalKey: 'm_tree_protection',
    title: 'Sapling Stewardship & Tree Protection',
    points: 0,
    category: 'Tree Conservation',
    isApproved: false,
    reason: 'Action "m_tree_protection" does not currently have an approved point-awarding catalog entry.'
  }
];

/**
 * Resolves any incoming action identifier, mission ID, or object into a canonical key.
 * Enforces strict separation between standard planting (a1) and stewardship (m_tree_protection).
 * 
 * @param {string | object} actionOrId 
 * @returns {{ canonicalKey: string, isApproved: boolean, points: number, reason?: string }}
 */
export function resolveCanonicalActionKey(actionOrId) {
  if (!actionOrId) {
    return { canonicalKey: '', isApproved: false, points: 0, reason: 'No eco action provided.' };
  }

  const targetId = typeof actionOrId === 'string'
    ? actionOrId.trim()
    : String(actionOrId.id || actionOrId.actionId || '').trim();

  const targetTitle = typeof actionOrId === 'string'
    ? actionOrId.trim()
    : String(actionOrId.title || '').trim();

  // 1. Check special / mission types first (explicitly catches m_tree_protection)
  const specialMatch = SPECIAL_ACTION_TYPES.find(s =>
    (targetId && (s.id === targetId || s.aliases?.includes(targetId) || s.canonicalKey === targetId)) ||
    (targetTitle && s.title.toLowerCase() === targetTitle.toLowerCase())
  );
  if (specialMatch) {
    return {
      canonicalKey: specialMatch.canonicalKey,
      isApproved: specialMatch.isApproved,
      points: specialMatch.points,
      reason: specialMatch.reason
    };
  }

  // 2. Check standard ACTION_TYPES (a1 through a6)
  const standardMatch = ACTION_TYPES.find(a =>
    (targetId && a.id === targetId) ||
    (targetTitle && a.title.toLowerCase() === targetTitle.toLowerCase())
  );
  if (standardMatch) {
    return {
      canonicalKey: standardMatch.id,
      isApproved: true,
      points: standardMatch.points
    };
  }

  // 3. Keyword resolution for titles with known catalog actions
  const lower = (targetTitle || targetId).toLowerCase();
  if (lower.includes('stewardship') || lower.includes('tree protection')) {
    return {
      canonicalKey: 'm_tree_protection',
      isApproved: false,
      points: 0,
      reason: 'Action "m_tree_protection" does not currently have an approved point-awarding catalog entry.'
    };
  }
  if (lower.includes('tree') || lower.includes('plant')) {
    return { canonicalKey: 'a1', isApproved: true, points: 50 };
  }
  if (lower.includes('public transport') || lower.includes('transit') || lower.includes('commute') || lower.includes('bus')) {
    return { canonicalKey: 'a2', isApproved: true, points: 20 };
  }
  if (lower.includes('plastic')) {
    return { canonicalKey: 'a3', isApproved: true, points: 15 };
  }
  if (lower.includes('stream') || lower.includes('water')) {
    return { canonicalKey: 'a4', isApproved: true, points: 10 };
  }
  if (lower.includes('recycled') || lower.includes('recycle')) {
    return { canonicalKey: 'a5', isApproved: true, points: 25 };
  }
  if (lower.includes('clean')) {
    return { canonicalKey: 'a6', isApproved: true, points: 40 };
  }

  return { canonicalKey: targetId || 'unknown', isApproved: false, points: 0, reason: 'Action key not recognized in approved catalog.' };
}

/**
 * Derives canonical eco points for any action, preventing client manipulation.
 * @param {string | object} actionOrId 
 * @returns {number}
 */
export function getActionCanonicalPoints(actionOrId) {
  const resolution = resolveCanonicalActionKey(actionOrId);
  if (!resolution.isApproved) return 0;
  return resolution.points;
}

/**
 * Computes calendar date strictly in the Asia/Kolkata timezone (YYYY-MM-DD).
 * Aligns 100% with PostgreSQL `timezone('Asia/Kolkata', now())::date`.
 * @param {Date | string | number} [date]
 * @returns {string} Date string in format "YYYY-MM-DD"
 */
export function getAsiaKolkataDateString(date = new Date()) {
  const targetDate = date instanceof Date ? date : new Date(date);
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(targetDate);
}

// In-memory storage fallback for Node.js test environments lacking window.sessionStorage
const memorySessionStore = new Map();

function getSessionStorageAdapter() {
  if (typeof window !== 'undefined' && window.sessionStorage) {
    return {
      getItem: (key) => window.sessionStorage.getItem(key),
      setItem: (key, val) => window.sessionStorage.setItem(key, val),
      removeItem: (key) => window.sessionStorage.removeItem(key),
    };
  }
  return {
    getItem: (key) => memorySessionStore.get(key) || null,
    setItem: (key, val) => memorySessionStore.set(key, String(val)),
    removeItem: (key) => memorySessionStore.delete(key),
  };
}

/**
 * Retrieves the dictionary of all pending submissions for a given user.
 * Isolated per authenticated user ID.
 * @param {string} userId 
 * @returns {Record<string, object>}
 */
export function getPendingSubmissions(userId) {
  if (!userId) return {};
  const adapter = getSessionStorageAdapter();
  try {
    const raw = adapter.getItem(`eco_pending_submissions_${userId}`);
    return raw ? JSON.parse(raw) : {};
  } catch (e) {
    console.warn('[ecoActions] Error reading pending submissions from storage:', e);
    return {};
  }
}

/**
 * Persists the dictionary of pending submissions for a given user.
 * @param {string} userId 
 * @param {Record<string, object>} dict 
 */
function setPendingSubmissions(userId, dict) {
  if (!userId) return;
  const adapter = getSessionStorageAdapter();
  try {
    adapter.setItem(`eco_pending_submissions_${userId}`, JSON.stringify(dict || {}));
  } catch (e) {
    console.warn('[ecoActions] Error writing pending submissions to storage:', e);
  }
}

/**
 * Acquires a stable pending submission record.
 * Differentiates an explicit retry (which reuses clientSubmissionId and its bound key)
 * from an intentional new submission (which generates a fresh nonce and key).
 * 
 * @param {object} params
 * @param {string} params.userId
 * @param {string} params.actionKey
 * @param {string} [params.notes]
 * @param {string} [params.kolkataDate]
 * @param {string} [params.clientSubmissionId]
 * @returns {object} Pending submission record
 */
export function acquirePendingSubmission({ userId, actionKey, notes = '', kolkataDate, clientSubmissionId }) {
  const safeUserId = userId || 'anon';
  const safeDate = kolkataDate || getAsiaKolkataDateString();
  const dict = getPendingSubmissions(safeUserId);

  // 1. If an existing clientSubmissionId is passed, search for its bound record (Retry flow)
  if (clientSubmissionId) {
    const existing = Object.values(dict).find(r => r.clientSubmissionId === clientSubmissionId);
    if (existing) {
      existing.lastAttemptAt = Date.now();
      setPendingSubmissions(safeUserId, dict);
      return existing;
    }
  }

  // 2. Daily Mission rule: strictly 1 claim per user per Asia/Kolkata date
  const isDailyMission = actionKey.startsWith('m_');
  if (isDailyMission) {
    const missionIdempotencyKey = `mission_${safeUserId}_${actionKey}_${safeDate}`;
    if (dict[missionIdempotencyKey]) {
      dict[missionIdempotencyKey].lastAttemptAt = Date.now();
      setPendingSubmissions(safeUserId, dict);
      return dict[missionIdempotencyKey];
    }

    const missionRecord = {
      clientSubmissionId: clientSubmissionId || `sub_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`,
      idempotencyKey: missionIdempotencyKey,
      actionKey,
      notes,
      kolkataDate: safeDate,
      status: 'pending_dispatch',
      createdAt: Date.now(),
      lastAttemptAt: Date.now(),
    };
    dict[missionIdempotencyKey] = missionRecord;
    setPendingSubmissions(safeUserId, dict);
    return missionRecord;
  }

  // 3. Deliberate new standard action submission: generates a fresh nonce
  const nonce = Math.random().toString(36).substring(2, 10);
  const idempotencyKey = `act_${safeUserId}_${actionKey}_${safeDate}_${nonce}`;
  const subId = clientSubmissionId || `sub_${Date.now()}_${nonce}`;

  const newRecord = {
    clientSubmissionId: subId,
    idempotencyKey,
    actionKey,
    notes,
    kolkataDate: safeDate,
    status: 'pending_dispatch',
    createdAt: Date.now(),
    lastAttemptAt: Date.now(),
  };

  dict[idempotencyKey] = newRecord;
  setPendingSubmissions(safeUserId, dict);
  return newRecord;
}

/**
 * Clears an idempotency record upon confirmed success or confirmed business rejection.
 * @param {string} userId 
 * @param {string} idempotencyKey 
 */
export function clearPendingSubmission(userId, idempotencyKey) {
  if (!userId || !idempotencyKey) return;
  const dict = getPendingSubmissions(userId);
  if (dict[idempotencyKey]) {
    delete dict[idempotencyKey];
    setPendingSubmissions(userId, dict);
  }
}

/**
 * Marks an idempotency record as uncertain on network timeout, 5xx, or ambiguous exception.
 * Preserves the key for safe retry.
 * @param {string} userId 
 * @param {string} idempotencyKey 
 * @param {any} [errorDetails] 
 */
export function markPendingSubmissionUncertain(userId, idempotencyKey, errorDetails) {
  if (!userId || !idempotencyKey) return;
  const dict = getPendingSubmissions(userId);
  if (dict[idempotencyKey]) {
    dict[idempotencyKey].status = 'uncertain';
    dict[idempotencyKey].lastAttemptAt = Date.now();
    dict[idempotencyKey].lastError = typeof errorDetails === 'string' ? errorDetails : (errorDetails?.message || 'Uncertain outcome');
    setPendingSubmissions(userId, dict);
  }
}

/**
 * Retrieves all unresolved pending submissions for the user (for reconciliation probe).
 * @param {string} userId 
 * @returns {Array<object>}
 */
export function getUnresolvedSubmissions(userId) {
  const dict = getPendingSubmissions(userId);
  return Object.values(dict).filter(r => r.status === 'uncertain' || r.status === 'pending_dispatch');
}

/**
 * Normalizes a raw database row or local record into the UI application shape.
 * Enforces truthful badge presentation:
 * - Direct table rows with no RPC metadata -> 'Unreviewed History'
 * - Transient legacy direct insert -> 'Self-Reported'
 * - Confirmed server RPC responses -> 'System-Validated'
 * 
 * @param {object} row 
 * @param {'legacy_direct' | 'rpc_validated' | null} [transientOrigin]
 * @returns {object}
 */
export function formatSupabaseEcoAction(row, transientOrigin = null) {
  if (!row) return null;
  const actionTypeRaw = row.action_type || '';
  let cleanTitle = actionTypeRaw;
  let notes = '';

  const noteMatch = actionTypeRaw.match(/^(.+?)\s*\((.+?)\)$/);
  if (noteMatch) {
    cleanTitle = noteMatch[1].trim();
    notes = noteMatch[2].trim();
  }

  const matchedType = ACTION_TYPES.find(t => 
    t.title.toLowerCase() === cleanTitle.toLowerCase() || 
    t.title.toLowerCase() === actionTypeRaw.toLowerCase() ||
    t.id === cleanTitle
  );

  const matchedSpecial = !matchedType && SPECIAL_ACTION_TYPES.find(s =>
    s.title.toLowerCase() === cleanTitle.toLowerCase() || 
    s.title.toLowerCase() === actionTypeRaw.toLowerCase() ||
    s.id === cleanTitle ||
    s.aliases?.includes(cleanTitle)
  );

  const resolution = resolveCanonicalActionKey(matchedType || matchedSpecial || cleanTitle);
  const points = typeof row.points_earned === 'number' && !isNaN(row.points_earned)
    ? row.points_earned
    : resolution.points;

  // Determine truthful verification badge presentation
  let badgeType = 'unreviewed';
  let badgeLabel = 'Unreviewed History';

  if (transientOrigin === 'legacy_direct') {
    badgeType = 'self_reported';
    badgeLabel = 'Self-Reported';
  } else if (transientOrigin === 'rpc_validated' || row.verification_tier === 'system_validated' || row.isSystemValidated) {
    badgeType = 'system_validated';
    badgeLabel = 'System-Validated';
  } else {
    // Default for all database rows loaded without verified RPC origin
    badgeType = 'unreviewed';
    badgeLabel = 'Unreviewed History';
  }

  return {
    id: row.id,
    actionId: matchedType?.id || matchedSpecial?.canonicalKey || cleanTitle || 'custom',
    title: matchedType?.title || matchedSpecial?.title || cleanTitle || 'Environmental Action',
    notes,
    points,
    date: row.created_at || new Date().toISOString(),
    isVerified: Boolean(row.is_verified),
    isRealSupabase: Boolean(row.id && !String(row.id).startsWith('local-')),
    badgeType,
    badgeLabel
  };
}

/**
 * Determines whether an eco-action record is genuinely system-validated.
 * Excludes legacy-unreviewed, unreviewed, self-reported, and local preview actions.
 * Only genuine system-validated actions return true.
 *
 * @param {object} action
 * @returns {boolean}
 */
export function isSystemValidatedAction(action) {
  if (!action || typeof action !== 'object') return false;

  // Explicitly reject unreviewed, legacy, self-reported, or local preview badges
  if (
    action.badgeType === 'unreviewed' ||
    action.badgeType === 'legacy_unreviewed' ||
    action.badgeType === 'self_reported' ||
    action.badgeType === 'local_preview'
  ) {
    return false;
  }

  // Explicitly reject if flagged as unverified
  if (action.isVerified === false || action.is_verified === false) {
    return false;
  }

  // Must have authoritative system-validation proof
  return (
    action.badgeType === 'system_validated' ||
    action.verification_tier === 'system_validated' ||
    action.isSystemValidated === true
  );
}

/**
 * Calculates total points from genuinely system-validated eco-actions.
 * Excludes legacy-unreviewed, self-reported, and local-preview actions.
 *
 * @param {Array<object>} actions
 * @returns {number}
 */
export function calculateValidatedActionsPoints(actions = []) {
  if (!Array.isArray(actions)) return 0;
  return actions
    .filter(isSystemValidatedAction)
    .reduce((acc, a) => acc + (Number(a.points || getActionCanonicalPoints(a)) || 0), 0);
}

/**
 * Authoritatively computes user total eco points.
 *
 * For authenticated users:
 * - Authoritative points derive exclusively from server profile points (dbProfilePoints).
 * - Local challenge points, bonus points, unverified actions, self-reported actions,
 *   and local previews must NEVER inflate authenticated users' authoritative points.
 *
 * For guest / demo mode:
 * - Retains the combined local preview calculation:
 *   actionsTotal + challengesTotal + bonusPoints.
 *
 * @param {object} params
 * @param {number|null} [params.dbProfilePoints] Server profile eco_points (or null/undefined for guests)
 * @param {Array<object>} [params.ecoActions] List of eco actions
 * @param {Array<object>} [params.challenges] List of challenges
 * @param {number} [params.bonusPoints] Local bonus points
 * @param {boolean|null} [params.isAuthenticated] Whether the user is authenticated
 * @returns {number}
 */
export function calculateTotalEcoPoints({
  dbProfilePoints = null,
  ecoActions = [],
  challenges = [],
  bonusPoints = 0,
  isAuthenticated = null
} = {}) {
  // If explicitly authenticated, or if dbProfilePoints is provided (and not explicitly unauthenticated)
  const isAuth = isAuthenticated === true || (isAuthenticated === null && dbProfilePoints !== null && dbProfilePoints !== undefined);

  if (isAuth) {
    // Authenticated users derive exclusively from dbProfilePoints
    return Math.max(0, Number(dbProfilePoints) || 0);
  }

  // Guest / demo mode only: local preview calculation
  const actionsTotal = (ecoActions || []).reduce((acc, a) => {
    return acc + (Number(a.points || getActionCanonicalPoints(a)) || 0);
  }, 0);

  const challengesTotal = (challenges || [])
    .filter(c => c.isCompleted || c.completed)
    .reduce((acc, c) => acc + (Number(c.ecoPoints || c.points) || 0), 0);

  return actionsTotal + challengesTotal + (Number(bonusPoints) || 0);
}

/**
 * Validates action submission parameters.
 */
export function validateEcoActionInput(action, user) {
  if (!user || !user.id) {
    return { valid: false, error: 'Please sign in to record eco actions.' };
  }
  if (!action || (!action.id && !action.title)) {
    return { valid: false, error: 'Please select an eco action to record.' };
  }
  return { valid: true };
}

/**
 * Prevents accidental duplicate submissions within a given timeframe.
 */
export function isDuplicateActionSubmission(lastSub, currentKey, now = Date.now(), windowMs = 3500) {
  if (lastSub && lastSub.key === currentKey && (now - (lastSub.time || 0)) < windowMs) {
    return true;
  }
  return false;
}
