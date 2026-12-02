"use client";

import { useState } from "react";
import PostLoop from "./common/PostLoop";

export default function HomeArticles({ initialPosts = [] }) {
  const [posts] = useState(initialPosts);

  return (
    <section className="site-container py-[56px]" id="products">
      <h2 className="home-articles-title">Latest Products</h2>
      <PostLoop posts={posts} />
    </section>
  );
}
