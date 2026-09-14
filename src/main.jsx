import React from 'react'
import ReactDOM from 'react-dom/client'
import App from '@/App.jsx'
import '@/index.css'

// Suppress benign ResizeObserver loop warning (common with Recharts)
const roError = window.addEventListener('error', (e) => {
  if (e.message === 'ResizeObserver loop completed with undelivered notifications.') {
    e.stopImmediatePropagation();
    e.preventDefault();
  }
}, true);

ReactDOM.createRoot(document.getElementById('root')).render(
  <App />
)