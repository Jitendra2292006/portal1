const bcrypt = require('bcrypt');
const Student = require('../models/studentSchema.js');
const Subject = require('../models/subjectSchema.js');
const { signToken } = require('../middleware/auth.js');
const Sclass = require('../models/sclassSchema.js');
const { resolveSchool, claimEntry, normName } = require('../utils/resolveSchool.js');
const Roster = require('../models/rosterSchema.js');
const { beforeLogin, loginFailed, loginSucceeded } = require('../middleware/loginGuard.js');

// Fields a student/admin is allowed to set or edit
const PROFILE_FIELDS = ['name', 'rollNum', 'sclassName', 'email', 'phone', 'gender', 'dob', 'address', 'fatherName', 'tenthPercent', 'twelfthPercent', 'universityNo'];

const pickProfile = (body) => {
    const out = {};
    PROFILE_FIELDS.forEach((key) => {
        if (body[key] !== undefined) {
            // empty strings should clear optional fields instead of failing number/date casts
            out[key] = body[key] === '' ? undefined : body[key];
        }
    });
    return out;
};

const validateProfile = (data) => {
    if (data.phone && !/^[0-9]{10}$/.test(String(data.phone))) return 'Phone number must be 10 digits';
    if (data.email && !/^\S+@\S+\.\S+$/.test(String(data.email))) return 'Enter a valid email';
    for (const key of ['tenthPercent', 'twelfthPercent']) {
        if (data[key] !== undefined) {
            const n = Number(data[key]);
            if (Number.isNaN(n) || n < 0 || n > 100) return 'Percentage must be between 0 and 100';
        }
    }
    return null;
};

const studentRegister = async (req, res) => {
    try {
        const { schoolId, entry, error } = await resolveSchool(req, 'Student');
        if (error) return res.send({ message: error });

        const profile = pickProfile(req.body);
        if (entry) {
            // signing up from the college list: name, roll number and year come from the list
            profile.name = entry.name;
            profile.rollNum = entry.rollNum;
            profile.sclassName = entry.sclassName._id || entry.sclassName;
        }
        const problem = validateProfile(profile);
        if (problem) return res.send({ message: problem });

        const year = await Sclass.findOne({ _id: profile.sclassName, school: schoolId });
        if (!year) return res.send({ message: 'Please choose a valid year' });

        if (!req.body.password || req.body.password.length < 6) {
            return res.send({ message: 'Password must be at least 6 characters' });
        }

        const existingStudent = await Student.findOne({
            rollNum: profile.rollNum,
            school: schoolId,
            sclassName: profile.sclassName,
        });
        if (existingStudent) return res.send({ message: 'Roll Number already exists' });

        if (entry && !(await claimEntry(entry))) {
            return res.send({ message: 'An account already exists for this roll number. Please log in instead.' });
        }

        try {
            const salt = await bcrypt.genSalt(10);
            const hashedPass = await bcrypt.hash(req.body.password, salt);
            const student = new Student({ ...profile, school: schoolId, password: hashedPass });
            let result = await student.save();
            if (entry) await Roster.updateOne({ _id: entry._id }, { $set: { claimedBy: result._id } });
            result.password = undefined;
            res.send(result);
        } catch (err) {
            if (entry) await Roster.updateOne({ _id: entry._id }, { $set: { claimed: false } });  // give the roll number back
            throw err;
        }
    } catch (err) {
        if (err.name === 'ValidationError') return res.send({ message: err.message });
        res.status(500).json(err);
    }
};

