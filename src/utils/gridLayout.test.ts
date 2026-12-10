import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getBalancedSectionCount,
  getDefaultSectionMax,
  getProductGridColumns,
} from './gridLayout';

test('getProductGridColumns maps Tailwind responsive breakpoints accurately', () => {
  assert.equal(getProductGridColumns(320), 2);
  assert.equal(getProductGridColumns(390), 2);
  assert.equal(getProductGridColumns(640), 2);
  assert.equal(getProductGridColumns(768), 3);
  assert.equal(getProductGridColumns(1024), 4);
  assert.equal(getProductGridColumns(1440), 4);
});

test('getBalancedSectionCount never leaves a trailing orphan single product card', () => {
  // Mobile (2 columns): 5 items -> 4 items (2x2), 3 items -> 2 items (1x2), 1 item -> 0
  assert.equal(getBalancedSectionCount(5, 2), 4);
  assert.equal(getBalancedSectionCount(10, 2), 4);
  assert.equal(getBalancedSectionCount(3, 2), 2);
  assert.equal(getBalancedSectionCount(2, 2), 2);
  assert.equal(getBalancedSectionCount(1, 2), 0);

  // Tablet (3 columns): 5 items -> 3 items (1x3), 8 items -> 6 items (2x3)
  assert.equal(getBalancedSectionCount(5, 3), 3);
  assert.equal(getBalancedSectionCount(8, 3), 6);
  assert.equal(getBalancedSectionCount(4, 3), 3);

  // Desktop lg/xl (4 columns)
  assert.equal(getBalancedSectionCount(9, 4), 4);
  assert.equal(getDefaultSectionMax(2), 4);
  assert.equal(getDefaultSectionMax(3), 6);
  assert.equal(getDefaultSectionMax(4), 4);
});
