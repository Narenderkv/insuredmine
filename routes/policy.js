// routes/policy.js
const express = require('express');
const Policy = require('../models/Policy');
const User = require('../models/User');
const mongoose = require('mongoose');

const router = express.Router();

// GET /policy/search?username=<firstName>
// returns policies for the user (by firstName) with populated details
router.get('/search', async (req, res) => {
    try {
        const username = (req.query.username || '').trim();
        if (!username) return res.status(400).json({ error: 'username query param required' });

        const user = await User.findOne({ firstName: { $regex: username, $options: 'i' } });
        if (!user) return res.json({ user: null, policies: [] });

        const policies = await Policy.find({ user: user._id })
            .populate('agent')
            .populate('account')
            .populate('policy_category_collection_id')
            .populate('company_collection_id')
            .exec();

        res.json({ user, policies });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// GET /policy/aggregate
// aggregated policy count by user
router.get('/aggregate', async (req, res) => {
    try {
        const aggregation = await Policy.aggregate([
            { $group: { _id: '$user', count: { $sum: 1 }, policies: { $push: '$$ROOT' } } },
            { $lookup: { from: 'users', localField: '_id', foreignField: '_id', as: 'user' } },
            { $unwind: { path: '$user', preserveNullAndEmptyArrays: true } },
            { $project: { user: '$user.firstName', count: 1, policies: 1 } }
        ]);
        res.json({ aggregation });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;
