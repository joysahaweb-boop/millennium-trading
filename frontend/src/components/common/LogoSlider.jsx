'use client';

import styles from './LogoSlider.module.css';

const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5001/api';
const backendOrigin = API.replace(/\/api\/?$/, '');

function resolve(url) {
  if (!url) return '';
  return url.startsWith('http') ? url : `${backendOrigin}${url}`;
}

export default function LogoSlider({ slides = [] }) {
  const items = slides.filter((slide) => slide?.url);
  if (!items.length) return null;
  const loop = items.length > 1 ? [...items, ...items] : items;
  return <section className={styles.strip} aria-label="Our partners"><div className="site-container"><div className={styles.viewport}><div className={styles.track}>{loop.map((slide, index) => <div className={styles.item} key={`${slide.url}-${index}`}><img src={resolve(slide.url)} alt={slide.alt || 'Partner logo'} loading="lazy" /></div>)}</div></div></div></section>;
}