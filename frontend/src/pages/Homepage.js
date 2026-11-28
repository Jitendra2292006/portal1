import React from 'react';
import { Link } from 'react-router-dom';
import { Box, Button, Container, Typography } from '@mui/material';
import Logo from '../components/Logo';
import { BRAND } from '../components/brand';

const Homepage = () => {
    return (
        <Box sx={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', background: `linear-gradient(135deg, ${BRAND.navy} 0%, ${BRAND.redDark} 100%)`, color: 'white' }}>
            <Container maxWidth="sm" sx={{ flexGrow: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', textAlign: 'center', py: 6 }}>
                <Box sx={{ background: 'white', borderRadius: '50%', p: 2.5, display: 'inline-flex', boxShadow: 6 }}>
                    <Logo size={200} />
                </Box>
                <Typography variant="h4" sx={{ fontWeight: 700, mt: 3 }}>BCA Portal</Typography>
                <Typography sx={{ color: BRAND.yellow, mb: 4 }}>{BRAND.collegeName}</Typography>

                <Button component={Link} to="/choose" variant="contained" size="large" fullWidth
                    sx={{ maxWidth: 320, background: BRAND.yellow, color: '#222', fontWeight: 700, '&:hover': { background: '#d9ca0b' } }}>
                    Login
                </Button>
                <Typography variant="body2" sx={{ mt: 2, opacity: 0.85 }}>
                    Admin, Faculty and Student login from here
                </Typography>
            </Container>

            <Box sx={{ background: 'rgba(0,0,0,0.25)', py: 4 }}>
                <Container maxWidth="md">
                    <Typography variant="h6" sx={{ color: BRAND.yellow, mb: 1 }}>About the institute</Typography>
                    <Typography sx={{ opacity: 0.9 }}>
                        Bipin Tripathi Kumaon Institute of Technology (BTKIT), formerly Kumaon Engineering College,
                        is an autonomous engineering institute at Dwarahat in Almora district, Uttarakhand.
                        It offers B.Tech, M.Tech, MCA and Ph.D. programmes, and this portal serves the three-year
                        BCA course: students, faculty, attendance, assignments and notices in one place.
                    </Typography>
                    <Typography variant="body2" sx={{ mt: 2, opacity: 0.7 }}>
                        Motto: उत्तिष्ठत जाग्रत प्राप्य वरान्निबोधत
                    </Typography>
                </Container>
            </Box>
        </Box>
    );
};

export default Homepage;
