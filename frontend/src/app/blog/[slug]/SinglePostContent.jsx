'use client';

import Link from 'next/link';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, X } from 'lucide-react';

const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5001/api';
const backendOrigin = API.replace(/\/api\/?$/, '');

function imageUrl(value) {
  if (!value) return '';
  return value.startsWith('http') ? value : `${backendOrigin}${value}`;
}

function getYouTubeId(value = '') {
  try {
    const url = new URL(value);
    if (url.hostname === 'youtu.be' || url.hostname.endsWith('.youtu.be')) return url.pathname.split('/').filter(Boolean)[0] || '';
    if (url.hostname === 'youtube.com' || url.hostname.endsWith('.youtube.com')) {
      return url.searchParams.get('v') || url.pathname.split('/').filter(Boolean).pop() || '';
    }
  } catch {
    return '';
  }
  return '';
}

export default function SinglePostContent({ post, posts = [] }) {
  const [lightboxIndex, setLightboxIndex] = useState(-1);
  const gallery = useMemo(() => (post.gallery || []).map(imageUrl), [post.gallery]);
  const featuredImage = imageUrl(post.featuredImage);
  const videoId = getYouTubeId(post.youtubeUrl);

  const closeLightbox = useCallback(() => setLightboxIndex(-1), []);
  const moveLightbox = useCallback((direction) => {
    setLightboxIndex((index) => (index + direction + gallery.length) % gallery.length);
  }, [gallery.length]);

  useEffect(() => {
    if (lightboxIndex < 0) return undefined;
    const onKeyDown = (event) => {
      if (event.key === 'Escape') closeLightbox();
      if (event.key === 'ArrowLeft') moveLightbox(-1);
      if (event.key === 'ArrowRight') moveLightbox(1);
    };
    document.body.classList.add('gallery-lightbox-open');
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.classList.remove('gallery-lightbox-open');
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [lightboxIndex, closeLightbox, moveLightbox]);

  return (
    <div className="single-post-wrap">
      {featuredImage && (
        <img className="single-post-featured" src={featuredImage} alt={post.imageAlt || post.title} />
      )}
      <h1 className="single-post-title">{post.title}</h1>
      {post.excerpt && <p className="single-post-summary">{post.excerpt}</p>}
      <p className="single-post-contact">For more info, please <Link href="/contact">contact us.</Link></p>

      {gallery.length > 0 && (
        <section className="single-post-gallery" aria-label="Post gallery">
          {gallery.map((src, index) => (
            <button
              key={`${src}-${index}`}
              type="button"
              className="single-post-gallery-thumb"
              onClick={() => setLightboxIndex(index)}
              aria-label={`Open gallery image ${index + 1} of ${gallery.length}`}
            >
              <img src={src} alt={`${post.title} gallery image ${index + 1}`} loading="lazy" />
            </button>
          ))}
        </section>
      )}

      {videoId && (
        <section className="single-post-video-section">
          <h2>Video</h2>
          <div className="single-post-video">
            <iframe
              src={`https://www.youtube-nocookie.com/embed/${encodeURIComponent(videoId)}`}
              title={`${post.title} video`}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              allowFullScreen
            />
          </div>
        </section>
      )}

      {posts.length > 0 && (
        <RelatedPostsCarousel posts={posts} />
      )}

      {lightboxIndex >= 0 && gallery[lightboxIndex] && (
        <div className="gallery-lightbox" role="dialog" aria-modal="true" aria-label="Image gallery" onClick={closeLightbox}>
          <button type="button" className="gallery-lightbox-close" onClick={closeLightbox} aria-label="Close gallery">
            <X aria-hidden="true" />
          </button>
          {gallery.length > 1 && (
            <button type="button" className="gallery-lightbox-arrow gallery-lightbox-previous" onClick={(event) => { event.stopPropagation(); moveLightbox(-1); }} aria-label="Previous image">
              <ArrowLeft aria-hidden="true" />
            </button>
          )}
          <img
            src={gallery[lightboxIndex]}
            alt={`${post.title} gallery image ${lightboxIndex + 1} of ${gallery.length}`}
            className="gallery-lightbox-image"
            onClick={(event) => event.stopPropagation()}
          />
          {gallery.length > 1 && (
            <button type="button" className="gallery-lightbox-arrow gallery-lightbox-next" onClick={(event) => { event.stopPropagation(); moveLightbox(1); }} aria-label="Next image">
              <ArrowRight aria-hidden="true" />
            </button>
          )}
          <p className="gallery-lightbox-count">{lightboxIndex + 1} / {gallery.length}</p>
        </div>
      )}
    </div>
  );
}

function RelatedPostsCarousel({ posts }) {
  const [page, setPage] = useState(0);
  const pageCount = Math.ceil(posts.length / 5);
  const visiblePosts = posts.slice(page * 5, page * 5 + 5);
  const goTo = (nextPage) => setPage((nextPage + pageCount) % pageCount);

  return (
    <section className="single-post-related" aria-label="Related posts">
      <h2>Related</h2>
      <div className="related-posts-grid">
        {visiblePosts.map((item) => (
          <Link key={item._id} href={`/blog/${item.slug}`} className="related-post-card">
            {item.featuredImage ? (
              <img src={imageUrl(item.featuredImage)} alt={item.imageAlt || item.title} loading="lazy" />
            ) : (
              <span className="related-post-placeholder" aria-hidden="true" />
            )}
            <span className="related-post-card-title">{item.title}</span>
          </Link>
        ))}
      </div>
      {pageCount > 1 && (
        <div className="related-posts-controls" aria-label="Related post pages">
          <button type="button" onClick={() => goTo(page - 1)} aria-label="Previous related posts"><ArrowLeft aria-hidden="true" /></button>
          <div className="related-posts-dots">
            {Array.from({ length: pageCount }, (_, index) => (
              <button key={index} type="button" onClick={() => setPage(index)} className={page === index ? 'is-active' : ''} aria-label={`Show related posts page ${index + 1}`} aria-current={page === index ? 'page' : undefined} />
            ))}
          </div>
          <button type="button" onClick={() => goTo(page + 1)} aria-label="Next related posts"><ArrowRight aria-hidden="true" /></button>
        </div>
      )}
    </section>
  );
}