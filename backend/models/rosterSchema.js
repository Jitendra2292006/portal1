const mongoose = require('mongoose');

// The college's list of people allowed to sign up.
// Students are matched by roll number + name, faculty by email.
const rosterSchema = new mongoose.Schema({
    school: { type: mongoose.Schema.Types.ObjectId, ref: 'admin', required: true },
    type: { type: String, enum: ['Student', 'Teacher'], required: true },
    name: { type: String, required: true, trim: true },
    nameKey: { type: String, required: true },          // lower-case, single spaces, for matching
    rollNum: { type: Number },                            // students
    sclassName: { type: mongoose.Schema.Types.ObjectId, ref: 'sclass' },   // students
    email: { type: String, trim: true, lowercase: true },  // faculty
    claimed: { type: Boolean, default: false },           // true once the account exists
    claimedBy: { type: mongoose.Schema.Types.ObjectId },
}, { timestamps: true });

module.exports = mongoose.model('roster', rosterSchema);
