import axios from 'axios';
import store from './redux/store';
import { authLogout } from './redux/userRelated/userSlice';

// Every request to the backend automatically carries the logged-in user's JWT,
// so no page needs to add the token by hand.
// The token is read from the app state first and from the browser storage second.
// A sleeping free server can need up to a minute to wake up
axios.defaults.timeout = 60000;

// Open the app = wake the server early, so the first login does not wait
if (process.env.REACT_APP_BASE_URL) {
    axios.get(`${process.env.REACT_APP_BASE_URL}/health`).catch(() => { /* the banner handles real problems */ });
}

const getToken = () => {
    try {
        const current = store.getState().user.currentUser;
        if (current && current.token) return current.token;
        return (JSON.parse(localStorage.getItem('user')) || {}).token || null;
    } catch (e) {
        return null;
    }
};

const isLoggedIn = () => !!(store.getState().user.currentUser || localStorage.getItem('user'));

axios.interceptors.request.use((config) => {
    const token = getToken();
    if (token && !config.headers.Authorization) {
        config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
});

// Token missing, expired or invalid: clear the session and go back to the start page
// (this also covers sessions saved before tokens existed: the person simply logs in again)
axios.interceptors.response.use(
    (response) => {
        window.dispatchEvent(new Event('server-online'));
        return response;
    },
    (error) => {
        // no answer at all = network problem, wrong backend address or server asleep
        if (!error.response) window.dispatchEvent(new Event('server-offline'));
        else window.dispatchEvent(new Event('server-online'));
        if (error.response && error.response.status === 401 && isLoggedIn()) {
            store.dispatch(authLogout());
            window.location.href = '/';
        }
        return Promise.reject(error);
    }
);
