import React, { useEffect, useState } from 'react';
import { Alert } from '@mui/material';

const BASE = process.env.REACT_APP_BASE_URL || '';
const wrongAddress = /localhost|127\.0\.0\.1/.test(BASE) && !/^(localhost|127\.0\.0\.1)$/.test(window.location.hostname);

// Shows a clear message when the phone / browser cannot reach the backend
// (setupAxios sends "server-offline" on a network error and "server-online" on any success)
const ServerBanner = () => {
    const [offline, setOffline] = useState(false);

    useEffect(() => {
        const down = () => setOffline(true);
        const up = () => setOffline(false);
        window.addEventListener('server-offline', down);
        window.addEventListener('server-online', up);
        return () => {
            window.removeEventListener('server-offline', down);
            window.removeEventListener('server-online', up);
        };
    }, []);

    if (!offline && !wrongAddress) return null;
    return (
        <Alert severity="warning" sx={{ borderRadius: 0, position: 'sticky', top: 0, zIndex: 2000 }}>
            {wrongAddress
                ? 'This site is still pointing to a "localhost" backend, so it will not work on phones. Set REACT_APP_BASE_URL to the live backend link and deploy the frontend again.'
                : 'Cannot reach the server. Check your internet. If the app was not used for a while, the free server may be waking up: wait about a minute and try again.'}
        </Alert>
    );
};

export default ServerBanner;
