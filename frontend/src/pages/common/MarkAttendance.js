import React, { useCallback, useEffect, useMemo, useState } from 'react';
import axios from 'axios';
import { useSelector } from 'react-redux';
import {
    Alert, Box, Button, Checkbox, Chip, CircularProgress, IconButton, MenuItem, Paper, Table, TableBody,
    TableCell, TableContainer, TableHead, TableRow, TextField, Typography,
} from '@mui/material';
import SaveIcon from '@mui/icons-material/Save';
import ChevronLeftIcon from '@mui/icons-material/ChevronLeft';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import { BRAND } from '../../components/brand';
import { useTeacherSubject } from '../../hooks/useTeacherSubject';

const BASE = process.env.REACT_APP_BASE_URL;

// "YYYY-MM-DD" helpers that do not depend on the time zone
const todayStr = () => {
    const d = new Date();
    return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
};
const shiftDay = (dateStr, days) => {
    const d = new Date(`${dateStr}T00:00:00Z`);
    d.setUTCDate(d.getUTCDate() + days);
    return d.toISOString().slice(0, 10);
};
const pretty = (dateStr) =>
    new Date(`${dateStr}T00:00:00Z`).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });

/**
 * Tick-mark attendance for a whole year, one date at a time.
 *   mode "admin"   : admin picks year + subject
 *   mode "teacher" : the faculty's active subject (top bar) is used
 * Ticked = Present, unticked = Absent. Use the arrows to go to the previous / next day.
 */
