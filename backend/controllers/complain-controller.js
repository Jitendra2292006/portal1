const Complain = require('../models/complainSchema.js');
const Student = require('../models/studentSchema.js');
const Teacher = require('../models/teacherSchema.js');

// Student or faculty sends a help / complaint / suggestion message to the admin
const complainCreate = async (req, res) => {
    try {
        const { role, id } = req.auth;
        if (!['Student', 'Teacher'].includes(role)) return res.status(403).send({ message: 'Only students and faculty can send messages' });

        const text = String(req.body.complaint || '').trim();
        if (!text) return res.send({ message: 'Please write your message' });

        const Model = role === 'Student' ? Student : Teacher;
        const person = await Model.findById(id).select('name school passedOut');
        if (!person) return res.send({ message: 'Account not found' });

        if (role === 'Student' && person.passedOut) return res.send({ message: 'Passed out accounts are view only' });

        const category = ['Help', 'Complaint', 'Suggestion'].includes(req.body.category) ? req.body.category : 'Complaint';
        const result = await new Complain({
            user: id,
            fromRole: role,
            fromName: person.name,
            category,
            about: String(req.body.about || 'Other').slice(0, 120),
            complaint: text.slice(0, 2000),
            date: new Date(),
            school: person.school,
        }).save();
        res.send(result);
    } catch (err) {
        res.status(500).json(err);
    }
};

// My own messages with the admin's replies
const myComplains = async (req, res) => {
    try {
        const list = await Complain.find({ user: req.auth.id }).sort({ date: -1 });
        res.send(list);
    } catch (err) {
        res.status(500).json(err);
    }
};

// Admin inbox
const complainList = async (req, res) => {
    try {
        const list = await Complain.find({ school: req.params.id }).sort({ status: -1, date: -1 });
        res.send(list);
    } catch (err) {
        res.status(500).json(err);
    }
};

const complainReply = async (req, res) => {
    try {
        const update = {};
        if (req.body.reply !== undefined) { update.reply = String(req.body.reply).trim().slice(0, 2000); update.repliedAt = new Date(); }
        if (['Open', 'Resolved'].includes(req.body.status)) update.status = req.body.status;
        const result = await Complain.findOneAndUpdate({ _id: req.params.id, school: req.auth.id }, { $set: update }, { new: true });
        res.send(result || { message: 'Not found' });
    } catch (err) {
        res.status(500).json(err);
    }
};

module.exports = { complainCreate, myComplains, complainList, complainReply };
