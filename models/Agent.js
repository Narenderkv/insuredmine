// models/Agent.js
const mongoose = require('mongoose');

const AgentSchema = new mongoose.Schema({
    name: String,
    // add other fields from sheet if exist
}, { timestamps: true });

module.exports = mongoose.model('Agent', AgentSchema);
