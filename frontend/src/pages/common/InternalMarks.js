import React, { useCallback, useEffect, useState } from 'react';
import axios from 'axios';
import { useSelector } from 'react-redux';
import {
    Alert, Box, Button, Chip, CircularProgress, MenuItem, Paper, Table, TableBody, TableCell, TableContainer,
    TableHead, TableRow, TextField, Typography,
} from '@mui/material';
import SaveIcon from '@mui/icons-material/Save';
import { BRAND } from '../../components/brand';
import { useTeacherSubject } from '../../hooks/useTeacherSubject';

const BASE = process.env.REACT_APP_BASE_URL;

/**
 * Internal marks of a whole year for one subject.
 * "Out of" is the total of this test (30, 70, 100 ...); then the marks of each student.
 *   mode "admin": admin picks year + subject      mode "teacher": the active subject in the top bar
 */
const InternalMarks = ({ mode }) => {
    const { currentUser } = useSelector((state) => state.user);
    const teacher = useTeacherSubject();
    const isAdmin = mode === 'admin';

    const [years, setYears] = useState([]);
    const [subjects, setSubjects] = useState([]);
    const [adminClassId, setAdminClassId] = useState('');
    const [adminSubjectId, setAdminSubjectId] = useState('');
    const classId = isAdmin ? adminClassId : teacher.classId;
    const subjectId = isAdmin ? adminSubjectId : teacher.subjectId;

    const [students, setStudents] = useState(null);
    const [marks, setMarks] = useState({});        // studentId -> text typed
    const [outOf, setOutOf] = useState('100');
    const [loading, setLoading] = useState(false);
    const [saving, setSaving] = useState(false);
    const [notice, setNotice] = useState(null);

    useEffect(() => {
        if (!isAdmin) return;
        axios.get(`${BASE}/SclassList/${currentUser._id}`)
            .then((res) => setYears(Array.isArray(res.data) ? res.data : []))
            .catch(() => setNotice({ severity: 'error', text: 'Cannot load years.' }));
    }, [isAdmin, currentUser._id]);

    useEffect(() => {
        if (!isAdmin) return;
        setSubjects([]); setAdminSubjectId(''); setStudents(null);
        if (!adminClassId) return;
        axios.get(`${BASE}/ClassSubjects/${adminClassId}`)
            .then((res) => setSubjects(Array.isArray(res.data) ? res.data : []))
            .catch(() => setSubjects([]));
    }, [isAdmin, adminClassId]);

    const load = useCallback(async () => {
        if (!classId || !subjectId) return;
        setLoading(true);
        try {
            const res = await axios.get(`${BASE}/MarksSheet/${classId}/${subjectId}`);
            if (res.data && Array.isArray(res.data.students)) {
                setStudents(res.data.students);
                const m = {};
                res.data.students.forEach((s) => { m[s._id] = s.marksObtained === null ? '' : String(s.marksObtained); });
                setMarks(m);
                setOutOf(String(res.data.outOf || 100));
            } else {
                setStudents(null);
                setNotice({ severity: 'info', text: res.data?.message || 'No students found in this year.' });
            }
        } catch (e) { setStudents(null); setNotice({ severity: 'error', text: 'Cannot load the marks sheet.' }); }
        setLoading(false);
    }, [classId, subjectId]);

    useEffect(() => { setNotice(null); load(); }, [load]);

    const total = Number(outOf);
    const bad = (value) => value !== '' && (Number.isNaN(Number(value)) || Number(value) < 0 || Number(value) > total);
    const anyBad = students && students.some((s) => bad(marks[s._id] ?? ''));
    const filled = students ? students.filter((s) => (marks[s._id] ?? '') !== '').length : 0;

    const save = async () => {
        setSaving(true);
        setNotice(null);
        try {
            const records = students.map((s) => ({ studentId: s._id, marksObtained: marks[s._id] ?? '' }));
            const res = await axios.post(`${BASE}/BulkMarks`, { subName: subjectId, outOf: total, records });
            if (res.data && res.data.saved !== undefined) {
                setNotice({ severity: 'success', text: `Saved marks of ${res.data.saved} student(s), out of ${total}.` });
                load();
            } else {
                setNotice({ severity: 'error', text: res.data?.message || 'Could not save.' });
            }
        } catch (e) { setNotice({ severity: 'error', text: 'Network error. Marks were not saved.' }); }
        setSaving(false);
    };

    const ready = classId && subjectId;

    return (
        <Box sx={{ p: { xs: 1, sm: 3 } }}>
            <Typography variant="h5" sx={{ mb: 2, color: BRAND.navy, fontWeight: 600 }}>Internal Marks (College)</Typography>

            <Paper sx={{ p: 2, mb: 2, display: 'flex', flexWrap: 'wrap', gap: 2, alignItems: 'center' }}>
                {isAdmin ? (
                    <>
                        <TextField select size="small" label="Year" value={adminClassId} onChange={(e) => setAdminClassId(e.target.value)} sx={{ minWidth: 170 }}>
                            {years.map((y) => <MenuItem key={y._id} value={y._id}>{y.sclassName}</MenuItem>)}
                        </TextField>
                        <TextField select size="small" label="Subject" value={adminSubjectId} onChange={(e) => setAdminSubjectId(e.target.value)}
                            disabled={!adminClassId} sx={{ minWidth: 210 }}
                            helperText={adminClassId && subjects.length === 0 ? 'No subjects in this year' : ''}>
                            {subjects.map((s) => <MenuItem key={s._id} value={s._id}>{s.subName}</MenuItem>)}
                        </TextField>
                    </>
                ) : (
                    <Typography><strong>{teacher.className}</strong> | {teacher.subjectName}</Typography>
                )}
            </Paper>

            {notice && <Alert severity={notice.severity} sx={{ mb: 2 }} onClose={() => setNotice(null)}>{notice.text}</Alert>}
            {!ready && <Alert severity="info">{isAdmin ? 'Select a year and subject to start.' : 'No subject is assigned to you yet. Ask the admin.'}</Alert>}
            {ready && loading && <Box sx={{ textAlign: 'center', py: 4 }}><CircularProgress /></Box>}

            {ready && !loading && students && (
                <Paper>
                    <Box sx={{ p: 2, display: 'flex', gap: 2, alignItems: 'center', flexWrap: 'wrap' }}>
                        <TextField size="small" type="number" label="This test is out of" value={outOf}
                            onChange={(e) => setOutOf(e.target.value)} inputProps={{ min: 1 }} sx={{ width: 190 }}
                            error={!(total > 0)} />
                        <Box sx={{ display: 'flex', gap: 0.5, flexWrap: 'wrap' }}>
                            {[10, 20, 30, 50, 70, 100].map((n) => (
                                <Chip key={n} size="small" label={n} clickable color={total === n ? 'primary' : 'default'} onClick={() => setOutOf(String(n))} />
                            ))}
                        </Box>
                        <Chip variant="outlined" label={`Filled: ${filled} / ${students.length}`} />
                    </Box>

                    <TableContainer>
                        <Table size="small">
                            <TableHead>
                                <TableRow>
                                    <TableCell>Roll No.</TableCell>
                                    <TableCell>Name</TableCell>
                                    <TableCell align="right">Marks (out of {total > 0 ? total : '?'})</TableCell>
                                </TableRow>
                            </TableHead>
                            <TableBody>
                                {students.map((s) => (
                                    <TableRow key={s._id}>
                                        <TableCell>{s.rollNum}</TableCell>
                                        <TableCell>{s.name}</TableCell>
                                        <TableCell align="right">
                                            <TextField size="small" type="number" value={marks[s._id] ?? ''}
                                                onChange={(e) => setMarks((m) => ({ ...m, [s._id]: e.target.value }))}
                                                inputProps={{ min: 0, max: total, step: 'any', style: { textAlign: 'right', width: 80 } }}
                                                error={bad(marks[s._id] ?? '')} />
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </TableContainer>

                    <Box sx={{ p: 2, textAlign: 'right' }}>
                        <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 1 }}>
                            Leave a box empty to skip that student. Marks cannot be more than {total > 0 ? total : 'the total'}.
                        </Typography>
                        <Button variant="contained" startIcon={<SaveIcon />} onClick={save} disabled={saving || anyBad || !(total > 0)}
                            sx={{ background: BRAND.red, '&:hover': { background: BRAND.redDark } }}>
                            {saving ? 'Saving...' : 'Save marks'}
                        </Button>
                    </Box>
                </Paper>
            )}
        </Box>
    );
};

export default InternalMarks;
