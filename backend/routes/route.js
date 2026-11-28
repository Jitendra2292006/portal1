const router = require('express').Router();
const { requireAuth, optionalAuth, requireRole, requireRoleOrSelf, requireAdmin } = require('../middleware/auth.js');

const { adminLogIn, getAdminDetail } = require('../controllers/admin-controller.js');
const { superAdminLogIn, listAdmins, createAdmin, setAdminDisabled, resetAdminPassword } = require('../controllers/superadmin-controller.js');
const { importRoster, listRoster, deleteRosterEntry, updateRosterEntry, checkRoster } = require('../controllers/roster-controller.js');
const { newCaptcha } = require('../middleware/loginGuard.js');
const { portalInfo } = require('../controllers/portal-controller.js');
const { setPhoto } = require('../controllers/photo-controller.js');
 const { rollPrefixes, updateSclass, sclassCreate, sclassList, deleteSclass, deleteSclasses, getSclassDetail, getSclassStudents } = require('../controllers/class-controller.js');
const { complainCreate, myComplains, complainList, complainReply } = require('../controllers/complain-controller.js');
const { noticeCreate, noticeList, deleteNotices, deleteNotice, updateNotice } = require('../controllers/notice-controller.js');
const {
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
    getAttendanceSheet,
    getPassedOut,
    getMarksSheet,
    bulkMarks,
    newSession,
    bulkAttendance } = require('../controllers/student_controller.js');
const { updateSubject, subjectCreate, classSubjects, deleteSubjectsByClass, getSubjectDetail, deleteSubject, freeSubjectList, allSubjects, deleteSubjects } = require('../controllers/subject-controller.js');
const { teacherRegister, teacherLogIn, getTeachers, getTeacherDetail, deleteTeachers, deleteTeachersByClass, deleteTeacher, updateTeacherSubject, teacherAttendance, updateTeacher, removeTeacherSubject, addMySubject } = require('../controllers/teacher-controller.js');
const { assignmentCreate, assignmentList, deleteAssignment } = require('../controllers/assignment-controller.js');
const { forgotPassword, resetPassword, changePassword } = require('../controllers/password-controller.js');

// Short names: who may call a route
const admin = requireAdmin;                              // Admin only
const staff = requireRole('Admin', 'Teacher');           // Admin or Faculty
const anyUser = requireAuth;                             // any logged-in user

/* ---------------- PUBLIC (no login needed) ---------------- */
// login, signup, password reset, and the lists the signup form needs
router.get('/PortalInfo', portalInfo);
// router.get('/RollPrefixes', rollPrefixes);
router.get('/Captcha', (req, res) => res.send(newCaptcha()));
router.post('/SuperAdminLogin', superAdminLogIn);
router.post('/AdminLogin', adminLogIn);
router.post('/StudentLogin', studentLogIn);
router.post('/TeacherLogin', teacherLogIn);
// signup needs the person to be in the college's list (a logged-in admin adding someone does not)
router.post('/CheckRoster', checkRoster);
router.post('/StudentReg', optionalAuth, studentRegister);
router.post('/TeacherReg', optionalAuth, teacherRegister);
router.post('/ForgotPassword', forgotPassword);
router.post('/ResetPassword', resetPassword);
router.get('/SclassList/:id', sclassList);
router.get('/FreeSubjectList/:id', freeSubjectList);

/* ---------------- ADMIN ---------------- */
// college lists of students (roll no. + name) and faculty (email) who may sign up
router.post('/RosterImport', admin, importRoster);
router.get('/Roster/:type', admin, listRoster);
router.put('/RosterEntry/:id', admin, updateRosterEntry);
router.delete('/RosterEntry/:id', admin, deleteRosterEntry);

/* ---------------- SUPER ADMIN ---------------- */
const superAdmin = requireRole('SuperAdmin');
router.get('/Admins', superAdmin, listAdmins);
router.post('/AdminCreate', superAdmin, createAdmin);
router.put('/AdminDisable/:id', superAdmin, setAdminDisabled);
router.put('/AdminPassword/:id', superAdmin, resetAdminPassword);

router.put('/ChangePassword', anyUser, changePassword);

// profile picture (self, or admin for students/faculty)
router.put('/Photo/:role/:id', anyUser, setPhoto);
router.get('/Admin/:id', requireRoleOrSelf('Admin'), getAdminDetail);

