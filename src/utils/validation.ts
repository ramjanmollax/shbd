const BENGALI_DIGITS: Record<string, string> = {
  '০': '0',
  '১': '1',
  '২': '2',
  '৩': '3',
  '৪': '4',
  '৫': '5',
  '৬': '6',
  '৭': '7',
  '৮': '8',
  '৯': '9',
};

export function normalizeDigits(input: string): string {
  return input.replace(/[০-৯]/g, (d) => BENGALI_DIGITS[d] ?? d);
}

/**
 * Validates and normalizes Bangladesh mobile numbers (013–019, 11 digits).
 */
export function normalizeBangladeshPhone(raw: string): { valid: boolean; normalized: string } {
  const cleaned = normalizeDigits(raw).replace(/[\s\-()]/g, '');
  let local = cleaned;
  if (local.startsWith('+880')) {
    local = '0' + local.slice(4);
  } else if (local.startsWith('880')) {
    local = '0' + local.slice(3);
  }
  const valid = /^01[3-9]\d{8}$/.test(local);
  return { valid, normalized: valid ? local : cleaned };
}

/**
 * Prevents Google Sheets / Excel formula injection by escaping leading formula triggers.
 */
export function sanitizeSheetCell(value: string): string {
  const trimmed = String(value ?? '').trim();
  if (!trimmed) return '';
  if (/^[=+\-@\t\r]/.test(trimmed)) {
    return `'${trimmed}`;
  }
  return trimmed;
}

export function sanitizeTextInput(value: string, maxLength = 500): string {
  return String(value ?? '')
    .replace(/[<>]/g, '')
    .trim()
    .slice(0, maxLength);
}

export function isSafeHttpUrl(url: string): boolean {
  if (!url) return false;
  if (url.startsWith('/')) return true;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function maskPhone(phone: string): string {
  const { normalized } = normalizeBangladeshPhone(phone);
  if (normalized.length < 7) return '***';
  return `${normalized.slice(0, 3)}****${normalized.slice(-3)}`;
}

export function isValidTransactionId(txId: string): boolean {
  const trimmed = txId.trim();
  return /^[A-Za-z0-9]{6,24}$/.test(trimmed);
}
