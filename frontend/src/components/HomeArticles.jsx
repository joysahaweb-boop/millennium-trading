"use client";

import { useState } from "react";
import PostLoop from "./common/PostLoop";

export default function HomeArticles({ initialPosts = [] }) {
  const [posts] = useState(initialPosts);

  return (
    <section
      className="site-container px-4 mt-14 mb-0 text-white md:px-8 md:mt-20 md:mb-20"
      id="products"
    >
      <h2 className="home-articles-title">Latest Products</h2>
      <PostLoop posts={posts} />
    </section>
  );
}
