import { useEffect } from "react";
import * as React from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom'
import { getClassStudents } from "../../redux/sclassRelated/sclassHandle";
import { Paper, Box, Typography, Button } from '@mui/material';
import { BlackButton, BlueButton} from "../../components/buttonStyles";
import { attendanceSummary } from "../../components/attendanceCalculator";
import { useTeacherSubject } from "../../hooks/useTeacherSubject";
import TableTemplate from "../../components/TableTemplate";

const TeacherClassDetails = () => {
    const navigate = useNavigate()
    const dispatch = useDispatch();
    const { sclassStudents, loading, error, getresponse } = useSelector((state) => state.sclass);

    const { currentUser } = useSelector((state) => state.user);
    const { classId: classID, subjectId: subjectID, subjectName, className } = useTeacherSubject()

    useEffect(() => {
        dispatch(getClassStudents(classID));
    }, [dispatch, classID])

    if (error) {
        console.log(error)
    }

    const studentColumns = [
        { id: 'name', label: 'Name', minWidth: 170 },
        { id: 'rollNum', label: 'Roll Number', minWidth: 100 },
        { id: 'attended', label: 'Classes attended', minWidth: 200 },
    ]

    const studentRows = sclassStudents.map((student) => {
        return {
            name: student.name,
            rollNum: student.rollNum,
            attended: attendanceSummary(student.attendance, subjectID),
            id: student._id,
        };
    })

    // Attendance is taken for the whole year from the "Take Attendance" page, so only View and Marks are per student
    const StudentsButtonHaver = ({ row }) => (
        <>
            <BlueButton variant="contained" onClick={() => navigate("/Teacher/class/student/" + row.id)}>
                View
            </BlueButton>
            <BlackButton variant="contained" onClick={() => navigate(`/Teacher/class/student/marks/${row.id}/${subjectID}`)}>
                Add Internal Marks
            </BlackButton>
        </>
    );

    return (
        <>
            {loading ? (
                <div>Loading...</div>
            ) : (
                <>
                    <Typography variant="h4" align="center" gutterBottom>
                        {className} | {subjectName}
                    </Typography>
                    <Box sx={{ display: 'flex', justifyContent: 'flex-end', mb: 2 }}>
                        <Button variant="contained" onClick={() => navigate('/Teacher/attendance')}>
                            Take Attendance (tick marks)
                        </Button>
                    </Box>
                    {getresponse ? (
                        <>
                            <Box sx={{ display: 'flex', justifyContent: 'flex-end', marginTop: '16px' }}>
                                No Students Found
                            </Box>
                        </>
                    ) : (
                        <Paper sx={{ width: '100%', overflow: 'hidden' }}>
                            <Typography variant="h5" gutterBottom>
                                Students List:
                            </Typography>

                            {Array.isArray(sclassStudents) && sclassStudents.length > 0 &&
                                <TableTemplate buttonHaver={StudentsButtonHaver} columns={studentColumns} rows={studentRows} />
                            }
                        </Paper>
                    )}
                </>
            )}
        </>
    );
};

export default TeacherClassDetails;