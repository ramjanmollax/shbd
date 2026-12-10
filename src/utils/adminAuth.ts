export interface StoredPreviewAdminCredential {
  email: string;
  name: string;
  role: 'owner';
  salt: string;
  hash: string;
  createdAt: string;
}

const PREVIEW_ADMIN_CRED_KEY = 'shbd_preview_admin_cred_v1';

export function isValidAdminEmail(email: string): boolean {
  const clean = email.trim().toLowerCase();
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean);
}

export function isAdminPassphraseStrong(passphrase: string): boolean {
  return passphrase.length >= 8;
}

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

function constantTimeEqualHex(a: string, b: string): boolean {
  if (a.length !== b.length || a.length === 0) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

export async function hashLocalAdminPassphrase(
  passphrase: string,
  saltHex?: string
): Promise<{ salt: string; hash: string }> {
  const salt =
    saltHex ||
    bytesToHex(globalThis.crypto.getRandomValues(new Uint8Array(16)));
  const encoded = new TextEncoder().encode(`${salt}:${passphrase}`);
  const digest = await globalThis.crypto.subtle.digest('SHA-256', encoded);
  return {
    salt,
    hash: bytesToHex(new Uint8Array(digest)),
  };
}

export async function createPreviewAdminCredential(
  email: string,
  passphrase: string,
  name = 'Store Owner'
): Promise<StoredPreviewAdminCredential> {
  const normalized = email.trim().toLowerCase();
  if (!isValidAdminEmail(normalized)) {
    throw new Error('Please enter a valid administrator email address.');
  }
  if (!isAdminPassphraseStrong(passphrase)) {
    throw new Error('Passphrase must be at least 8 characters long.');
  }
  const { salt, hash } = await hashLocalAdminPassphrase(passphrase);
  return {
    email: normalized,
    name: name.trim() || 'Store Owner',
    role: 'owner',
    salt,
    hash,
    createdAt: new Date().toISOString(),
  };
}

export async function verifyPreviewAdminCredential(
  email: string,
  passphrase: string,
  stored: StoredPreviewAdminCredential | null
): Promise<boolean> {
  if (!stored) return false;
  const normalized = email.trim().toLowerCase();
  if (!normalized || normalized !== stored.email.toLowerCase()) {
    return false;
  }
  if (!passphrase) return false;
  const { hash } = await hashLocalAdminPassphrase(passphrase, stored.salt);
  return constantTimeEqualHex(hash, stored.hash);
}

export function loadPreviewAdminCredential(): StoredPreviewAdminCredential | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(PREVIEW_ADMIN_CRED_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StoredPreviewAdminCredential>;
    if (!parsed.email || !parsed.salt || !parsed.hash) return null;
    return parsed as StoredPreviewAdminCredential;
  } catch {
    return null;
  }
}

export function savePreviewAdminCredential(cred: StoredPreviewAdminCredential): void {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(PREVIEW_ADMIN_CRED_KEY, JSON.stringify(cred));
}
