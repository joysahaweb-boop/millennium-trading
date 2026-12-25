"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import EquipmentSortControl from "./EquipmentSortControl";
import EquipmentLoop from "./common/EquipmentLoop";

function compareText(left, right) {
  return String(left || "").localeCompare(String(right || ""), undefined, {
    sensitivity: "base",
    numeric: true,
  });
}

export default function CategoryArchiveContent({ category, parent, equipments = [] }) {
  const [sortBy, setSortBy] = useState("date-desc");

  const sortedEquipments = useMemo(() => {
    const sorted = [...equipments];
    sorted.sort((left, right) => {
      if (sortBy === "title-asc") return compareText(left.title, right.title);
      if (sortBy === "title-desc") return compareText(right.title, left.title);
      if (sortBy === "categories-asc") {
        return compareText(
          left.categories?.map((item) => item.name).join(", "),
          right.categories?.map((item) => item.name).join(", "),
        );
      }
      if (sortBy === "categories-desc") {
        return compareText(
          right.categories?.map((item) => item.name).join(", "),
          left.categories?.map((item) => item.name).join(", "),
        );
      }

      const leftDate = new Date(left.publishedAt || left.createdAt || 0).getTime();
      const rightDate = new Date(right.publishedAt || right.createdAt || 0).getTime();
      return sortBy === "date-asc" ? leftDate - rightDate : rightDate - leftDate;
    });
    return sorted;
  }, [equipments, sortBy]);

  return (
    <>
      <div className="mb-8 flex flex-col gap-5 border-b border-white/10 pb-6 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <nav className="mb-5 text-sm text-white/60" aria-label="Breadcrumb">
            <Link href="/" className="hover:text-white">Home</Link>
            <span className="mx-2">/</span>
            {parent && (
              <>
                <Link href={`/${parent.slug}/`} className="hover:text-white">{parent.name}</Link>
                <span className="mx-2">/</span>
              </>
            )}
            <span className="text-white">{category.name}</span>
          </nav>
          <h1 className="m-0 text-4xl font-bold uppercase tracking-tight text-white md:text-5xl">
            {category.name}
          </h1>
        </div>

        <EquipmentSortControl value={sortBy} onChange={setSortBy} />
      </div>

      {category.description && (
        <p className="mb-8 max-w-3xl text-lg text-white/75">{category.description}</p>
      )}
      <EquipmentLoop equipments={sortedEquipments} />
    </>
  );
}