/* ---------------- STUDENT ---------------- */
router.get('/Students/:id', admin, getStudents);
router.get('/PassedOut', admin, getPassedOut);
router.post('/NewSession', admin, newSession);
router.get('/Student/:id', requireRoleOrSelf('Student', 'Admin', 'Teacher'), getStudentDetail);

router.delete('/Students/:id', admin, deleteStudents);
router.delete('/StudentsClass/:id', admin, deleteStudentsByClass);
router.delete('/Student/:id', admin, deleteStudent);

router.put('/Student/:id', requireRoleOrSelf('Student', 'Admin'), updateStudent);
router.put('/UpdateExamResult/:id', staff, updateExamResult);
router.get('/MarksSheet/:classId/:subjectId', staff, getMarksSheet);
router.post('/BulkMarks', staff, bulkMarks);

router.put('/StudentAttendance/:id', staff, studentAttendance);
router.put('/RemoveAllStudentsSubAtten/:id', admin, clearAllStudentsAttendanceBySubject);
router.put('/RemoveAllStudentsAtten/:id', admin, clearAllStudentsAttendance);
router.put('/RemoveStudentSubAtten/:id', staff, removeStudentAttendanceBySubject);
router.put('/RemoveStudentAtten/:id', staff, removeStudentAttendance);

// Tick-mark attendance for a whole year
router.get('/AttendanceSheet/:classId/:subjectId', staff, getAttendanceSheet);
router.post('/BulkAttendance', staff, bulkAttendance);

/* ---------------- FACULTY ---------------- */
router.get('/Teachers/:id', admin, getTeachers);
router.get('/Teacher/:id', requireRoleOrSelf('Teacher', 'Admin'), getTeacherDetail);

router.delete('/Teachers/:id', admin, deleteTeachers);
router.delete('/TeachersClass/:id', admin, deleteTeachersByClass);
router.delete('/Teacher/:id', admin, deleteTeacher);

router.put('/TeacherSubject', admin, updateTeacherSubject);
router.put('/Teacher/:id', requireRoleOrSelf('Teacher', 'Admin'), updateTeacher);
router.put('/TeacherSubjectRemove', admin, removeTeacherSubject);
router.put('/MySubject', requireRole('Teacher'), addMySubject);

router.post('/TeacherAttendance/:id', admin, teacherAttendance);

/* ---------------- NOTICES & COMPLAINS ---------------- */
router.post('/NoticeCreate', admin, noticeCreate);
router.get('/NoticeList/:id', anyUser, noticeList);
router.delete('/Notices/:id', admin, deleteNotices);
router.delete('/Notice/:id', admin, deleteNotice);
router.put('/Notice/:id', admin, updateNotice);

router.post('/ComplainCreate', anyUser, complainCreate);
router.get('/MyComplains', anyUser, myComplains);
router.get('/ComplainList/:id', requireRoleOrSelf('Admin'), complainList);
router.put('/ComplainReply/:id', admin, complainReply);

/* ---------------- YEARS (classes) ---------------- */
router.post('/SclassCreate', admin, sclassCreate);
router.get('/Sclass/:id', anyUser, getSclassDetail);
router.get('/Sclass/Students/:id', staff, getSclassStudents);
router.delete('/Sclasses/:id', admin, deleteSclasses);
router.put('/Sclass/:id', admin, updateSclass);
router.delete('/Sclass/:id', admin, deleteSclass);

/* ---------------- SUBJECTS ---------------- */
router.post('/SubjectCreate', admin, subjectCreate);
router.get('/AllSubjects/:id', admin, allSubjects);
router.get('/ClassSubjects/:id', anyUser, classSubjects);
router.get('/Subject/:id', anyUser, getSubjectDetail);
router.put('/Subject/:id', admin, updateSubject);
router.delete('/Subject/:id', admin, deleteSubject);
router.delete('/Subjects/:id', admin, deleteSubjects);
router.delete('/SubjectsClass/:id', admin, deleteSubjectsByClass);

/* ---------------- ASSIGNMENTS ---------------- */
router.post('/AssignmentCreate', staff, assignmentCreate);
router.get('/AssignmentList/:id', anyUser, assignmentList);
router.delete('/Assignment/:id', staff, deleteAssignment);

module.exports = router;
