const Roster = require('../models/rosterSchema.js');

const normName = (s) => String(s || '').trim().replace(/\s+/g, ' ').toLowerCase();

// Small brake against guessing roll numbers / emails: 15 wrong tries per IP per 15 minutes
const misses = new Map();
const WINDOW_MS = 15 * 60 * 1000;
const MAX_MISSES = 15;
const blocked = (req) => {
    const e = misses.get(req.ip);
    if (!e) return false;
    if (Date.now() > e.resetAt) { misses.delete(req.ip); return false; }
    return e.count >= MAX_MISSES;
};
const miss = (req) => {
    const e = misses.get(req.ip);
    if (!e || Date.now() > e.resetAt) misses.set(req.ip, { count: 1, resetAt: Date.now() + WINDOW_MS });
    else e.count++;
};

// Finds the unclaimed roster entry that matches what the person typed.
//   Student: roll number + name     Faculty: email
// Returns { entry } or { error }
const findRosterEntry = async (req, role, input) => {
    if (blocked(req)) return { error: 'Too many wrong tries. Try again after 15 minutes.' };

    let entry = null;
    if (role === 'Student') {
        const rollNum = Number(input.rollNum);
        if (!rollNum || !input.name) return { error: 'Enter your name and roll number' };
        const candidates = await Roster.find({ type: 'Student', rollNum }).populate('sclassName', 'sclassName');
        entry = candidates.find((c) => c.nameKey === normName(input.name) && !c.claimed)
            || candidates.find((c) => c.nameKey === normName(input.name));
        if (!entry) { miss(req); return { error: 'Your name and roll number are not in the college list. Check them or ask the admin.' }; }
    } else {
        const email = String(input.email || '').trim().toLowerCase();
        if (!email) return { error: 'Enter your email' };
        entry = await Roster.findOne({ type: 'Teacher', email });
        if (!entry) { miss(req); return { error: 'This email is not in the faculty list. Ask the admin to add it.' }; }
    }
    if (entry.claimed) return { error: 'An account already exists for this. Please log in instead.' };
    return { entry };
};

// Which college is this signup for?
//  - logged-in Admin adding someone: their own college
//  - everybody else: the college whose list contains them
// Returns { schoolId, entry? } or { error }
const resolveSchool = async (req, role) => {
    if (req.auth && req.auth.role === 'Admin') return { schoolId: String(req.auth.id) };
    const { entry, error } = await findRosterEntry(req, role, req.body);
    if (error) return { error };
    return { schoolId: String(entry.school), entry };
};

// Mark a roster entry as used (only the first caller wins)
const claimEntry = (entry) =>
    Roster.findOneAndUpdate({ _id: entry._id, claimed: false }, { $set: { claimed: true } }, { new: true });

module.exports = { normName, findRosterEntry, resolveSchool, claimEntry };
