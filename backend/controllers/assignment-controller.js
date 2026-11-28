const Assignment = require('../models/assignmentSchema.js');

const assignmentCreate = async (req, res) => {
    try {
        const { title, description, dueDate, subject, sclassName, school, teacher } = req.body;
        if (!title || !dueDate || !subject || !sclassName || !school) {
            return res.send({ message: 'Title, due date and subject are required' });
        }
        const assignment = await new Assignment({ title, description, dueDate, subject, sclassName, school, teacher }).save();
        res.send(assignment);
    } catch (err) {
        if (err.name === 'ValidationError') return res.send({ message: err.message });
        res.status(500).json(err);
    }
};

// All assignments of a year; optional ?subject= filter (used by faculty)
const assignmentList = async (req, res) => {
    try {
        const filter = { sclassName: req.params.id };
        if (req.query.subject) filter.subject = req.query.subject;
        const list = await Assignment.find(filter)
            .populate('subject', 'subName')
            .populate('teacher', 'name')
            .sort({ dueDate: 1 });
        res.send(list);
    } catch (err) {
        res.status(500).json(err);
    }
};

const deleteAssignment = async (req, res) => {
    try {
        const result = await Assignment.findByIdAndDelete(req.params.id);
        res.send(result || { message: 'Assignment not found' });
    } catch (err) {
        res.status(500).json(err);
    }
};

module.exports = { assignmentCreate, assignmentList, deleteAssignment };
