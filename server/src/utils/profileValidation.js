// Allowlist validation: reject unsafe data rather than silently removing characters.
const EMAIL = /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]*[a-z0-9])?)+$/i;
function validEmail(value) {
    if (typeof value !== 'string' || value.length > 254 || !EMAIL.test(value)) return false;
    const [local, domain] = value.split('@');
    return local.length <= 64 && !local.startsWith('.') && !local.endsWith('.') && !local.includes('..') && domain.split('.').every(label => label.length <= 63);
}
function validateProfile(body) {
    if (!body || typeof body !== 'object' || Array.isArray(body) || Object.keys(body).length !== 3 || !['name','email','bio'].every(k => Object.hasOwn(body,k) && typeof body[k] === 'string')) return { error: 'Only name, email and bio strings are accepted' };
    const name = body.name.trim().normalize('NFC');
    const email = body.email.trim().toLowerCase();
    const bio = body.bio.trim().normalize('NFC');
    if (name.length > 50 || [...name].filter(c => /\p{L}/u.test(c)).length < 3 || !/^\p{L}+(?: \p{L}+)*$/u.test(name)) return { error: 'Name must contain 3–50 alphabetic characters (spaces between words allowed)' };
    if (!validEmail(email)) return { error: 'Enter a valid email address' };
    if (bio.length > 500 || !/^[\p{L}\p{N} \r\n.,!?-]*$/u.test(bio)) return { error: 'Bio must be at most 500 characters; only letters, numbers, spaces and basic punctuation are allowed' };
    return { data: { name, email, bio } };
}
module.exports = { validEmail, validateProfile };
