import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './styles/v6.css';
import { App } from './App';

const rootEl = document.getElementById('v6-root');
if (rootEl) {
  createRoot(rootEl).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
}
