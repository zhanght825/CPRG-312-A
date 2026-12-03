const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
    username: {
        type: String,
        required: true,
        unique: true,
        trim: true
    },
    name: { type: String, trim: true, maxlength: 50 },
    emailLookup: { type: String, required: true, unique: true },
    emailEncrypted: { type: String, required: true },
    bioEncrypted: { type: String, required: true },
    password: {
        type: String,
        default: null
    },
    googleId: {
        type: String,
        unique: true,
        sparse: true
    },
    role: {
        type: String,
        enum: ['user', 'admin'],
        default: 'user'
    },
    failedLoginAttempts: {
    type: Number,
    default: 0
},
lockedUntil: {
    type: Date,
    default: null
}
}, {
    timestamps: true,
    autoIndex: false
});

module.exports = mongoose.model('User', userSchema);
