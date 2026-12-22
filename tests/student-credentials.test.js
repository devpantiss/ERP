import test from 'node:test';
import assert from 'node:assert/strict';
import { batchLoginIds, generateCredential, hashPassword } from '../src/lms/services/credentials.ts';

test('compact batch IDs skip existing logins and stay unique during bulk generation', () => {
  const next = batchLoginIds('ANG-ELEC-101', { prior: { loginId: 'angelec101-002' } });
  assert.equal(next(), 'ANGELEC101-001');
  assert.equal(next(), 'ANGELEC101-003');
  assert.equal(next(), 'ANGELEC101-004');
});

test('short passwords verify with the existing hash and resets preserve legacy IDs', async () => {
  const { credential, password } = await generateCredential('PS-existing');
  assert.equal(credential.loginId, 'PS-existing');
  assert.match(password, /^[A-HJ-NP-Z2-9]{10}$/);
  assert.equal(await hashPassword(password, credential.salt), credential.passwordHash);
  assert.ok(!('password' in credential));
});
