import React, { useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Grid, Paper, Box, Container, Typography } from '@mui/material';
import { AccountCircle, School, Group } from '@mui/icons-material';
import styled from 'styled-components';
import { useSelector } from 'react-redux';
import Logo from '../components/Logo';
import { BRAND } from '../components/brand';

const options = [
  { role: 'Admin', icon: <AccountCircle fontSize="large" />, text: 'HOD / admin: manage years, subjects, faculty, students and attendance.', path: '/Adminlogin' },
  { role: 'Student', icon: <School fontSize="large" />, text: 'See your attendance, marks, subjects and update your profile.', path: '/Studentlogin' },
  { role: 'Teacher', label: 'Faculty', icon: <Group fontSize="large" />, text: 'Take attendance, add marks and update your profile.', path: '/Teacherlogin' },
];

const ChooseUser = () => {
  const navigate = useNavigate()
  const { status, currentUser, currentRole } = useSelector(state => state.user);

  useEffect(() => {
    if (status === 'success' || currentUser !== null) {
      if (currentRole === 'Admin') navigate('/Admin/dashboard');
      else if (currentRole === 'Student') navigate('/Student/dashboard');
      else if (currentRole === 'Teacher') navigate('/Teacher/dashboard');
    }
  }, [status, currentRole, navigate, currentUser]);

  return (
    <StyledContainer>
      <Container>
        <Box sx={{ textAlign: 'center', mb: 4 }}>
          <Box sx={{ display: 'inline-flex', background: 'white', borderRadius: '50%', p: 1.5 }}>
            <Logo size={110} />
          </Box>
          <Typography variant="h5" sx={{ color: 'white', mt: 2, fontWeight: 600 }}>Login as</Typography>
        </Box>
        <Grid container spacing={2} justifyContent="center">
          {options.map((o) => (
            <Grid item xs={12} sm={6} md={4} key={o.role}>
              <div onClick={() => navigate(o.path)}>
                <StyledPaper elevation={3}>
                  <Box mb={2}>{o.icon}</Box>
                  <StyledTypography>{o.label || o.role}</StyledTypography>
                  {o.text}
                </StyledPaper>
              </div>
            </Grid>
          ))}
        </Grid>
        <Typography sx={{ color: 'rgba(255,255,255,0.8)', textAlign: 'center', mt: 4 }}>
          New here?{' '}
          <Link to="/Studentsignup" style={{ color: BRAND.yellow }}>Student sign up</Link>
          {' | '}
          <Link to="/Teachersignup" style={{ color: BRAND.yellow }}>Faculty sign up</Link>
        </Typography>
        <Typography variant="body2" sx={{ textAlign: 'center', mt: 3 }}>
          <Link to="/SuperAdminlogin" style={{ color: 'rgba(255,255,255,0.6)' }}>Super Admin login</Link>
        </Typography>
      </Container>
    </StyledContainer>
  );
};

export default ChooseUser;

const StyledContainer = styled.div`
  background: linear-gradient(135deg, #1b2a5c, #8e1520);
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 2rem;
`;

const StyledPaper = styled(Paper)`
  padding: 20px;
  text-align: center;
  background-color: rgba(255, 255, 255, 0.1) !important;
  color: rgba(255, 255, 255, 0.85) !important;
  cursor: pointer;
  height: 100%;

  &:hover {
    background-color: rgba(255, 255, 255, 0.2) !important;
    color: white !important;
  }
`;

const StyledTypography = styled.h2`
  margin-bottom: 10px;
`;
