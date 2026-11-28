const mongoose = require('mongoose');

const assignmentSchema = new mongoose.Schema({
    title: { type: String, required: true, trim: true },
    description: { type: String, trim: true },
    dueDate: { type: Date, required: true },
    subject: { type: mongoose.Schema.Types.ObjectId, ref: 'subject', required: true },
    sclassName: { type: mongoose.Schema.Types.ObjectId, ref: 'sclass', required: true },
    school: { type: mongoose.Schema.Types.ObjectId, ref: 'admin', required: true },
    teacher: { type: mongoose.Schema.Types.ObjectId, ref: 'teacher' },
}, { timestamps: true });

module.exports = mongoose.model('assignment', assignmentSchema);
