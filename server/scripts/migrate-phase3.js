// Run with the old application stopped and a verified database backup.
require('dotenv').config();
const mongoose = require('mongoose');
const { validateProfile } = require('../src/utils/profileValidation');
const { checkKeys, encryptedFields, decrypt, emailLookup } = require('../src/utils/profileCrypto');
(async () => {
    checkKeys();
    await mongoose.connect(process.env.DB_CONNECTION, { dbName: process.env.DB_NAME || 'cprg312_portfolio', autoIndex: false });
    const db = mongoose.connection.db;
    const users = db.collection('users');
    // Check all records before dropping indexes or updating anything.
    const seen = new Set();
    for await (const u of users.find({})) {
        const email = typeof u.email === 'string' ? u.email : decrypt(u.emailEncrypted, 'email');
        if (typeof u.email !== 'string') { decrypt(u.bioEncrypted, 'bio'); if (u.emailLookup !== emailLookup(email)) throw new Error('Lookup key mismatch'); }
        const lookup = emailLookup(email);
        if (seen.has(lookup)) throw new Error('Duplicate normalized email; resolve before migrating');
        seen.add(lookup);
    }
    const collections = await db.listCollections({ name: 'users' }).toArray();
    if (collections.length) {
        for (const index of await users.indexes()) {
            if (index.key.email === 1 && Object.keys(index.key).length === 1) await users.dropIndex(index.name);
        }
    }
    let migrated = 0;
    for await (const u of users.find({ email: { $type: 'string' } })) {
        await users.updateOne({ _id: u._id }, { $set: { ...encryptedFields(u.email, typeof u.bio === 'string' ? u.bio : ''), name: validateProfile({ name: u.username, email: u.email, bio: '' }).data?.name || 'New User' }, $unset: { email: '', bio: '' } });
        migrated++;
    }
    await users.createIndex({ emailLookup: 1 }, { unique: true });
    // Notes do not use the copied account email; remove redundant plaintext.
    await db.collection('contactmessages').updateMany({ email: { $exists: true } }, { $unset: { email: '' } });
    // Old access/refresh tokens are not bound to the new authenticated session.
    await db.collection('refreshtokens').deleteMany({});
    await db.collection('sessions').deleteMany({});
    console.log(`Migration complete: ${migrated} account(s). All users must log in again.`);
})().catch(err => { console.error('Migration failed:', err.name, err.code || '', err.message); process.exitCode = 1; }).finally(() => mongoose.disconnect());
