import React, { useEffect, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate, useParams } from 'react-router-dom';
import { getSubjectDetails } from '../../../redux/sclassRelated/sclassHandle';
import Popup from '../../../components/Popup';
import { registerUser } from '../../../redux/userRelated/userHandle';
import { underControl } from '../../../redux/userRelated/userSlice';
import {
  Alert, Box, Button, CircularProgress, Container, FormControl, FormControlLabel, FormLabel, Grid, Paper,
  Radio, RadioGroup, TextField, Typography,
} from '@mui/material';
import { BRAND } from '../../../components/brand';

// Admin adds a faculty directly (no sign up needed). Same look as the sign up form.
const AddTeacher = () => {
  const params = useParams()
  const dispatch = useDispatch()
  const navigate = useNavigate()

  const subjectID = params.id

  const { status, response, error } = useSelector(state => state.user);
  const { subjectDetails } = useSelector((state) => state.sclass);

  useEffect(() => {
    dispatch(getSubjectDetails(subjectID, "Subject"));
  }, [dispatch, subjectID]);

  const [form, setForm] = useState({ name: '', email: '', phone: '', gender: '', qualification: '', address: '', password: '' });
  const set = (key) => (event) => setForm((f) => ({ ...f, [key]: event.target.value }));

  const [showPopup, setShowPopup] = useState(false);
  const [message, setMessage] = useState("");
  const [loader, setLoader] = useState(false)

  const role = "Teacher"
  const school = subjectDetails && subjectDetails.school
  const teachSubject = subjectDetails && subjectDetails._id
  const teachSclass = subjectDetails && subjectDetails.sclassName && subjectDetails.sclassName._id

  const submitHandler = (event) => {
    event.preventDefault()
    setLoader(true)
    dispatch(registerUser({ ...form, role, school, teachSubject, teachSclass }, role))
  }

  useEffect(() => {
    if (status === 'added') {
      dispatch(underControl())
      navigate("/Admin/teachers")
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
        <Typography variant="h5" sx={{ mb: 0.5, color: BRAND.navy, fontWeight: 600 }}>Add Faculty</Typography>
        <Typography color="text.secondary" sx={{ mb: 2 }}>
          Faculty can also sign up themselves if you add them to the Faculty List.
        </Typography>
        <Alert severity="info" icon={false} sx={{ mb: 2 }}>
          Subject: <strong>{subjectDetails && subjectDetails.subName}</strong>
          {' | '}Year: <strong>{subjectDetails && subjectDetails.sclassName && subjectDetails.sclassName.sclassName}</strong>
        </Alert>

        <Box component="form" onSubmit={submitHandler}>
          <Grid container spacing={2}>
            <Grid item xs={12} sm={6}>
              <TextField fullWidth required label="Full name" value={form.name} onChange={set('name')} autoComplete="name" />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField fullWidth required type="email" label="Email (used to log in)" value={form.email} onChange={set('email')} autoComplete="email" />
            </Grid>

            <Grid item xs={12} sm={6}>
              <TextField fullWidth label="Phone number" value={form.phone} onChange={set('phone')}
                inputProps={{ inputMode: 'numeric', maxLength: 10 }} autoComplete="tel" />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField fullWidth label="Qualification (e.g. MCA, M.Tech)" value={form.qualification} onChange={set('qualification')} />
            </Grid>

            <Grid item xs={12}>
              <FormControl>
                <FormLabel>Gender</FormLabel>
                <RadioGroup row value={form.gender} onChange={set('gender')}>
                  <FormControlLabel value="Male" control={<Radio />} label="Male" />
                  <FormControlLabel value="Female" control={<Radio />} label="Female" />
                  <FormControlLabel value="Other" control={<Radio />} label="Other" />
                </RadioGroup>
              </FormControl>
            </Grid>

            <Grid item xs={12}>
              <TextField fullWidth multiline minRows={2} label="Address" value={form.address} onChange={set('address')} autoComplete="street-address" />
            </Grid>

            <Grid item xs={12} sm={6}>
              <TextField fullWidth required type="password" label="Password (min 6 characters)" value={form.password}
                onChange={set('password')} autoComplete="new-password" />
            </Grid>
          </Grid>

          <Box sx={{ mt: 3, display: 'flex', gap: 1 }}>
            <Button type="submit" variant="contained" disabled={loader}
              sx={{ background: BRAND.red, '&:hover': { background: BRAND.redDark } }}>
              {loader ? <CircularProgress size={24} color="inherit" /> : 'Add faculty'}
            </Button>
            <Button onClick={() => navigate(-1)} disabled={loader}>Cancel</Button>
          </Box>
        </Box>
      </Paper>
      <Popup message={message} setShowPopup={setShowPopup} showPopup={showPopup} />
    </Container>
  )
}

export default AddTeacher
