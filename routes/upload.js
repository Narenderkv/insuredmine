// routes/upload.js
const express = require('express');
const multer = require('multer');
const path = require('path');
const { Worker } = require('worker_threads');

const router = express.Router();

const upload = multer({ dest: 'uploads/' });

// POST /upload/file  - accepts CSV or XLSX
router.post('/file', upload.single('file'), async (req, res) => {
    if (!req.file) return res.status(400).json({ error: 'No file uploaded' });
    const ext = path.extname(req.file.originalname).toLowerCase();
    if (!['.csv', '.xlsx', '.xls'].includes(ext)) {
        return res.status(400).json({ error: 'Only csv/xlsx allowed' });
    }

    // spawn worker thread to handle parsing and DB insert
    const worker = new Worker(path.join(__dirname, '..', 'workers', 'importWorker.js'), {
        workerData: { filePath: req.file.path, originalName: req.file.originalname }
    });

    worker.on('message', (msg) => {
        console.log('[upload] worker message:', msg);
    });

    worker.on('error', (err) => {
        console.error('[upload] worker error', err);
    });

    worker.on('exit', (code) => {
        console.log('[upload] worker exited with code', code);
    });

    res.json({ message: 'File received. Processing in background using worker thread.' });
});

module.exports = router;
