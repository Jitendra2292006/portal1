import React from 'react';
import { Box, Container, Paper, Typography } from '@mui/material';
import { useDispatch, useSelector } from 'react-redux';
import ProfilePhoto from '../../components/ProfilePhoto';
import { userUpdated } from '../../redux/userRelated/userSlice';

// The admin name, email, password and college name are set in backend/.env, so only the photo is editable here.
const AdminProfile = () => {
    const dispatch = useDispatch();
    const { currentUser } = useSelector((state) => state.user);

    return (
        <Container maxWidth="sm" sx={{ py: 3 }}>
            <Paper elevation={3} sx={{ p: 3, textAlign: 'center' }}>
                <ProfilePhoto role="Admin" user={currentUser} size={130} onSaved={(photo) => dispatch(userUpdated({ photo }))} />
                <Typography variant="h5" sx={{ mt: 2 }}>{currentUser.name}</Typography>
                <Typography color="text.secondary">Admin</Typography>
                <Typography sx={{ mt: 1 }}>{currentUser.email}</Typography>
                <Typography>{currentUser.schoolName}</Typography>
                <Box sx={{ mt: 2 }}>
                    <Typography variant="caption" color="text.secondary">
                        Name, email, password and college name are changed in the server settings (.env), not here.
                    </Typography>
                </Box>
            </Paper>
        </Container>
    );
};

export default AdminProfile;
