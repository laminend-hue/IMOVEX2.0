import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';

const APP_CACHE_VERSION = '2026-12-02-prod-v1';

// Purge automatiquement les anciens caches locaux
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
  // Ignore storage restrictions
}

// Protection & message dissuasif console / raccourcis d'inspection en production
if (typeof window !== 'undefined' && import.meta.env.PROD) {
  const showFilouNotice = () => {
    const existing = document.getElementById('imovex-filou-toast');
    if (existing) return;
    const toast = document.createElement('div');
    toast.id = 'imovex-filou-toast';
    toast.textContent = 'Que voulais-tu voir petit filou ?';
    toast.style.cssText =
      'position:fixed;bottom:20px;left:50%;transform:translateX(-50%);z-index:99999;background:#000;color:#fff;border:1px solid #404040;padding:10px 18px;border-radius:999px;font-family:sans-serif;font-size:12px;font-weight:700;box-shadow:0 8px 24px rgba(0,0,0,0.35);pointer-events:none;';
    document.body.appendChild(toast);
    setTimeout(() => toast.remove(), 2400);
  };

  try {
    console.clear();
    console.log(
      '%cQue voulais-tu voir petit filou ?',
      'background:#000;color:#fff;font-size:18px;font-weight:800;padding:12px 20px;border-radius:8px;'
    );
  } catch {
    // ignore
  }

  document.addEventListener('contextmenu', (e) => {
    e.preventDefault();
    showFilouNotice();
  });

  document.addEventListener('keydown', (e) => {
    const key = e.key.toLowerCase();
    const ctrlOrCmd = e.ctrlKey || e.metaKey;
    const isInspect =
      e.key === 'F12' ||
      (ctrlOrCmd && e.shiftKey && (key === 'i' || key === 'j' || key === 'c')) ||
      (ctrlOrCmd && (key === 'u' || key === 's'));

    if (isInspect) {
      e.preventDefault();
      showFilouNotice();
    }
  });
}

createRoot(document.getElementById('root')!).render(<App />);
