import React, { useEffect, useMemo, useState } from 'react';
import axios from 'axios';
import { Box, MenuItem, TextField, Typography } from '@mui/material';

const BASE = process.env.REACT_APP_BASE_URL;
let cache = null;   // fetched once per visit

/**
 * College roll number made easy.
 * The admin saves the common starting digits of each year. The student picks them from the
 * drop-down and types only the last digits. The full number goes to onChange (and into a hidden
 * input named `name`, so plain forms can read it).
 * If the admin has not saved any start, it is a normal "type the full number" box.
 */
const RollNumberInput = ({ onChange, error, helperText, name = 'rollNumber', autoFocus }) => {
    const [list, setList] = useState(cache);          // null = still loading
    const [mode, setMode] = useState('');             // prefix id, 'full' or '' (nothing chosen)
    const [digits, setDigits] = useState('');

    useEffect(() => {
        if (cache) return;
        axios.get(`${BASE}/RollPrefixes`)
            .then((res) => { cache = Array.isArray(res.data) ? res.data : []; setList(cache); })
            .catch(() => { cache = []; setList([]); });
    }, []);

    // remember the last roll number on this device
    useEffect(() => {
        if (list === null) return;
        const last = localStorage.getItem('lastRoll') || '';
        if (!last) { if (list.length === 0) setMode('full'); return; }
        const match = list.find((p) => last.startsWith(p.rollPrefix) && last.length === p.rollPrefix.length + (p.rollDigits || 0));
        if (match) { setMode(match._id); setDigits(last.slice(match.rollPrefix.length).replace(/^0+(?=\d)/, '')); }
        else { setMode('full'); setDigits(last); }
    }, [list]);

    const chosen = list && list.find((p) => p._id === mode);

    const full = useMemo(() => {
        if (!digits) return '';
        if (mode === 'full' || (list && list.length === 0)) return digits;
        if (!chosen) return '';
        return chosen.rollPrefix + digits.padStart(chosen.rollDigits || digits.length, '0');
    }, [mode, digits, chosen, list]);

    useEffect(() => { if (onChange) onChange(full); /* eslint-disable-next-line */ }, [full]);

    const noPrefixes = list !== null && list.length === 0;
    const maxLen = mode === 'full' || noPrefixes ? 18 : (chosen && chosen.rollDigits) || 8;

    return (
        <Box>
            <input type="hidden" name={name} value={full} />
            {!noPrefixes && list !== null && (
                <TextField select fullWidth margin="normal" label="My roll number starts with" value={mode}
                    onChange={(e) => { setMode(e.target.value); setDigits(''); }}
                    error={error && !mode}>
                    {list.map((p) => (
                        <MenuItem key={p._id} value={p._id}>{p.rollPrefix} ({p.sclassName})</MenuItem>
                    ))}
                    <MenuItem value="full">I will type the full number</MenuItem>
                </TextField>
            )}
            <TextField fullWidth margin="normal" required autoFocus={autoFocus}
                label={mode === 'full' || noPrefixes ? 'College roll number' : `Last ${maxLen} digit${maxLen > 1 ? 's' : ''}`}
                value={digits} disabled={!noPrefixes && !mode}
                onChange={(e) => setDigits(e.target.value.replace(/\D/g, '').slice(0, maxLen))}
                inputProps={{ inputMode: 'numeric', autoComplete: 'off' }}
                error={!!error} helperText={error ? (helperText || 'Roll number is required') : (full && mode !== 'full' && !noPrefixes ? `Roll number: ${full}` : '')} />
            {!noPrefixes && list !== null && !mode && (
                <Typography variant="caption" color="text.secondary">First choose where your roll number starts, then type the last digits.</Typography>
            )}
        </Box>
    );
};

export default RollNumberInput;
