const Sclass = require('../models/sclassSchema.js');
const Student = require('../models/studentSchema.js');
const Subject = require('../models/subjectSchema.js');
const Teacher = require('../models/teacherSchema.js');

const sclassCreate = async (req, res) => {
    try {
        const sclass = new Sclass({
            sclassName: req.body.sclassName,
            school: req.body.adminID
        });

        const existingSclassByName = await Sclass.findOne({
            sclassName: req.body.sclassName,
            school: req.body.adminID
        });

        if (existingSclassByName) {
            res.send({ message: 'Sorry this class name already exists' });
        }
        else {
            const result = await sclass.save();
            res.send(result);
        }
    } catch (err) {
        res.status(500).json(err);
    }
};

const sclassList = async (req, res) => {
    try {
        let sclasses = await Sclass.find({ school: req.params.id })
        if (sclasses.length > 0) {
            res.send(sclasses)
        } else {
            res.send({ message: "No sclasses found" });
        }
    } catch (err) {
        res.status(500).json(err);
    }
};

const getSclassDetail = async (req, res) => {
    try {
        let sclass = await Sclass.findById(req.params.id);
        if (sclass) {
            sclass = await sclass.populate("school", "schoolName")
            res.send(sclass);
        }
        else {
            res.send({ message: "No class found" });
        }
    } catch (err) {
        res.status(500).json(err);
    }
}

const getSclassStudents = async (req, res) => {
    try {
        let students = await Student.find({ sclassName: req.params.id, passedOut: { $ne: true } })
        if (students.length > 0) {
            let modifiedStudents = students.map((student) => {
                return { ...student._doc, password: undefined };
            });
            res.send(modifiedStudents);
        } else {
            res.send({ message: "No students found" });
        }
    } catch (err) {
        res.status(500).json(err);
    }
}

const deleteSclass = async (req, res) => {
    try {
        const deletedClass = await Sclass.findByIdAndDelete(req.params.id);
        if (!deletedClass) {
            return res.send({ message: "Class not found" });
        }
        const deletedStudents = await Student.deleteMany({ sclassName: req.params.id });
        const deletedSubjects = await Subject.deleteMany({ sclassName: req.params.id });
        const deletedTeachers = await Teacher.deleteMany({ teachSclass: req.params.id });
        res.send(deletedClass);
    } catch (error) {
        res.status(500).json(error);
    }
}

const deleteSclasses = async (req, res) => {
    try {
        const deletedClasses = await Sclass.deleteMany({ school: req.params.id });
        if (deletedClasses.deletedCount === 0) {
            return res.send({ message: "No classes found to delete" });
        }
        const deletedStudents = await Student.deleteMany({ school: req.params.id });
        const deletedSubjects = await Subject.deleteMany({ school: req.params.id });
        const deletedTeachers = await Teacher.deleteMany({ school: req.params.id });
        res.send(deletedClasses);
    } catch (error) {
        res.status(500).json(error);
    }
}


const updateSclass = async (req, res) => {
    try {
        const set = {};
        if (req.body.sclassName !== undefined) {
            const name = String(req.body.sclassName || '').trim();
            if (!name) return res.send({ message: 'Year name is required' });
            set.sclassName = name;
        }
        if (req.body.rollPrefix !== undefined) {
            const prefix = String(req.body.rollPrefix || '').trim();
            if (prefix && !/^\d{1,15}$/.test(prefix)) return res.send({ message: 'The roll number start must be digits only' });
            set.rollPrefix = prefix;
        }
        if (req.body.rollDigits !== undefined) {
            const digits = Number(req.body.rollDigits);
            if (!Number.isInteger(digits) || digits < 0 || digits > 8) return res.send({ message: 'Last digits must be between 1 and 8' });
            set.rollDigits = digits;
        }
        if (Object.keys(set).length === 0) return res.send({ message: 'Nothing to change' });

        const result = await Sclass.findOneAndUpdate({ _id: req.params.id, school: req.auth.id }, { $set: set }, { new: true });
        res.send(result || { message: 'Year not found' });
    } catch (err) {
        res.status(500).json(err);
    }
};

// Public: the starting digits of each year's roll numbers, for the login / sign up drop-down
const rollPrefixes = async (req, res) => {
    try {
        const years = await Sclass.find({ rollPrefix: { $exists: true, $ne: '' } }, 'sclassName rollPrefix rollDigits').sort({ sclassName: 1 });
        res.send(years);
    } catch (err) {
        res.status(500).json(err);
    }
};

module.exports = { rollPrefixes, updateSclass, sclassCreate, sclassList, deleteSclass, deleteSclasses, getSclassDetail, getSclassStudents };