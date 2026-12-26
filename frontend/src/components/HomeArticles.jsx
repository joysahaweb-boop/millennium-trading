"use client";

import { useMemo, useState } from "react";
import PostLoop from "./common/EquipmentLoop";
import EquipmentSortControl from "./EquipmentSortControl";

export default function HomeArticles({ initialPosts = [] }) {
  const [equipments] = useState(initialPosts);
  const [sortBy, setSortBy] = useState("date-desc");
  const sortedEquipments = useMemo(
    () =>
      [...equipments].sort((a, b) => {
        if (sortBy === "title-asc")
          return String(a.title || "").localeCompare(String(b.title || ""));
        if (sortBy === "title-desc")
          return String(b.title || "").localeCompare(String(a.title || ""));
        if (sortBy === "categories-asc" || sortBy === "categories-desc") {
          const left = a.categories?.map((item) => item.name).join(", ") || "";
          const right = b.categories?.map((item) => item.name).join(", ") || "";
          return sortBy === "categories-asc"
            ? left.localeCompare(right)
            : right.localeCompare(left);
        }
        const left = new Date(a.publishedAt || a.createdAt || 0).getTime();
        const right = new Date(b.publishedAt || b.createdAt || 0).getTime();
        return sortBy === "date-asc" ? left - right : right - left;
      }),
    [equipments, sortBy],
  );

  return (
    <section
      className="site-container px-4 mt-14 mb-0 text-white md:px-8 md:mt-20 md:mb-20"
      id="equipments"
    >
      <div className="mb-8 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <h2 className="home-articles-title !m-0">Recently Added Equipment</h2>
        <EquipmentSortControl value={sortBy} onChange={setSortBy} />
      </div>
      <PostLoop equipments={sortedEquipments} />
    </section>
  );
}
