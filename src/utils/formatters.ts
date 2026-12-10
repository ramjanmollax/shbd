import type { Lang } from '../types/ecommerce';

const BN_NUMS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];

export function toBengaliDigits(value: string | number): string {
  return String(value).replace(/\d/g, (d) => BN_NUMS[Number(d)] ?? d);
}

export function formatBDT(amount: number, lang: Lang = 'bn'): string {
  const rounded = Math.round(amount);
  const formatted = rounded.toLocaleString('en-US');
  return lang === 'bn' ? `৳${toBengaliDigits(formatted)}` : `৳${formatted}`;
}

export function formatCount(count: number, lang: Lang = 'bn'): string {
  return lang === 'bn' ? toBengaliDigits(count) : String(count);
}

export function formatDateDhaka(isoString: string, lang: Lang = 'bn'): string {
  try {
    const d = new Date(isoString);
    return new Intl.DateTimeFormat(lang === 'bn' ? 'bn-BD' : 'en-GB', {
      timeZone: 'Asia/Dhaka',
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(d);
  } catch {
    return isoString;
  }
}

export function t(bn: string | undefined, en: string | undefined, lang: Lang): string {
  if (lang === 'bn') return bn || en || '';
  return en || bn || '';
}
