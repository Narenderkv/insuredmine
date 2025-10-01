// models/LOB.js
const mongoose = require('mongoose');

const LOBSchema = new mongoose.Schema({
    category_name: String
}, { timestamps: true });

module.exports = mongoose.model('LOB', LOBSchema);
