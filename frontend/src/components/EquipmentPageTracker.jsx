'use client';

import { useEffect } from 'react';
import { getApiUrl } from '../lib/apiUrl';

const API = getApiUrl();

export default function EquipmentPageTracker({ slug }) {
  useEffect(() => {
    const started = Date.now();
    const send = () => {
      const seconds = Math.round((Date.now() - started) / 1000);
      const body = JSON.stringify({ timeSpentSeconds: seconds });
      if (navigator.sendBeacon) navigator.sendBeacon(`${API}/public/${encodeURIComponent(slug)}/analytics`, new Blob([body], { type: 'application/json' }));
    };
    window.addEventListener('pagehide', send);
    return () => window.removeEventListener('pagehide', send);
  }, [slug]);
  return null;
}