const studentLogIn = async (req, res) => {
    try {
        const { rollNum, password } = req.body;
        const stop = beforeLogin(req, 'Student', rollNum);
        if (stop) return res.send(stop);
        if (!rollNum || !password) {
            return res.send({ message: 'Roll number and password are required' });
        }

        // roll number + password is enough: the password has to match the account with that roll number
        const candidates = await Student.find({ rollNum: Number(rollNum) }).select('+photo')
            .populate("school", "schoolName")
            .populate("sclassName", "sclassName");
        if (candidates.length === 0) return res.send(loginFailed(req, 'Student', rollNum, 'Roll number not found'));

        let student = null;
        for (const candidate of candidates) {
            if (await bcrypt.compare(password, candidate.password)) { student = candidate; break; }
        }
        if (!student) return res.send(loginFailed(req, 'Student', rollNum, 'Invalid password'));
        loginSucceeded(req, 'Student', rollNum);

        student.password = undefined;
        student.examResult = undefined;
        student.attendance = undefined;
        res.send({ ...student.toJSON(), token: signToken(student) });
    } catch (err) {
        res.status(500).json(err);
    }
};

const getStudents = async (req, res) => {
    try {
        let students = await Student.find({ school: req.params.id, passedOut: { $ne: true } }).populate("sclassName", "sclassName");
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
};

// Admin: students who finished the last year
const getPassedOut = async (req, res) => {
    try {
        const students = await Student.find({ school: req.auth.id, passedOut: true })
            .populate('sclassName', 'sclassName')
            .select('name rollNum sclassName passedOutOn universityNo')
            .sort({ passedOutOn: -1, rollNum: 1 });
        res.send(students);
    } catch (err) {
        res.status(500).json(err);
    }
};

// Admin: start a new session.
//   body { moves: [{ fromClass, toClass }] }   toClass empty / null = passed out
// Each student's attendance summary and internal marks are saved in their history, then cleared.
const newSession = async (req, res) => {
    try {
        const school = req.auth.id;
        const moves = Array.isArray(req.body.moves) ? req.body.moves : [];
        if (moves.length === 0) return res.send({ message: 'Nothing to move' });

        const years = await Sclass.find({ school });
        const byId = {};
        years.forEach((y) => { byId[String(y._id)] = y; });
        for (const m of moves) {
            if (!byId[String(m.fromClass)] || (m.toClass && !byId[String(m.toClass)])) {
                return res.send({ message: 'Invalid year in the list' });
            }
        }

        // freeze who is in which year first, so nobody is moved twice
        const plan = [];
        for (const m of moves) {
            const students = await Student.find({ school, sclassName: m.fromClass, passedOut: { $ne: true } })
                .populate('attendance.subName', 'subName')
                .populate('examResult.subName', 'subName');
            plan.push({ move: m, students });
        }

        let moved = 0, passed = 0;
        for (const { move, students } of plan) {
            const yearName = byId[String(move.fromClass)].sclassName;
            for (const st of students) {
                const per = {};
                st.attendance.forEach((a) => {
                    const name = a.subName ? a.subName.subName : 'Deleted subject';
                    per[name] = per[name] || { subject: name, held: 0, present: 0 };
                    per[name].held += 1;
                    if (a.status === 'Present') per[name].present += 1;
                });
                st.history.push({
                    yearName,
                    savedOn: new Date(),
                    attendance: Object.values(per),
                    marks: st.examResult.map((r) => ({ subject: r.subName ? r.subName.subName : 'Deleted subject', marksObtained: r.marksObtained, outOf: r.outOf })),
                });
                st.attendance = [];
                st.examResult = [];
                if (move.toClass) {
                    st.sclassName = move.toClass;
                    moved++;
                } else {
                    st.passedOut = true;
                    st.passedOutOn = new Date();
                    passed++;
                }
                await st.save();
            }
        }
        res.send({ moved, passedOut: passed });
    } catch (err) {
        res.status(500).json(err);
    }
};

const getStudentDetail = async (req, res) => {
    try {
        let student = await Student.findById(req.params.id)
            .populate("school", "schoolName")
            .populate("sclassName", "sclassName")
            .populate("examResult.subName", "subName")
            .populate("attendance.subName", "subName sessions")
            .select('+photo');
        if (student) {
            student.password = undefined;
            res.send(student);
        }
        else {
            res.send({ message: "No student found" });
        }
    } catch (err) {
        res.status(500).json(err);
    }
}

const deleteStudent = async (req, res) => {
    try {
        const result = await Student.findByIdAndDelete(req.params.id)
        await Roster.updateMany({ type: 'Student', claimedBy: req.params.id }, { $set: { claimed: false }, $unset: { claimedBy: 1 } })
        res.send(result)
    } catch (error) {
        res.status(500).json(err);
    }
}

const deleteStudents = async (req, res) => {
    try {
        const result = await Student.deleteMany({ school: req.params.id })
        if (result.deletedCount === 0) {
            res.send({ message: "No students found to delete" })
        } else {
            res.send(result)
        }
    } catch (error) {
        res.status(500).json(err);
    }
}

const deleteStudentsByClass = async (req, res) => {
    try {
        const result = await Student.deleteMany({ sclassName: req.params.id })
        if (result.deletedCount === 0) {
            res.send({ message: "No students found to delete" })
        } else {
            res.send(result)
        }
    } catch (error) {
        res.status(500).json(err);
    }
}

const updateStudent = async (req, res) => {
    try {
        const update = pickProfile(req.body);
        const isAdmin = req.auth && req.auth.role === 'Admin';
        // a student editing their own record cannot change name, roll number or year
        if (!isAdmin) {
            delete update.name;
            delete update.rollNum;
            delete update.sclassName;
        }
        const problem = validateProfile(update);
        if (problem) return res.send({ message: problem });

        const current = await Student.findById(req.params.id);
        if (!current) return res.send({ message: 'Student not found' });

        if (isAdmin && (update.rollNum !== undefined || update.sclassName !== undefined || update.name !== undefined)) {
            if (update.name === undefined && req.body.name !== undefined) delete update.name;
            const rollNum = update.rollNum !== undefined ? Number(update.rollNum) : current.rollNum;
            const sclassName = update.sclassName !== undefined ? update.sclassName : current.sclassName;
            if (!rollNum) return res.send({ message: 'Roll number must be a number' });

            // the year must belong to this admin's college
            const year = await Sclass.findOne({ _id: sclassName, school: current.school });
            if (!year) return res.send({ message: 'Please choose a valid year' });

            const clash = await Student.findOne({ _id: { $ne: current._id }, school: current.school, rollNum, sclassName });
            if (clash) return res.send({ message: 'Another student in this year already has that roll number' });
        }

        if (req.body.password) {
            const salt = await bcrypt.genSalt(10)
            update.password = await bcrypt.hash(req.body.password, salt)
        }

        // undefined values mean "clear this field"
        const set = {}, unset = {};
        Object.keys(update).forEach((k) => (update[k] === undefined ? (unset[k] = '') : (set[k] = update[k])));
        // admin moved the student to another year and asked to start clean
        if (isAdmin && req.body.clearRecords === true && update.sclassName !== undefined
            && String(update.sclassName) !== String(current.sclassName)) {
            set.attendance = [];
            set.examResult = [];
        }
        const ops = {};
        if (Object.keys(set).length) ops.$set = set;
        if (Object.keys(unset).length) ops.$unset = unset;

        let result = await Student.findByIdAndUpdate(req.params.id, ops, { new: true, runValidators: true });

        // keep the college list in step with the corrected roll number / year / name
        if (isAdmin) {
            const sync = {};
            if (update.rollNum !== undefined) sync.rollNum = Number(update.rollNum);
            if (update.sclassName !== undefined) sync.sclassName = update.sclassName;
            if (update.name !== undefined) { sync.name = update.name; sync.nameKey = normName(update.name); }
            if (Object.keys(sync).length) await Roster.updateMany({ type: 'Student', claimedBy: req.params.id }, { $set: sync });
        }

        result.password = undefined;
        res.send(result)
    } catch (error) {
        if (error.name === 'ValidationError') return res.send({ message: error.message });
        res.status(500).json(error);
    }
}

const updateExamResult = async (req, res) => {
    const { subName, marksObtained } = req.body;

    try {
        const student = await Student.findById(req.params.id);

        if (!student) {
            return res.send({ message: 'Student not found' });
        }

        const existingResult = student.examResult.find(
            (result) => result.subName.toString() === subName
        );
        const outOf = req.body.outOf !== undefined ? Number(req.body.outOf) : (existingResult ? existingResult.outOf : 100);
        const marks = Number(marksObtained);
        if (!(outOf > 0)) return res.send({ message: '"Out of" must be more than 0' });
        if (Number.isNaN(marks) || marks < 0 || marks > outOf) return res.send({ message: `Marks must be between 0 and ${outOf}` });

        if (existingResult) {
            existingResult.marksObtained = marks;
            existingResult.outOf = outOf;
        } else {
            student.examResult.push({ subName, marksObtained: marks, outOf });
        }

        const result = await student.save();
        return res.send(result);
    } catch (error) {
        res.status(500).json(error);
    }
};

// ---- Internal marks for a whole year at once ----

const getMarksSheet = async (req, res) => {
    const { classId, subjectId } = req.params;
    try {
        const students = await Student.find({ sclassName: classId, passedOut: { $ne: true } }).sort({ rollNum: 1 });
        if (students.length === 0) return res.send({ message: 'No students found' });

        let outOf = null;
        const sheet = students.map((st) => {
            const r = st.examResult.find((x) => x.subName && x.subName.toString() === subjectId);
            if (r && outOf === null) outOf = r.outOf;
            return { _id: st._id, name: st.name, rollNum: st.rollNum, marksObtained: r ? r.marksObtained : null };
        });
        res.send({ outOf, students: sheet });
    } catch (error) {
        res.status(500).json(error);
    }
};

const bulkMarks = async (req, res) => {
    const { subName, records } = req.body;
    const outOf = Number(req.body.outOf);
    try {
        if (!subName || !Array.isArray(records)) return res.send({ message: 'Subject and marks are required' });
        if (!(outOf > 0)) return res.send({ message: 'Enter the total marks ("Out of")' });

        // check everything first, so nothing is half saved
        for (const rec of records) {
            if (rec.marksObtained === '' || rec.marksObtained === null || rec.marksObtained === undefined) continue;
            const m = Number(rec.marksObtained);
            if (Number.isNaN(m) || m < 0 || m > outOf) return res.send({ message: `Marks must be between 0 and ${outOf}` });
        }

        let saved = 0;
        for (const rec of records) {
            if (rec.marksObtained === '' || rec.marksObtained === null || rec.marksObtained === undefined) continue;
            const student = await Student.findById(rec.studentId);
            if (!student) continue;
            const existing = student.examResult.find((x) => x.subName && x.subName.toString() === subName);
            if (existing) {
                existing.marksObtained = Number(rec.marksObtained);
                existing.outOf = outOf;
            } else {
                student.examResult.push({ subName, marksObtained: Number(rec.marksObtained), outOf });
            }
            await student.save();
            saved++;
        }
        res.send({ saved });
    } catch (error) {
        res.status(500).json(error);
    }
};

const studentAttendance = async (req, res) => {
    const { subName, status, date } = req.body;

    try {
        const student = await Student.findById(req.params.id);

        if (!student) {
            return res.send({ message: 'Student not found' });
        }

        const existingAttendance = student.attendance.find(
            (a) =>
                a.date.toDateString() === new Date(date).toDateString() &&
                a.subName.toString() === subName
        );

        if (existingAttendance) {
            existingAttendance.status = status;
        } else {
            student.attendance.push({ date, status, subName });
        }

        const result = await student.save();
        return res.send(result);
    } catch (error) {
        res.status(500).json(error);
    }
};

const clearAllStudentsAttendanceBySubject = async (req, res) => {
    const subName = req.params.id;

    try {
        const result = await Student.updateMany(
            { 'attendance.subName': subName },
            { $pull: { attendance: { subName } } }
        );
        return res.send(result);
    } catch (error) {
        res.status(500).json(error);
    }
};

const clearAllStudentsAttendance = async (req, res) => {
    const schoolId = req.params.id

    try {
        const result = await Student.updateMany(
            { school: schoolId },
            { $set: { attendance: [] } }
        );

        return res.send(result);
    } catch (error) {
        res.status(500).json(error);
    }
};

const removeStudentAttendanceBySubject = async (req, res) => {
    const studentId = req.params.id;
    const subName = req.body.subId

    try {
        const result = await Student.updateOne(
            { _id: studentId },
            { $pull: { attendance: { subName: subName } } }
        );

        return res.send(result);
    } catch (error) {
        res.status(500).json(error);
    }
};


const removeStudentAttendance = async (req, res) => {
    const studentId = req.params.id;

    try {
        const result = await Student.updateOne(
            { _id: studentId },
            { $set: { attendance: [] } }
        );

        return res.send(result);
    } catch (error) {
        res.status(500).json(error);
    }
};


// ---- Tick-mark attendance (whole class at once) ----

const getAttendanceSheet = async (req, res) => {
    const { classId, subjectId } = req.params;
    const date = new Date(req.query.date || Date.now());

    try {
        const subject = await Subject.findById(subjectId);
        if (!subject) return res.send({ message: 'Subject not found' });

        const students = await Student.find({ sclassName: classId, passedOut: { $ne: true } }).sort({ rollNum: 1 });
        if (students.length === 0) return res.send({ message: 'No students found' });

        const sessions = parseInt(subject.sessions) || 0;
        const sheet = students.map((student) => {
            const forSubject = student.attendance.filter((a) => a.subName.toString() === subjectId);
            const today = forSubject.find((a) => a.date.toDateString() === date.toDateString());
            const present = forSubject.filter((a) => a.status === 'Present').length;
            return {
                _id: student._id,
                name: student.name,
                rollNum: student.rollNum,
                status: today ? today.status : null,
                present,
                marked: forSubject.length,
                percentage: forSubject.length > 0 ? Number(((present / forSubject.length) * 100).toFixed(1)) : 0,
            };
        });

        // every date on which attendance was taken for this subject (newest first)
        const dateSet = new Set();
        students.forEach((st) => st.attendance.forEach((a) => {
            if (a.subName.toString() === subjectId) dateSet.add(a.date.toISOString().slice(0, 10));
        }));
        const markedDates = Array.from(dateSet).sort().reverse();

        res.send({ sessions, markedDates, students: sheet });
    } catch (error) {
        res.status(500).json(error);
    }
};

const bulkAttendance = async (req, res) => {
    const { subName, date, records } = req.body;

    try {
        if (!subName || !date || !Array.isArray(records)) {
            return res.send({ message: 'Subject, date and attendance records are required' });
        }
        const subject = await Subject.findById(subName);
        if (!subject) return res.send({ message: 'Subject not found' });

        const day = new Date(date);
        let saved = 0;

        for (const record of records) {
            if (!['Present', 'Absent'].includes(record.status)) continue;
            const student = await Student.findById(record.studentId);
            if (!student) continue;

            const existing = student.attendance.find(
                (a) => a.date.toDateString() === day.toDateString() && a.subName.toString() === subName
            );

            if (existing) {
                existing.status = record.status;
            } else {
                student.attendance.push({ date: day, status: record.status, subName });
            }
            await student.save();
            saved++;
        }

        res.send({ saved });
    } catch (error) {
        res.status(500).json(error);
    }
};

module.exports = {
    getMarksSheet,
    bulkMarks,
    getPassedOut,
    newSession,
    getAttendanceSheet,
    bulkAttendance,
    studentRegister,
    studentLogIn,
    getStudents,
    getStudentDetail,
    deleteStudents,
    deleteStudent,
    updateStudent,
    studentAttendance,
    deleteStudentsByClass,
    updateExamResult,

    clearAllStudentsAttendanceBySubject,
    clearAllStudentsAttendance,
    removeStudentAttendanceBySubject,
    removeStudentAttendance,
};