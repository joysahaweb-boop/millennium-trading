"use client";

import { getApiUrl } from "../../../lib/apiUrl";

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

export default function SingleEquipmentContent({ equipment, equipments = [] }) {
  const [lightboxIndex, setLightboxIndex] = useState(-1);
  const gallery = useMemo(
    () => (equipment.gallery || []).map(imageUrl),
    [equipment.gallery],
  );
  const featuredImage = imageUrl(equipment.featuredImage);
  const videoId = getYouTubeId(equipment.youtubeUrl);
  const safeContent = useMemo(
    () => cleanPostContent(equipment.content),
    [equipment.content],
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
    <div className="single-equipment-wrap">
      {featuredImage && (
        <img
          className="single-equipment-featured"
          src={featuredImage}
          alt={equipment.imageAlt || equipment.title}
        />
      )}
      <h1 className="single-equipment-title">{equipment.title}</h1>
      {equipment.excerpt && (
        <p className="single-equipment-summary">{equipment.excerpt}</p>
      )}

      {safeContent && (
        <article
          className="single-equipment-content"
          dangerouslySetInnerHTML={{ __html: safeContent }}
        />
      )}

      <p className="single-equipment-contact">
        For more info, please <Link href="/contact">contact us.</Link>
      </p>

      {gallery.length > 0 && (
        <section
          className="single-equipment-gallery"
          aria-label="Equipment gallery"
        >
          {gallery.map((src, index) => (
            <button
              key={`${src}-${index}`}
              type="button"
              className="single-equipment-gallery-thumb"
              onClick={() => setLightboxIndex(index)}
              aria-label={`Open gallery image ${index + 1} of ${gallery.length}`}
            >
              <img
                src={src}
                alt={`${equipment.title} gallery image ${index + 1}`}
                loading="lazy"
              />
            </button>
          ))}
        </section>
      )}

      {videoId && (
        <section className="single-equipment-video-section">
          <h2>Video</h2>
          <div className="single-equipment-video">
            <iframe
              src={`https://www.youtube-nocookie.com/embed/${encodeURIComponent(videoId)}`}
              title={`${equipment.title} video`}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              allowFullScreen
            />
          </div>
        </section>
      )}

      {equipments.length > 0 && (
        <RelatedPostsCarousel equipments={equipments} />
      )}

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
            alt={`${equipment.title} gallery image ${lightboxIndex + 1} of ${gallery.length}`}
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

function RelatedPostsCarousel({ equipments }) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [reduceMotion, setReduceMotion] = useState(false);
  const postCount = equipments.length;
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
  const visiblePosts = Array.from(
    { length: Math.min(5, postCount) },
    (_, offset) => equipments[(index + offset) % postCount],
  );

  return (
    <section
      className="single-equipment-related"
      aria-label="Related equipments"
      aria-live={paused || reduceMotion ? "polite" : "off"}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget))
          setPaused(false);
      }}
    >
      <h2>Related Equipment</h2>
      <div
        key={index}
        className={`related-equipments-grid${reduceMotion ? " is-reduced-motion" : " is-sliding"}`}
        aria-live={paused || reduceMotion ? "polite" : "off"}
      >
        {visiblePosts.map((item) => (
          <Link
            key={item._id}
            href={`/${item.slug}`}
            className="related-equipment-card"
          >
            {item.featuredImage ? (
              <img
                src={optimizeCloudinaryUrl(imageUrl(item.featuredImage), 480)}
                alt={item.imageAlt || item.title}
                loading="lazy"
              />
            ) : (
              <span
                className="related-equipment-placeholder"
                aria-hidden="true"
              />
            )}
            <span className="related-equipment-card-title">{item.title}</span>
          </Link>
        ))}
      </div>
      {postCount > 1 && (
        <div
          className="related-equipments-controls"
          aria-label="Related equipments navigation"
        >
          <button
            type="button"
            onClick={() => goTo(index - 1)}
            aria-label="Previous related equipments"
          >
            <ArrowLeft aria-hidden="true" />
          </button>
          <div
            className="related-equipments-dots"
            aria-label={`Equipment ${index + 1} of ${postCount}`}
          >
            {Array.from({ length: postCount }, (_, dotIndex) => (
              <button
                key={equipments[dotIndex]._id || dotIndex}
                type="button"
                onClick={() => setIndex(dotIndex)}
                className={index === dotIndex ? "is-active" : ""}
                aria-label={`Show related equipment ${dotIndex + 1}: ${equipments[dotIndex].title}`}
                aria-current={index === dotIndex ? "true" : undefined}
              />
            ))}
          </div>
          <button
            type="button"
            onClick={() => goTo(index + 1)}
            aria-label="Next related equipments"
          >
            <ArrowRight aria-hidden="true" />
          </button>
        </div>
      )}
    </section>
  );
}
