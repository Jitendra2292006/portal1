const bcrypt = require('bcrypt');
const Teacher = require('../models/teacherSchema.js');
const Subject = require('../models/subjectSchema.js');
const { signToken } = require('../middleware/auth.js');
const { resolveSchool, claimEntry } = require('../utils/resolveSchool.js');
const Roster = require('../models/rosterSchema.js');
const { beforeLogin, loginFailed, loginSucceeded } = require('../middleware/loginGuard.js');

const PROFILE_FIELDS = ['name', 'email', 'phone', 'gender', 'address', 'qualification'];

const pickProfile = (body) => {
    const out = {};
    PROFILE_FIELDS.forEach((key) => {
        if (body[key] !== undefined) out[key] = body[key];
    });
    return out;
};

const validateProfile = (data) => {
    if (data.phone && !/^[0-9]{10}$/.test(String(data.phone))) return 'Phone number must be 10 digits';
    if (data.email !== undefined && !/^\S+@\S+\.\S+$/.test(String(data.email))) return 'Enter a valid email';
    return null;
};


// Every subject this faculty teaches, with its year, e.g. [{ subName, sclassName: { _id, sclassName } }]
const subjectsOf = (teacherId) =>
    Subject.find({ teacher: teacherId })
        .populate('sclassName', 'sclassName')
        .sort({ subName: 1 });

const subjectsByTeacher = async (schoolId) => {
    const subjects = await Subject.find({ school: schoolId, teacher: { $exists: true } })
        .populate('sclassName', 'sclassName')
        .select('subName subCode sclassName teacher');
    const map = {};
    subjects.forEach((sub) => {
        const key = String(sub.teacher);
        (map[key] = map[key] || []).push(sub);
    });
    return map;
};

const teacherRegister = async (req, res) => {
    try {
        const { schoolId, entry, error } = await resolveSchool(req, 'Teacher');
        if (error) return res.send({ message: error });

        const profile = pickProfile(req.body);
        if (entry) {
            // signing up from the faculty list: name and email come from the list
            profile.name = entry.name;
            profile.email = entry.email;
        }
        const problem = validateProfile(profile);
        if (problem) return res.send({ message: problem });
        if (!req.body.password || req.body.password.length < 6) {
            return res.send({ message: 'Password must be at least 6 characters' });
        }

        // one or more subjects (several years allowed)
        let ids = req.body.teachSubjects || (req.body.teachSubject ? [req.body.teachSubject] : []);
        ids = Array.from(new Set(ids.map(String)));
        if (ids.length === 0) return res.send({ message: 'Please choose at least one subject' });

        const subjects = await Subject.find({ _id: { $in: ids }, school: schoolId });
        if (subjects.length !== ids.length) return res.send({ message: 'Please choose valid subjects' });
        const taken = subjects.find((sub) => sub.teacher);
        if (taken) return res.send({ message: `${taken.subName} already has a faculty assigned` });

        const existingTeacherByEmail = await Teacher.findOne({ email: profile.email });
        if (existingTeacherByEmail) {
            return res.send({ message: 'Email already exists' });
        }

        if (entry && !(await claimEntry(entry))) {
            return res.send({ message: 'An account already exists for this email. Please log in instead.' });
        }

        try {
            const salt = await bcrypt.genSalt(10);
            const hashedPass = await bcrypt.hash(req.body.password, salt);

            const teacher = new Teacher({
                ...profile,
                password: hashedPass,
                school: schoolId,
                teachSubject: subjects[0]._id,      // first subject, kept for older screens
                teachSclass: subjects[0].sclassName,
            });
            let result = await teacher.save();
            await Subject.updateMany({ _id: { $in: ids } }, { teacher: teacher._id });
            if (entry) await Roster.updateOne({ _id: entry._id }, { $set: { claimedBy: result._id } });
            result.password = undefined;
            res.send(result);
        } catch (err) {
            if (entry) await Roster.updateOne({ _id: entry._id }, { $set: { claimed: false } });
            throw err;
        }
    } catch (err) {
        if (err.name === 'ValidationError') return res.send({ message: err.message });
        res.status(500).json(err);
    }
};

