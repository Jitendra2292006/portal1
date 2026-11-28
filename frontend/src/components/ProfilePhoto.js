import React, { useRef, useState } from 'react';
import axios from 'axios';
import { Alert, Avatar, Box, Button, CircularProgress } from '@mui/material';
import PhotoCameraIcon from '@mui/icons-material/PhotoCamera';

const BASE = process.env.REACT_APP_BASE_URL;
const MAX_BYTES = 50 * 1024;   // photos are limited to 50 KB

// Centre-crop to a square, then shrink size / quality until it fits in 50 KB
const shrink = (file) => new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
        URL.revokeObjectURL(url);
        const side = Math.min(img.width, img.height);
        for (const size of [320, 256, 200, 160]) {
            const canvas = document.createElement('canvas');
            canvas.width = size;
            canvas.height = size;
            canvas.getContext('2d').drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, size, size);
            for (let quality = 0.9; quality >= 0.4; quality -= 0.1) {
                const dataUrl = canvas.toDataURL('image/jpeg', quality);
                if ((dataUrl.length * 3) / 4 <= MAX_BYTES) return resolve(dataUrl);
            }
        }
        reject(new Error('too big'));
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('bad image')); };
    img.src = url;
});

/**
 * Profile picture with change / remove buttons.
 *   role     'Admin' | 'Student' | 'Teacher'
 *   user     record that has _id, name and (optionally) photo
 *   canEdit  show the buttons
 *   onSaved  called with the new photo ('' when removed)
 */
const ProfilePhoto = ({ role, user, canEdit = true, size = 120, onSaved }) => {
    const input = useRef(null);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');

    const save = async (photo) => {
        setBusy(true);
        setError('');
        try {
            const res = await axios.put(`${BASE}/Photo/${role}/${user._id}`, { photo });
            if (res.data && res.data.photo !== undefined) {
                if (onSaved) onSaved(res.data.photo);
            } else {
                setError(res.data?.message || 'Could not save the picture.');
            }
        } catch (err) {
            const status = err.response && err.response.status;
            if (!err.response) setError('Cannot reach the server. Check REACT_APP_BASE_URL and that the backend is running.');
            else if (status === 404) setError('The backend does not have the photo feature yet. Restart / redeploy the backend with the new code.');
            else if (status === 413) setError('The picture is too large for the server.');
            else if (status === 403) setError('You are not allowed to change this picture.');
            else setError(`Could not save the picture (error ${status}${err.response.data?.message ? ': ' + err.response.data.message : ''}).`);
        }
        setBusy(false);
    };

    const onFile = async (event) => {
        const file = event.target.files && event.target.files[0];
        event.target.value = '';
        if (!file) return;
        if (!file.type.startsWith('image/')) return setError('Please choose an image file.');
        try {
            await save(await shrink(file));
        } catch (err) {
            setError('This picture could not be read. Try a JPG or PNG picture (iPhone HEIC pictures do not work).');
        }
    };

    return (
        <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 1 }}>
            <Avatar src={user.photo || undefined} alt={user.name} sx={{ width: size, height: size, fontSize: size / 2.5 }}>
                {String(user.name || '?').charAt(0)}
            </Avatar>
            {canEdit && (
                <Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
                    <input ref={input} type="file" accept="image/*" hidden onChange={onFile} />
                    <Button size="small" variant="outlined" startIcon={busy ? <CircularProgress size={14} /> : <PhotoCameraIcon />}
                        disabled={busy} onClick={() => input.current.click()}>
                        {user.photo ? 'Change photo' : 'Add photo'}
                    </Button>
                    {user.photo && <Button size="small" color="error" disabled={busy} onClick={() => save('')}>Remove</Button>}
                </Box>
            )}
            {error && <Alert severity="error" sx={{ py: 0 }} onClose={() => setError('')}>{error}</Alert>}
        </Box>
    );
};

export default ProfilePhoto;
