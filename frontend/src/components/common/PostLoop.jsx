import Link from 'next/link';
import styles from './PostLoop.module.css';
import { optimizeCloudinaryUrl } from '../../lib/cloudinaryUrl';

const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5001/api';
const backendOrigin = API.replace(/\/api\/?$/, '');

function getImageUrl(featuredImage) {
  if (!featuredImage) return '';
  const resolved = featuredImage.startsWith('http') ? featuredImage : `${backendOrigin}${featuredImage}`;
  return optimizeCloudinaryUrl(resolved, 480);
}

export default function PostLoop({ posts = [] }) {
  if (!posts.length) return <p className={styles.empty}>No products found.</p>;

  return (
    <div className={styles.grid}>
      {posts.map((post) => (
        <article key={post._id} className={styles.card}>
          <Link href={`/blog/${post.slug}`} className={styles.imageLink} aria-label={`Read ${post.title}`}>
            {post.featuredImage ? <img src={getImageUrl(post.featuredImage)} alt={post.imageAlt || post.title} className={styles.image} loading="lazy" /> : <span className={styles.placeholder} aria-hidden="true" />}
          </Link>
          <div className={styles.content}>
            <h3 className={styles.title}><Link href={`/blog/${post.slug}`}>{post.title}</Link></h3>
          </div>
        </article>
      ))}
    </div>
  );
}