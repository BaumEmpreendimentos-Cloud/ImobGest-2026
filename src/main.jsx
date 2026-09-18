import React from 'react'
import ReactDOM from 'react-dom/client'
import App from '@/App.jsx'
import '@/index.css'

// Suppress benign ResizeObserver loop warning (common with Recharts, scroll areas, popovers)
window.addEventListener('error', (e) => {
  const msg = e.message || e?.error?.message || '';
  if (typeof msg === 'string' && msg.includes('ResizeObserver loop')) {
    e.stopImmediatePropagation();
    e.preventDefault();
    return true;
  }
}, true);

window.addEventListener('unhandledrejection', (e) => {
  const msg = e?.reason?.message || '';
  if (typeof msg === 'string' && msg.includes('ResizeObserver loop')) {
    e.preventDefault();
  }
});

ReactDOM.createRoot(document.getElementById('root')).render(
  <App />
)