const teacherLogIn = async (req, res) => {
    try {
        const email = String(req.body.email || '').trim().toLowerCase();
        const stop = beforeLogin(req, 'Teacher', email);
        if (stop) return res.send(stop);
        if (!email || !req.body.password) return res.send({ message: 'Email and password are required' });

        let teacher = await Teacher.findOne({ email }).select('+photo');
        if (!teacher) return res.send(loginFailed(req, 'Teacher', email, 'Faculty not found'));

        if (!(await bcrypt.compare(req.body.password, teacher.password))) {
            return res.send(loginFailed(req, 'Teacher', email, 'Invalid password'));
        }
        loginSucceeded(req, 'Teacher', email);

        teacher = await teacher.populate([
            { path: 'teachSubject', select: 'subName sessions' },
            { path: 'school', select: 'schoolName' },
            { path: 'teachSclass', select: 'sclassName' },
        ]);
        teacher.password = undefined;
        const teachSubjects = await subjectsOf(teacher._id);
        res.send({ ...teacher.toJSON(), teachSubjects, token: signToken(teacher) });
    } catch (err) {
        res.status(500).json(err);
    }
};

const getTeachers = async (req, res) => {
    try {
        let teachers = await Teacher.find({ school: req.params.id })
            .populate("teachSubject", "subName")
            .populate("teachSclass", "sclassName");
        if (teachers.length > 0) {
            const bySubject = await subjectsByTeacher(req.params.id);
            let modifiedTeachers = teachers.map((teacher) => {
                return { ...teacher._doc, password: undefined, teachSubjects: bySubject[String(teacher._id)] || [] };
            });
            res.send(modifiedTeachers);
        } else {
            res.send({ message: "No teachers found" });
        }
    } catch (err) {
        res.status(500).json(err);
    }
};

const getTeacherDetail = async (req, res) => {
    try {
        let teacher = await Teacher.findById(req.params.id)
            .populate("teachSubject", "subName sessions")
            .populate("school", "schoolName")
            .populate("teachSclass", "sclassName")
            .select('+photo');
        if (teacher) {
            teacher.password = undefined;
            const teachSubjects = await subjectsOf(teacher._id);
            res.send({ ...teacher.toJSON(), teachSubjects });
        }
        else {
            res.send({ message: "No teacher found" });
        }
    } catch (err) {
        res.status(500).json(err);
    }
}

const updateTeacherSubject = async (req, res) => {
    const { teacherId, teachSubject } = req.body;
    try {
        const teacher = await Teacher.findById(teacherId);
        const subject = await Subject.findById(teachSubject);
        if (!teacher || !subject) return res.send({ message: 'Faculty or subject not found' });
        if (String(subject.school) !== String(teacher.school)) return res.send({ message: 'Invalid subject' });
        if (subject.teacher && String(subject.teacher) !== String(teacher._id)) {
            return res.send({ message: 'This subject already has a faculty assigned' });
        }

        subject.teacher = teacher._id;
        await subject.save();
        if (!teacher.teachSubject) {
            teacher.teachSubject = subject._id;
            teacher.teachSclass = subject.sclassName;
            await teacher.save();
        }

        teacher.password = undefined;
        res.send(teacher);
    } catch (error) {
        res.status(500).json(error);
    }
};

// Faculty adds a free subject to herself / himself (only the admin can remove one)
const addMySubject = async (req, res) => {
    try {
        const teacher = await Teacher.findById(req.auth.id);
        const subject = await Subject.findById(req.body.subjectId);
        if (!teacher || !subject) return res.send({ message: 'Subject not found' });
        if (String(subject.school) !== String(teacher.school)) return res.send({ message: 'Invalid subject' });
        if (subject.teacher && String(subject.teacher) !== String(teacher._id)) {
            return res.send({ message: 'This subject already has a faculty assigned' });
        }
        subject.teacher = teacher._id;
        await subject.save();
        if (!teacher.teachSubject) {
            teacher.teachSubject = subject._id;
            teacher.teachSclass = subject.sclassName;
            await teacher.save();
        }
        res.send({ teachSubjects: await subjectsOf(teacher._id) });
    } catch (error) {
        res.status(500).json(error);
    }
};

