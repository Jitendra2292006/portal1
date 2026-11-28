import React from 'react';
import { MenuItem, TextField } from '@mui/material';
import { useDispatch } from 'react-redux';
import { setActiveSubject } from '../redux/userRelated/userSlice';
import { useTeacherSubject } from '../hooks/useTeacherSubject';

// Top-bar dropdown for faculty who teach more than one subject
const SubjectPicker = () => {
    const dispatch = useDispatch();
    const { subjects, subjectId } = useTeacherSubject();
    if (subjects.length < 2) return null;

    return (
        <TextField
            select size="small" value={subjectId || ''}
            onChange={(e) => dispatch(setActiveSubject(e.target.value))}
            sx={{ background: 'white', borderRadius: 1, minWidth: { xs: 130, sm: 230 }, mr: 1, '& .MuiSelect-select': { py: 0.8 } }}
            SelectProps={{ MenuProps: { disableScrollLock: true } }}
        >
            {subjects.map((s) => (
                <MenuItem key={s._id} value={s._id}>
                    {s.subName}{s.sclassName ? ` (${s.sclassName.sclassName})` : ''}
                </MenuItem>
            ))}
        </TextField>
    );
};

export default SubjectPicker;
