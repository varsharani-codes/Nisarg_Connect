import test from 'node:test';
import assert from 'node:assert/strict';
import { 
  isRateLimitError, 
  getAuthErrorMessage, 
  getProfileErrorMessage, 
  getCommentErrorMessage,
  getIssueErrorMessage 
} from '../src/utils/authErrors.js';

test('isRateLimitError identifies rate limit statuses and messages', () => {
  assert.equal(isRateLimitError({ status: 429 }), true);
  assert.equal(isRateLimitError({ code: 'over_email_send_rate_limit' }), true);
  assert.equal(isRateLimitError({ message: 'Too many requests, try again later' }), true);
  assert.equal(isRateLimitError({ message: 'Invalid password' }), false);
  assert.equal(isRateLimitError(null), false);
  assert.equal(isRateLimitError(undefined), false);
});

test('getAuthErrorMessage provides helpful error strings', () => {
  assert.match(
    getAuthErrorMessage({ message: 'User already registered' }),
    /already exists/i
  );
  assert.match(
    getAuthErrorMessage({ message: 'Invalid login credentials' }),
    /invalid email or password/i
  );
  assert.match(
    getAuthErrorMessage({ message: 'Email not confirmed' }),
    /verification link/i
  );
  assert.match(
    getAuthErrorMessage({ status: 429 }),
    /rate limit/i
  );
  assert.equal(getAuthErrorMessage(null), '');
});

test('getProfileErrorMessage handles unique username collision', () => {
  const err = { code: '23505', message: 'duplicate key value violates unique constraint profiles_username_key' };
  assert.match(getProfileErrorMessage(err), /username is already taken/i);
});

test('getCommentErrorMessage handles column mismatch code 42703', () => {
  const err = { code: '42703', message: 'column comments.user_id does not exist' };
  assert.match(getCommentErrorMessage(err), /column mismatch/i);
});

test('getIssueErrorMessage handles missing table code 42P01 and permissions', () => {
  const errMissingTable = { code: '42P01', message: 'relation "issues" does not exist' };
  assert.match(getIssueErrorMessage(errMissingTable), /issues.*not found/i);

  const errPermission = { message: 'new row violates row-level security policy for table "issues"' };
  assert.match(getIssueErrorMessage(errPermission), /permission denied.*signed in/i);
});
