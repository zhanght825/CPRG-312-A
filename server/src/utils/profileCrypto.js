const crypto = require('node:crypto');
function key(name) {
    const value = process.env[name];
    if (!/^[0-9a-f]{64}$/i.test(value || '')) throw new Error(`${name} must be 64 hexadecimal characters`);
    return Buffer.from(value, 'hex');
}
function checkKeys() {
    if (key('PROFILE_ENCRYPTION_KEY').equals(key('EMAIL_LOOKUP_KEY'))) throw new Error('Use independent profile keys');
}
function normalizeEmail(email) { return email.trim().toLowerCase(); }
function emailLookup(email) {
    return crypto.createHmac('sha256', key('EMAIL_LOOKUP_KEY')).update(normalizeEmail(email)).digest('hex');
}
function encrypt(value, field) {
    const iv = crypto.randomBytes(12);
    const cipher = crypto.createCipheriv('aes-256-gcm', key('PROFILE_ENCRYPTION_KEY'), iv);
    cipher.setAAD(Buffer.from(field));
    const ciphertext = Buffer.concat([cipher.update(value, 'utf8'), cipher.final()]);
    return ['v1', iv.toString('hex'), cipher.getAuthTag().toString('hex'), ciphertext.toString('hex')].join(':');
}
function decrypt(value, field) {
    const parts = value.split(':');
    const [version, iv, tag, ciphertext] = parts;
    if (parts.length !== 4 || version !== 'v1' || !/^[a-f0-9]{24}$/i.test(iv) || !/^[a-f0-9]{32}$/i.test(tag) || !/^(?:[a-f0-9]{2})*$/i.test(ciphertext)) throw new Error('Invalid encrypted field');
    const decipher = crypto.createDecipheriv('aes-256-gcm', key('PROFILE_ENCRYPTION_KEY'), Buffer.from(iv, 'hex'));
    decipher.setAAD(Buffer.from(field));
    decipher.setAuthTag(Buffer.from(tag, 'hex'));
    return Buffer.concat([decipher.update(Buffer.from(ciphertext, 'hex')), decipher.final()]).toString('utf8');
}
function encryptedFields(email, bio = '') {
    const normalized = normalizeEmail(email);
    return { emailLookup: emailLookup(normalized), emailEncrypted: encrypt(normalized, 'email'), bioEncrypted: encrypt(bio, 'bio') };
}
function publicUser(user) {
    return { id: String(user._id), username: user.username, name: user.name || user.username,
        email: decrypt(user.emailEncrypted, 'email'), bio: decrypt(user.bioEncrypted, 'bio'), role: user.role };
}
module.exports = { checkKeys, normalizeEmail, emailLookup, encrypt, decrypt, encryptedFields, publicUser };
