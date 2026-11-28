import React, { useCallback, useEffect, useState } from 'react';
import axios from 'axios';
import { useSelector } from 'react-redux';
import {
    Alert, Box, Button, Chip, IconButton, MenuItem, Paper, Table, TableBody, TableCell, TableContainer,
    TableHead, TableRow, TextField, Typography,
} from '@mui/material';
import DeleteIcon from '@mui/icons-material/Delete';
import EditIcon from '@mui/icons-material/Edit';
import EditDialog from '../../components/EditDialog';
import { BRAND } from '../../components/brand';

const BASE = process.env.REACT_APP_BASE_URL;

/**
 * The college list of people who may sign up.
 *   type "Student": roll number + name (for one year at a time)
 *   type "Teacher": name + email
 * Paste lines straight from Excel. A person can create an account only if they are in this list.
 */
const RosterPage = ({ type }) => {
    const { currentUser } = useSelector((state) => state.user);
    const isStudent = type === 'Student';

    const [years, setYears] = useState([]);
    const [yearId, setYearId] = useState('');
    const [text, setText] = useState('');
    const [list, setList] = useState([]);
    const [notice, setNotice] = useState(null);
    const [saving, setSaving] = useState(false);
    const [prefix, setPrefix] = useState('');       // students: the common starting digits of the roll number
    const [digits, setDigits] = useState(2);          // students: how many last digits are the class number
    const [editing, setEditing] = useState(null);   // the list entry being corrected

    const load = useCallback(() => {
        axios.get(`${BASE}/Roster/${type}`)
            .then((res) => setList(Array.isArray(res.data) ? res.data : []))
            .catch(() => setNotice({ severity: 'error', text: 'Cannot load the list.' }));
    }, [type]);

    useEffect(() => { load(); }, [load]);

    useEffect(() => {
        if (!isStudent) return;
        axios.get(`${BASE}/SclassList/${currentUser._id}`)
            .then((res) => setYears(Array.isArray(res.data) ? res.data : []))
            .catch(() => setYears([]));
    }, [isStudent, currentUser._id]);

    // With starting digits filled: "7, Neha" becomes "<starting digits>07, Neha". Full numbers are left as they are.
    const buildText = () => {
        if (!isStudent || !prefix.trim()) return text;
        return text.split(/\r?\n/).map((line) => {
            const cells = line.split(/\t|,|;/);
            const first = (cells[0] || '').trim();
            if (/^\d+$/.test(first) && first.length <= digits) {
                cells[0] = prefix.trim() + first.padStart(digits, '0');
            }
            return cells.join(', ');
        }).join('\n');
    };
    const example = isStudent && prefix.trim() ? `7 becomes ${prefix.trim()}${'7'.padStart(digits, '0')}` : '';

    // the common start of this year's roll numbers is saved with the year (students pick it at login / sign up)
    const chooseYear = (id) => {
        setYearId(id);
        const y = years.find((x) => x._id === id);
        setPrefix((y && y.rollPrefix) || '');
        setDigits((y && y.rollDigits) || 2);
    };

    const savePrefix = async () => {
        try {
            const res = await axios.put(`${BASE}/Sclass/${yearId}`, { rollPrefix: prefix.trim(), rollDigits: digits });
            if (res.data && res.data._id) {
                setYears((list) => list.map((y) => (y._id === yearId ? { ...y, rollPrefix: res.data.rollPrefix, rollDigits: res.data.rollDigits } : y)));
                setNotice({ severity: 'success', text: 'Saved. Students of this year will see it in the roll number drop-down at login and sign up.' });
            } else {
                setNotice({ severity: 'error', text: res.data?.message || 'Could not save.' });
            }
        } catch (e) { setNotice({ severity: 'error', text: 'Network error.' }); }
    };

    const add = async () => {
        setSaving(true);
        setNotice(null);
        try {
            const res = await axios.post(`${BASE}/RosterImport`, { type, text: buildText(), sclassName: yearId });
            if (res.data && res.data.added !== undefined) {
                const skipped = res.data.skipped || [];
                setNotice({
                    severity: skipped.length ? 'warning' : 'success',
                    text: `${res.data.added} added.` + (skipped.length ? ` Skipped: ${skipped.slice(0, 5).join('; ')}${skipped.length > 5 ? '...' : ''}` : ''),
                });
                setText('');
                load();
            } else {
                setNotice({ severity: 'error', text: res.data?.message || 'Could not add.' });
            }
        } catch (e) {
            const status = e.response && e.response.status;
            setNotice({
                severity: 'error',
                text: !e.response
                    ? 'Cannot reach the server. Check that the backend is running and REACT_APP_BASE_URL is right.'
                    : `Could not add (error ${status}${e.response.data?.message ? ': ' + e.response.data.message : ''}).`,
            });
        }
        setSaving(false);
    };

    const remove = async (id) => {
        if (!window.confirm('Remove from the list? Their account (if any) is not deleted.')) return;
        try { await axios.delete(`${BASE}/RosterEntry/${id}`); load(); }
        catch (e) { setNotice({ severity: 'error', text: 'Could not remove.' }); }
    };

    const pending = list.filter((x) => !x.claimed).length;

    return (
        <Box sx={{ p: { xs: 1, sm: 3 }, maxWidth: 900 }}>
            <Typography variant="h5" sx={{ mb: 1, color: BRAND.navy, fontWeight: 600 }}>
                {isStudent ? 'Student List' : 'Faculty List'}
            </Typography>
            <Typography color="text.secondary" sx={{ mb: 2 }}>
                {isStudent
                    ? 'Add the college roll number and name of each student, one per line (copy from Excel). Students log in with the roll number. A student can sign up only if they are in this list, and the year is taken from here.'
                    : 'Add the name and email of each faculty, one per line (copy from Excel). A faculty can sign up only with an email from this list.'}
            </Typography>

            {notice && <Alert severity={notice.severity} sx={{ mb: 2 }} onClose={() => setNotice(null)}>{notice.text}</Alert>}

            <Paper sx={{ p: 2, mb: 3, display: 'flex', flexDirection: 'column', gap: 2 }}>
                {isStudent && (
                    <TextField select size="small" label="Year" value={yearId} onChange={(e) => chooseYear(e.target.value)} sx={{ maxWidth: 240 }}
                        helperText={years.length === 0 ? 'Add a year first (Years > Add Year)' : ''}>
                        {years.map((y) => <MenuItem key={y._id} value={y._id}>{y.sclassName}</MenuItem>)}
                    </TextField>
                )}
                {isStudent && (
                    <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap', alignItems: 'flex-start' }}>
                        <TextField size="small" label="Roll numbers of this year start with" value={prefix}
                            onChange={(e) => setPrefix(e.target.value.replace(/\D/g, ''))} sx={{ minWidth: 260 }}
                            helperText={example || 'The part common to the whole year. Students pick it at login.'} />
                        <TextField select size="small" label="Students type the last" value={digits} onChange={(e) => setDigits(Number(e.target.value))} sx={{ minWidth: 180 }}>
                            {[1, 2, 3, 4, 5, 6].map((n) => <MenuItem key={n} value={n}>{n} digit{n > 1 ? 's' : ''}</MenuItem>)}
                        </TextField>
                        <Button size="small" variant="outlined" onClick={savePrefix} disabled={!yearId || !prefix.trim()} sx={{ mt: 0.5 }}>
                            Save for this year
                        </Button>
                    </Box>
                )}
                <TextField multiline minRows={5} value={text} onChange={(e) => setText(e.target.value)}
                    placeholder={isStudent ? '1, Neha Sharma\n2, Pawan Singh\n3, Ravi Kumar' : 'Dr. A. Rao, rao@college.edu\nMs. S. Joshi, joshi@college.edu'} />
                <Box>
                    <Button variant="contained" disabled={saving || !text.trim() || (isStudent && !yearId)} onClick={add}
                        sx={{ background: BRAND.red, '&:hover': { background: BRAND.redDark } }}>
                        {saving ? 'Adding...' : 'Add to list'}
                    </Button>
                </Box>
            </Paper>

            <Typography variant="h6" sx={{ mb: 1 }}>
                In the list: {list.length} <Typography component="span" color="text.secondary">({pending} not signed up yet)</Typography>
            </Typography>
            <Paper>
                <TableContainer>
                    <Table size="small">
                        <TableHead>
                            <TableRow>
                                {isStudent && <TableCell>Roll No.</TableCell>}
                                <TableCell>Name</TableCell>
                                <TableCell>{isStudent ? 'Year' : 'Email'}</TableCell>
                                <TableCell>Account</TableCell>
                                <TableCell align="right" />
                            </TableRow>
                        </TableHead>
                        <TableBody>
                            {list.map((x) => (
                                <TableRow key={x._id}>
                                    {isStudent && <TableCell>{x.rollNum}</TableCell>}
                                    <TableCell>{x.name}</TableCell>
                                    <TableCell>{isStudent ? x.sclassName?.sclassName : x.email}</TableCell>
                                    <TableCell>
                                        <Chip size="small" label={x.claimed ? 'Signed up' : 'Not yet'} color={x.claimed ? 'success' : 'default'} variant="outlined" />
                                    </TableCell>
                                    <TableCell align="right">
                                        {!x.claimed && <IconButton aria-label="Edit" onClick={() => setEditing(x)}><EditIcon /></IconButton>}
                                        <IconButton aria-label="Remove" onClick={() => remove(x._id)}><DeleteIcon color="error" /></IconButton>
                                    </TableCell>
                                </TableRow>
                            ))}
                            {list.length === 0 && (
                                <TableRow><TableCell colSpan={5}><Typography color="text.secondary">Nobody in the list yet.</Typography></TableCell></TableRow>
                            )}
                        </TableBody>
                    </Table>
                </TableContainer>
            </Paper>

            <EditDialog open={!!editing} title="Correct this entry" onClose={() => setEditing(null)}
                initial={editing ? {
                    name: editing.name, rollNum: editing.rollNum, email: editing.email,
                    sclassName: editing.sclassName?._id,
                } : {}}
                fields={isStudent
                    ? [
                        { key: 'name', label: 'Name', required: true },
                        { key: 'rollNum', label: 'Roll number', type: 'number', required: true },
                        { key: 'sclassName', label: 'Year', options: years.map((y) => ({ value: y._id, label: y.sclassName })) },
                    ]
                    : [
                        { key: 'name', label: 'Name', required: true },
                        { key: 'email', label: 'Email', type: 'email', required: true },
                    ]}
                onSave={async (v) => {
                    try {
                        const res = await axios.put(`${BASE}/RosterEntry/${editing._id}`, v);
                        if (!res.data || !res.data._id) return res.data?.message || 'Could not save';
                        load();
                    } catch (e) { return 'Network error'; }
                }} />
        </Box>
    );
};

export default RosterPage;
