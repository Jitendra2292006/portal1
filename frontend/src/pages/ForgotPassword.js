import React, { useState } from 'react';
import axios from 'axios';
import { Link } from 'react-router-dom';
import { Alert, Box, Button, CircularProgress, Container, Paper, TextField, Typography } from '@mui/material';
import Logo from '../components/Logo';
import RollNumberInput from '../components/RollNumberInput';
import { BRAND } from '../components/brand';

const BASE = process.env.REACT_APP_BASE_URL;

const Shell = ({ title, children }) => (
    <Box sx={{ minHeight: '100vh', py: 6, background: `linear-gradient(135deg, ${BRAND.navy} 0%, ${BRAND.redDark} 100%)` }}>
        <Container maxWidth="xs">
            <Paper elevation={6} sx={{ p: 4 }}>
                <Box sx={{ textAlign: 'center', mb: 2 }}>
                    <Logo size={80} />
                    <Typography variant="h5" sx={{ color: BRAND.navy, mt: 1 }}>{title}</Typography>
                </Box>
                {children}
            </Paper>
        </Container>
    </Box>
);

export const ForgotPassword = ({ role }) => {
    const [email, setEmail] = useState('');
    const [rollNum, setRollNum] = useState('');
    const [loading, setLoading] = useState(false);
    const [result, setResult] = useState(null);
    const label = role === 'Teacher' ? 'Faculty' : role;

    const submit = async (e) => {
        e.preventDefault();
        if (!email.trim() || (role === 'Student' && !rollNum)) return;
        setLoading(true);
        try {
            const res = await axios.post(`${BASE}/ForgotPassword`, { role, email: email.trim(), rollNum });
            const isError = res.data?.message === 'Email is required';
            setResult({ severity: isError ? 'error' : 'success', text: res.data?.message });
        } catch (err) {
            setResult({ severity: 'error', text: 'Network error. Please try again.' });
        }
        setLoading(false);
    };

    return (
        <Shell title={`${label} - Forgot password`}>
            <Typography variant="body2" sx={{ mb: 2 }}>
                {role === 'Student'
                    ? 'Enter your roll number and the email saved in your account. We will send a link to that email to set a new password. No email saved? Ask the admin.'
                    : 'Enter the email saved in your account. We will send a link to set a new password.'}
            </Typography>
            {result && <Alert severity={result.severity} sx={{ mb: 2 }}>{result.text}</Alert>}
            <Box component="form" onSubmit={submit}>
                {role === 'Student' && (
                    <RollNumberInput onChange={setRollNum} autoFocus />
                )}
                <TextField fullWidth required type="email" label="Email" value={email} onChange={(e) => setEmail(e.target.value)} autoFocus={role !== 'Student'} />
                <Button type="submit" fullWidth variant="contained" disabled={loading}
                    sx={{ mt: 2, background: BRAND.red, '&:hover': { background: BRAND.redDark } }}>
                    {loading ? <CircularProgress size={24} color="inherit" /> : 'Send reset link'}
                </Button>
            </Box>
            <Typography variant="body2" sx={{ mt: 2 }}>
                <Link to={`/${role}login`} style={{ color: BRAND.red }}>Back to login</Link>
            </Typography>
        </Shell>
    );
};

export const ResetPassword = ({ role, token }) => {
    const [password, setPassword] = useState('');
    const [confirm, setConfirm] = useState('');
    const [loading, setLoading] = useState(false);
    const [result, setResult] = useState(null);
    const [done, setDone] = useState(false);

    const submit = async (e) => {
        e.preventDefault();
        if (password.length < 6) return setResult({ severity: 'error', text: 'Password must be at least 6 characters.' });
        if (password !== confirm) return setResult({ severity: 'error', text: 'Passwords do not match.' });
        setLoading(true);
        try {
            const res = await axios.post(`${BASE}/ResetPassword`, { role, token, password });
            if (res.data?.success) setDone(true);
            else setResult({ severity: 'error', text: res.data?.message || 'Could not reset password.' });
        } catch (err) {
            setResult({ severity: 'error', text: 'Network error. Please try again.' });
        }
        setLoading(false);
    };

    if (done) {
        return (
            <Shell title="Password changed">
                <Alert severity="success" sx={{ mb: 2 }}>Your password has been updated.</Alert>
                <Button component={Link} to={`/${role}login`} fullWidth variant="contained" sx={{ background: BRAND.red }}>Go to login</Button>
            </Shell>
        );
    }

    return (
        <Shell title="Set a new password">
            {result && <Alert severity={result.severity} sx={{ mb: 2 }}>{result.text}</Alert>}
            <Box component="form" onSubmit={submit}>
                <TextField fullWidth required type="password" label="New password" value={password} onChange={(e) => setPassword(e.target.value)} sx={{ mb: 2 }} autoComplete="new-password" />
                <TextField fullWidth required type="password" label="Confirm password" value={confirm} onChange={(e) => setConfirm(e.target.value)} autoComplete="new-password" />
                <Button type="submit" fullWidth variant="contained" disabled={loading}
                    sx={{ mt: 2, background: BRAND.red, '&:hover': { background: BRAND.redDark } }}>
                    {loading ? <CircularProgress size={24} color="inherit" /> : 'Change password'}
                </Button>
            </Box>
        </Shell>
    );
};
