import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { getTeacherDetails } from '../../../redux/teacherRelated/teacherHandle';
import { useParams } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { Alert, Box, Button, Chip, Container, MenuItem, Paper, TextField, Typography } from '@mui/material';
import PersonalInfoCard from '../../../components/PersonalInfoCard';
import ProfilePhoto from '../../../components/ProfilePhoto';

const BASE = process.env.REACT_APP_BASE_URL;

// Admin view of one faculty: photo, details, and the subjects they teach (one or many)
const TeacherDetails = () => {
    const params = useParams();
    const dispatch = useDispatch();
    const { loading, teacherDetails } = useSelector((state) => state.teacher);
    const { currentUser } = useSelector((state) => state.user);
    const teacherID = params.id;

    const [years, setYears] = useState([]);
    const [yearId, setYearId] = useState('');
    const [freeSubjects, setFreeSubjects] = useState([]);
    const [subjectId, setSubjectId] = useState('');
    const [notice, setNotice] = useState(null);

    const reload = () => dispatch(getTeacherDetails(teacherID));

    useEffect(() => { reload(); /* eslint-disable-next-line */ }, [dispatch, teacherID]);

    useEffect(() => {
        axios.get(`${BASE}/SclassList/${currentUser._id}`)
            .then((res) => setYears(Array.isArray(res.data) ? res.data : []))
            .catch(() => setYears([]));
    }, [currentUser._id]);

    useEffect(() => {
        setFreeSubjects([]);
        setSubjectId('');
        if (!yearId) return;
        axios.get(`${BASE}/FreeSubjectList/${yearId}`)
            .then((res) => setFreeSubjects(Array.isArray(res.data) ? res.data : []))
            .catch(() => setFreeSubjects([]));
    }, [yearId, teacherDetails]);

    const addSubject = async () => {
        try {
            const res = await axios.put(`${BASE}/TeacherSubject`, { teacherId: teacherID, teachSubject: subjectId });
            if (res.data && res.data._id) { setNotice({ severity: 'success', text: 'Subject added.' }); setSubjectId(''); reload(); }
            else setNotice({ severity: 'error', text: res.data?.message || 'Could not add the subject.' });
        } catch (e) { setNotice({ severity: 'error', text: 'Network error.' }); }
    };

    const removeSubject = async (id) => {
        if (!window.confirm('Remove this subject from the faculty?')) return;
        try {
            await axios.put(`${BASE}/TeacherSubjectRemove`, { teacherId: teacherID, subjectId: id });
            reload();
        } catch (e) { setNotice({ severity: 'error', text: 'Network error.' }); }
    };

    if (loading) return <div>Loading...</div>;
    const subjects = teacherDetails?.teachSubjects || [];

    return (
        <Container maxWidth="md" sx={{ py: 2 }}>
            <Typography variant="h4" align="center" gutterBottom>Faculty Details</Typography>
            {teacherDetails && teacherDetails._id && (
                <Paper sx={{ p: 2, textAlign: 'center', mb: 2 }}>
                    <ProfilePhoto role="Teacher" user={teacherDetails} onSaved={reload} />
                    <Typography variant="h5" sx={{ mt: 1 }}>{teacherDetails.name}</Typography>
                </Paper>
            )}

            <Paper sx={{ p: 2 }}>
                <Typography variant="h6" gutterBottom>Subjects taught</Typography>
                {notice && <Alert severity={notice.severity} sx={{ mb: 1 }} onClose={() => setNotice(null)}>{notice.text}</Alert>}
                {subjects.length === 0 && <Typography color="text.secondary">No subject yet.</Typography>}
                <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', mb: 2 }}>
                    {subjects.map((s) => (
                        <Chip key={s._id} label={`${s.subName} (${s.sclassName?.sclassName})`} onDelete={() => removeSubject(s._id)} />
                    ))}
                </Box>
                <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', alignItems: 'center' }}>
                    <TextField select size="small" label="Year" value={yearId} onChange={(e) => setYearId(e.target.value)} sx={{ minWidth: 160 }}>
                        {years.map((y) => <MenuItem key={y._id} value={y._id}>{y.sclassName}</MenuItem>)}
                    </TextField>
                    <TextField select size="small" label="Free subject" value={subjectId} onChange={(e) => setSubjectId(e.target.value)}
                        disabled={!yearId} sx={{ minWidth: 220 }} helperText={yearId && freeSubjects.length === 0 ? 'No free subject in this year' : ''}>
                        {freeSubjects.map((s) => <MenuItem key={s._id} value={s._id}>{s.subName}</MenuItem>)}
                    </TextField>
                    <Button variant="contained" disabled={!subjectId} onClick={addSubject}>Add subject</Button>
                </Box>
            </Paper>

            {teacherDetails && teacherDetails._id && (
                <PersonalInfoCard role="Teacher" user={teacherDetails} onSaved={reload} />
            )}
        </Container>
    );
};

export default TeacherDetails;
