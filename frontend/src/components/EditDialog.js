import React, { useEffect, useState } from 'react';
import { Alert, Button, Checkbox, Dialog, DialogActions, DialogContent, DialogTitle, FormControlLabel, MenuItem, TextField } from '@mui/material';

/**
 * Small edit form in a popup.
 *   fields   [{ key, label, type?, required?, options? }]   options = [{ value, label }] makes it a dropdown
 *   initial  { key: value }
 *   onSave   async (values) => error text, or nothing when it worked
 */
const EditDialog = ({ open, title, fields, initial, onClose, onSave }) => {
    const [values, setValues] = useState({});
    const [error, setError] = useState('');
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        if (open) { setValues({ ...initial }); setError(''); }
    }, [open, initial]);

    const submit = async (e) => {
        e.preventDefault();
        setSaving(true);
        const problem = await onSave(values);
        setSaving(false);
        if (problem) setError(problem);
        else onClose();
    };

    return (
        <Dialog open={open} onClose={onClose} fullWidth maxWidth="xs">
            <form onSubmit={submit}>
                <DialogTitle>{title}</DialogTitle>
                <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: '8px !important' }}>
                    {error && <Alert severity="error">{error}</Alert>}
                    {fields.map((f) => f.checkbox ? (
                        <FormControlLabel key={f.key} label={f.label}
                            control={<Checkbox checked={!!values[f.key]} onChange={(e) => setValues((v) => ({ ...v, [f.key]: e.target.checked }))} />} />
                    ) : (
                        <TextField key={f.key} label={f.label} type={f.options ? undefined : (f.type || 'text')} required={f.required}
                            select={!!f.options}
                            value={values[f.key] ?? ''} inputProps={f.type === 'number' ? { min: 0 } : undefined}
                            onChange={(e) => setValues((v) => ({ ...v, [f.key]: e.target.value }))}>
                            {f.options && f.options.map((o) => <MenuItem key={o.value} value={o.value}>{o.label}</MenuItem>)}
                        </TextField>
                    ))}
                </DialogContent>
                <DialogActions>
                    <Button onClick={onClose} disabled={saving}>Cancel</Button>
                    <Button type="submit" variant="contained" disabled={saving}>{saving ? 'Saving...' : 'Save'}</Button>
                </DialogActions>
            </form>
        </Dialog>
    );
};

export default EditDialog;
