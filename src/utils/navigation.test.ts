import assert from 'node:assert/strict';
import test from 'node:test';
import {
  isAdminRouteAllowed,
  isNavPathActive,
  normalizeRoutePath,
  resolveCategoryIconKey,
} from './navigation';

test('normalizeRoutePath and isNavPathActive handle query strings and trailing slashes', () => {
  assert.equal(normalizeRoutePath('/category/vegetable-seeds?sort=price'), '/category/vegetable-seeds');
  assert.equal(normalizeRoutePath('/catalog/'), '/catalog');
  assert.equal(isNavPathActive('/category/vegetable-seeds?q=tomato', '/category/vegetable-seeds'), true);
  assert.equal(isNavPathActive('/catalog', '/category/vegetable-seeds'), false);
  assert.equal(isNavPathActive('/', '/catalog'), false);
});

test('resolveCategoryIconKey maps default and dynamic categories accurately', () => {
  assert.equal(resolveCategoryIconKey('vegetable-seeds', 'Vegetable Seeds'), 'vegetable');
  assert.equal(resolveCategoryIconKey('fruit-seeds', 'Fruit Seeds'), 'fruit');
  assert.equal(resolveCategoryIconKey('flower-seeds', 'Flower Seeds'), 'flower');
  assert.equal(resolveCategoryIconKey('seed-combo-packages', 'Seed Combo Packages'), 'combo');
  assert.equal(resolveCategoryIconKey('seasonal-seeds', 'Seasonal Seeds'), 'seasonal');
  assert.equal(resolveCategoryIconKey('gardening-accessories', 'Gardening Accessories'), 'tools');
  assert.equal(resolveCategoryIconKey('organic-fertilizer', 'Organic Fertilizer'), 'default');
});

test('isAdminRouteAllowed blocks /admin on dedicated public storefront build', () => {
  assert.equal(isAdminRouteAllowed('store', '/admin'), false);
  assert.equal(isAdminRouteAllowed('store', '/admin/orders'), false);
  assert.equal(isAdminRouteAllowed('admin', '/'), true);
  assert.equal(isAdminRouteAllowed('combined', '/admin'), true);
  assert.equal(isAdminRouteAllowed('combined', '/catalog'), false);
});
