import React, { useCallback, useEffect, useState } from 'react';
import axios from 'axios';
import { useSelector } from 'react-redux';
import { Alert, Box, Button, Chip, Paper, TextField, Typography } from '@mui/material';
import { BRAND } from '../../../components/brand';

const BASE = process.env.REACT_APP_BASE_URL;
const fmt = (d) => new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });

// Admin inbox for the Help & Complaint messages
const SeeComplains = () => {
    const { currentUser } = useSelector((state) => state.user);
    const [list, setList] = useState([]);
    const [filter, setFilter] = useState('Open');
    const [replies, setReplies] = useState({});
    const [notice, setNotice] = useState(null);

    const load = useCallback(() => {
        axios.get(`${BASE}/ComplainList/${currentUser._id}`)
            .then((res) => setList(Array.isArray(res.data) ? res.data : []))
            .catch(() => setNotice({ severity: 'error', text: 'Cannot load messages.' }));
    }, [currentUser._id]);

    useEffect(() => { load(); }, [load]);

    const update = async (id, body) => {
        try {
            const res = await axios.put(`${BASE}/ComplainReply/${id}`, body);
            if (res.data && res.data._id) { setReplies((r) => ({ ...r, [id]: undefined })); load(); }
            else setNotice({ severity: 'error', text: res.data?.message || 'Could not save.' });
        } catch (e) { setNotice({ severity: 'error', text: 'Network error.' }); }
    };

    const shown = list.filter((m) => filter === 'All' || (m.status || 'Open') === filter);
    const openCount = list.filter((m) => (m.status || 'Open') === 'Open').length;

    return (
        <Box sx={{ p: { xs: 1, sm: 3 }, maxWidth: 850 }}>
            <Typography variant="h5" sx={{ mb: 1, color: BRAND.navy, fontWeight: 600 }}>Help & Complaints</Typography>
            <Box sx={{ display: 'flex', gap: 1, mb: 2, flexWrap: 'wrap' }}>
                {['Open', 'Resolved', 'All'].map((f) => (
                    <Chip key={f} clickable label={f === 'Open' ? `Open (${openCount})` : f} color={filter === f ? 'primary' : 'default'} onClick={() => setFilter(f)} />
                ))}
            </Box>
            {notice && <Alert severity={notice.severity} sx={{ mb: 2 }} onClose={() => setNotice(null)}>{notice.text}</Alert>}
            {shown.length === 0 && <Typography color="text.secondary">No messages here.</Typography>}

            {shown.map((m) => (
                <Paper key={m._id} sx={{ p: 2, mb: 1.5 }}>
                    <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', alignItems: 'center', mb: 0.5 }}>
                        <Typography sx={{ fontWeight: 600 }}>{m.fromName || 'Student'}</Typography>
                        <Chip size="small" variant="outlined" label={m.fromRole === 'Teacher' ? 'Faculty' : 'Student'} />
                        <Chip size="small" label={m.category || 'Complaint'} />
                        {m.about && <Chip size="small" variant="outlined" label={m.about} />}
                        <Chip size="small" color={m.status === 'Resolved' ? 'success' : 'warning'} label={m.status || 'Open'} />
                        <Typography variant="caption" color="text.secondary">{fmt(m.date)}</Typography>
                    </Box>
                    <Typography sx={{ whiteSpace: 'pre-wrap', mb: 1 }}>{m.complaint}</Typography>
                    {m.reply && <Alert severity="info" icon={false} sx={{ mb: 1, whiteSpace: 'pre-wrap' }}><strong>Your reply:</strong> {m.reply}</Alert>}

                    <TextField size="small" fullWidth multiline minRows={2} placeholder="Write a reply"
                        value={replies[m._id] ?? ''} onChange={(e) => setReplies((r) => ({ ...r, [m._id]: e.target.value }))} />
                    <Box sx={{ mt: 1, display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                        <Button size="small" variant="contained" disabled={!(replies[m._id] || '').trim()}
                            onClick={() => update(m._id, { reply: replies[m._id], status: 'Resolved' })}>Send reply & resolve</Button>
                        {(m.status || 'Open') === 'Open'
                            ? <Button size="small" onClick={() => update(m._id, { status: 'Resolved' })}>Mark resolved</Button>
                            : <Button size="small" onClick={() => update(m._id, { status: 'Open' })}>Reopen</Button>}
                    </Box>
                </Paper>
            ))}
        </Box>
    );
};

export default SeeComplains;
