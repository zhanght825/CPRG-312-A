const { test } = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
process.env.PROFILE_ENCRYPTION_KEY = crypto.randomBytes(32).toString('hex');
process.env.EMAIL_LOOKUP_KEY = crypto.randomBytes(32).toString('hex');
const { validateProfile, validEmail } = require('../src/utils/profileValidation');
const { checkKeys, encrypt, decrypt, emailLookup, encryptedFields, publicUser } = require('../src/utils/profileCrypto');
const good = { name: 'Alice Smith', email: 'alice@example.com', bio: 'I build websites.' };
test('valid profile and normalization', () => assert.deepEqual(validateProfile({ ...good, name: ' Alice Smith ', email: ' ALICE@EXAMPLE.COM ' }).data, good));
test('name boundaries and invalid characters', () => {
    for (const name of ['Ab', 'A'.repeat(51), 'Alice123', '<script>', 'A  B C', 'A\nBC']) assert.ok(validateProfile({ ...good, name }).error);
    for (const name of ['Abc', 'A'.repeat(50), 'Élodie', '李小明']) assert.ok(validateProfile({ ...good, name }).data);
});
test('bio boundaries', () => {
    assert.ok(validateProfile({ ...good, bio: '' }).data);
    assert.ok(validateProfile({ ...good, bio: 'x'.repeat(500) }).data);
    assert.ok(validateProfile({ ...good, bio: 'x'.repeat(501) }).error);
});
test('reject XSS and SQL-like strings in bio', () => {
    for (const bio of ['<script>alert(1)</script>', '<img src=x onerror=alert(1)>', '&lt;script&gt;', "' OR 1=1 --", 'javascript:alert(1)']) assert.ok(validateProfile({ ...good, bio }).error);
});
test('reject MongoDB operators and mass assignment', () => {
    for (const body of [{ ...good, email: { $ne: null } }, { ...good, bio: ['hello'] }, { ...good, name: { $gt: '' } }, { ...good, role: 'admin' }, { ...good, _id: 'other' }, { ...good, $set: { role: 'admin' } }, null, [], {}]) assert.ok(validateProfile(body).error);
});
test('email validation', () => {
    for (const e of ['a@b','a..b@example.com','a@-example.com','a@example..com','<x>@example.com','a'.repeat(65)+'@example.com', { $ne: null }]) assert.equal(validEmail(e), false);
    assert.equal(validEmail('alice+work@example.com'), true);
});
test('AES-GCM round trip and random IVs', () => {
    checkKeys();
    const a = encrypt(good.bio,'bio'), b = encrypt(good.bio,'bio');
    assert.notEqual(a,b); assert.ok(!a.includes(good.bio)); assert.equal(decrypt(a,'bio'), good.bio);
    assert.equal(decrypt(encrypt('', 'bio'), 'bio'), '');
});
test('AES-GCM rejects tampering and wrong context', () => {
    const parts = encrypt(good.email,'email').split(':');
    parts[3] = (parts[3][0] === '0' ? '1' : '0') + parts[3].slice(1);
    assert.throws(() => decrypt(parts.join(':'),'email'));
    assert.throws(() => decrypt(encrypt(good.email,'email'),'bio'));
});
test('email lookup is normalized, deterministic and not plaintext', () => {
    assert.equal(emailLookup(' ALICE@EXAMPLE.COM '), emailLookup(good.email));
    assert.notEqual(emailLookup(good.email), emailLookup('bob@example.com'));
    assert.match(emailLookup(good.email), /^[a-f0-9]{64}$/);
});
test('public response never includes hash, password or encrypted fields', () => {
    const user = { _id: 'abc', username: 'alice', name: good.name, role: 'user', password: 'hash', ...encryptedFields(good.email, good.bio) };
    assert.deepEqual(publicUser(user), { id:'abc', username:'alice', role:'user', ...good });
    assert.ok(!Object.hasOwn(user,'email'));
});
