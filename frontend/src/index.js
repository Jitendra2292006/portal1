import React from 'react';
import './setupAxios';
import ReactDOM from 'react-dom/client';
import './index.css';
import App from './App';
import store from './redux/store';
import { Provider } from 'react-redux';

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(
  <React.StrictMode>
    <Provider store={store}>
      <App />
    </Provider>
  </React.StrictMode>
)

// Lets phones "Add to Home screen" / install the portal as an app
if ('serviceWorker' in navigator && process.env.NODE_ENV === 'production') {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register(`${process.env.PUBLIC_URL}/sw.js`).catch(() => {});
  });
}

// Text size chosen in Settings (kept on this device)
try {
  const scale = localStorage.getItem('fontScale');
  if (scale) document.documentElement.style.fontSize = `${scale}%`;
} catch (e) { /* ignore */ }

// Chrome fires this early; keep it so Settings can offer a real "Install app" button
window.addEventListener('beforeinstallprompt', (event) => {
  event.preventDefault();
  window.deferredInstallPrompt = event;
});
