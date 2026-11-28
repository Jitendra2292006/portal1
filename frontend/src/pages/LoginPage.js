import { useEffect, useState } from 'react';
import axios from 'axios';
import { Link, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { Grid, Box, Typography, Paper, Checkbox, FormControlLabel, TextField, CssBaseline, IconButton, InputAdornment, CircularProgress } from '@mui/material';
import { createTheme, ThemeProvider } from '@mui/material/styles';
import { Visibility, VisibilityOff } from '@mui/icons-material';
import Logo from "../components/Logo";
import UniversityLink from "../components/UniversityLink";
import RollNumberInput from "../components/RollNumberInput";
import { BRAND } from "../components/brand";
import { LightPurpleButton } from '../components/buttonStyles';
import styled from 'styled-components';
import { loginUser } from '../redux/userRelated/userHandle';
import Popup from '../components/Popup';

const defaultTheme = createTheme();

const LoginPage = ({ role }) => {

    const dispatch = useDispatch()
    const navigate = useNavigate()

    const { status, currentUser, response, error, currentRole } = useSelector(state => state.user);;

    const [toggle, setToggle] = useState(false)
    const [loader, setLoader] = useState(false)
    const [showPopup, setShowPopup] = useState(false);
    const [message, setMessage] = useState("");

    // simple "7 + 3 = ?" captcha, asked only after a few wrong passwords
    const [needCaptcha, setNeedCaptcha] = useState(false);
    const [captcha, setCaptcha] = useState(null);
    const [attempt, setAttempt] = useState(0);

    const [emailError, setEmailError] = useState(false);
    const [passwordError, setPasswordError] = useState(false);
    const [rollNumberError, setRollNumberError] = useState(false);

    const captchaFields = (event) => (needCaptcha && captcha
        ? { captchaToken: captcha.token, captchaAnswer: event.target.captchaAnswer ? event.target.captchaAnswer.value : '' }
        : {});

    const handleSubmit = (event) => {
        event.preventDefault();

        if (role === "Student") {
            const rollNum = event.target.rollNumber.value;
            const password = event.target.password.value;

            if (!rollNum || !password) {
                if (!rollNum) setRollNumberError(true);
                if (!password) setPasswordError(true);
                return;
            }
            localStorage.setItem('lastRoll', rollNum)
            const fields = { rollNum, password, ...captchaFields(event) }
            setLoader(true)
            setAttempt((n) => n + 1)
            dispatch(loginUser(fields, role))
        }

        else {
            const email = event.target.email.value;
            const password = event.target.password.value;

            if (!email || !password) {
                if (!email) setEmailError(true);
                if (!password) setPasswordError(true);
                return;
            }

            const fields = { email, password, ...captchaFields(event) }
            setLoader(true)
            setAttempt((n) => n + 1)
            dispatch(loginUser(fields, role))
        }
    };

    const handleInputChange = (event) => {
        const { name } = event.target;
        if (name === 'email') setEmailError(false);
        if (name === 'password') setPasswordError(false);
        if (name === 'rollNumber') setRollNumberError(false);
    };

    useEffect(() => {
        if (status === 'success' || currentUser !== null) {
            if (currentRole === 'Admin') {
                navigate('/Admin/dashboard');
            }
            else if (currentRole === 'Student') {
                navigate('/Student/dashboard');
            } else if (currentRole === 'Teacher') {
                navigate('/Teacher/dashboard');
            }
        }
        else if (status === 'failed') {
            if (/captcha/i.test(response || '')) setNeedCaptcha(true)
            setMessage(response)
            setShowPopup(true)
            setLoader(false)
        }
        else if (status === 'error') {
            setMessage("Network Error")
            setShowPopup(true)
            setLoader(false)
        }
    }, [status, currentRole, navigate, error, response, currentUser]);

    // get a fresh captcha when it is needed and after every failed try
    useEffect(() => {
        if (!needCaptcha) return;
        axios.get(`${process.env.REACT_APP_BASE_URL}/Captcha`)
            .then((res) => setCaptcha(res.data))
            .catch(() => setCaptcha(null));
    }, [needCaptcha, attempt]);

    const roleTitle = role === "Teacher" ? "Faculty" : role === "SuperAdmin" ? "Super Admin" : role;

    return (
        <ThemeProvider theme={defaultTheme}>
            <Grid container component="main" sx={{ height: '100vh' }}>
                <CssBaseline />
                <Grid item xs={12} sm={8} md={5} component={Paper} elevation={6} square>
                    <Box
                        sx={{
                            my: 8,
                            mx: 4,
                            display: 'flex',
                            flexDirection: 'column',
                            alignItems: 'center',
                        }}
                    >
                        <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 0.5, mb: 1 }}>
                            {[['A-', 90], ['A', 100], ['A+', 120]].map(([label, pct]) => (
                                <Box key={label} component="button" type="button" aria-label={`Text size ${label}`}
                                    onClick={() => { localStorage.setItem('fontScale', String(pct)); document.documentElement.style.fontSize = `${pct}%`; }}
                                    sx={{ border: '1px solid #bbb', borderRadius: 1, background: 'white', cursor: 'pointer', px: 1, py: 0.25, fontSize: 13 }}>
                                    {label}
                                </Box>
                            ))}
                        </Box>
                        <Logo size={90} style={{ marginBottom: 12 }} />
                        <Typography variant="h4" sx={{ mb: 2, color: BRAND.navy }}>
                            {roleTitle} Login
                        </Typography>
                        <Typography variant="h7">
                            Welcome back! Please enter your details
                        </Typography>
                        <Box component="form" noValidate onSubmit={handleSubmit} sx={{ mt: 2 }}>
                            {role === "Student" ? (
                                <>
                                    <RollNumberInput autoComplete="off" name="rollNumber" autoFocus error={rollNumberError}
                                        onChange={() => setRollNumberError(false)} />
                                </>
                            ) : (
                                <TextField
                                    margin="normal"
                                    required
                                    fullWidth
                                    id="email"
                                    label="Enter your email"
                                    name="email"
                                    autoComplete="email"
                                    autoFocus
                                    error={emailError}
                                    helperText={emailError && 'Email is required'}
                                    onChange={handleInputChange}
                                />
                            )}
                            <TextField
                                margin="normal"
                                required
                                fullWidth
                                name="password"
                                label="Password"
                                type={toggle ? 'text' : 'password'}
                                id="password"
                                autoComplete="current-password"
                                error={passwordError}
                                helperText={passwordError && 'Password is required'}
                                onChange={handleInputChange}
                                InputProps={{
                                    endAdornment: (
                                        <InputAdornment position="end">
                                            <IconButton onClick={() => setToggle(!toggle)}>
                                                {toggle ? (
                                                    <Visibility />
                                                ) : (
                                                    <VisibilityOff />
                                                )}
                                            </IconButton>
                                        </InputAdornment>
                                    ),
                                }}
                            />
                            <Grid container sx={{ display: "flex", justifyContent: "space-between" }}>
                                <FormControlLabel
                                    control={<Checkbox value="remember" color="primary" />}
                                    label="Remember me"
                                />
                                {role !== "Admin" && role !== "SuperAdmin" && (
                                    <StyledLink to={`/${role}forgot`}>
                                        Forgot password?
                                    </StyledLink>
                                )}
                            </Grid>
                            {needCaptcha && captcha && (
                                <TextField
                                    margin="normal"
                                    required
                                    fullWidth
                                    id="captchaAnswer"
                                    name="captchaAnswer"
                                    label={`Captcha: ${captcha.question}`}
                                    autoComplete="off"
                                    inputProps={{ inputMode: 'numeric' }}
                                />
                            )}
                            <LightPurpleButton
                                type="submit"
                                fullWidth
                                variant="contained"
                                sx={{ mt: 3 }}
                            >
                                {loader ?
                                    <CircularProgress size={24} color="inherit" />
                                    : "Login"}
                            </LightPurpleButton>
                            {role !== "Admin" && role !== "SuperAdmin" && (
                            <Grid container sx={{ mt: 2 }}>
                                    <Grid>
                                        Don't have an account?
                                    </Grid>
                                    <Grid item sx={{ ml: 2 }}>
                                        <StyledLink to={`/${role}signup`}>
                                            Sign up
                                        </StyledLink>
                                    </Grid>
                                </Grid>
                            )}
                        </Box>
                        {role === "Student" && (
                            <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 2 }}>
                                New student? Your admin must add your roll number first. Then tap "Sign up", enter your name and roll number, and set a password.
                            </Typography>
                        )}
                        {role === "Teacher" && (
                            <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 2 }}>
                                New faculty? Your admin must add your email first. Then tap "Sign up", enter that email and set a password.
                            </Typography>
                        )}
                        {role !== "Admin" && role !== "SuperAdmin" && <UniversityLink sx={{ mt: 2 }} />}
                    </Box>
                </Grid>
                <Grid
                    item
                    xs={false}
                    sm={4}
                    md={7}
                    sx={{
                        background: `linear-gradient(135deg, ${BRAND.navy} 0%, ${BRAND.redDark} 100%)`,
                        display: { xs: 'none', sm: 'flex' },
                        flexDirection: 'column',
                        alignItems: 'center',
                        justifyContent: 'center',
                        color: 'white',
                        textAlign: 'center',
                        p: 4,
                    }}
                >
                    <Box sx={{ background: 'white', borderRadius: '50%', p: 3, display: 'inline-flex' }}>
                        <Logo size={240} />
                    </Box>
                    <Typography variant="h5" sx={{ mt: 3, fontWeight: 600 }}>{BRAND.portalName}</Typography>
                    <Typography sx={{ opacity: 0.85 }}>{BRAND.collegeName}</Typography>
                </Grid>
            </Grid>
            <Popup message={message} setShowPopup={setShowPopup} showPopup={showPopup} />
        </ThemeProvider>
    );
}

export default LoginPage

const StyledLink = styled(Link)`
  margin-top: 9px;
  text-decoration: none;
  color: #7f56da;
`;
