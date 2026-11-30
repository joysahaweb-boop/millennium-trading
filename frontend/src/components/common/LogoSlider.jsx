'use client';

import styles from './LogoSlider.module.css';
import { optimizeCloudinaryUrl } from '../../lib/cloudinaryUrl';

const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5001/api';
const backendOrigin = API.replace(/\/api\/?$/, '');

function resolve(url) {
  if (!url) return '';
  const resolved = url.startsWith('http') ? url : `${backendOrigin}${url}`;
  return optimizeCloudinaryUrl(resolved, 800);
}

export default function LogoSlider({ slides = [] }) {
  const items = slides.filter((slide) => slide?.url);
  if (!items.length) return null;
  const groupCount = items.length === 1 ? 1 : Math.max(4, Math.ceil(8 / items.length));
  const groups = Array.from({ length: groupCount }, (_, groupIndex) => (
    <div className={styles.group} key={`logo-group-${groupIndex}`} aria-hidden={groupIndex > 0}>
      {items.map((slide, index) => (
        <div className={styles.item} key={`${groupIndex}-${slide.url}-${index}`}>
          <img src={resolve(slide.url)} alt={groupIndex === 0 ? (slide.alt || 'Partner logo') : ''} loading="lazy" />
        </div>
      ))}
    </div>
  ));
  return <section className={styles.strip} aria-label="Our partners"><div className="site-container"><div className={styles.viewport}><div className={styles.track} data-looping={items.length > 1}>{groups}</div></div></div></section>;
}