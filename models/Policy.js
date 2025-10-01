// models/Policy.js
const mongoose = require('mongoose');

const PolicySchema = new mongoose.Schema({
    policy_number: String,
    policy_start_date: Date,
    policy_end_date: Date,
    policy_category_collection_id: { type: mongoose.Schema.Types.ObjectId, ref: 'LOB' },
    company_collection_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Carrier' },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    account: { type: mongoose.Schema.Types.ObjectId, ref: 'Account' },
    agent: { type: mongoose.Schema.Types.ObjectId, ref: 'Agent' }
}, { timestamps: true });

module.exports = mongoose.model('Policy', PolicySchema);
