import { useSelector } from 'react-redux';

// A faculty can teach several subjects (even in different years).
// The subject chosen in the top bar is the "active" one; every faculty page uses it.
export const useTeacherSubject = () => {
    const { currentUser, activeSubjectId } = useSelector((state) => state.user);

    let subjects = [];
    if (currentUser && currentUser.teachSubjects && currentUser.teachSubjects.length > 0) {
        subjects = currentUser.teachSubjects;
    } else if (currentUser && currentUser.teachSubject && currentUser.teachSubject._id) {
        // accounts saved before multi-subject support
        subjects = [{ ...currentUser.teachSubject, sclassName: currentUser.teachSclass }];
    }

    const subject = subjects.find((s) => s._id === activeSubjectId) || subjects[0] || null;
    return {
        subjects,
        subject,
        subjectId: subject ? subject._id : undefined,
        subjectName: subject ? subject.subName : undefined,
        classId: subject && subject.sclassName ? subject.sclassName._id : undefined,
        className: subject && subject.sclassName ? subject.sclassName.sclassName : undefined,
    };
};
