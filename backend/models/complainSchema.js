const mongoose = require('mongoose');

// One "Help & Complaint" message from a student or faculty to the admin
const complainSchema = new mongoose.Schema({
    user: { type: mongoose.Schema.Types.ObjectId, required: true },
    fromRole: { type: String, enum: ['Student', 'Teacher'], default: 'Student' },
    fromName: { type: String },
    category: { type: String, enum: ['Help', 'Complaint', 'Suggestion'], default: 'Complaint' },
    about: { type: String, default: 'Other' },
    date: { type: Date, required: true },
    complaint: { type: String, required: true },
    status: { type: String, enum: ['Open', 'Resolved'], default: 'Open' },
    reply: { type: String },
    repliedAt: { type: Date },
    school: { type: mongoose.Schema.Types.ObjectId, ref: 'admin', required: true },
});

module.exports = mongoose.model('complain', complainSchema);
