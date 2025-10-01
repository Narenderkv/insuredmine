// models/Account.js
const mongoose = require('mongoose');

const AccountSchema = new mongoose.Schema({
    name: String,
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
}, { timestamps: true });

module.exports = mongoose.model('Account', AccountSchema);
