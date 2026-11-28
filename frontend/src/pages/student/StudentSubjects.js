import React, { useEffect, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux';
import { getClassDetails, getSubjectList } from '../../redux/sclassRelated/sclassHandle';
import { Box, BottomNavigation, BottomNavigationAction, Container, Paper, Table, TableBody, TableHead, Typography } from '@mui/material';
import { getUserDetails } from '../../redux/userRelated/userHandle';
import CustomBarChart from '../../components/CustomBarChart'

import InsertChartIcon from '@mui/icons-material/InsertChart';
import InsertChartOutlinedIcon from '@mui/icons-material/InsertChartOutlined';
import TableChartIcon from '@mui/icons-material/TableChart';
import TableChartOutlinedIcon from '@mui/icons-material/TableChartOutlined';
import { StyledTableCell, StyledTableRow } from '../../components/styles';

const StudentSubjects = () => {

    const dispatch = useDispatch();
    const { subjectsList, sclassDetails } = useSelector((state) => state.sclass);
    const { userDetails, currentUser, loading, response, error } = useSelector((state) => state.user);

    useEffect(() => {
        dispatch(getUserDetails(currentUser._id, "Student"));
    }, [dispatch, currentUser._id])

    if (response) { console.log(response) }
    else if (error) { console.log(error) }

    const [subjectMarks, setSubjectMarks] = useState([]);
    const [selectedSection, setSelectedSection] = useState('table');

    useEffect(() => {
        if (userDetails) {
            setSubjectMarks(userDetails.examResult || []);
        }
    }, [userDetails])

    // the year name and its subjects are always loaded
    useEffect(() => {
        if (!currentUser.sclassName?._id) return;
        dispatch(getClassDetails(currentUser.sclassName._id, "Sclass"));
        dispatch(getSubjectList(currentUser.sclassName._id, "ClassSubjects"));
    }, [dispatch, currentUser.sclassName]);

    const handleSectionChange = (event, newSection) => {
        setSelectedSection(newSection);
    };

    const renderTableSection = () => {
        return (
            <>
                <Typography variant="h5" align="center" gutterBottom>
                    Internal Marks (College)
                </Typography>
                <Table>
                    <TableHead>
                        <StyledTableRow>
                            <StyledTableCell>Subject</StyledTableCell>
                            <StyledTableCell>Marks</StyledTableCell>
                        </StyledTableRow>
                    </TableHead>
                    <TableBody>
                        {subjectMarks.map((result, index) => {
                            if (!result.subName || !result.marksObtained) {
                                return null;
                            }
                            return (
                                <StyledTableRow key={index}>
                                    <StyledTableCell>{result.subName.subName}</StyledTableCell>
                                    <StyledTableCell>{result.marksObtained}{result.outOf ? ` / ${result.outOf}` : ''}</StyledTableCell>
                                </StyledTableRow>
                            );
                        })}
                    </TableBody>
                </Table>
            </>
        );
    };

    const renderChartSection = () => {
        return <CustomBarChart chartData={subjectMarks} dataKey="marksObtained" />;
    };

    const renderClassDetailsSection = () => {
        const list = Array.isArray(subjectsList) ? subjectsList : [];
        return (
            <Container sx={{ mb: 3 }}>
                <Typography variant="h5" gutterBottom>
                    {(sclassDetails && sclassDetails.sclassName) || currentUser.sclassName?.sclassName}
                </Typography>
                <Typography variant="h6" gutterBottom>My subjects</Typography>
                {list.length === 0 && <Typography color="text.secondary">No subjects added for your year yet.</Typography>}
                {list.map((subject) => (
                    <Paper key={subject._id} variant="outlined" sx={{ p: 1.5, mb: 1 }}>
                        <Typography sx={{ fontWeight: 600 }}>{subject.subName}</Typography>
                        <Typography variant="body2" color="text.secondary">{subject.subCode}</Typography>
                    </Paper>
                ))}
            </Container>
        );
    };

    const hasMarks = subjectMarks && Array.isArray(subjectMarks) && subjectMarks.length > 0;

    return (
        <>
            {loading ? (
                <div>Loading...</div>
            ) : (
                <Box sx={{ pb: hasMarks ? 9 : 2, pt: 2 }}>
                    {renderClassDetailsSection()}
                    {hasMarks && (
                        <>
                            {selectedSection === 'table' && renderTableSection()}
                            {selectedSection === 'chart' && renderChartSection()}

                            <Paper sx={{ position: 'fixed', bottom: 0, left: 0, right: 0 }} elevation={3}>
                                <BottomNavigation value={selectedSection} onChange={handleSectionChange} showLabels>
                                    <BottomNavigationAction
                                        label="Table"
                                        value="table"
                                        icon={selectedSection === 'table' ? <TableChartIcon /> : <TableChartOutlinedIcon />}
                                    />
                                    <BottomNavigationAction
                                        label="Chart"
                                        value="chart"
                                        icon={selectedSection === 'chart' ? <InsertChartIcon /> : <InsertChartOutlinedIcon />}
                                    />
                                </BottomNavigation>
                            </Paper>
                        </>
                    )}
                </Box>
            )}
        </>
    );
};

export default StudentSubjects;