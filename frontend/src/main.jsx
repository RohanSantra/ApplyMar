import React from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './app/App.jsx';
import { AuthProvider } from './app/auth-context.jsx';
import { ToastProvider } from './components/feedback/ToastProvider.jsx';
import './styles/tailwind.css';
import './style.css';
import './styles/refinements.css';

createRoot(document.getElementById('app')).render(
  <React.StrictMode>
    <ToastProvider>
      <AuthProvider>
        <App />
      </AuthProvider>
    </ToastProvider>
  </React.StrictMode>,
);
