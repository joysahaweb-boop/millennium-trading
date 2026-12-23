"use client";

import { getApiUrl } from '../../../lib/apiUrl';

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import sanitizeHtml from "sanitize-html";
import { ArrowLeft, ArrowRight, X } from "lucide-react";
import { optimizeCloudinaryUrl } from "../../../lib/cloudinaryUrl";

const API = getApiUrl();
const backendOrigin = API.replace(/\/api\/?$/, "");

export function cleanPostContent(content) {
  return sanitizeHtml(String(content || ""), {
    allowedTags: [
      "a",
      "b",
      "blockquote",
      "br",
      "caption",
      "code",
      "dd",
      "del",
      "div",
      "dl",
      "dt",
      "em",
      "figcaption",
      "figure",
      "h1",
      "h2",
      "h3",
      "h4",
      "h5",
      "h6",
      "hr",
      "i",
      "li",
      "ol",
      "p",
      "pre",
      "s",
      "small",
      "span",
      "strong",
      "sub",
      "sup",
      "table",
      "tbody",
      "td",
      "th",
      "thead",
      "tr",
      "u",
      "ul",
    ],
    allowedAttributes: {
      a: ["href", "name", "target", "rel"],
      "*": ["class"],
      td: ["colspan", "rowspan"],
      th: ["colspan", "rowspan"],
    },
    allowedSchemes: ["http", "https", "mailto"],
    transformTags: {
      a: (tagName, attribs) => ({
        tagName,
        attribs: { ...attribs, rel: "nofollow noopener noreferrer" },
      }),
    },
  });
}

function imageUrl(value) {
  if (!value) return "";
  const resolved = value.startsWith("http")
    ? value
    : `${backendOrigin}${value}`;
  return optimizeCloudinaryUrl(resolved, 1600);
}

function getYouTubeId(value = "") {
  try {
    const url = new URL(value);
    if (url.hostname === "youtu.be" || url.hostname.endsWith(".youtu.be"))
      return url.pathname.split("/").filter(Boolean)[0] || "";
    if (
      url.hostname === "youtube.com" ||
      url.hostname.endsWith(".youtube.com")
    ) {
      return (
        url.searchParams.get("v") ||
        url.pathname.split("/").filter(Boolean).pop() ||
        ""
      );
    }
  } catch {
    return "";
  }
  return "";
}

