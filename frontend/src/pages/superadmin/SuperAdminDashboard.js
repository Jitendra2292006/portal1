import React, { useCallback, useEffect, useState } from 'react';
import axios from 'axios';
import { useDispatch, useSelector } from 'react-redux';
import {
    Alert, AppBar, Box, Button, Chip, Container, Paper, Table, TableBody, TableCell, TableContainer,
    TableHead, TableRow, TextField, Toolbar, Typography,
} from '@mui/material';
import Logo from '../../components/Logo';
import { BRAND } from '../../components/brand';
import { authLogout } from '../../redux/userRelated/userSlice';

const BASE = process.env.REACT_APP_BASE_URL;
const empty = { schoolName: '', name: '', email: '', password: '' };

// Super admin (level 1): creates, disables and resets the admins (HOD) of each college / department
const SuperAdminDashboard = () => {
    const dispatch = useDispatch();
    const { currentUser } = useSelector((state) => state.user);
    const [admins, setAdmins] = useState([]);
    const [form, setForm] = useState(empty);
    const [notice, setNotice] = useState(null);
    const [saving, setSaving] = useState(false);

    const load = useCallback(() => {
        axios.get(`${BASE}/Admins`)
            .then((res) => setAdmins(Array.isArray(res.data) ? res.data : []))
            .catch(() => setNotice({ severity: 'error', text: 'Cannot load admins.' }));
    }, []);

    useEffect(() => { load(); }, [load]);

    const change = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

    const create = async (e) => {
        e.preventDefault();
        setSaving(true);
        try {
            const res = await axios.post(`${BASE}/AdminCreate`, form);
            if (res.data && res.data._id) { setNotice({ severity: 'success', text: `${res.data.schoolName} admin created.` }); setForm(empty); load(); }
            else setNotice({ severity: 'error', text: res.data?.message || 'Could not create.' });
        } catch (err) { setNotice({ severity: 'error', text: 'Network error.' }); }
        setSaving(false);
    };

    const toggle = async (admin) => {
        try { await axios.put(`${BASE}/AdminDisable/${admin._id}`, { disabled: !admin.disabled }); load(); }
        catch (err) { setNotice({ severity: 'error', text: 'Network error.' }); }
    };

    const resetPassword = async (admin) => {
        const password = window.prompt(`New password for ${admin.name} (at least 6 characters):`);
        if (!password) return;
        try {
            const res = await axios.put(`${BASE}/AdminPassword/${admin._id}`, { password });
            setNotice(res.data?.success ? { severity: 'success', text: 'Password changed.' } : { severity: 'error', text: res.data?.message || 'Could not change.' });
        } catch (err) { setNotice({ severity: 'error', text: 'Network error.' }); }
    };

    return (
        <Box>
            <AppBar position="static" sx={{ background: BRAND.navy }}>
                <Toolbar>
                    <Logo size={34} style={{ marginRight: 12, background: 'white', borderRadius: '50%', padding: 2 }} />
                    <Typography sx={{ flexGrow: 1 }}>Super Admin | BCA Portal</Typography>
                    <Typography variant="body2" sx={{ mr: 2, display: { xs: 'none', sm: 'block' } }}>{currentUser.name}</Typography>
                    <Button color="inherit" onClick={() => dispatch(authLogout())}>Log out</Button>
                </Toolbar>
            </AppBar>

            <Container maxWidth="md" sx={{ py: 3 }}>
                {notice && <Alert severity={notice.severity} sx={{ mb: 2 }} onClose={() => setNotice(null)}>{notice.text}</Alert>}

                <Typography variant="h5" sx={{ mb: 1, color: BRAND.navy, fontWeight: 600 }}>Admins</Typography>
                <Paper sx={{ mb: 3 }}>
                    <TableContainer>
                        <Table size="small">
                            <TableHead>
                                <TableRow>
                                    <TableCell>College / department</TableCell>
                                    <TableCell>Admin</TableCell>
                                    <TableCell>Status</TableCell>
                                    <TableCell align="right" />
                                </TableRow>
                            </TableHead>
                            <TableBody>
                                {admins.map((a) => (
                                    <TableRow key={a._id}>
                                        <TableCell>{a.schoolName}</TableCell>
                                        <TableCell>{a.name}<br /><Typography variant="caption" color="text.secondary">{a.email}</Typography></TableCell>
                                        <TableCell><Chip size="small" label={a.disabled ? 'Disabled' : 'Active'} color={a.disabled ? 'default' : 'success'} variant="outlined" /></TableCell>
                                        <TableCell align="right">
                                            <Button size="small" onClick={() => resetPassword(a)}>Reset password</Button>
                                            <Button size="small" color={a.disabled ? 'primary' : 'error'} onClick={() => toggle(a)}>{a.disabled ? 'Enable' : 'Disable'}</Button>
                                        </TableCell>
                                    </TableRow>
                                ))}
                                {admins.length === 0 && <TableRow><TableCell colSpan={4}><Typography color="text.secondary">No admins yet.</Typography></TableCell></TableRow>}
                            </TableBody>
                        </Table>
                    </TableContainer>
                </Paper>

                <Typography variant="h6" sx={{ mb: 1 }}>Create an admin (HOD)</Typography>
                <Paper component="form" onSubmit={create} sx={{ p: 2, display: 'flex', flexDirection: 'column', gap: 2, maxWidth: 460 }}>
                    <TextField label="College / department name" required value={form.schoolName} onChange={change('schoolName')} />
                    <TextField label="Admin name" required value={form.name} onChange={change('name')} />
                    <TextField label="Admin email" type="email" required value={form.email} onChange={change('email')} />
                    <TextField label="Password" type="password" required value={form.password} onChange={change('password')} autoComplete="new-password" />
                    <Box>
                        <Button type="submit" variant="contained" disabled={saving} sx={{ background: BRAND.red, '&:hover': { background: BRAND.redDark } }}>
                            {saving ? 'Creating...' : 'Create admin'}
                        </Button>
                    </Box>
                </Paper>
            </Container>
        </Box>
    );
};

export default SuperAdminDashboard;
