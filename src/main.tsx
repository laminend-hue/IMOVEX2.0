import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';

const APP_CACHE_VERSION = '2026-12-02-prod-v1';

// Purge automatiquement les anciens caches locaux (données de test, Cache API, Service Workers)
try {
  if (typeof window !== 'undefined') {
    const currentVersion = localStorage.getItem('imovex_cache_version');
    if (currentVersion !== APP_CACHE_VERSION) {
      ['imovex_listings_v2', 'imovex_neighborhoods_v2', 'imovex_listings_v1', 'imovex_agencies_v1'].forEach((k) => {
        localStorage.removeItem(k);
        sessionStorage.removeItem(k);
      });
      if ('caches' in window) {
        void window.caches.keys().then((names) => Promise.all(names.map((n) => window.caches.delete(n))));
      }
      if ('serviceWorker' in navigator) {
        void navigator.serviceWorker.getRegistrations().then((regs) => regs.forEach((r) => void r.unregister()));
      }
      localStorage.setItem('imovex_cache_version', APP_CACHE_VERSION);
    }
  }
} catch {
  // Ignore storage restrictions in private browsing
}

createRoot(document.getElementById('root')!).render(<App />);
