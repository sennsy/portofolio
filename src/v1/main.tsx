import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { V1App } from './V1App';
import './v1.css';

const mount = document.getElementById('v1-root');
if (mount) {
  createRoot(mount).render(
    <StrictMode>
      <V1App />
    </StrictMode>
  );
}
