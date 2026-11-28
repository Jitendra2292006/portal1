import React, { useState } from 'react';
import axios from 'axios';
import { Link } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { Alert, Box, Button, ButtonGroup, Divider, Paper, TextField, Typography } from '@mui/material';
import { BRAND } from '../../components/brand';

const BASE = process.env.REACT_APP_BASE_URL;

const GUIDE = {
    Student: [
        'Home: notices from the college.',
        'Subjects: your year and its subjects, with your marks.',
        'Attendance: classes attended in each subject, with the date-wise list.',
        'Assignments: given by your faculty. Tap a subject name to see only that subject.',
        'Help & Complaint: write to the admin and see the reply.',
        'Profile: add your photo and update phone, address and other details.',
    ],
    Teacher: [
        'Take Attendance: pick the date (arrows go to the previous or next day), untick absent students, press Save. Open an earlier date to correct it.',
        'Assignments: give an assignment to the whole year for the selected subject.',
        'Teach more than one subject? Switch the subject from the box in the top bar.',
        'My Students: see your students, give marks and check their attendance.',
        'Help & Complaint: write to the admin and see the reply.',
        'Profile: add your photo and update phone, address and qualification.',
    ],
    Admin: [
        'Student List and Faculty List: paste the roll numbers / emails of the people who may sign up. Nobody outside the list can create an account.',
        'Years and Subjects: add the BCA years and their subjects. A year can be renamed from its page.',
        'Faculty: open a faculty to add or remove subjects (one faculty can teach several).',
        'Attendance: take or correct attendance for any year and subject.',
        'Notices: post a notice that every student and faculty sees on the Home page.',
        'Help & Complaints: read messages, reply and mark them resolved.',
    ],
};

