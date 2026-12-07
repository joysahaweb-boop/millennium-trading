'use client';

import { getApiUrl } from '../../../lib/apiUrl';
import { useEffect } from 'react';
const API = getApiUrl();
export default function AnalyticsTracker({ slug }) {
  useEffect(() => {
    const started = Date.now(); let sent = false;
    const send = () => {
      if (sent) return; sent = true;
      const seconds = Math.max(0, Math.round((Date.now() - started) / 1000));
      const body = JSON.stringify({ timeSpentSeconds: seconds });
      if (navigator.sendBeacon) navigator.sendBeacon(`${API}/public/${encodeURIComponent(slug)}/analytics`, new Blob([body], { type: 'application/json' }));
      else fetch(`${API}/public/${encodeURIComponent(slug)}/analytics`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body, keepalive: true }).catch(() => {});
    };
    const onVisibility = () => { if (document.visibilityState === 'hidden') send(); };
    document.addEventListener('visibilitychange', onVisibility); window.addEventListener('pagehide', send);
    return () => { document.removeEventListener('visibilitychange', onVisibility); window.removeEventListener('pagehide', send); send(); };
  }, [slug]);
  return null;
}