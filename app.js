// app.js - the Express server (the actual app run when WORKER=true)
const express = require('express');
const mongoose = require('mongoose');
const dotenv = require('dotenv');
dotenv.config();
const bodyParser = require('body-parser');

const uploadRouter = require('./routes/upload');
const policyRouter = require('./routes/policy');
const messagesRouter = require('./routes/messages');

// Ensure referenced models are registered for population
require('./models/Agent');
require('./models/Account');
require('./models/Carrier');
require('./models/LOB');

const PORT = process.env.PORT || 4000;
const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/assessment_db';

const app = express();
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

// connect to mongo
mongoose.connect(MONGO_URI, {
    useNewUrlParser: true,
    useUnifiedTopology: true
}).then(() => console.log('[app] MongoDB connected'))
    .catch(err => {
        console.error('[app] MongoDB connection error', err);
        process.exit(1);
    });

// routes
app.use('/upload', uploadRouter);          // POST file upload
app.use('/policy', policyRouter);          // search & aggregate
app.use('/messages', messagesRouter);      // schedule messages

app.get('/', (req, res) => {
    res.json({ message: 'Assessment API running' });
});

app.listen(PORT, () => {
    console.log(`[app] Server listening on port ${PORT} (pid ${process.pid})`);
});
