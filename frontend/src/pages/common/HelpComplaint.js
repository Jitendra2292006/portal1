import React, { useCallback, useEffect, useState } from 'react';
import axios from 'axios';
import { useSelector } from 'react-redux';
import { Alert, Box, Button, Chip, MenuItem, Paper, TextField, Typography } from '@mui/material';
import { BRAND } from '../../components/brand';

const BASE = process.env.REACT_APP_BASE_URL;
const fmt = (d) => new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });

// One page for help, complaints and suggestions (students and faculty)
const HelpComplaint = () => {
    const { currentUser, currentRole } = useSelector((state) => state.user);
    const isStudent = currentRole === 'Student';

    const [category, setCategory] = useState('Help');
    const [about, setAbout] = useState('Other');
    const [text, setText] = useState('');
    const [aboutOptions, setAboutOptions] = useState([]);
    const [mine, setMine] = useState([]);
    const [sending, setSending] = useState(false);
    const [notice, setNotice] = useState(null);

    const load = useCallback(() => {
        axios.get(`${BASE}/MyComplains`)
            .then((res) => setMine(Array.isArray(res.data) ? res.data : []))
            .catch(() => setMine([]));
    }, []);

    useEffect(() => { load(); }, [load]);

    // "About" choices: a student picks from own subjects, faculty from simple groups
    useEffect(() => {
        const base = isStudent
            ? ['Admin / College', 'Portal problem', 'Attendance', 'Marks', 'Other']
            : ['A student', 'Admin / College', 'Portal problem', 'Attendance', 'Other'];
        if (!isStudent || !currentUser.sclassName?._id) { setAboutOptions(base); return; }
        axios.get(`${BASE}/ClassSubjects/${currentUser.sclassName._id}`)
            .then((res) => {
                const subs = Array.isArray(res.data) ? res.data.map((s) => `Subject: ${s.subName}`) : [];
                setAboutOptions([...subs, ...base]);
            })
            .catch(() => setAboutOptions(base));
    }, [isStudent, currentUser.sclassName]);

    const send = async (e) => {
        e.preventDefault();
        if (!text.trim()) return setNotice({ severity: 'error', text: 'Please write your message.' });
        setSending(true);
        try {
            const res = await axios.post(`${BASE}/ComplainCreate`, { category, about, complaint: text });
            if (res.data && res.data._id) {
                setText('');
                setNotice({ severity: 'success', text: 'Sent to the admin. You will see the reply here.' });
                load();
            } else {
                setNotice({ severity: 'error', text: res.data?.message || 'Could not send.' });
            }
        } catch (err) {
            setNotice({ severity: 'error', text: 'Network error. Please try again.' });
        }
        setSending(false);
    };

    return (
        <Box sx={{ p: { xs: 1, sm: 3 }, maxWidth: 800 }}>
            <Typography variant="h5" sx={{ mb: 1, color: BRAND.navy, fontWeight: 600 }}>Help & Complaint</Typography>
            <Typography color="text.secondary" sx={{ mb: 2 }}>
                Need help, want to complain or suggest something? Write to the admin here. Only the admin sees your message.
            </Typography>

            {notice && <Alert severity={notice.severity} sx={{ mb: 2 }} onClose={() => setNotice(null)}>{notice.text}</Alert>}

            <Paper component="form" onSubmit={send} sx={{ p: 2, mb: 3, display: 'flex', flexDirection: 'column', gap: 2 }}>
                <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                    {['Help', 'Complaint', 'Suggestion'].map((c) => (
                        <Chip key={c} label={c} clickable color={category === c ? 'primary' : 'default'} onClick={() => setCategory(c)} />
                    ))}
                </Box>
                <TextField select size="small" label="About" value={about} onChange={(e) => setAbout(e.target.value)} sx={{ maxWidth: 360 }}>
                    {aboutOptions.map((o) => <MenuItem key={o} value={o}>{o}</MenuItem>)}
                </TextField>
                <TextField multiline minRows={4} label="Your message" value={text} onChange={(e) => setText(e.target.value)} inputProps={{ maxLength: 2000 }} />
                <Box>
                    <Button type="submit" variant="contained" disabled={sending}
                        sx={{ background: BRAND.red, '&:hover': { background: BRAND.redDark } }}>
                        {sending ? 'Sending...' : 'Send'}
                    </Button>
                </Box>
            </Paper>

            <Typography variant="h6" sx={{ mb: 1 }}>My messages</Typography>
            {mine.length === 0 && <Typography color="text.secondary">Nothing sent yet.</Typography>}
            {mine.map((m) => (
                <Paper key={m._id} sx={{ p: 2, mb: 1.5 }}>
                    <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', alignItems: 'center', mb: 0.5 }}>
                        <Chip size="small" label={m.category} />
                        <Chip size="small" variant="outlined" label={m.about} />
                        <Chip size="small" color={m.status === 'Resolved' ? 'success' : 'warning'} label={m.status} />
                        <Typography variant="caption" color="text.secondary">{fmt(m.date)}</Typography>
                    </Box>
                    <Typography sx={{ whiteSpace: 'pre-wrap' }}>{m.complaint}</Typography>
                    {m.reply && (
                        <Alert severity="info" icon={false} sx={{ mt: 1, whiteSpace: 'pre-wrap' }}>
                            <strong>Admin reply:</strong> {m.reply}
                        </Alert>
                    )}
                </Paper>
            ))}
        </Box>
    );
};

export default HelpComplaint;
