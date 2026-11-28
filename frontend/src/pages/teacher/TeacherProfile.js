import React, { useEffect, useState } from 'react'
import axios from 'axios';
import { Alert, Box, Button, Chip, Container, MenuItem, Paper, TextField, Typography } from '@mui/material';
import { useDispatch, useSelector } from 'react-redux';
import { useTeacherSubject } from '../../hooks/useTeacherSubject';
import ProfilePhoto from '../../components/ProfilePhoto';
import PersonalInfoCard from '../../components/PersonalInfoCard';
import { userUpdated } from '../../redux/userRelated/userSlice';

const BASE = process.env.REACT_APP_BASE_URL;

const TeacherProfile = () => {
  const dispatch = useDispatch();
  const { currentUser } = useSelector((state) => state.user);
  const { subjects } = useTeacherSubject();

  const [free, setFree] = useState([]);       // free subjects of every year
  const [subjectId, setSubjectId] = useState('');
  const [notice, setNotice] = useState(null);

  const schoolId = currentUser.school?._id;

  // every subject nobody teaches yet, with its year
  useEffect(() => {
    if (!schoolId) return;
    let cancelled = false;
    (async () => {
      try {
        const years = await axios.get(`${BASE}/SclassList/${schoolId}`);
        const all = [];
        for (const year of Array.isArray(years.data) ? years.data : []) {
          const res = await axios.get(`${BASE}/FreeSubjectList/${year._id}`);
          if (Array.isArray(res.data)) res.data.forEach((s) => all.push({ id: s._id, label: `${s.subName} (${year.sclassName})` }));
        }
        if (!cancelled) setFree(all);
      } catch (e) { if (!cancelled) setFree([]); }
    })();
    return () => { cancelled = true; };
  }, [schoolId, subjects.length]);

  const addSubject = async () => {
    try {
      const res = await axios.put(`${BASE}/MySubject`, { subjectId });
      if (res.data && res.data.teachSubjects) {
        dispatch(userUpdated({ teachSubjects: res.data.teachSubjects }));
        setSubjectId('');
        setNotice({ severity: 'success', text: 'Subject added. Use the box in the top bar to switch between your subjects.' });
      } else {
        setNotice({ severity: 'error', text: res.data?.message || 'Could not add the subject.' });
      }
    } catch (e) { setNotice({ severity: 'error', text: 'Network error. Please try again.' }); }
  };

  return (
    <Container maxWidth="md" sx={{ py: 2 }}>
      <Paper elevation={3} sx={{ p: 3, textAlign: 'center' }}>
        <Box display="flex" justifyContent="center" mb={1}>
          <ProfilePhoto role="Teacher" user={currentUser} onSaved={(photo) => dispatch(userUpdated({ photo }))} />
        </Box>
        <Typography variant="h5">{currentUser.name}</Typography>
        <Typography>Faculty | {currentUser.school?.schoolName}</Typography>
      </Paper>

      <Paper sx={{ p: 2, mt: 2 }}>
        <Typography variant="h6" gutterBottom>My subjects</Typography>
        {notice && <Alert severity={notice.severity} sx={{ mb: 1 }} onClose={() => setNotice(null)}>{notice.text}</Alert>}
        <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', mb: 2 }}>
          {subjects.length === 0 && <Typography color="text.secondary">No subject yet.</Typography>}
          {subjects.map((s) => <Chip key={s._id} label={`${s.subName} (${s.sclassName?.sclassName})`} />)}
        </Box>
        <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', alignItems: 'center' }}>
          <TextField select size="small" label="Add a subject" value={subjectId} onChange={(e) => setSubjectId(e.target.value)} sx={{ minWidth: 260 }}
            helperText={free.length === 0 ? 'No free subject available right now' : 'Only subjects nobody teaches yet are listed'}>
            {free.map((s) => <MenuItem key={s.id} value={s.id}>{s.label}</MenuItem>)}
          </TextField>
          <Button variant="contained" disabled={!subjectId} onClick={addSubject}>Add</Button>
        </Box>
        <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1 }}>To remove a subject, ask the admin.</Typography>
      </Paper>

      <PersonalInfoCard role="Teacher" user={currentUser} onSaved={(saved) => dispatch(userUpdated(saved))} />
    </Container>
  )
}

export default TeacherProfile
