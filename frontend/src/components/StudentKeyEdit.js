import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { Alert, Box, Button, Typography } from '@mui/material';
import EditIcon from '@mui/icons-material/Edit';
import EditDialog from './EditDialog';

const BASE = process.env.REACT_APP_BASE_URL;

// Admin: correct a wrong name, roll number or year of a student
const StudentKeyEdit = ({ student, adminId, onSaved }) => {
    const [open, setOpen] = useState(false);
    const [years, setYears] = useState([]);
    const [notice, setNotice] = useState(null);

    useEffect(() => {
        axios.get(`${BASE}/SclassList/${adminId}`)
            .then((res) => setYears(Array.isArray(res.data) ? res.data : []))
            .catch(() => setYears([]));
    }, [adminId]);

    return (
        <Box sx={{ my: 1 }}>
            <Button size="small" variant="outlined" startIcon={<EditIcon />} onClick={() => setOpen(true)}>
                Fix name / roll number / year
            </Button>
            {notice && <Alert severity="success" sx={{ mt: 1 }} onClose={() => setNotice(null)}>{notice}</Alert>}
            <EditDialog open={open} title="Fix student details" onClose={() => setOpen(false)}
                initial={{ name: student.name, rollNum: student.rollNum, sclassName: student.sclassName?._id || student.sclassName, clearRecords: true }}
                fields={[
                    { key: 'name', label: 'Full name', required: true },
                    { key: 'rollNum', label: 'Roll number', type: 'number', required: true },
                    { key: 'sclassName', label: 'Year', options: years.map((y) => ({ value: y._id, label: y.sclassName })) },
                    { key: 'clearRecords', checkbox: true, label: 'If the year changes, clear the old attendance and marks (the new year has different subjects)' },
                ]}
                onSave={async (v) => {
                    try {
                        const res = await axios.put(`${BASE}/Student/${student._id}`, { name: v.name, rollNum: v.rollNum, sclassName: v.sclassName, clearRecords: !!v.clearRecords });
                        if (!res.data || !res.data._id) return res.data?.message || 'Could not save';
                        setNotice('Saved.');
                        if (onSaved) onSaved();
                    } catch (e) { return 'Network error'; }
                }} />
            <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
                Changing the year: tick the box to start the new year with empty attendance and marks. Untick it to keep the old records.
            </Typography>
        </Box>
    );
};

export default StudentKeyEdit;