const MarkAttendance = ({ mode }) => {
    const { currentUser } = useSelector((state) => state.user);
    const teacher = useTeacherSubject();
    const isAdmin = mode === 'admin';

    const [years, setYears] = useState([]);
    const [subjects, setSubjects] = useState([]);
    const [adminClassId, setAdminClassId] = useState('');
    const [adminSubjectId, setAdminSubjectId] = useState('');
    const [date, setDate] = useState(todayStr());

    const classId = isAdmin ? adminClassId : teacher.classId;
    const subjectId = isAdmin ? adminSubjectId : teacher.subjectId;

    const [sheet, setSheet] = useState(null);      // { markedDates, students }
    const [ticks, setTicks] = useState({});        // studentId -> true (present) / false (absent)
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
        setSubjects([]);
        setAdminSubjectId('');
        setSheet(null);
        if (!adminClassId) return;
        axios.get(`${BASE}/ClassSubjects/${adminClassId}`)
            .then((res) => setSubjects(Array.isArray(res.data) ? res.data : []))
            .catch(() => setSubjects([]));
    }, [isAdmin, adminClassId]);

    const loadSheet = useCallback(async () => {
        if (!classId || !subjectId || !date) return;
        setLoading(true);
        try {
            const res = await axios.get(`${BASE}/AttendanceSheet/${classId}/${subjectId}`, { params: { date } });
            if (res.data && Array.isArray(res.data.students)) {
                setSheet(res.data);
                const alreadyMarked = res.data.students.some((s) => s.status);
                const initial = {};
                // new date: everyone starts ticked, untick the absentees
                res.data.students.forEach((s) => { initial[s._id] = alreadyMarked ? s.status === 'Present' : true; });
                setTicks(initial);
            } else {
                setSheet(null);
                setNotice({ severity: 'info', text: res.data?.message || 'No students found in this year.' });
            }
        } catch (err) {
            setSheet(null);
            setNotice({ severity: 'error', text: 'Cannot load the attendance sheet.' });
        }
        setLoading(false);
    }, [classId, subjectId, date]);

    useEffect(() => { setNotice(null); loadSheet(); }, [loadSheet]);

    const students = sheet?.students || [];
    const alreadyMarked = students.some((s) => s.status);
    const presentCount = useMemo(() => students.filter((s) => ticks[s._id]).length, [students, ticks]);

    const toggle = (id) => setTicks((t) => ({ ...t, [id]: !t[id] }));
    const setAll = (value) => {
        const next = {};
        students.forEach((s) => { next[s._id] = value; });
        setTicks(next);
    };

    const save = async () => {
        setSaving(true);
        setNotice(null);
        try {
            const records = students.map((s) => ({ studentId: s._id, status: ticks[s._id] ? 'Present' : 'Absent' }));
            const res = await axios.post(`${BASE}/BulkAttendance`, { subName: subjectId, date, records });
            if (res.data && res.data.saved !== undefined) {
                await loadSheet();
                setNotice({ severity: 'success', text: `Saved for ${pretty(date)}: ${presentCount} present, ${students.length - presentCount} absent.` });
            } else {
                setNotice({ severity: 'error', text: res.data?.message || 'Could not save attendance.' });
            }
        } catch (err) {
            setNotice({ severity: 'error', text: 'Network error. Attendance was not saved.' });
        }
        setSaving(false);
    };

    const ready = classId && subjectId;

    return (
        <Box sx={{ p: { xs: 1, sm: 3 } }}>
            <Typography variant="h5" sx={{ mb: 2, color: BRAND.navy, fontWeight: 600 }}>
                Take Attendance
            </Typography>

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
                    <Typography>
                        <strong>{teacher.className}</strong> | {teacher.subjectName}
                    </Typography>
                )}

                <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                    <IconButton aria-label="Previous day" onClick={() => setDate(shiftDay(date, -1))}><ChevronLeftIcon /></IconButton>
                    <TextField size="small" type="date" value={date} onChange={(e) => e.target.value && setDate(e.target.value)}
                        InputLabelProps={{ shrink: true }} inputProps={{ max: todayStr() }} />
                    <IconButton aria-label="Next day" onClick={() => setDate(shiftDay(date, 1))} disabled={date >= todayStr()}><ChevronRightIcon /></IconButton>
                    <Button size="small" onClick={() => setDate(todayStr())} disabled={date === todayStr()}>Today</Button>
                </Box>
            </Paper>

            {notice && <Alert severity={notice.severity} sx={{ mb: 2 }} onClose={() => setNotice(null)}>{notice.text}</Alert>}

            {!ready && (
                <Alert severity="info">
                    {isAdmin ? 'Select a year and subject to start.' : 'No subject is assigned to you yet. Ask the admin.'}
                </Alert>
            )}

            {ready && loading && <Box sx={{ textAlign: 'center', py: 4 }}><CircularProgress /></Box>}

            {ready && !loading && sheet && (
                <>
                    {sheet.markedDates.length > 0 && (
                        <Box sx={{ mb: 2 }}>
                            <Typography variant="body2" color="text.secondary" sx={{ mb: 0.5 }}>Days already taken (tap to open):</Typography>
                            <Box sx={{ display: 'flex', gap: 0.5, flexWrap: 'wrap' }}>
                                {sheet.markedDates.slice(0, 12).map((d) => (
                                    <Chip key={d} size="small" label={pretty(d)} clickable onClick={() => setDate(d)}
                                        color={d === date ? 'primary' : 'default'} variant={d === date ? 'filled' : 'outlined'} />
                                ))}
                            </Box>
                        </Box>
                    )}

                    <Paper>
                        <Box sx={{ p: 2, display: 'flex', flexWrap: 'wrap', gap: 1.5, alignItems: 'center', justifyContent: 'space-between' }}>
                            <Box sx={{ display: 'flex', gap: 1, alignItems: 'center', flexWrap: 'wrap' }}>
                                <Chip color="success" label={`Present: ${presentCount}`} />
                                <Chip color="error" variant="outlined" label={`Absent: ${students.length - presentCount}`} />
                                <Chip variant="outlined" label={`Total: ${students.length}`} />
                                {alreadyMarked
                                    ? <Chip color="info" label="Saved earlier, you are editing" />
                                    : <Chip color="warning" label="Not saved yet" />}
                            </Box>
                            <Box sx={{ display: 'flex', gap: 1 }}>
                                <Button size="small" variant="outlined" onClick={() => setAll(true)}>Tick all</Button>
                                <Button size="small" variant="outlined" onClick={() => setAll(false)}>Untick all</Button>
                            </Box>
                        </Box>
                        {!alreadyMarked && (
                            <Typography variant="body2" color="text.secondary" sx={{ px: 2, pb: 1 }}>
                                Everyone is ticked as present. Untick the absent students, then press Save.
                            </Typography>
                        )}

                        <TableContainer>
                            <Table size="small">
                                <TableHead>
                                    <TableRow>
                                        <TableCell padding="checkbox" align="center">Present</TableCell>
                                        <TableCell>Roll No.</TableCell>
                                        <TableCell>Name</TableCell>
                                        <TableCell align="right">Classes attended</TableCell>
                                        <TableCell align="right">%</TableCell>
                                    </TableRow>
                                </TableHead>
                                <TableBody>
                                    {students.map((s) => (
                                        <TableRow key={s._id} hover onClick={() => toggle(s._id)} sx={{ cursor: 'pointer' }}>
                                            <TableCell padding="checkbox" align="center">
                                                <Checkbox checked={!!ticks[s._id]} color="success"
                                                    onClick={(e) => e.stopPropagation()} onChange={() => toggle(s._id)}
                                                    inputProps={{ 'aria-label': `Mark ${s.name} present` }} />
                                            </TableCell>
                                            <TableCell>{s.rollNum}</TableCell>
                                            <TableCell>{s.name}</TableCell>
                                            <TableCell align="right">{s.marked === 0 ? 'No classes yet' : `${s.present} of ${s.marked}`}</TableCell>
                                            <TableCell align="right">
                                                {s.marked > 0 && (
                                                    <Chip size="small" label={`${s.percentage}%`}
                                                        color={s.percentage >= 75 ? 'success' : 'error'} variant="outlined" />
                                                )}
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        </TableContainer>

                        <Box sx={{ p: 2, textAlign: 'right' }}>
                            <Button variant="contained" startIcon={<SaveIcon />} onClick={save} disabled={saving}
                                sx={{ background: BRAND.red, '&:hover': { background: BRAND.redDark } }}>
                                {saving ? 'Saving...' : `Save for ${pretty(date)}`}
                            </Button>
                        </Box>
                    </Paper>
                </>
            )}
        </Box>
    );
};

export default MarkAttendance;
