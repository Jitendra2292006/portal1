import React, { useCallback, useEffect, useState } from 'react';
import axios from 'axios';
import { useSelector } from 'react-redux';
import { useTeacherSubject } from '../../hooks/useTeacherSubject';
import {
    Alert, Box, Button, Chip, IconButton, Paper, TextField, Typography,
} from '@mui/material';
import DeleteIcon from '@mui/icons-material/Delete';
import { BRAND } from '../../components/brand';

const BASE = process.env.REACT_APP_BASE_URL;
const today = () => new Date().toISOString().slice(0, 10);

// Faculty: give assignments to their own year and subject
const TeacherAssignments = () => {
    const { currentUser } = useSelector((state) => state.user);
    const { classId, subjectId, subjectName, className } = useTeacherSubject();

    const [list, setList] = useState([]);
    const [form, setForm] = useState({ title: '', description: '', dueDate: '' });
    const [saving, setSaving] = useState(false);
    const [notice, setNotice] = useState(null);

    const load = useCallback(async () => {
        if (!classId || !subjectId) return;
        try {
            const res = await axios.get(`${BASE}/AssignmentList/${classId}`, { params: { subject: subjectId } });
            setList(Array.isArray(res.data) ? res.data : []);
        } catch (err) {
            setNotice({ severity: 'error', text: 'Cannot load assignments.' });
        }
    }, [classId, subjectId]);

    useEffect(() => { setList([]); load(); }, [load]);

    const change = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

    const submit = async (e) => {
        e.preventDefault();
        if (!form.title.trim() || !form.dueDate) {
            setNotice({ severity: 'error', text: 'Title and due date are required.' });
            return;
        }
        setSaving(true);
        try {
            const res = await axios.post(`${BASE}/AssignmentCreate`, {
                ...form, title: form.title.trim(), subject: subjectId, sclassName: classId,
                school: currentUser.school?._id, teacher: currentUser._id,
            });
            if (res.data && res.data._id) {
                setForm({ title: '', description: '', dueDate: '' });
                setNotice({ severity: 'success', text: 'Assignment given to the whole year.' });
                load();
            } else {
                setNotice({ severity: 'error', text: res.data?.message || 'Could not save.' });
            }
        } catch (err) {
            setNotice({ severity: 'error', text: 'Network error.' });
        }
        setSaving(false);
    };

    const remove = async (id) => {
        if (!window.confirm('Delete this assignment?')) return;
        try {
            await axios.delete(`${BASE}/Assignment/${id}`);
            load();
        } catch (err) {
            setNotice({ severity: 'error', text: 'Could not delete.' });
        }
    };

    if (!classId || !subjectId) {
        return <Alert severity="warning" sx={{ m: 3 }}>No year or subject is assigned to you yet. Ask the admin.</Alert>;
    }

    return (
        <Box sx={{ p: { xs: 1, sm: 3 }, maxWidth: 900 }}>
            <Typography variant="h5" sx={{ mb: 2, color: BRAND.navy, fontWeight: 600 }}>
                Assignments | {className} | {subjectName}
            </Typography>

            {notice && <Alert severity={notice.severity} sx={{ mb: 2 }} onClose={() => setNotice(null)}>{notice.text}</Alert>}

            <Paper component="form" onSubmit={submit} sx={{ p: 2, mb: 3, display: 'flex', flexDirection: 'column', gap: 2 }}>
                <Typography variant="h6">Give new assignment</Typography>
                <TextField label="Title" required value={form.title} onChange={change('title')} />
                <TextField label="Details / instructions" multiline minRows={3} value={form.description} onChange={change('description')} />
                <TextField label="Last date" type="date" required value={form.dueDate} onChange={change('dueDate')}
                    InputLabelProps={{ shrink: true }} inputProps={{ min: today() }} sx={{ maxWidth: 220 }} />
                <Box>
                    <Button type="submit" variant="contained" disabled={saving}
                        sx={{ background: BRAND.red, '&:hover': { background: BRAND.redDark } }}>
                        {saving ? 'Saving...' : 'Give assignment'}
                    </Button>
                </Box>
            </Paper>

            <Typography variant="h6" sx={{ mb: 1 }}>Given so far</Typography>
            {list.length === 0 && <Typography color="text.secondary">No assignments yet.</Typography>}
            {list.map((a) => {
                const overdue = new Date(a.dueDate) < new Date(today());
                return (
                    <Paper key={a._id} sx={{ p: 2, mb: 1.5, display: 'flex', justifyContent: 'space-between', gap: 2 }}>
                        <Box>
                            <Typography sx={{ fontWeight: 600 }}>{a.title}</Typography>
                            {a.description && <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap' }}>{a.description}</Typography>}
                            <Chip size="small" sx={{ mt: 1 }} color={overdue ? 'default' : 'warning'} variant="outlined"
                                label={`Last date: ${new Date(a.dueDate).toLocaleDateString('en-IN')}${overdue ? ' (over)' : ''}`} />
                        </Box>
                        <IconButton onClick={() => remove(a._id)} aria-label="Delete assignment"><DeleteIcon color="error" /></IconButton>
                    </Paper>
                );
            })}
        </Box>
    );
};

export default TeacherAssignments;
