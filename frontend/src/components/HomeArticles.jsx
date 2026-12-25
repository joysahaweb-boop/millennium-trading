"use client";

import { useState } from "react";
import PostLoop from "./common/EquipmentLoop";

export default function HomeArticles({ initialPosts = [] }) {
  const [equipments] = useState(initialPosts);

  return (
    <section
      className="site-container px-4 mt-14 mb-0 text-white md:px-8 md:mt-20 md:mb-20"
      id="equipments"
    >
      <h2 className="home-articles-title">Recently Added Equipment</h2>
      <PostLoop equipments={equipments} />
    </section>
  );
}
