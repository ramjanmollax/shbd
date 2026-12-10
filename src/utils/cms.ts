import type { HomepageSectionConfig } from '../types/ecommerce';

const DEFAULT_HERO_SECTION: HomepageSectionConfig = {
  id: 'sec_hero',
  key: 'hero_slider',
  titleBn: 'হিরো ব্যানার',
  titleEn: 'Hero Banner',
  sortOrder: 1,
  isVisible: true,
};

/**
 * Checks whether the storefront hero banner section is currently enabled.
 */
export function isHeroBannerEnabled(sections: HomepageSectionConfig[]): boolean {
  const hero = sections.find((s) => s.key === 'hero_slider');
  if (!hero) return false;
  return Boolean(hero.isVisible);
}

/**
 * Updates (or inserts) the hero_slider homepage section visibility immutably
 * and returns both the updated list and the single modified section record
 * ready to sync to Google Sheets via `upsertSection`.
 */
export function toggleHeroBannerSection(
  sections: HomepageSectionConfig[],
  enabled: boolean
): {
  sections: HomepageSectionConfig[];
  updatedSection: HomepageSectionConfig;
} {
  const existing = sections.find((s) => s.key === 'hero_slider');
  if (existing) {
    const updatedSection: HomepageSectionConfig = {
      ...existing,
      isVisible: enabled,
    };
    return {
      sections: sections.map((s) => (s.id === existing.id ? updatedSection : s)),
      updatedSection,
    };
  }

  const updatedSection: HomepageSectionConfig = {
    ...DEFAULT_HERO_SECTION,
    isVisible: enabled,
  };
  return {
    sections: [updatedSection, ...sections],
    updatedSection,
  };
}
