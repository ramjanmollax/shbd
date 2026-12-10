import assert from 'node:assert/strict';
import test from 'node:test';
import type { HomepageSectionConfig } from '../types/ecommerce';
import { isHeroBannerEnabled, toggleHeroBannerSection } from './cms';

test('isHeroBannerEnabled reflects hero_slider section visibility', () => {
  const enabledSections: HomepageSectionConfig[] = [
    { id: 'sec_hero', key: 'hero_slider', titleBn: 'হিরো ব্যানার', titleEn: 'Hero Banner', sortOrder: 1, isVisible: true },
    { id: 'sec_cats', key: 'popular_categories', titleBn: 'জনপ্রিয় ক্যাটাগরি', titleEn: 'Popular Categories', sortOrder: 2, isVisible: true },
  ];
  assert.equal(isHeroBannerEnabled(enabledSections), true);

  const disabledSections: HomepageSectionConfig[] = [
    { id: 'sec_hero', key: 'hero_slider', titleBn: 'হিরো ব্যানার', titleEn: 'Hero Banner', sortOrder: 1, isVisible: false },
  ];
  assert.equal(isHeroBannerEnabled(disabledSections), false);
  assert.equal(isHeroBannerEnabled([]), false);
});

test('toggleHeroBannerSection updates existing hero section or inserts default when missing', () => {
  const initial: HomepageSectionConfig[] = [
    { id: 'sec_hero', key: 'hero_slider', titleBn: 'হিরো ব্যানার', titleEn: 'Hero Banner', sortOrder: 1, isVisible: true },
    { id: 'sec_cats', key: 'popular_categories', titleBn: 'জনপ্রিয় ক্যাটাগরি', titleEn: 'Popular Categories', sortOrder: 2, isVisible: true },
  ];

  const turnedOff = toggleHeroBannerSection(initial, false);
  assert.equal(turnedOff.updatedSection.id, 'sec_hero');
  assert.equal(turnedOff.updatedSection.isVisible, false);
  assert.equal(isHeroBannerEnabled(turnedOff.sections), false);
  assert.equal(turnedOff.sections.length, 2);

  const turnedOn = toggleHeroBannerSection(turnedOff.sections, true);
  assert.equal(turnedOn.updatedSection.isVisible, true);
  assert.equal(isHeroBannerEnabled(turnedOn.sections), true);

  const inserted = toggleHeroBannerSection([], true);
  assert.equal(inserted.sections.length, 1);
  assert.equal(inserted.updatedSection.key, 'hero_slider');
  assert.equal(isHeroBannerEnabled(inserted.sections), true);
});
