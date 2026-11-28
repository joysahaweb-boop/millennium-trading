'use client';

import SocialIcon from './SocialIcon';
import { ArrowUp } from 'lucide-react';
export default function SiteFooter({ settings = {} }) {
  const links = [['whatsapp', settings.whatsappUrl, '#20cf68'], ['messenger', settings.messengerUrl, '#087cff'], ['viber', settings.viberUrl, '#6754ad']];
  return <footer className="mt-footer"><div className="mt-footer-socials">{links.map(([name, url, color]) => url && <a key={name} href={url} target="_blank" rel="noopener noreferrer" aria-label={name} style={{ backgroundColor: color }}><SocialIcon type={name}/></a>)}</div><p>Copyright {new Date().getFullYear()}© {settings.copyrightText || 'millenniumtrading 2011 All Rights Reserved'}</p><a className="mt-back-top" href="#top" aria-label="Back to top"><ArrowUp aria-hidden="true"/></a></footer>;
}