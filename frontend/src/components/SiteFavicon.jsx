'use client';

import { useEffect } from 'react';

const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5001/api';

export default function SiteFavicon() {
  useEffect(() => {
    const controller = new AbortController();
    fetch(`${API}/settings`, { signal: controller.signal })
      .then((response) => (response.ok ? response.json() : null))
      .then((settings) => {
        const url = settings?.faviconUrl;
        if (!url) return;
        const href = url.startsWith('http') ? url : `${API.replace(/\/api\/?$/, '')}${url}`;
        let link = document.querySelector('link[rel="icon"]');
        if (!link) {
          link = document.createElement('link');
          link.rel = 'icon';
          document.head.appendChild(link);
        }
        link.href = href;
      })
      .catch(() => {});
    return () => controller.abort();
  }, []);

  return null;
}