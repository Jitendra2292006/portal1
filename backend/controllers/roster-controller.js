const Roster = require('../models/rosterSchema.js');
const Sclass = require('../models/sclassSchema.js');
const { normName, findRosterEntry } = require('../utils/resolveSchool.js');

// Admin: paste lines like "12, Neha Sharma" (students) or "Dr Rao, rao@college.edu" (faculty)
const importRoster = async (req, res) => {
    try {
        const { type, text, sclassName } = req.body;
        if (!['Student', 'Teacher'].includes(type)) return res.send({ message: 'Invalid request' });
        const school = req.auth.id;

        let year = null;
        if (type === 'Student') {
            year = await Sclass.findOne({ _id: sclassName, school });
            if (!year) return res.send({ message: 'Please choose a year' });
        }

        const lines = String(text || '').split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
        let added = 0;
        const skipped = [];

        for (const line of lines) {
            const cells = line.split(/\t|,|;/).map((c) => c.trim()).filter((c) => c !== '');
            if (cells.length < 2) { skipped.push(`${line} (need two values)`); continue; }

            if (type === 'Student') {
                const rollNum = Number(cells[0]);
                const name = cells.slice(1).join(' ');
                if (!rollNum) { if (!/roll/i.test(cells[0])) skipped.push(`${line} (roll number must be a number)`); continue; }
                const exists = await Roster.findOne({ school, type, rollNum, sclassName });
                if (exists) { skipped.push(`${line} (already in the list)`); continue; }
                await Roster.create({ school, type, rollNum, name, nameKey: normName(name), sclassName });
            } else {
                const name = cells[0];
                const email = cells[1].toLowerCase();
                if (!/^\S+@\S+\.\S+$/.test(email)) { if (!/mail/i.test(email)) skipped.push(`${line} (invalid email)`); continue; }
                const exists = await Roster.findOne({ school, type, email });
                if (exists) { skipped.push(`${line} (already in the list)`); continue; }
                await Roster.create({ school, type, name, nameKey: normName(name), email });
            }
            added++;
        }
        res.send({ added, skipped });
    } catch (err) {
        res.status(500).json(err);
    }
};

const listRoster = async (req, res) => {
    try {
        const list = await Roster.find({ school: req.auth.id, type: req.params.type })
            .populate('sclassName', 'sclassName')
            .sort({ sclassName: 1, rollNum: 1, name: 1 });
        res.send(list);
    } catch (err) {
        res.status(500).json(err);
    }
};

const deleteRosterEntry = async (req, res) => {
    try {
        const result = await Roster.findOneAndDelete({ _id: req.params.id, school: req.auth.id });
        res.send(result || { message: 'Not found' });
    } catch (err) {
        res.status(500).json(err);
    }
};

// Public: signup step 1. Student sends { role, name, rollNum }, faculty sends { role, email }
const checkRoster = async (req, res) => {
    try {
        const { role } = req.body;
        if (!['Student', 'Teacher'].includes(role)) return res.send({ message: 'Invalid request' });
        const { entry, error } = await findRosterEntry(req, role, req.body);
        if (error) return res.send({ message: error });
        res.send({
            name: entry.name,
            collegeId: entry.school,
            sclassName: entry.sclassName ? { _id: entry.sclassName._id || entry.sclassName, sclassName: entry.sclassName.sclassName } : undefined,
        });
    } catch (err) {
        res.status(500).json(err);
    }
};

// Admin: fix a wrong roll number / name / year / email in the list (only before the person signs up;
// after that, edit the student or faculty account itself)
const updateRosterEntry = async (req, res) => {
    try {
        const entry = await Roster.findOne({ _id: req.params.id, school: req.auth.id });
        if (!entry) return res.send({ message: 'Not found' });
        if (entry.claimed) return res.send({ message: 'This person has already signed up. Edit their account instead.' });

        if (req.body.name !== undefined) {
            const name = String(req.body.name).trim();
            if (!name) return res.send({ message: 'Name is required' });
            entry.name = name;
            entry.nameKey = normName(name);
        }
        if (entry.type === 'Student') {
            if (req.body.rollNum !== undefined) {
                const rollNum = Number(req.body.rollNum);
                if (!rollNum) return res.send({ message: 'Roll number must be a number' });
                entry.rollNum = rollNum;
            }
            if (req.body.sclassName !== undefined) {
                const year = await Sclass.findOne({ _id: req.body.sclassName, school: req.auth.id });
                if (!year) return res.send({ message: 'Please choose a valid year' });
                entry.sclassName = year._id;
            }
            const clash = await Roster.findOne({ _id: { $ne: entry._id }, school: entry.school, type: 'Student', rollNum: entry.rollNum, sclassName: entry.sclassName });
            if (clash) return res.send({ message: 'That roll number is already in this year' });
        } else if (req.body.email !== undefined) {
            const email = String(req.body.email).trim().toLowerCase();
            if (!/^\S+@\S+\.\S+$/.test(email)) return res.send({ message: 'Enter a valid email' });
            const clash = await Roster.findOne({ _id: { $ne: entry._id }, school: entry.school, type: 'Teacher', email });
            if (clash) return res.send({ message: 'That email is already in the list' });
            entry.email = email;
        }
        await entry.save();
        res.send(entry);
    } catch (err) {
        res.status(500).json(err);
    }
};

module.exports = { updateRosterEntry, importRoster, listRoster, deleteRosterEntry, checkRoster };
