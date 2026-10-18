import test from 'node:test';
import assert from 'node:assert/strict';
import { formatTimeAgo } from '../src/utils/formatTime.js';

test('formatTimeAgo handles null or missing dates gracefully', () => {
  assert.equal(formatTimeAgo(null), 'Just now');
  assert.equal(formatTimeAgo(undefined), 'Just now');
  assert.equal(formatTimeAgo(''), 'Just now');
});

test('formatTimeAgo handles invalid dates gracefully', () => {
  assert.equal(formatTimeAgo('invalid-date-string'), 'Recently');
});

test('formatTimeAgo formats recent past dates with suffix', () => {
  const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000).toISOString();
  const result = formatTimeAgo(oneHourAgo);
  assert.match(result, /ago/i);
});
