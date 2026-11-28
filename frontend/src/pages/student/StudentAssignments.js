import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { useSelector } from 'react-redux';
import { Alert, Box, Chip, Paper, Typography } from '@mui/material';
import { BRAND } from '../../components/brand';

const BASE = process.env.REACT_APP_BASE_URL;

// Student: assignments given by faculty for their year
const StudentAssignments = () => {
    const { currentUser } = useSelector((state) => state.user);
    const classId = currentUser.sclassName?._id;
    const [list, setList] = useState([]);
    const [error, setError] = useState('');
    const [filter, setFilter] = useState('all');

    useEffect(() => {
        if (!classId) return;
        axios.get(`${BASE}/AssignmentList/${classId}`)
            .then((res) => setList(Array.isArray(res.data) ? res.data : []))
            .catch(() => setError('Cannot load assignments.'));
    }, [classId]);

    const subjects = Array.from(new Map(list.filter((a) => a.subject).map((a) => [a.subject._id, a.subject.subName])).entries());
    const shown = filter === 'all' ? list : list.filter((a) => a.subject?._id === filter);

    const startOfToday = new Date(new Date().toISOString().slice(0, 10));

    return (
        <Box sx={{ p: { xs: 1, sm: 3 }, maxWidth: 900 }}>
            <Typography variant="h5" sx={{ mb: 2, color: BRAND.navy, fontWeight: 600 }}>
                My Assignments
            </Typography>
            {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
            {!error && list.length === 0 && <Alert severity="info">No assignments yet.</Alert>}
            {subjects.length > 1 && (
                <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', mb: 2 }}>
                    <Chip label="All subjects" clickable color={filter === 'all' ? 'primary' : 'default'} onClick={() => setFilter('all')} />
                    {subjects.map(([id, name]) => (
                        <Chip key={id} label={name} clickable color={filter === id ? 'primary' : 'default'} onClick={() => setFilter(id)} />
                    ))}
                </Box>
            )}
            {shown.map((a) => {
                const overdue = new Date(a.dueDate) < startOfToday;
                return (
                    <Paper key={a._id} sx={{ p: 2, mb: 1.5 }}>
                        <Box sx={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 1 }}>
                            <Typography sx={{ fontWeight: 600 }}>{a.title}</Typography>
                            <Chip size="small" color={overdue ? 'default' : 'warning'} variant="outlined"
                                label={`Last date: ${new Date(a.dueDate).toLocaleDateString('en-IN')}${overdue ? ' (over)' : ''}`} />
                        </Box>
                        <Typography variant="body2" color="text.secondary">
                            {a.subject?.subName}{a.teacher?.name ? ` | ${a.teacher.name}` : ''}
                        </Typography>
                        {a.description && <Typography variant="body2" sx={{ mt: 1, whiteSpace: 'pre-wrap' }}>{a.description}</Typography>}
                    </Paper>
                );
            })}
        </Box>
    );
};

export default StudentAssignments;
