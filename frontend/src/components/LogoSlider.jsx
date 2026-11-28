'use client';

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

  return (
    <section className="logo-strip" aria-label="Our partners">
      <div className="site-container">
        <div className="logo-strip-viewport">
          <div className="logo-strip-track">
            {loop.map((slide, index) => (
              <div className="logo-strip-item" key={`${slide.url}-${index}`}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={resolve(slide.url)} alt={slide.alt || 'Partner logo'} loading="lazy" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}