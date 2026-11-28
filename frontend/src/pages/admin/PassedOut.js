import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import { Alert, Box, Button, Paper, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, TextField, Typography } from '@mui/material';
import { BRAND } from '../../components/brand';

const BASE = process.env.REACT_APP_BASE_URL;

// Admin: students who finished the last year (their accounts stay, view only)
const PassedOut = () => {
    const navigate = useNavigate();
    const [list, setList] = useState([]);
    const [q, setQ] = useState('');
    const [error, setError] = useState('');

    useEffect(() => {
        axios.get(`${BASE}/PassedOut`)
            .then((res) => setList(Array.isArray(res.data) ? res.data : []))
            .catch(() => setError('Cannot load the list.'));
    }, []);

    const shown = list.filter((s) => `${s.name} ${s.rollNum}`.toLowerCase().includes(q.trim().toLowerCase()));

    return (
        <Box sx={{ p: { xs: 1, sm: 3 }, maxWidth: 900 }}>
            <Typography variant="h5" sx={{ mb: 1, color: BRAND.navy, fontWeight: 600 }}>Passed Out</Typography>
            <Typography color="text.secondary" sx={{ mb: 2 }}>
                Students who finished the last year. They can still log in to see and download their records.
            </Typography>
            {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
            <TextField size="small" placeholder="Search name or roll number" value={q} onChange={(e) => setQ(e.target.value)} sx={{ mb: 2, minWidth: 260 }} />
            <Paper>
                <TableContainer>
                    <Table size="small">
                        <TableHead>
                            <TableRow>
                                <TableCell>Roll No.</TableCell><TableCell>Name</TableCell><TableCell>Last year</TableCell><TableCell>Passed out on</TableCell><TableCell align="right" />
                            </TableRow>
                        </TableHead>
                        <TableBody>
                            {shown.map((s) => (
                                <TableRow key={s._id}>
                                    <TableCell>{s.rollNum}</TableCell>
                                    <TableCell>{s.name}</TableCell>
                                    <TableCell>{s.sclassName?.sclassName}</TableCell>
                                    <TableCell>{s.passedOutOn ? new Date(s.passedOutOn).toLocaleDateString('en-IN') : ''}</TableCell>
                                    <TableCell align="right"><Button size="small" onClick={() => navigate(`/Admin/students/student/${s._id}`)}>View</Button></TableCell>
                                </TableRow>
                            ))}
                            {shown.length === 0 && <TableRow><TableCell colSpan={5}><Typography color="text.secondary">Nobody here yet.</Typography></TableCell></TableRow>}
                        </TableBody>
                    </Table>
                </TableContainer>
            </Paper>
        </Box>
    );
};

export default PassedOut;
