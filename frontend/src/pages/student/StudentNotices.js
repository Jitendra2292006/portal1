import React from 'react';
import { Container, Paper, Typography } from '@mui/material';
import SeeNotice from '../../components/SeeNotice';
import { BRAND } from '../../components/brand';

const StudentNotices = () => (
    <Container maxWidth="md" sx={{ py: 3 }}>
        <Typography variant="h5" sx={{ mb: 2, color: BRAND.navy, fontWeight: 600 }}>Notices</Typography>
        <Paper sx={{ p: 2 }}><SeeNotice /></Paper>
    </Container>
);

export default StudentNotices;
