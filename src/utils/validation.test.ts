import assert from 'node:assert/strict';
import test from 'node:test';
import { BANGLADESH_DISTRICTS } from '../data/bangladeshGeo';
import { isSafeHttpUrl, isValidTransactionId, maskPhone, normalizeBangladeshPhone, sanitizeSheetCell } from './validation';

test('BANGLADESH_DISTRICTS includes all 64 districts with upazilas', () => {
  assert.equal(BANGLADESH_DISTRICTS.length, 64);
  for (const d of BANGLADESH_DISTRICTS) {
    assert.ok(d.upazilas.length > 0, `District ${d.nameEn} missing upazilas`);
  }
});

test('normalizeBangladeshPhone validates standard, +880, and Bengali digit phone numbers', () => {
  assert.deepEqual(normalizeBangladeshPhone('01712345678'), { valid: true, normalized: '01712345678' });
  assert.deepEqual(normalizeBangladeshPhone('+8801812-345678'), { valid: true, normalized: '01812345678' });
  assert.deepEqual(normalizeBangladeshPhone('০১৭১২৩৪৫৬৭৮'), { valid: true, normalized: '01712345678' });
  assert.equal(normalizeBangladeshPhone('01212345678').valid, false);
  assert.equal(normalizeBangladeshPhone('01712345').valid, false);
});

test('sanitizeSheetCell escapes spreadsheet formula injection triggers', () => {
  assert.equal(sanitizeSheetCell('=CMD()'), "'=CMD()");
  assert.equal(sanitizeSheetCell('+1+1'), "'+1+1");
  assert.equal(sanitizeSheetCell('-100'), "'-100");
  assert.equal(sanitizeSheetCell('@SUM(A1)'), "'@SUM(A1)");
  assert.equal(sanitizeSheetCell('Mirpur Dhaka'), 'Mirpur Dhaka');
});

test('URL, Transaction ID, and phone masking helpers behave safely', () => {
  assert.equal(isSafeHttpUrl('https://shbdshop.com/p'), true);
  assert.equal(isSafeHttpUrl('javascript:alert(1)'), false);
  assert.equal(isValidTransactionId('BL9A2X7K90'), true);
  assert.equal(isValidTransactionId('abc'), false);
  assert.equal(maskPhone('01712345678'), '017****678');
});
