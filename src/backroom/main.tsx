import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './styles/backroom.css';
import { App } from './App';

const rootEl = document.getElementById('backroom-root');
if (rootEl) {
  createRoot(rootEl).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
}
