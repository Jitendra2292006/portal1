import React, { useEffect, useMemo, useState } from 'react';
import axios from 'axios';
import { useSelector } from 'react-redux';
import { Alert, Box, Button, Checkbox, FormControlLabel, MenuItem, Paper, TextField, Typography } from '@mui/material';
import { BRAND } from '../../components/brand';

const BASE = process.env.REACT_APP_BASE_URL;
const PASSED = 'passed';

// Admin: move every student to the next year at the end of the session
const NewSession = () => {
    const { currentUser } = useSelector((state) => state.user);
    const [years, setYears] = useState([]);
    const [counts, setCounts] = useState({});
    const [moves, setMoves] = useState({});        // fromClass id -> toClass id or 'passed'
    const [sure, setSure] = useState(false);
    const [saving, setSaving] = useState(false);
    const [notice, setNotice] = useState(null);

    const load = () => {
        Promise.all([
            axios.get(`${BASE}/SclassList/${currentUser._id}`),
            axios.get(`${BASE}/Students/${currentUser._id}`),
        ]).then(([y, st]) => {
            const list = Array.isArray(y.data) ? y.data : [];
            setYears(list);
            const c = {};
            (Array.isArray(st.data) ? st.data : []).forEach((s) => {
                const id = s.sclassName && s.sclassName._id;
                if (id) c[id] = (c[id] || 0) + 1;
            });
            setCounts(c);
            // guess: each year moves to the next one in the list, the last one passes out
            const m = {};
            list.forEach((year, i) => { m[year._id] = i + 1 < list.length ? list[i + 1]._id : PASSED; });
            setMoves(m);
        }).catch(() => setNotice({ severity: 'error', text: 'Cannot load the years.' }));
    };

    useEffect(() => { load(); /* eslint-disable-next-line */ }, [currentUser._id]);

    const nameOf = (id) => years.find((y) => y._id === id)?.sclassName;
    const total = useMemo(() => years.reduce((n, y) => n + (counts[y._id] || 0), 0), [years, counts]);

    const run = async () => {
        if (!window.confirm('Start the new session now? This cannot be undone.')) return;
        setSaving(true);
        try {
            const payload = years.filter((y) => (counts[y._id] || 0) > 0)
                .map((y) => ({ fromClass: y._id, toClass: moves[y._id] === PASSED ? null : moves[y._id] }));
            const res = await axios.post(`${BASE}/NewSession`, { moves: payload });
            if (res.data && res.data.moved !== undefined) {
                setNotice({ severity: 'success', text: `Done. ${res.data.moved} moved to the next year, ${res.data.passedOut} passed out.` });
                setSure(false);
                load();
            } else {
                setNotice({ severity: 'error', text: res.data?.message || 'Could not start the new session.' });
            }
        } catch (e) { setNotice({ severity: 'error', text: 'Network error. Nothing was changed if you see this.' }); }
        setSaving(false);
    };

    return (
        <Box sx={{ p: { xs: 1, sm: 3 }, maxWidth: 760 }}>
            <Typography variant="h5" sx={{ mb: 1, color: BRAND.navy, fontWeight: 600 }}>New Session</Typography>
            <Typography color="text.secondary" sx={{ mb: 2 }}>
                Moves all students to the next year. For each student the attendance summary and internal marks of the finished year are saved in their records, and then cleared so the new year starts empty. Students of the last year become "Passed out": they can still log in to see and download their records.
            </Typography>
            {notice && <Alert severity={notice.severity} sx={{ mb: 2 }} onClose={() => setNotice(null)}>{notice.text}</Alert>}

            <Paper sx={{ p: 2, mb: 2 }}>
                {years.length === 0 && <Typography color="text.secondary">Add the years first.</Typography>}
                {years.map((y) => (
                    <Box key={y._id} sx={{ display: 'flex', alignItems: 'center', gap: 2, flexWrap: 'wrap', py: 1, borderTop: '1px solid #eee' }}>
                        <Typography sx={{ minWidth: 190 }}><strong>{y.sclassName}</strong> ({counts[y._id] || 0} students)</Typography>
                        <Typography>moves to</Typography>
                        <TextField select size="small" value={moves[y._id] || ''} onChange={(e) => setMoves((m) => ({ ...m, [y._id]: e.target.value }))} sx={{ minWidth: 200 }}>
                            {years.filter((o) => o._id !== y._id).map((o) => <MenuItem key={o._id} value={o._id}>{o.sclassName}</MenuItem>)}
                            <MenuItem value={PASSED}>Passed out</MenuItem>
                        </TextField>
                    </Box>
                ))}
            </Paper>

            {total > 0 && (
                <Alert severity="warning" sx={{ mb: 2 }}>
                    {years.filter((y) => counts[y._id]).map((y) => `${counts[y._id]} from ${y.sclassName} to ${moves[y._id] === PASSED ? 'Passed out' : nameOf(moves[y._id])}`).join(', ')}.
                    Current attendance and marks of these {total} students will be cleared.
                </Alert>
            )}
            <FormControlLabel control={<Checkbox checked={sure} onChange={(e) => setSure(e.target.checked)} />}
                label="I understand this cannot be undone" />
            <Box sx={{ mt: 1 }}>
                <Button variant="contained" disabled={!sure || saving || total === 0} onClick={run}
                    sx={{ background: BRAND.red, '&:hover': { background: BRAND.redDark } }}>
                    {saving ? 'Working...' : 'Start new session'}
                </Button>
            </Box>
        </Box>
    );
};

export default NewSession;
