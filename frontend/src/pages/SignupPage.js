import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { Link } from 'react-router-dom';
import {
    Alert, Box, Button, CircularProgress, Container, FormControl, FormControlLabel, FormLabel, Grid,
    InputAdornment, IconButton, MenuItem, Paper, Radio, RadioGroup, TextField, Typography, Chip,
} from '@mui/material';
import { Visibility, VisibilityOff } from '@mui/icons-material';
import Logo from '../components/Logo';
import RollNumberInput from '../components/RollNumberInput';
import { BRAND } from '../components/brand';

const BASE = process.env.REACT_APP_BASE_URL;

const emptyForm = {
    name: '', rollNum: '', email: '', classId: '', subjectIds: [],
    phone: '', gender: '', dob: '', address: '',
    fatherName: '', universityNo: '', tenthPercent: '', twelfthPercent: '', qualification: '',
    password: '', confirmPassword: '',
};

// Shared signup form for students and faculty.
// Step 1: the person is checked against the college list (student: name + roll number, faculty: email).
// Step 2: the rest of the details.
const SignupPage = ({ role }) => {
    const isStudent = role === 'Student';
    const roleLabel = isStudent ? 'Student' : 'Faculty';

    const [form, setForm] = useState(emptyForm);
    const [errors, setErrors] = useState({});
    const [college, setCollege] = useState(null);     // { collegeId, name, sclassName } once found in the list
    const [codeError, setCodeError] = useState('');
    const [checking, setChecking] = useState(false);
    const [years, setYears] = useState([]);
    const [subjects, setSubjects] = useState([]);       // faculty: free subjects of every year
    const [showPass, setShowPass] = useState(false);
    const [loading, setLoading] = useState(false);
    const [serverError, setServerError] = useState('');
    const [done, setDone] = useState(false);

    const set = (key) => (event) => {
        setForm((f) => ({ ...f, [key]: event.target.value }));
        setErrors((e) => ({ ...e, [key]: undefined }));
    };

    const checkList = async (event) => {
        event.preventDefault();
        setCodeError('');
        const body = isStudent
            ? { role, name: form.name, rollNum: form.rollNum }
            : { role, email: form.email };
        if (isStudent ? (!form.name.trim() || !form.rollNum) : !form.email.trim()) {
            return setCodeError(isStudent ? 'Enter your name and roll number' : 'Enter your email');
        }
        setChecking(true);
        try {
            const res = await axios.post(`${BASE}/CheckRoster`, body);
            if (res.data && res.data.collegeId) {
                setCollege(res.data);
                setForm((f) => ({ ...f, name: res.data.name }));
            } else {
                setCodeError(res.data?.message || 'Not found in the college list');
            }
        } catch (err) {
            setCodeError('Cannot reach the server. Please try again later.');
        }
        setChecking(false);
    };

    // after the check: faculty need the list of free subjects (students already have their year)
    useEffect(() => {
        if (!college) return;
        let cancelled = false;
        axios.get(`${BASE}/SclassList/${college.collegeId}`)
            .then(async (res) => {
                const list = Array.isArray(res.data) ? res.data : [];
                if (cancelled) return;
                setYears(list);
                if (!isStudent) {
                    const all = [];
                    for (const year of list) {
                        try {
                            const r = await axios.get(`${BASE}/FreeSubjectList/${year._id}`);
                            if (Array.isArray(r.data)) r.data.forEach((sub) => all.push({ id: sub._id, label: `${sub.subName} (${year.sclassName})` }));
                        } catch (e) { /* skip this year */ }
                    }
                    if (!cancelled) setSubjects(all);
                }
            })
            .catch(() => setServerError('Cannot load the college details.'));
        return () => { cancelled = true; };
    }, [college, isStudent]);

    const validate = () => {
        const e = {};
        const need = ['email', 'phone', 'gender', 'address', 'password'];
        need.forEach((k) => { if (!String(form[k]).trim()) e[k] = 'Required'; });

        if (!isStudent && form.subjectIds.length === 0) e.subjectIds = 'Choose at least one subject';
        if (form.email && !/^\S+@\S+\.\S+$/.test(form.email)) e.email = 'Enter a valid email';
        if (form.phone && !/^[0-9]{10}$/.test(form.phone)) e.phone = 'Phone must be 10 digits';
        ['tenthPercent', 'twelfthPercent'].forEach((k) => {
            if (form[k] !== '' && (Number(form[k]) < 0 || Number(form[k]) > 100)) e[k] = 'Enter 0 to 100';
        });
        if (form.password && form.password.length < 6) e.password = 'At least 6 characters';
        if (form.password !== form.confirmPassword) e.confirmPassword = 'Passwords do not match';
        setErrors(e);
        return Object.keys(e).length === 0;
    };

    const handleSubmit = async (event) => {
        event.preventDefault();
        setServerError('');
        if (!validate()) return;

        const common = {
            name: form.name.trim(), email: form.email.trim(), phone: form.phone, gender: form.gender,
            address: form.address.trim(), password: form.password,
        };
        const payload = isStudent
            ? {
                ...common, rollNum: form.rollNum,
                dob: form.dob || '', fatherName: form.fatherName.trim(), universityNo: form.universityNo.trim(),
                tenthPercent: form.tenthPercent, twelfthPercent: form.twelfthPercent,
            }
            : {
                ...common, teachSubjects: form.subjectIds,
                qualification: form.qualification.trim(),
            };

        setLoading(true);
        try {
            const res = await axios.post(`${BASE}/${role}Reg`, payload, { headers: { 'Content-Type': 'application/json' } });
            if (res.data && res.data._id) setDone(true);
            else setServerError(res.data?.message || 'Signup failed');
        } catch (err) {
            setServerError('Network error. Please try again.');
        }
        setLoading(false);
    };

    if (done) {
        return (
            <Shell title={`${roleLabel} Sign up`}>
                <Alert severity="success" sx={{ mb: 2 }}>
                    {isStudent
                        ? 'Your account has been created. You can log in now.'
                        : 'Your account has been created. You can log in now.'}
                </Alert>
                <Button component={Link} to={`/${role}login`} variant="contained" fullWidth sx={{ background: BRAND.red }}>
                    Go to login
                </Button>
            </Shell>
        );
    }

    if (!college) {
        return (
            <Shell title={`${roleLabel} Sign up`} subtitle={isStudent ? 'Enter your name and roll number exactly as in the college records.' : 'Enter the email that the admin added for you.'}>
                <Box component="form" onSubmit={checkList} sx={{ maxWidth: 380, mx: 'auto' }}>
                    {codeError && <Alert severity="error" sx={{ mb: 2 }}>{codeError}</Alert>}
                    {isStudent ? (
                        <>
                            <TextField fullWidth autoFocus label="Your name" value={form.name} onChange={set('name')} sx={{ mb: 2 }} />
                            <RollNumberInput onChange={(v) => setForm((f) => ({ ...f, rollNum: v }))} />
                        </>
                    ) : (
                        <TextField fullWidth autoFocus type="email" label="Your email" value={form.email} onChange={set('email')} />
                    )}
                    <Button type="submit" fullWidth variant="contained" disabled={checking}
                        sx={{ mt: 2, background: BRAND.red, '&:hover': { background: BRAND.redDark } }}>
                        {checking ? <CircularProgress size={24} color="inherit" /> : 'Continue'}
                    </Button>
                    <Typography variant="body2" sx={{ mt: 2 }}>
                        Already have an account? <Link to={`/${role}login`} style={{ color: BRAND.red }}>Log in</Link>
                    </Typography>
                </Box>
            </Shell>
        );
    }

    return (
        <Shell title={`${roleLabel} Sign up`} subtitle="Fill in your details. You can edit them later from your profile.">
            <Box component="form" noValidate onSubmit={handleSubmit}>
                {serverError && <Alert severity="error" sx={{ mb: 2 }}>{serverError}</Alert>}
                <Grid container spacing={2}>
                    <Grid item xs={12}>
                        <Alert severity="success" icon={false}>
                            Found in the college list: <strong>{college.name}</strong>
                            {isStudent && college.sclassName ? <> | <strong>{college.sclassName.sclassName}</strong></> : null}
                        </Alert>
                    </Grid>
                    {!isStudent && (
                        <Grid item xs={12}>
                            <TextField select fullWidth required label="Subjects you teach (one or more)"
                                SelectProps={{
                                    multiple: true,
                                    renderValue: (selected) => (
                                        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
                                            {selected.map((id) => <Chip key={id} size="small" label={subjects.find((x) => x.id === id)?.label || id} />)}
                                        </Box>
                                    ),
                                }}
                                value={form.subjectIds} onChange={set('subjectIds')}
                                error={!!errors.subjectIds}
                                helperText={errors.subjectIds || (subjects.length === 0 ? 'No free subject available. Ask the admin to add one.' : '')}>
                                {subjects.map((sub) => <MenuItem key={sub.id} value={sub.id}>{sub.label}</MenuItem>)}
                            </TextField>
                        </Grid>
                    )}

                    <Grid item xs={12} sm={isStudent ? 6 : 12}>
                        <TextField fullWidth label="Full name" value={form.name} disabled />
                    </Grid>
                    {isStudent && (
                        <Grid item xs={12} sm={6}>
                            <TextField fullWidth label="Roll number" value={form.rollNum} disabled />
                        </Grid>
                    )}

                    <Grid item xs={12} sm={6}>
                        <TextField fullWidth required type="email" label="Email" value={form.email} onChange={set('email')} disabled={!isStudent}
                            error={!!errors.email} helperText={errors.email} autoComplete="email" />
                    </Grid>
                    <Grid item xs={12} sm={6}>
                        <TextField fullWidth required label="Phone number" value={form.phone} onChange={set('phone')}
                            inputProps={{ inputMode: 'numeric', maxLength: 10 }}
                            error={!!errors.phone} helperText={errors.phone} autoComplete="tel" />
                    </Grid>

                    <Grid item xs={12} sm={isStudent ? 6 : 12}>
                        <FormControl error={!!errors.gender}>
                            <FormLabel required>Gender</FormLabel>
                            <RadioGroup row value={form.gender} onChange={set('gender')}>
                                <FormControlLabel value="Male" control={<Radio />} label="Male" />
                                <FormControlLabel value="Female" control={<Radio />} label="Female" />
                                <FormControlLabel value="Other" control={<Radio />} label="Other" />
                            </RadioGroup>
                            {errors.gender && <Typography variant="caption" color="error">{errors.gender}</Typography>}
                        </FormControl>
                    </Grid>
                    {isStudent && (
                        <Grid item xs={12} sm={6}>
                            <TextField fullWidth type="date" label="Date of birth" value={form.dob} onChange={set('dob')}
                                InputLabelProps={{ shrink: true }} />
                        </Grid>
                    )}

                    <Grid item xs={12}>
                        <TextField fullWidth required multiline minRows={2} label="Address" value={form.address} onChange={set('address')}
                            error={!!errors.address} helperText={errors.address} autoComplete="street-address" />
                    </Grid>

                    {isStudent ? (
                        <>
                            <Grid item xs={12} sm={4}>
                                <TextField fullWidth label="Father's name" value={form.fatherName} onChange={set('fatherName')} />
                            </Grid>
                            <Grid item xs={12} sm={12}>
                                <TextField fullWidth label="University enrolment no. (optional)" value={form.universityNo} onChange={set('universityNo')} />
                            </Grid>
                            <Grid item xs={6} sm={4}>
                                <TextField fullWidth type="number" label="10th percentage" value={form.tenthPercent} onChange={set('tenthPercent')}
                                    inputProps={{ min: 0, max: 100, step: '0.01' }} error={!!errors.tenthPercent} helperText={errors.tenthPercent} />
                            </Grid>
                            <Grid item xs={6} sm={4}>
                                <TextField fullWidth type="number" label="12th percentage" value={form.twelfthPercent} onChange={set('twelfthPercent')}
                                    inputProps={{ min: 0, max: 100, step: '0.01' }} error={!!errors.twelfthPercent} helperText={errors.twelfthPercent} />
                            </Grid>
                        </>
                    ) : (
                        <Grid item xs={12}>
                            <TextField fullWidth label="Qualification (e.g. MCA, M.Tech)" value={form.qualification} onChange={set('qualification')} />
                        </Grid>
                    )}

                    <Grid item xs={12} sm={6}>
                        <TextField fullWidth required label="Password" type={showPass ? 'text' : 'password'} value={form.password}
                            onChange={set('password')} error={!!errors.password} helperText={errors.password} autoComplete="new-password"
                            InputProps={{
                                endAdornment: (
                                    <InputAdornment position="end">
                                        <IconButton onClick={() => setShowPass(!showPass)} edge="end">
                                            {showPass ? <Visibility /> : <VisibilityOff />}
                                        </IconButton>
                                    </InputAdornment>
                                ),
                            }} />
                    </Grid>
                    <Grid item xs={12} sm={6}>
                        <TextField fullWidth required label="Confirm password" type={showPass ? 'text' : 'password'} value={form.confirmPassword}
                            onChange={set('confirmPassword')} error={!!errors.confirmPassword} helperText={errors.confirmPassword} autoComplete="new-password" />
                    </Grid>
                </Grid>

                <Button type="submit" fullWidth variant="contained" disabled={loading}
                    sx={{ mt: 3, mb: 2, background: BRAND.red, '&:hover': { background: BRAND.redDark } }}>
                    {loading ? <CircularProgress size={24} color="inherit" /> : 'Create account'}
                </Button>
                <Typography variant="body2">
                    Already have an account? <Link to={`/${role}login`} style={{ color: BRAND.red }}>Log in</Link>
                </Typography>
            </Box>
        </Shell>
    );
};

const Shell = ({ title, subtitle, children }) => (
    <Box sx={{ minHeight: '100vh', py: 4, background: `linear-gradient(135deg, ${BRAND.navy} 0%, ${BRAND.redDark} 100%)` }}>
        <Container maxWidth="md">
            <Paper elevation={6} sx={{ p: { xs: 2, sm: 4 } }}>
                <Box sx={{ textAlign: 'center', mb: 3 }}>
                    <Logo size={90} />
                    <Typography variant="h4" sx={{ color: BRAND.navy, mt: 1 }}>{title}</Typography>
                    {subtitle && <Typography color="text.secondary">{subtitle}</Typography>}
                </Box>
                {children}
            </Paper>
        </Container>
    </Box>
);

export default SignupPage;
