'use client';

import { useState } from 'react';
import PostLoop from './common/PostLoop';

export default function HomeArticles({ initialPosts = [] }) {
  const [posts] = useState(initialPosts);

  return (
    <section className="home-articles" id="products">
      <div className="site-container">
        <h2 className="home-articles-title">Latest Products</h2>
        <PostLoop posts={posts} />
      </div>
    </section>
  );
}