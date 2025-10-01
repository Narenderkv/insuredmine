// routes/messages.js
const express = require('express');
const moment = require('moment-timezone');
const nodeSchedule = require('node-schedule');
const Message = require('../models/Message');

const router = express.Router();

const TIMEZONE = process.env.TIMEZONE || 'Asia/Kolkata';

// POST /messages/schedule
// body: { message: "text", day: "YYYY-MM-DD", time: "HH:mm" } (day/time in timezone from .env)
router.post('/schedule', async (req, res) => {
    try {
        const { message, day, time } = req.body;
        if (!message || !day || !time) {
            return res.status(400).json({ error: 'message, day and time are required' });
        }

        // parse date/time in given timezone
        const dateTimeStr = `${day} ${time}`;
        const scheduledMoment = moment.tz(dateTimeStr, 'YYYY-MM-DD HH:mm', TIMEZONE);

        if (!scheduledMoment.isValid()) return res.status(400).json({ error: 'Invalid day/time format' });
        if (scheduledMoment.isBefore(moment())) {
            return res.status(400).json({ error: 'Scheduled time must be in the future' });
        }
        const scheduledDate = scheduledMoment.toDate();

        // insert placeholder as scheduled; only update it at the scheduled time (no duplicate record)
        const msgDoc = await Message.create({ message, scheduledFor: scheduledDate, status: 'scheduled' });

        // schedule the job with node-schedule
        nodeSchedule.scheduleJob(scheduledDate, async function () {
            try {
                // mark as executed at the scheduled time (avoid duplicate insertion)
                msgDoc.status = 'executed';
                msgDoc.scheduledFor = new Date();
                await msgDoc.save();
                console.log(`[messages] executed scheduled message id ${msgDoc._id} at ${new Date().toISOString()}`);
            } catch (err) {
                console.error('[messages] scheduled job failed', err);
                msgDoc.status = 'failed';
                await msgDoc.save();
            }
        });

        res.json({ message: 'Scheduled', scheduledFor: scheduledDate, id: msgDoc._id });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;
