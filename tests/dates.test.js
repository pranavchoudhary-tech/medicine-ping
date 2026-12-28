import assert from 'node:assert/strict';
import { test } from 'node:test';
import { inWords, lastDay, monthBefore, readMonth } from '../rules/dates.js';

test('reads the ways a month is printed', () => {
  for (const text of ['03/2027', '03/27', 'MAR 2027', 'MAR.27', '2027-03', '3-2027', 'March 2027', 'Mar-2027']) {
    assert.equal(readMonth(text), '2027-03', text);
  }
});

test('refuses a month above 12, a year alone and other text', () => {
  for (const text of ['13/2027', '00/2027', '2027', 'ABC 2027', '03', '', null, undefined]) {
    assert.equal(readMonth(text), null, String(text));
  }
});

test('a month counts up to its last day', () => {
  assert.equal(lastDay('2027-03'), '2027-03-31');
  assert.equal(lastDay('2028-02'), '2028-02-29');
  assert.equal(lastDay('2027-12'), '2027-12-31');
});

test('goes back over the new year', () => {
  assert.equal(monthBefore('2026-01'), '2025-12');
});

test('writes dates in words', () => {
  assert.equal(inWords('2026-11'), 'November 2026');
  assert.equal(inWords('2027-01-31'), '31 January 2027');
});
