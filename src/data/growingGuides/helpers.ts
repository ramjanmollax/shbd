import type {
  PackageSeedGuide,
  ProductInfoTabData,
  ProductInfoTimelineRow,
} from '../../types/ecommerce';

export interface TwelveStepSpec {
  sowingTimeBn: string;
  sowingTimeEn?: string;
  soilPrepBn: string;
  soilPrepEn?: string;
  seedPrepBn: string;
  seedPrepEn?: string;
  sowingMethodBn: string;
  sowingMethodEn?: string;
  germinationBn: string;
  germinationEn?: string;
  transplantSpacingBn: string;
  transplantSpacingEn?: string;
  sunWaterBn: string;
  sunWaterEn?: string;
  fertilizerBn: string;
  fertilizerEn?: string;
  plantCareBn: string;
  plantCareEn?: string;
  pestDiseaseBn: string;
  pestDiseaseEn?: string;
  harvestBn: string;
  harvestEn?: string;
  rooftopPotBn: string;
  rooftopPotEn?: string;
}

const STEP_META: {
  key: keyof TwelveStepSpec;
  enKey: keyof TwelveStepSpec;
  idSuffix: string;
  titleBn: string;
  titleEn: string;
  flowerTitleBn?: string;
  flowerTitleEn?: string;
}[] = [
  {
    key: 'sowingTimeBn',
    enKey: 'sowingTimeEn',
    idSuffix: 'sowing_time',
    titleBn: 'বীজ বপনের উপযুক্ত সময়',
    titleEn: 'Best Sowing Time',
  },
  {
    key: 'soilPrepBn',
    enKey: 'soilPrepEn',
    idSuffix: 'soil_prep',
    titleBn: 'উপযুক্ত মাটি ও মাটি প্রস্তুতি',
    titleEn: 'Suitable Soil & Preparation',
  },
  {
    key: 'seedPrepBn',
    enKey: 'seedPrepEn',
    idSuffix: 'seed_prep',
    titleBn: 'বীজ প্রস্তুত করার পদ্ধতি',
    titleEn: 'Seed Preparation Method',
  },
  {
    key: 'sowingMethodBn',
    enKey: 'sowingMethodEn',
    idSuffix: 'sowing_method',
    titleBn: 'বীজ বপনের নিয়ম ও গভীরতা',
    titleEn: 'Sowing Rules & Depth',
  },
  {
    key: 'germinationBn',
    enKey: 'germinationEn',
    idSuffix: 'germination',
    titleBn: 'অঙ্কুরোদগমের সম্ভাব্য সময়',
    titleEn: 'Estimated Germination Time',
  },
  {
    key: 'transplantSpacingBn',
    enKey: 'transplantSpacingEn',
    idSuffix: 'spacing',
    titleBn: 'চারা রোপণ ও গাছের দূরত্ব',
    titleEn: 'Transplanting & Plant Spacing',
  },
  {
    key: 'sunWaterBn',
    enKey: 'sunWaterEn',
    idSuffix: 'sun_water',
    titleBn: 'সূর্যের আলো ও পানির প্রয়োজনীয়তা',
    titleEn: 'Sunlight & Water Requirements',
  },
  {
    key: 'fertilizerBn',
    enKey: 'fertilizerEn',
    idSuffix: 'fertilizer',
    titleBn: 'সার প্রয়োগের নিয়ম',
    titleEn: 'Fertilizer Application',
  },
  {
    key: 'plantCareBn',
    enKey: 'plantCareEn',
    idSuffix: 'care',
    titleBn: 'গাছের পরিচর্যা',
    titleEn: 'Plant Care & Maintenance',
  },
  {
    key: 'pestDiseaseBn',
    enKey: 'pestDiseaseEn',
    idSuffix: 'pest_disease',
    titleBn: 'রোগ ও পোকামাকড় প্রতিরোধ',
    titleEn: 'Pest & Disease Prevention',
  },
  {
    key: 'harvestBn',
    enKey: 'harvestEn',
    idSuffix: 'harvest',
    titleBn: 'ফলন সংগ্রহের সম্ভাব্য সময়',
    titleEn: 'Estimated Harvest Time',
    flowerTitleBn: 'ফুল সংগ্রহের সম্ভাব্য সময়',
    flowerTitleEn: 'Estimated Blooming Time',
  },
  {
    key: 'rooftopPotBn',
    enKey: 'rooftopPotEn',
    idSuffix: 'rooftop_pot',
    titleBn: 'টবে ও ছাদবাগানে চাষের পদ্ধতি',
    titleEn: 'Pot & Rooftop Cultivation',
  },
];

export function build12StepRows(
  prefix: string,
  spec: TwelveStepSpec,
  options?: { isFlower?: boolean }
): ProductInfoTimelineRow[] {
  const isFlower = options?.isFlower === true;
  return STEP_META.map((meta, idx) => {
    const descBn = String(spec[meta.key] || '').trim();
    const descEn = String(spec[meta.enKey] || descBn).trim();
    return {
      id: `${prefix}_${idx + 1}_${meta.idSuffix}`,
      titleBn: isFlower && meta.flowerTitleBn ? meta.flowerTitleBn : meta.titleBn,
      titleEn: isFlower && meta.flowerTitleEn ? meta.flowerTitleEn : meta.titleEn,
      descriptionBn: descBn,
      descriptionEn: descEn,
      isVisible: true,
      sortOrder: idx + 1,
    };
  });
}

export function buildGrowingTab(
  prefix: string,
  spec: TwelveStepSpec,
  options?: { isFlower?: boolean; packageSeedGuides?: PackageSeedGuide[] }
): ProductInfoTabData {
  return {
    titleBn: 'চাষ পদ্ধতি',
    titleEn: 'Growing Guide',
    isVisible: true,
    rows: build12StepRows(prefix, spec, { isFlower: options?.isFlower }),
    ...(options?.packageSeedGuides ? { packageSeedGuides: options.packageSeedGuides } : {}),
  };
}

export function buildPackageSeedGuide(
  id: string,
  seedNameBn: string,
  seedNameEn: string,
  sortOrder: number,
  spec: TwelveStepSpec,
  options?: { isFlower?: boolean }
): PackageSeedGuide {
  return {
    id,
    seedNameBn,
    seedNameEn,
    sortOrder,
    isVisible: true,
    rows: build12StepRows(id, spec, options),
  };
}