// Take one subject away from a faculty
const removeTeacherSubject = async (req, res) => {
    const { teacherId, subjectId } = req.body;
    try {
        const teacher = await Teacher.findById(teacherId);
        if (!teacher) return res.send({ message: 'Faculty not found' });
        await Subject.updateOne({ _id: subjectId, teacher: teacher._id }, { $unset: { teacher: 1 } });

        const left = await Subject.find({ teacher: teacher._id });
        if (String(teacher.teachSubject) === String(subjectId)) {
            teacher.teachSubject = left[0] ? left[0]._id : undefined;
            teacher.teachSclass = left[0] ? left[0].sclassName : teacher.teachSclass;
            await teacher.save();
        }
        res.send({ success: true });
    } catch (error) {
        res.status(500).json(error);
    }
};

const deleteTeacher = async (req, res) => {
    try {
        const deletedTeacher = await Teacher.findByIdAndDelete(req.params.id);
        await Roster.updateMany({ type: 'Teacher', claimedBy: req.params.id }, { $set: { claimed: false }, $unset: { claimedBy: 1 } });

        if (deletedTeacher) {
            await Subject.updateMany(
                { teacher: deletedTeacher._id },
                { $unset: { teacher: 1 } }
            );
        }

        res.send(deletedTeacher);
    } catch (error) {
        res.status(500).json(error);
    }
};

const deleteTeachers = async (req, res) => {
    try {
        const deletionResult = await Teacher.deleteMany({ school: req.params.id });

        const deletedCount = deletionResult.deletedCount || 0;

        if (deletedCount === 0) {
            res.send({ message: "No teachers found to delete" });
            return;
        }

        const deletedTeachers = await Teacher.find({ school: req.params.id });

        await Subject.updateMany(
            { teacher: { $in: deletedTeachers.map(teacher => teacher._id) }, teacher: { $exists: true } },
            { $unset: { teacher: "" }, $unset: { teacher: null } }
        );

        res.send(deletionResult);
    } catch (error) {
        res.status(500).json(error);
    }
};

const deleteTeachersByClass = async (req, res) => {
    try {
        const deletionResult = await Teacher.deleteMany({ sclassName: req.params.id });

        const deletedCount = deletionResult.deletedCount || 0;

        if (deletedCount === 0) {
            res.send({ message: "No teachers found to delete" });
            return;
        }

        const deletedTeachers = await Teacher.find({ sclassName: req.params.id });

        await Subject.updateMany(
            { teacher: { $in: deletedTeachers.map(teacher => teacher._id) }, teacher: { $exists: true } },
            { $unset: { teacher: "" }, $unset: { teacher: null } }
        );

        res.send(deletionResult);
    } catch (error) {
        res.status(500).json(error);
    }
};

const teacherAttendance = async (req, res) => {
    const { status, date } = req.body;

    try {
        const teacher = await Teacher.findById(req.params.id);

        if (!teacher) {
            return res.send({ message: 'Teacher not found' });
        }

        const existingAttendance = teacher.attendance.find(
            (a) =>
                a.date.toDateString() === new Date(date).toDateString()
        );

        if (existingAttendance) {
            existingAttendance.status = status;
        } else {
            teacher.attendance.push({ date, status });
        }

        const result = await teacher.save();
        return res.send(result);
    } catch (error) {
        res.status(500).json(error)
    }
};

const updateTeacher = async (req, res) => {
    try {
        const update = pickProfile(req.body);
        const problem = validateProfile(update);
        if (problem) return res.send({ message: problem });

        if (req.body.password) {
            const salt = await bcrypt.genSalt(10);
            update.password = await bcrypt.hash(req.body.password, salt);
        }

        const result = await Teacher.findByIdAndUpdate(req.params.id, { $set: update }, { new: true, runValidators: true });
        if (!result) return res.send({ message: 'Teacher not found' });
        result.password = undefined;
        res.send(result);
    } catch (error) {
        if (error.name === 'ValidationError') return res.send({ message: error.message });
        if (error.code === 11000) return res.send({ message: 'Email already exists' });
        res.status(500).json(error);
    }
};

module.exports = {
    updateTeacher,
    removeTeacherSubject,
    addMySubject,
    teacherRegister,
    teacherLogIn,
    getTeachers,
    getTeacherDetail,
    updateTeacherSubject,
    deleteTeacher,
    deleteTeachers,
    deleteTeachersByClass,
    teacherAttendance
};