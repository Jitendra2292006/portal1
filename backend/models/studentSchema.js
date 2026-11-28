const mongoose = require('mongoose');

const studentSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true
    },
    rollNum: {
        type: Number,
        required: true
    },
    password: {
        type: String,
        required: true
    },
    sclassName: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'sclass',
        required: true,
    },
    school: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'admin',
        required: true,
    },
    photo: { type: String, select: false },
    resetTokenHash: { type: String, select: false },
    resetTokenExpires: { type: Date, select: false },
    role: {
        type: String,
        default: "Student"
    },
    // Personal details (filled at signup, editable later)
    email: { type: String, trim: true, lowercase: true },
    phone: { type: String, trim: true },
    gender: { type: String, enum: ['Male', 'Female', 'Other', ''], default: '' },
    dob: { type: Date },
    address: { type: String, trim: true },
    fatherName: { type: String, trim: true },
    universityNo: { type: String, trim: true },      // university enrolment number (optional)
    // set by "New Session": the student finished the last year. Account stays, view only.
    passedOut: { type: Boolean, default: false },
    passedOutOn: { type: Date },
    // one entry per finished year: attendance summary and internal marks
    history: [{
        yearName: String,
        savedOn: Date,
        attendance: [{ subject: String, held: Number, present: Number }],
        marks: [{ subject: String, marksObtained: Number, outOf: Number }],
    }],
    tenthPercent: { type: Number, min: 0, max: 100 },
    twelfthPercent: { type: Number, min: 0, max: 100 },
    examResult: [
        {
            subName: {
                type: mongoose.Schema.Types.ObjectId,
                ref: 'subject',
            },
            marksObtained: {
                type: Number,
                default: 0
            },
            // total marks of this internal test (30, 70, 100 ...)
            outOf: {
                type: Number,
                default: 100
            }
        }
    ],
    attendance: [{
        date: {
            type: Date,
            required: true
        },
        status: {
            type: String,
            enum: ['Present', 'Absent'],
            required: true
        },
        subName: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'subject',
            required: true
        }
    }]
});

module.exports = mongoose.model("student", studentSchema);