const Settings = () => {
    const { currentUser, currentRole } = useSelector((state) => state.user);
    const canChangePassword = currentRole === 'Student' || currentRole === 'Teacher';
    const roleLabel = currentRole === 'Teacher' ? 'Faculty' : currentRole;

    const [form, setForm] = useState({ currentPassword: '', newPassword: '', confirm: '' });
    const [saving, setSaving] = useState(false);
    const [notice, setNotice] = useState(null);
    const [scale, setScale] = useState(Number(localStorage.getItem('fontScale')) || 100);
    const [canInstall, setCanInstall] = useState(!!window.deferredInstallPrompt);
    const installed = window.matchMedia && window.matchMedia('(display-mode: standalone)').matches;

    const applyScale = (value) => {
        setScale(value);
        localStorage.setItem('fontScale', String(value));
        document.documentElement.style.fontSize = `${value}%`;
    };

    const install = async () => {
        const prompt = window.deferredInstallPrompt;
        if (!prompt) return;
        prompt.prompt();
        await prompt.userChoice;
        window.deferredInstallPrompt = null;
        setCanInstall(false);
    };

    const change = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

    const save = async (e) => {
        e.preventDefault();
        if (form.newPassword.length < 6) return setNotice({ severity: 'error', text: 'New password must be at least 6 characters.' });
        if (form.newPassword !== form.confirm) return setNotice({ severity: 'error', text: 'The new passwords do not match.' });
        setSaving(true);
        try {
            const res = await axios.put(`${BASE}/ChangePassword`, { currentPassword: form.currentPassword, newPassword: form.newPassword });
            if (res.data?.success) { setNotice({ severity: 'success', text: 'Password changed.' }); setForm({ currentPassword: '', newPassword: '', confirm: '' }); }
            else setNotice({ severity: 'error', text: res.data?.message || 'Could not change the password.' });
        } catch (err) { setNotice({ severity: 'error', text: 'Network error. Please try again.' }); }
        setSaving(false);
    };

    return (
        <Box sx={{ p: { xs: 1, sm: 3 }, maxWidth: 760 }}>
            <Typography variant="h5" sx={{ mb: 2, color: BRAND.navy, fontWeight: 600 }}>Settings</Typography>

            <Paper sx={{ p: 2, mb: 2 }}>
                <Typography variant="h6" gutterBottom>Account</Typography>
                <Typography>{currentUser.name} ({roleLabel})</Typography>
                {currentUser.email && <Typography color="text.secondary">{currentUser.email}</Typography>}
                {currentRole === 'Student' && <Typography color="text.secondary">Roll No. {currentUser.rollNum}</Typography>}
                <Button component={Link} to={`/${currentRole}/profile`} size="small" sx={{ mt: 1 }}>Edit profile and photo</Button>
            </Paper>

            <Paper sx={{ p: 2, mb: 2 }}>
                <Typography variant="h6" gutterBottom>Password</Typography>
                {canChangePassword ? (
                    <Box component="form" onSubmit={save} sx={{ display: 'flex', flexDirection: 'column', gap: 2, maxWidth: 360 }}>
                        {notice && <Alert severity={notice.severity} onClose={() => setNotice(null)}>{notice.text}</Alert>}
                        <TextField type="password" label="Current password" value={form.currentPassword} onChange={change('currentPassword')} autoComplete="current-password" />
                        <TextField type="password" label="New password" value={form.newPassword} onChange={change('newPassword')} autoComplete="new-password" />
                        <TextField type="password" label="Confirm new password" value={form.confirm} onChange={change('confirm')} autoComplete="new-password" />
                        <Box>
                            <Button type="submit" variant="contained" disabled={saving} sx={{ background: BRAND.red, '&:hover': { background: BRAND.redDark } }}>
                                {saving ? 'Saving...' : 'Change password'}
                            </Button>
                        </Box>
                        <Typography variant="caption" color="text.secondary">Forgot it? Log out and use "Forgot password" on the login page.</Typography>
                    </Box>
                ) : (
                    <Typography color="text.secondary">The admin password can only be changed in the server settings (.env file).</Typography>
                )}
            </Paper>

            <Paper sx={{ p: 2, mb: 2 }}>
                <Typography variant="h6" gutterBottom>How to use this portal</Typography>
                {(GUIDE[currentRole] || []).map((line) => (
                    <Typography key={line} sx={{ mb: 0.75 }}>- {line}</Typography>
                ))}
            </Paper>

            <Paper sx={{ p: 2, mb: 2 }}>
                <Typography variant="h6" gutterBottom>Text size</Typography>
                <Typography color="text.secondary" sx={{ mb: 1 }}>Make the writing bigger if it is hard to read. Saved on this device.</Typography>
                <ButtonGroup>
                    <Button variant={scale === 90 ? 'contained' : 'outlined'} onClick={() => applyScale(90)}>Small</Button>
                    <Button variant={scale === 100 ? 'contained' : 'outlined'} onClick={() => applyScale(100)}>Normal</Button>
                    <Button variant={scale === 115 ? 'contained' : 'outlined'} onClick={() => applyScale(115)}>Large</Button>
                    <Button variant={scale === 130 ? 'contained' : 'outlined'} onClick={() => applyScale(130)}>Extra large</Button>
                </ButtonGroup>
            </Paper>

            <Paper sx={{ p: 2, mb: 2 }}>
                <Typography variant="h6" gutterBottom>Use it like an app on your phone</Typography>
                {installed ? (
                    <Typography>You are already using the installed app.</Typography>
                ) : canInstall ? (
                    <Button variant="contained" onClick={install} sx={{ background: BRAND.red, '&:hover': { background: BRAND.redDark } }}>Install app</Button>
                ) : (
                    <Typography>Open this website in Chrome (Android) or Safari (iPhone), then choose "Add to Home screen" or "Install app" from the browser menu. It opens like an app with the college logo.</Typography>
                )}
            </Paper>

            <Paper sx={{ p: 2, mb: 2 }}>
                <Typography variant="h6" gutterBottom>Log out</Typography>
                <Typography color="text.secondary" sx={{ mb: 1 }}>Using a shared computer? Log out when you are done.</Typography>
                <Button component={Link} to="/logout" variant="outlined" color="error">Log out</Button>
            </Paper>

            {currentRole !== 'Admin' && (
                <>
                    <Divider sx={{ my: 2 }} />
                    <Typography>Something not working? <Link to={`/${currentRole}/complain`} style={{ color: BRAND.red }}>Write to the admin</Link></Typography>
                </>
            )}
        </Box>
    );
};

export default Settings;
