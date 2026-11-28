import { Box, Button, Container, Paper, Typography } from '@mui/material'
import { Link } from 'react-router-dom';
import SeeNotice from '../../components/SeeNotice';
import WelcomeHeader from '../../components/WelcomeHeader';

const steps = [
    { n: 1, text: 'Add the years (BCA 1st, 2nd, 3rd)', to: '/Admin/addclass', label: 'Add year' },
    { n: 2, text: 'Add the subjects of each year', to: '/Admin/subjects', label: 'Subjects' },
    { n: 3, text: 'Paste the student list (roll number, name)', to: '/Admin/studentlist', label: 'Student List' },
    { n: 4, text: 'Paste the faculty list (name, email)', to: '/Admin/facultylist', label: 'Faculty List' },
    { n: 5, text: 'Post a notice for everyone', to: '/Admin/addnotice', label: 'Add notice' },
];

const AdminHomePage = () => {
    return (
        <Container maxWidth="lg" sx={{ mt: 4, mb: 4 }}>
            <WelcomeHeader subtitle="Admin | BCA Portal" />

            <Paper sx={{ p: 2, mb: 3 }}>
                <Typography variant="h6" gutterBottom>Getting started</Typography>
                <Typography color="text.secondary" sx={{ mb: 1 }}>Students and faculty can sign up only after you add them to the lists.</Typography>
                {steps.map((s) => (
                    <Box key={s.n} sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1, py: 0.75, borderTop: '1px solid #eee', flexWrap: 'wrap' }}>
                        <Typography>{s.n}. {s.text}</Typography>
                        <Button component={Link} to={s.to} size="small" variant="outlined">{s.label}</Button>
                    </Box>
                ))}
            </Paper>

            <Paper sx={{ p: 2, display: 'flex', flexDirection: 'column' }}>
                <SeeNotice />
            </Paper>
        </Container>
    );
};

export default AdminHomePage
