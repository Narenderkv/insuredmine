// models/Message.js
const mongoose = require('mongoose');

const MessageSchema = new mongoose.Schema({
    message: String,
    scheduledFor: Date,
    status: { type: String, enum: ['scheduled', 'executed', 'failed'], default: 'scheduled' },
    createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Message', MessageSchema);
