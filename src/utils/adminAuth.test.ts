import assert from 'node:assert/strict';
import test from 'node:test';
import {
  createPreviewAdminCredential,
  isAdminPassphraseStrong,
  isValidAdminEmail,
  verifyPreviewAdminCredential,
} from './adminAuth';

test('email and passphrase validation enforce basic security constraints', () => {
  assert.equal(isValidAdminEmail('owner@shbdshop.com'), true);
  assert.equal(isValidAdminEmail('invalid-email'), false);
  assert.equal(isAdminPassphraseStrong('1234567'), false);
  assert.equal(isAdminPassphraseStrong('StrongPass!23'), true);
});

test('createPreviewAdminCredential hashes passphrase and verifies matching credentials only', async () => {
  const cred = await createPreviewAdminCredential('Owner@shbdshop.com', 'SeedHaven#2026');
  assert.equal(cred.email, 'owner@shbdshop.com');
  assert.notEqual(cred.hash, 'SeedHaven#2026');
  assert.equal(cred.salt.length, 32);

  assert.equal(
    await verifyPreviewAdminCredential('owner@shbdshop.com', 'SeedHaven#2026', cred),
    true
  );
  assert.equal(
    await verifyPreviewAdminCredential('owner@shbdshop.com', 'WrongPassphrase', cred),
    false
  );
  assert.equal(
    await verifyPreviewAdminCredential('attacker@example.com', 'SeedHaven#2026', cred),
    false
  );
  assert.equal(
    await verifyPreviewAdminCredential('owner@shbdshop.com', 'SeedHaven#2026', null),
    false
  );
});
