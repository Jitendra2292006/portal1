import React, { useState } from 'react';
import axios from 'axios';
import {
    Alert, Box, Button, Card, CardContent, FormControl, FormControlLabel, FormLabel, Grid,
    Radio, RadioGroup, TextField, Typography,
} from '@mui/material';
import EditIcon from '@mui/icons-material/Edit';
import { BRAND } from './brand';

const BASE = process.env.REACT_APP_BASE_URL;

// What each role can fill in. `type` drives the input, `readOnly` fields are shown but not editable.
const FIELDS = {
    Student: [
        { key: 'email', label: 'Email', type: 'email' },
        { key: 'phone', label: 'Phone number', type: 'phone' },
        { key: 'gender', label: 'Gender', type: 'gender' },
        { key: 'dob', label: 'Date of birth', type: 'date' },
        { key: 'fatherName', label: "Father's name", type: 'text' },
        { key: 'universityNo', label: 'University enrolment no.', type: 'text' },
        { key: 'tenthPercent', label: '10th percentage', type: 'percent' },
        { key: 'twelfthPercent', label: '12th percentage', type: 'percent' },
        { key: 'address', label: 'Address', type: 'address', full: true },
    ],
    Teacher: [
        { key: 'email', label: 'Email (login ID)', type: 'email' },
        { key: 'phone', label: 'Phone number', type: 'phone' },
        { key: 'gender', label: 'Gender', type: 'gender' },
        { key: 'qualification', label: 'Qualification', type: 'text' },
        { key: 'address', label: 'Address', type: 'address', full: true },
    ],
};

const toInput = (field, value) => {
    if (value === undefined || value === null) return '';
    if (field.type === 'date') return String(value).slice(0, 10);
    return String(value);
};

const toDisplay = (field, value) => {
    if (value === undefined || value === null || value === '') return 'Not added';
    if (field.type === 'percent') return `${value}%`;
    if (field.type === 'date') return new Date(value).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' });
    return String(value);
};

/**
 * Shows personal details and lets the signed-in user (or an admin) edit them.
 *   role     'Student' | 'Teacher'
 *   user     the student / faculty record
 *   onSaved  called with the saved personal fields after a successful update
 *   canEdit  hide the Edit button when false
 */
const PersonalInfoCard = ({ role, user, onSaved, canEdit = true }) => {
    const fields = FIELDS[role];
    const [editing, setEditing] = useState(false);
    const [values, setValues] = useState({});
    const [errors, setErrors] = useState({});
    const [saving, setSaving] = useState(false);
    const [notice, setNotice] = useState(null);

    const startEdit = () => {
        const v = {};
        fields.forEach((f) => { v[f.key] = toInput(f, user[f.key]); });
        setValues(v);
        setErrors({});
        setNotice(null);
        setEditing(true);
    };

    const change = (key) => (event) => {
        setValues((v) => ({ ...v, [key]: event.target.value }));
        setErrors((e) => ({ ...e, [key]: undefined }));
    };

    const validate = () => {
        const e = {};
        fields.forEach((f) => {
            const v = String(values[f.key] ?? '').trim();
            if (f.type === 'phone' && v && !/^[0-9]{10}$/.test(v)) e[f.key] = 'Phone must be 10 digits';
            if (f.type === 'email' && !f.readOnly && v && !/^\S+@\S+\.\S+$/.test(v)) e[f.key] = 'Enter a valid email';
            if (f.type === 'percent' && v && (Number(v) < 0 || Number(v) > 100)) e[f.key] = 'Enter 0 to 100';
        });
        setErrors(e);
        return Object.keys(e).length === 0;
    };

    const save = async () => {
        if (!validate()) return;
        const payload = {};
        fields.filter((f) => !f.readOnly).forEach((f) => { payload[f.key] = values[f.key]; });

        setSaving(true);
        try {
            const res = await axios.put(`${BASE}/${role}/${user._id}`, payload, { headers: { 'Content-Type': 'application/json' } });
            if (res.data && res.data._id) {
                setNotice({ severity: 'success', text: 'Details saved.' });
                setEditing(false);
                // hand back only the personal fields, so populated links (year, college, subject) stay intact
                const updated = {};
                fields.forEach((f) => { updated[f.key] = res.data[f.key]; });
                if (onSaved) onSaved(updated);
            } else {
                setNotice({ severity: 'error', text: res.data?.message || 'Could not save.' });
            }
        } catch (err) {
            setNotice({ severity: 'error', text: 'Network error. Please try again.' });
        }
        setSaving(false);
    };

    return (
        <Card sx={{ mt: 2 }}>
            <CardContent>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
                    <Typography variant="h6">Personal Information</Typography>
                    {canEdit && !editing && (
                        <Button startIcon={<EditIcon />} onClick={startEdit} sx={{ color: BRAND.red }}>Edit</Button>
                    )}
                </Box>
                {notice && <Alert severity={notice.severity} sx={{ mb: 2 }} onClose={() => setNotice(null)}>{notice.text}</Alert>}

                <Grid container spacing={2}>
                    {fields.map((f) => (
                        <Grid item xs={12} sm={f.full ? 12 : 6} key={f.key}>
                            {!editing || f.readOnly ? (
                                <Typography variant="subtitle1" component="p">
                                    <strong>{f.label}:</strong> {toDisplay(f, user[f.key])}
                                </Typography>
                            ) : f.type === 'gender' ? (
                                <FormControl>
                                    <FormLabel>{f.label}</FormLabel>
                                    <RadioGroup row value={values[f.key]} onChange={change(f.key)}>
                                        <FormControlLabel value="Male" control={<Radio />} label="Male" />
                                        <FormControlLabel value="Female" control={<Radio />} label="Female" />
                                        <FormControlLabel value="Other" control={<Radio />} label="Other" />
                                    </RadioGroup>
                                </FormControl>
                            ) : (
                                <TextField
                                    fullWidth size="small" label={f.label}
                                    type={f.type === 'date' ? 'date' : f.type === 'percent' ? 'number' : f.type === 'email' ? 'email' : 'text'}
                                    multiline={f.type === 'address'} minRows={f.type === 'address' ? 2 : undefined}
                                    InputLabelProps={f.type === 'date' ? { shrink: true } : undefined}
                                    inputProps={f.type === 'percent' ? { min: 0, max: 100, step: '0.01' } : f.type === 'phone' ? { maxLength: 10, inputMode: 'numeric' } : undefined}
                                    value={values[f.key] ?? ''} onChange={change(f.key)}
                                    error={!!errors[f.key]} helperText={errors[f.key]}
                                />
                            )}
                        </Grid>
                    ))}
                </Grid>

                {editing && (
                    <Box sx={{ mt: 2, display: 'flex', gap: 1 }}>
                        <Button variant="contained" onClick={save} disabled={saving} sx={{ background: BRAND.red, '&:hover': { background: BRAND.redDark } }}>
                            {saving ? 'Saving...' : 'Save'}
                        </Button>
                        <Button onClick={() => setEditing(false)} disabled={saving}>Cancel</Button>
                    </Box>
                )}
            </CardContent>
        </Card>
    );
};

export default PersonalInfoCard;
