import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { registerUser } from '../../../redux/userRelated/userHandle';
import Popup from '../../../components/Popup';
import { underControl } from '../../../redux/userRelated/userSlice';
import { getAllSclasses } from '../../../redux/sclassRelated/sclassHandle';
import {
    Box, Button, CircularProgress, Container, FormControl, FormControlLabel, FormLabel, Grid, MenuItem,
    Paper, Radio, RadioGroup, TextField, Typography,
} from '@mui/material';
import { BRAND } from '../../../components/brand';

// Admin adds a student directly (no sign up needed). Same look as the sign up form.
const AddStudent = ({ situation }) => {
    const dispatch = useDispatch()
    const navigate = useNavigate()
    const params = useParams()

    const { status, currentUser, response, error } = useSelector(state => state.user);
    const { sclassesList } = useSelector((state) => state.sclass);

    const [form, setForm] = useState({
        name: '', rollNum: '', sclassName: '', phone: '', email: '', gender: '', dob: '', address: '',
        fatherName: '', tenthPercent: '', twelfthPercent: '', password: '',
    });
    const set = (key) => (event) => setForm((f) => ({ ...f, [key]: event.target.value }));

    const adminID = currentUser._id
    const role = "Student"

    const [showPopup, setShowPopup] = useState(false);
    const [message, setMessage] = useState("");
    const [loader, setLoader] = useState(false)

    useEffect(() => {
        if (situation === "Class") setForm((f) => ({ ...f, sclassName: params.id }));
    }, [params.id, situation]);

    useEffect(() => {
        dispatch(getAllSclasses(adminID, "Sclass"));
    }, [adminID, dispatch]);

    const submitHandler = (event) => {
        event.preventDefault()
        if (!form.sclassName) {
            setMessage("Please select a year")
            setShowPopup(true)
        } else {
            setLoader(true)
            dispatch(registerUser({ ...form, adminID, role, attendance: [] }, role))
        }
    }

    useEffect(() => {
        if (status === 'added') {
            dispatch(underControl())
            navigate(-1)
        }
        else if (status === 'failed') {
            setMessage(response)
            setShowPopup(true)
            setLoader(false)
        }
        else if (status === 'error') {
            setMessage("Network Error")
            setShowPopup(true)
            setLoader(false)
        }
    }, [status, navigate, error, response, dispatch]);

    return (
        <Container maxWidth="md" sx={{ py: 3 }}>
            <Paper sx={{ p: { xs: 2, sm: 3 } }}>
                <Typography variant="h5" sx={{ mb: 0.5, color: BRAND.navy, fontWeight: 600 }}>Add Student</Typography>
                <Typography color="text.secondary" sx={{ mb: 2 }}>
                    Students can also sign up themselves if you add them to the Student List.
                </Typography>

                <Box component="form" onSubmit={submitHandler}>
                    <Grid container spacing={2}>
                        <Grid item xs={12} sm={6}>
                            <TextField select fullWidth required label="Year" value={form.sclassName} onChange={set('sclassName')}
                                disabled={situation === "Class"}>
                                {(sclassesList || []).map((y) => <MenuItem key={y._id} value={y._id}>{y.sclassName}</MenuItem>)}
                            </TextField>
                        </Grid>
                        <Grid item xs={12} sm={6}>
                            <TextField fullWidth required type="number" label="Roll number" value={form.rollNum} onChange={set('rollNum')} />
                        </Grid>
                        <Grid item xs={12}>
                            <TextField fullWidth required label="Full name" value={form.name} onChange={set('name')} autoComplete="name" />
                        </Grid>

                        <Grid item xs={12} sm={6}>
                            <TextField fullWidth label="Phone number" value={form.phone} onChange={set('phone')}
                                inputProps={{ inputMode: 'numeric', maxLength: 10 }} autoComplete="tel" />
                        </Grid>
                        <Grid item xs={12} sm={6}>
                            <TextField fullWidth type="email" label="Email" value={form.email} onChange={set('email')} autoComplete="email" />
                        </Grid>

                        <Grid item xs={12} sm={6}>
                            <FormControl>
                                <FormLabel>Gender</FormLabel>
                                <RadioGroup row value={form.gender} onChange={set('gender')}>
                                    <FormControlLabel value="Male" control={<Radio />} label="Male" />
                                    <FormControlLabel value="Female" control={<Radio />} label="Female" />
                                    <FormControlLabel value="Other" control={<Radio />} label="Other" />
                                </RadioGroup>
                            </FormControl>
                        </Grid>
                        <Grid item xs={12} sm={6}>
                            <TextField fullWidth type="date" label="Date of birth" value={form.dob} onChange={set('dob')} InputLabelProps={{ shrink: true }} />
                        </Grid>

                        <Grid item xs={12}>
                            <TextField fullWidth multiline minRows={2} label="Address" value={form.address} onChange={set('address')} autoComplete="street-address" />
                        </Grid>

                        <Grid item xs={12} sm={4}>
                            <TextField fullWidth label="Father's name" value={form.fatherName} onChange={set('fatherName')} />
                        </Grid>
                        <Grid item xs={6} sm={4}>
                            <TextField fullWidth type="number" label="10th percentage" value={form.tenthPercent} onChange={set('tenthPercent')}
                                inputProps={{ min: 0, max: 100, step: '0.01' }} />
                        </Grid>
                        <Grid item xs={6} sm={4}>
                            <TextField fullWidth type="number" label="12th percentage" value={form.twelfthPercent} onChange={set('twelfthPercent')}
                                inputProps={{ min: 0, max: 100, step: '0.01' }} />
                        </Grid>

                        <Grid item xs={12} sm={6}>
                            <TextField fullWidth required type="password" label="Password (min 6 characters)" value={form.password}
                                onChange={set('password')} autoComplete="new-password" />
                        </Grid>
                    </Grid>

                    <Box sx={{ mt: 3, display: 'flex', gap: 1 }}>
                        <Button type="submit" variant="contained" disabled={loader}
                            sx={{ background: BRAND.red, '&:hover': { background: BRAND.redDark } }}>
                            {loader ? <CircularProgress size={24} color="inherit" /> : 'Add student'}
                        </Button>
                        <Button onClick={() => navigate(-1)} disabled={loader}>Cancel</Button>
                    </Box>
                </Box>
            </Paper>
            <Popup message={message} setShowPopup={setShowPopup} showPopup={showPopup} />
        </Container>
    )
}

export default AddStudent
