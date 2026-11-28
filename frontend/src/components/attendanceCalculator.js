export const calculateSubjectAttendancePercentage = (presentCount, totalSessions) => {
    if (totalSessions === 0 || presentCount === 0) {
        return 0;
    }
    const percentage = (presentCount / totalSessions) * 100;
    return percentage.toFixed(2); // Limit to two decimal places
};


// Classes actually held = days on which attendance was taken (present + absent).
// The subject's "planned classes" number is only informational, so it is not used for percentages.
export const groupAttendanceBySubject = (subjectAttendance) => {
    const attendanceBySubject = {};

    subjectAttendance.forEach((attendance) => {
        if (!attendance.subName) return;
        const subName = attendance.subName.subName;
        const subId = attendance.subName._id;

        if (!attendanceBySubject[subName]) {
            attendanceBySubject[subName] = {
                present: 0,
                absent: 0,
                sessions: 0,
                allData: [],
                subId: subId
            };
        }
        if (attendance.status === "Present") {
            attendanceBySubject[subName].present++;
        } else if (attendance.status === "Absent") {
            attendanceBySubject[subName].absent++;
        }
        attendanceBySubject[subName].sessions++;
        attendanceBySubject[subName].allData.push({
            date: attendance.date,
            status: attendance.status,
        });
    });
    return attendanceBySubject;
}

export const calculateOverallAttendancePercentage = (subjectAttendance) => {
    const records = (Array.isArray(subjectAttendance) ? subjectAttendance : []).filter((a) => a.subName);
    if (records.length === 0) return 0;
    const present = records.filter((a) => a.status === "Present").length;
    return (present / records.length) * 100;
};

// "Attended X of Y classes" for a student's attendance records.
// Pass subjectId to count only that subject (faculty view).
export const attendanceSummary = (attendance, subjectId) => {
    const records = (Array.isArray(attendance) ? attendance : []).filter((a) => {
        if (!subjectId) return true;
        const sub = a.subName && a.subName._id ? a.subName._id : a.subName;
        return String(sub) === String(subjectId);
    });
    const held = records.length;
    const present = records.filter((a) => a.status === 'Present').length;
    if (held === 0) return 'No classes yet';
    return `${present} of ${held} classes (${Math.round((present / held) * 100)}%)`;
};
