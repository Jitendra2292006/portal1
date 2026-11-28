import { Container, Paper } from '@mui/material'
import SeeNotice from '../../components/SeeNotice';
import WelcomeHeader from '../../components/WelcomeHeader';
import { useTeacherSubject } from '../../hooks/useTeacherSubject';

const TeacherHomePage = () => {
    const { subjects } = useTeacherSubject();
    const subtitle = `Faculty | ${subjects.map((s) => s.subName).join(', ')}`;

    return (
        <Container maxWidth="lg" sx={{ mt: 4, mb: 4 }}>
            <WelcomeHeader subtitle={subtitle} />
            <Paper sx={{ p: 2, display: 'flex', flexDirection: 'column' }}>
                <SeeNotice />
            </Paper>
        </Container>
    )
}

export default TeacherHomePage