export default function SinglePostContent({ post, posts = [] }) {
  const [lightboxIndex, setLightboxIndex] = useState(-1);
  const gallery = useMemo(
    () => (post.gallery || []).map(imageUrl),
    [post.gallery],
  );
  const featuredImage = imageUrl(post.featuredImage);
  const videoId = getYouTubeId(post.youtubeUrl);
  const safeContent = useMemo(
    () => cleanPostContent(post.content),
    [post.content],
  );

  const closeLightbox = useCallback(() => setLightboxIndex(-1), []);
  const moveLightbox = useCallback(
    (direction) => {
      setLightboxIndex(
        (index) => (index + direction + gallery.length) % gallery.length,
      );
    },
    [gallery.length],
  );

  useEffect(() => {
    if (lightboxIndex < 0) return undefined;
    const onKeyDown = (event) => {
      if (event.key === "Escape") closeLightbox();
      if (event.key === "ArrowLeft") moveLightbox(-1);
      if (event.key === "ArrowRight") moveLightbox(1);
    };
    document.body.classList.add("gallery-lightbox-open");
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.classList.remove("gallery-lightbox-open");
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [lightboxIndex, closeLightbox, moveLightbox]);

  return (
    <div className="single-post-wrap">
      {featuredImage && (
        <img
          className="single-post-featured"
          src={featuredImage}
          alt={post.imageAlt || post.title}
        />
      )}
      <h1 className="single-post-title">{post.title}</h1>
      {post.excerpt && <p className="single-post-summary">{post.excerpt}</p>}

      {safeContent && (
        <article
          className="single-post-content"
          dangerouslySetInnerHTML={{ __html: safeContent }}
        />
      )}

      <p className="single-post-contact">
        For more info, please <Link href="/contact">contact us.</Link>
      </p>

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
              <img
                src={src}
                alt={`${post.title} gallery image ${index + 1}`}
                loading="lazy"
              />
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

      {posts.length > 0 && <RelatedPostsCarousel posts={posts} />}

      {lightboxIndex >= 0 && gallery[lightboxIndex] && (
        <div
          className="gallery-lightbox"
          role="dialog"
          aria-modal="true"
          aria-label="Image gallery"
          onClick={closeLightbox}
        >
          <button
            type="button"
            className="gallery-lightbox-close"
            onClick={closeLightbox}
            aria-label="Close gallery"
          >
            <X aria-hidden="true" />
          </button>
          {gallery.length > 1 && (
            <button
              type="button"
              className="gallery-lightbox-arrow gallery-lightbox-previous"
              onClick={(event) => {
                event.stopPropagation();
                moveLightbox(-1);
              }}
              aria-label="Previous image"
            >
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
            <button
              type="button"
              className="gallery-lightbox-arrow gallery-lightbox-next"
              onClick={(event) => {
                event.stopPropagation();
                moveLightbox(1);
              }}
              aria-label="Next image"
            >
              <ArrowRight aria-hidden="true" />
            </button>
          )}
          <p className="gallery-lightbox-count">
            {lightboxIndex + 1} / {gallery.length}
          </p>
        </div>
      )}
    </div>
  );
}

function RelatedPostsCarousel({ posts }) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [reduceMotion, setReduceMotion] = useState(false);
  const postCount = posts.length;
  const goTo = (nextIndex) => setIndex((nextIndex + postCount) % postCount);

  useEffect(() => {
    const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    const updatePreference = () => setReduceMotion(mediaQuery.matches);
    updatePreference();
    mediaQuery.addEventListener("change", updatePreference);
    return () => mediaQuery.removeEventListener("change", updatePreference);
  }, []);

  useEffect(() => {
    if (postCount < 2 || paused || reduceMotion) return undefined;
    const timer = setInterval(
      () => setIndex((current) => (current + 1) % postCount),
      5000,
    );
    return () => clearInterval(timer);
  }, [postCount, paused, reduceMotion]);

  if (!postCount) return null;
  const visiblePosts = Array.from({ length: Math.min(5, postCount) }, (_, offset) => posts[(index + offset) % postCount]);

  return (
    <section
      className="single-post-related"
      aria-label="Related posts"
      aria-live={paused || reduceMotion ? "polite" : "off"}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget))
          setPaused(false);
      }}
    >
      <h2>Related</h2>
      <div key={index} className={`related-posts-grid${reduceMotion ? " is-reduced-motion" : " is-sliding"}`} aria-live={paused || reduceMotion ? "polite" : "off"}>
        {visiblePosts.map((item) => (
          <Link
            key={item._id}
            href={`/product/${item.slug}`}
            className="related-post-card"
          >
            {item.featuredImage ? (
              <img
                src={optimizeCloudinaryUrl(imageUrl(item.featuredImage), 480)}
                alt={item.imageAlt || item.title}
                loading="lazy"
              />
            ) : (
              <span className="related-post-placeholder" aria-hidden="true" />
            )}
            <span className="related-post-card-title">{item.title}</span>
          </Link>
        ))}
      </div>
      {postCount > 1 && (
        <div className="related-posts-controls" aria-label="Related posts navigation">
          <button
            type="button"
            onClick={() => goTo(index - 1)}
            aria-label="Previous related posts"
          >
            <ArrowLeft aria-hidden="true" />
          </button>
          <div className="related-posts-dots" aria-label={`Post ${index + 1} of ${postCount}`}>
            {Array.from({ length: postCount }, (_, dotIndex) => (
              <button
                key={posts[dotIndex]._id || dotIndex}
                type="button"
                onClick={() => setIndex(dotIndex)}
                className={index === dotIndex ? "is-active" : ""}
                aria-label={`Show related post ${dotIndex + 1}: ${posts[dotIndex].title}`}
                aria-current={index === dotIndex ? "true" : undefined}
              />
            ))}
          </div>
          <button
            type="button"
            onClick={() => goTo(index + 1)}
            aria-label="Next related posts"
          >
            <ArrowRight aria-hidden="true" />
          </button>
        </div>
      )}
    </section>
  );
}
