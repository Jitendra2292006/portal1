import React, { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Alert, Box, Button, Paper, Table, TableBody, TableCell, TableHead, TableRow, Typography } from '@mui/material';
import { getUserDetails } from '../../redux/userRelated/userHandle';
import { BRAND } from '../../components/brand';

const pct = (p, h) => (h ? `${Math.round((p / h) * 100)}%` : '-');

// Student: records of the finished years (saved by "New Session"), with download and print
const StudentRecords = () => {
    const dispatch = useDispatch();
    const { currentUser, userDetails } = useSelector((state) => state.user);

    useEffect(() => { dispatch(getUserDetails(currentUser._id, 'Student')); }, [dispatch, currentUser._id]);

    const history = (userDetails && userDetails.history) || [];

    const download = () => {
        const rows = [['Year', 'Subject', 'Classes held', 'Classes attended', 'Attendance %', 'Internal marks']];
        history.forEach((h) => {
            const marks = {};
            (h.marks || []).forEach((m) => { marks[m.subject] = m.outOf ? `${m.marksObtained} / ${m.outOf}` : m.marksObtained; });
            const names = Array.from(new Set([...(h.attendance || []).map((a) => a.subject), ...Object.keys(marks)]));
            names.forEach((name) => {
                const a = (h.attendance || []).find((x) => x.subject === name) || { held: 0, present: 0 };
                rows.push([h.yearName, name, a.held, a.present, pct(a.present, a.held), marks[name] ?? '']);
            });
        });
        const csv = rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n');
        const link = document.createElement('a');
        link.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
        link.download = `records-${currentUser.rollNum}.csv`;
        link.click();
        URL.revokeObjectURL(link.href);
    };

    return (
        <Box sx={{ p: { xs: 1, sm: 3 }, maxWidth: 900 }}>
            <Typography variant="h5" sx={{ mb: 1, color: BRAND.navy, fontWeight: 600 }}>My Records</Typography>
            <Alert severity="info" sx={{ mb: 2 }}>
                College records only (attendance and internal marks). This is not the university marksheet or result.
            </Alert>
            {history.length === 0 && <Typography color="text.secondary">Records of finished years will appear here after a new session starts.</Typography>}
            {history.length > 0 && (
                <Box sx={{ mb: 2, display: 'flex', gap: 1 }} className="no-print">
                    <Button variant="contained" onClick={download} sx={{ background: BRAND.red, '&:hover': { background: BRAND.redDark } }}>Download (CSV)</Button>
                    <Button variant="outlined" onClick={() => window.print()}>Print / Save as PDF</Button>
                </Box>
            )}
            <Typography sx={{ display: 'none' }} className="print-only">{currentUser.name} | Roll No. {currentUser.rollNum}</Typography>
            {history.map((h, i) => {
                const marks = {};
                (h.marks || []).forEach((m) => { marks[m.subject] = m.outOf ? `${m.marksObtained} / ${m.outOf}` : m.marksObtained; });
                const names = Array.from(new Set([...(h.attendance || []).map((a) => a.subject), ...Object.keys(marks)]));
                return (
                    <Paper key={i} sx={{ p: 2, mb: 2 }}>
                        <Typography variant="h6">{h.yearName}</Typography>
                        <Table size="small">
                            <TableHead>
                                <TableRow>
                                    <TableCell>Subject</TableCell><TableCell align="right">Held</TableCell><TableCell align="right">Attended</TableCell>
                                    <TableCell align="right">%</TableCell><TableCell align="right">Internal marks</TableCell>
                                </TableRow>
                            </TableHead>
                            <TableBody>
                                {names.map((name) => {
                                    const a = (h.attendance || []).find((x) => x.subject === name) || { held: 0, present: 0 };
                                    return (
                                        <TableRow key={name}>
                                            <TableCell>{name}</TableCell>
                                            <TableCell align="right">{a.held}</TableCell>
                                            <TableCell align="right">{a.present}</TableCell>
                                            <TableCell align="right">{pct(a.present, a.held)}</TableCell>
                                            <TableCell align="right">{marks[name] ?? '-'}</TableCell>
                                        </TableRow>
                                    );
                                })}
                            </TableBody>
                        </Table>
                    </Paper>
                );
            })}
        </Box>
    );
};

export default StudentRecords;
