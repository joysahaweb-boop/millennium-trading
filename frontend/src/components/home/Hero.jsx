'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, ArrowRight } from 'lucide-react';

const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5001/api';
const backendOrigin = API.replace(/\/api\/?$/, '');
const MAX_SLIDES = 8;

function getImageUrl(featuredImage) {
  if (!featuredImage) return '';
  return featuredImage.startsWith('http') ? featuredImage : `${backendOrigin}${featuredImage}`;
}

export default function Hero({ posts = [] }) {
  const slides = posts.filter((post) => post.featuredImage).slice(0, MAX_SLIDES);
  const [index, setIndex] = useState(0);
  const [loaded, setLoaded] = useState({});

  const move = useCallback(
    (step) => setIndex((current) => (slides.length ? (current + step + slides.length) % slides.length : 0)),
    [slides.length],
  );

  useEffect(() => {
    if (slides.length < 2) return;
    const timer = setInterval(() => move(1), 6000);
    return () => clearInterval(timer);
  }, [slides.length, move]);

  useEffect(() => {
    setIndex(0);
    setLoaded({});
  }, [posts.length]);

  if (!slides.length) return null;
  const current = slides[index] || slides[0];
  const image = getImageUrl(current.featuredImage);

  return (
    <section className="home-hero" aria-roledescription="carousel" aria-label="Latest posts">
      <div className="home-hero-slide is-active" key={current._id}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={image}
          alt={current.imageAlt || current.title}
          className={`home-hero-image ${loaded[current._id] ? 'is-loaded' : ''}`}
          fetchPriority="high"
          onLoad={() => setLoaded((state) => ({ ...state, [current._id]: true }))}
          ref={(el) => {
            if (el && el.complete && !loaded[current._id]) {
              setLoaded((state) => ({ ...state, [current._id]: true }));
            }
          }}
        />
        {!loaded[current._id] && <div className="home-hero-shimmer" aria-hidden="true" />}
        <div className="home-hero-overlay" aria-hidden="true" />
        <div className="site-container home-hero-content">
          <div className="home-hero-copy">
            {current.categories?.[0]?.name && (
              <p className="home-hero-eyebrow">{current.categories[0].name}</p>
            )}
            <h2 className="home-hero-title">{current.title}</h2>
            <Link href={`/blog/${current.slug}`} className="home-hero-cta">
              Read more
            </Link>
          </div>
        </div>
      </div>

      {slides.length > 1 && (
        <div className="home-hero-controls">
          <button type="button" className="home-hero-arrow" aria-label="Previous slide" onClick={() => move(-1)}>
            <ArrowLeft aria-hidden="true" />
          </button>
          <div className="home-hero-dots" role="tablist" aria-label="Choose slide">
            {slides.map((slide, dotIndex) => (
              <button
                type="button"
                role="tab"
                key={slide._id}
                aria-selected={dotIndex === index}
                aria-label={`Slide ${dotIndex + 1}`}
                className={`home-hero-dot ${dotIndex === index ? 'is-active' : ''}`}
                onClick={() => setIndex(dotIndex)}
              />
            ))}
          </div>
          <button type="button" className="home-hero-arrow" aria-label="Next slide" onClick={() => move(1)}>
            <ArrowRight aria-hidden="true" />
          </button>
        </div>
      )}
    </section>
  );
}