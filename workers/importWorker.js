// workers/importWorker.js
// runs in worker thread - parses CSV/XLSX and inserts into MongoDB
const { parentPort, workerData } = require('worker_threads');
const fs = require('fs');
const path = require('path');
const csv = require('csv-parser');
const xlsx = require('xlsx');
const mongoose = require('mongoose');

const Agent = require('../models/Agent');
const User = require('../models/User');
const Account = require('../models/Account');
const LOB = require('../models/LOB');
const Carrier = require('../models/Carrier');
const Policy = require('../models/Policy');

require('dotenv').config();

const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/assessment_db';

async function connectDB() {
    await mongoose.connect(MONGO_URI, {
        useNewUrlParser: true,
        useUnifiedTopology: true
    });
}

function parseCSV(filePath) {
    return new Promise((resolve, reject) => {
        const rows = [];
        fs.createReadStream(filePath)
            .pipe(csv())
            .on('data', (data) => rows.push(data))
            .on('end', () => resolve(rows))
            .on('error', (err) => reject(err));
    });
}

function parseXLSX(filePath) {
    const workbook = xlsx.readFile(filePath);
    const sheetName = workbook.SheetNames[0];
    const sheet = workbook.Sheets[sheetName];
    const rows = xlsx.utils.sheet_to_json(sheet, { defval: '' });
    return rows;
}

function buildDefinedQuery(obj) {
    const q = {};
    for (const key of Object.keys(obj)) {
        const value = obj[key];
        if (value !== undefined && value !== null && value !== '') {
            q[key] = value;
        }
    }
    return q;
}

async function getOrCreate(model, query, setOnCreate = {}) {
    const cleanQuery = buildDefinedQuery(query);
    let doc = await model.findOne(cleanQuery);
    if (!doc) {
        doc = await model.create({ ...cleanQuery, ...setOnCreate });
    }
    return doc;
}

async function processRows(rows) {
    // Expectation: sheet columns include headers like:
    // agent_name, first_name, dob, address, phone, state, zip, email, gender, userType,
    // account_name, category_name, company_name, policy_number, policy_start_date, policy_end_date
    for (const row of rows) {
        try {
            // Basic normalization - map columns (case-insensitive)
            const map = {};
            for (const k of Object.keys(row)) map[k.trim().toLowerCase()] = row[k];

            const agentName = map['agent'] || map['agent name'] || map['agent_name'] || map['agent-name'] || map['agent name'];
            const firstName = map['user'] || map['first name'] || map['first_name'] || map['firstname'] || map['first'];
            const dob = map['dob'] || map['date of birth'] || map['date_of_birth'];
            const address = map['address'];
            const phone = map['phone'] || map['phone number'] || map['phonenumber'];
            const state = map['state'];
            const zip = map['zip'] || map['zipcode'] || map['zip code'];
            const email = map['email'];
            const gender = map['gender'];
            const userType = map['usertype'] || map['user type'];

            const accountName = map['account name'] || map['account_name'] || map['account'];
            const categoryName = map['policy category'] || map['category_name'] || map['category'] || map['lob'];
            const companyName = map['policy carrier'] || map['company_name'] || map['company'];

            const policyNumber = map['policy number'] || map['policy_number'] || map['policy_no'] || map['policy'];
            const policyStart = map['policy start date'] || map['policy_start_date'] || map['start_date'];
            const policyEnd = map['policy end date'] || map['policy_end_date'] || map['end_date'];

            // create or get documents
            const agentDoc = agentName ? await getOrCreate(Agent, { name: agentName.trim() }) : null;
            const userDoc = firstName ? await getOrCreate(User, { firstName: (firstName || '').trim(), email: email ? email.trim() : undefined }, {
                dob: dob ? new Date(dob) : null,
                address, phone, state, zip, gender, userType
            }) : null;
            const accountDoc = accountName ? await getOrCreate(Account, { name: accountName.trim(), user: userDoc ? userDoc._id : undefined }) : null;
            const lobDoc = categoryName ? await getOrCreate(LOB, { category_name: categoryName.trim() }) : null;
            const carrierDoc = companyName ? await getOrCreate(Carrier, { company_name: companyName.trim() }) : null;

            // create policy
            if (policyNumber) {
                await Policy.create({
                    policy_number: policyNumber.toString().trim(),
                    policy_start_date: policyStart ? new Date(policyStart) : null,
                    policy_end_date: policyEnd ? new Date(policyEnd) : null,
                    policy_category_collection_id: lobDoc ? lobDoc._id : undefined,
                    company_collection_id: carrierDoc ? carrierDoc._id : undefined,
                    user: userDoc ? userDoc._id : undefined,
                    account: accountDoc ? accountDoc._id : undefined,
                    agent: agentDoc ? agentDoc._id : undefined
                });
            }
        } catch (err) {
            parentPort.postMessage({ error: err.message });
        }
    }
}

(async () => {
    try {
        await connectDB();
        parentPort.postMessage({ status: 'connected to mongo' });

        const filePath = workerData.filePath;
        const ext = path.extname(workerData.originalName).toLowerCase();

        let rows = [];
        if (ext === '.csv') {
            rows = await parseCSV(filePath);
        } else {
            rows = parseXLSX(filePath);
        }
        parentPort.postMessage({ status: `parsed rows ${rows.length}` });

        await processRows(rows);
        parentPort.postMessage({ status: 'import complete' });

        // optional: remove uploaded file
        try { fs.unlinkSync(filePath); } catch (e) { }

        process.exit(0);
    } catch (err) {
        parentPort.postMessage({ error: err.message });
        process.exit(1);
    }
})();
