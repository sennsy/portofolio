import React from 'react';
import { createRoot } from 'react-dom/client';
import { NOINDEX_V2 } from './v2-data';
import { V2App } from './V2App';
import './v2-noir.css';

if (NOINDEX_V2) {
  let meta = document.querySelector<HTMLMetaElement>('meta[name="robots"]');
  if (!meta) {
    meta = document.createElement('meta');
    meta.name = 'robots';
    document.head.appendChild(meta);
  }
  meta.content = 'noindex,nofollow';
}

const mount = document.getElementById('v2-app-root');
if (mount) {
  createRoot(mount).render(
    <React.StrictMode>
      <V2App />
    </React.StrictMode>
  );
}
