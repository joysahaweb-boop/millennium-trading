import Link from 'next/link';

const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5001/api';
const backendOrigin = API.replace(/\/api\/?$/, '');

function getImageUrl(featuredImage) {
  if (!featuredImage) return '';
  return featuredImage.startsWith('http') ? featuredImage : `${backendOrigin}${featuredImage}`;
}

export default function PostLoop({ posts = [] }) {
  if (!posts.length) {
    return (
      <p className="site-muted rounded border border-[#2e2e2e] p-8 text-center">
        No products found.
      </p>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
      {posts.map((post) => (
        <article key={post._id} className="global-post-card">
          <Link
            href={`/blog/${post.slug}`}
            className="global-post-image-link"
            aria-label={`Read ${post.title}`}
          >
            {post.featuredImage ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={getImageUrl(post.featuredImage)}
                alt={post.imageAlt || post.title}
                className="global-post-image"
                loading="lazy"
              />
            ) : (
              <div className="global-post-image global-post-image-placeholder" aria-hidden="true" />
            )}
          </Link>
          <div className="global-post-content">
            <h3 className="global-post-title text-center">
              <Link href={`/blog/${post.slug}`}>{post.title}</Link>
            </h3>
          </div>
        </article>
      ))}
    </div>
  );
}