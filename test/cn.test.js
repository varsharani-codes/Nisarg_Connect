import test from 'node:test';
import assert from 'node:assert/strict';
import { cn } from '../src/utils/cn.js';

test('cn merges classes and resolves tailwind conflicts', () => {
  const isHidden = false;
  assert.equal(cn('p-2', 'p-4'), 'p-4');
  assert.equal(cn('text-red-500', isHidden && 'text-blue-500', 'font-bold'), 'text-red-500 font-bold');
  assert.equal(cn('bg-white', undefined, null, 'shadow-md'), 'bg-white shadow-md');
});
