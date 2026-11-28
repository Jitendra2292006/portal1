import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { Button } from '@mui/material';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';

const BASE = process.env.REACT_APP_BASE_URL;
let cached = null;   // fetched once per visit

// Button to the university portal (UNIVERSITY_NAME / UNIVERSITY_URL in the backend .env)
const UniversityLink = ({ sx, variant = 'outlined' }) => {
    const [info, setInfo] = useState(cached);

    useEffect(() => {
        if (cached) return;
        axios.get(`${BASE}/PortalInfo`)
            .then((res) => { cached = res.data; setInfo(res.data); })
            .catch(() => { /* the link is optional */ });
    }, []);

    if (!info || !info.universityUrl) return null;
    return (
        <Button href={info.universityUrl} target="_blank" rel="noopener noreferrer" size="small" variant={variant}
            endIcon={<OpenInNewIcon />} sx={sx}>
            {info.universityName || 'University portal'}
        </Button>
    );
};

export default UniversityLink;
