import React from 'react';
import { Box, Typography } from '@mui/material';
import { useSelector } from 'react-redux';
import Logo from './Logo';
import UniversityLink from './UniversityLink';
import { BRAND } from './brand';

const WelcomeHeader = ({ subtitle }) => {
    const { currentUser } = useSelector((state) => state.user);
    return (
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 3 }}>
            <Logo size={64} />
            <Box>
                <Typography variant="h5" sx={{ color: BRAND.navy, fontWeight: 600 }}>
                    Welcome, {currentUser.name}
                </Typography>
                <Typography color="text.secondary">{subtitle || BRAND.collegeName}</Typography>
                {currentUser.role !== 'Admin' && <UniversityLink sx={{ mt: 1 }} />}
            </Box>
        </Box>
    );
};

export default WelcomeHeader;
