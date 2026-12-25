"use client";

import { getApiUrl } from "../../lib/apiUrl";

import { useMemo, useState } from "react";
import Link from "next/link";
import { CalendarDays, MessageCircle, UserRound } from "lucide-react";
import styles from "./SparePartsListing.module.css";
import { optimizeCloudinaryUrl } from "../../lib/cloudinaryUrl";
import EquipmentSortControl from "../EquipmentSortControl";

const API = getApiUrl();
const BACKEND_ORIGIN = API.replace(/\/api\/?$/, "");

function resolveImage(path) {
  if (!path) return "";
  const resolved = path.startsWith("http") ? path : `${BACKEND_ORIGIN}${path}`;
  return optimizeCloudinaryUrl(resolved, 800);
}

function excerptFor(equipment) {
  const text = String(equipment.excerpt || equipment.content || "")
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;|&#160;/gi, " ")
    .replace(/\s+/g, " ")
    .trim();
  return text
    ? text.length > 150
      ? `${text.slice(0, 150).trimEnd()}…`
      : text
    : "";
}

export default function SparePartsListing({
  settings,
  allPosts,
  pageSizeLimit = 15,
  tailwindOnly = false,
}) {
  const [page, setPage] = useState(1);
  const [sortBy, setSortBy] = useState("date-desc");
  const perPage = Math.min(
    pageSizeLimit,
    Math.max(1, Number(settings.sparePartsPageSize) || pageSizeLimit),
  );
  const selectedPostIds = useMemo(
    () =>
      (settings.sparePartsPosts || []).map(
        (equipment) => equipment._id || equipment,
      ),
    [settings.sparePartsPosts],
  );
  const selectedCategoryIds = useMemo(
    () =>
      (settings.sparePartsCategories || []).map(
        (category) => category._id || category,
      ),
    [settings.sparePartsCategories],
  );
  const filteredPosts = useMemo(() => {
    if (settings.sparePartsAllPosts) return allPosts;
    if (selectedPostIds.length && !selectedCategoryIds.length)
      return allPosts.filter((equipment) =>
        selectedPostIds.includes(equipment._id),
      );
    if (selectedCategoryIds.length && !selectedPostIds.length)
      return allPosts.filter((equipment) =>
        equipment.categories?.some((category) =>
          selectedCategoryIds.includes(category._id),
        ),
      );
    if (selectedPostIds.length && selectedCategoryIds.length)
      return allPosts.filter(
        (equipment) =>
          selectedPostIds.includes(equipment._id) ||
          equipment.categories?.some((category) =>
            selectedCategoryIds.includes(category._id),
          ),
      );
    return [];
  }, [
    allPosts,
    settings.sparePartsAllPosts,
    selectedCategoryIds,
    selectedPostIds,
  ]);
  const sortedPosts = useMemo(
    () =>
      [...filteredPosts].sort((a, b) => {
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
    [filteredPosts, sortBy],
  );
  const pageCount = Math.ceil(sortedPosts.length / perPage);
  const currentPage = Math.min(page, Math.max(pageCount, 1));
  const paginatedPosts = sortedPosts.slice(
    (currentPage - 1) * perPage,
    currentPage * perPage,
  );

  const tw = tailwindOnly;
  return (
    <>
      <div className="mb-6 flex justify-end">
        <EquipmentSortControl
          value={sortBy}
          onChange={(value) => {
            setSortBy(value);
            setPage(1);
          }}
          dark
        />
      </div>
      {!paginatedPosts.length ? (
        <p
          className={
            tw
              ? "border border-[#2e2e2e] p-8 text-center text-[#d1d1d1]"
              : styles.empty
          }
        >
          No equipment found.
        </p>
      ) : (
        <div
          className={
            tw
              ? "grid grid-cols-1 gap-x-5 gap-y-7 min-[601px]:grid-cols-2 min-[901px]:grid-cols-3"
              : styles.grid
          }
        >
          {paginatedPosts.map((equipment, equipmentIndex) => {
            const date = equipment.publishedAt
              ? new Date(equipment.publishedAt)
              : null;
            const cardImage = equipment.featuredImage || equipment.gallery?.[0] || "";
            const eagerImage = equipmentIndex < 6;
            return (
              <article
                key={equipment._id}
                className={
                  tw
                    ? "relative flex min-w-0 flex-col overflow-hidden bg-[#fff] text-[#111]"
                    : styles.card
                }
              >
                {equipment.categories?.[0] && (
                  <Link
                    className={
                      tw
                        ? "absolute left-3 top-3 z-10 bg-[#ffb716] px-2.5 py-1.5 text-xs font-semibold leading-tight text-[#111] no-underline"
                        : styles.category
                    }
                    href={`/${equipment.categories[0].parent?.slug ? `${equipment.categories[0].parent.slug}/` : ""}${equipment.categories[0].slug}/`}
                  >
                    {equipment.categories[0].name}
                  </Link>
                )}
                <Link
                  href={`/equipment/${equipment.slug}`}
                  className={
                    tw
                      ? "block aspect-[1.58/1] overflow-hidden bg-[#fff]"
                      : styles.imageLink
                  }
                  aria-label={`Read ${equipment.title}`}
                >
                  {cardImage ? (
                    <img
                      className={
                        tw
                          ? "block h-full w-full object-cover transition-transform duration-300 hover:scale-[1.035]"
                          : ""
                      }
                      src={resolveImage(cardImage)}
                      alt={equipment.imageAlt || equipment.title}
                      loading={eagerImage ? "eager" : "lazy"}
                      fetchPriority={eagerImage ? "high" : "auto"}
                      decoding="async"
                    />
                  ) : (
                    <span
                      className={
                        tw
                          ? "block h-full w-full bg-gradient-to-br from-[#393939] to-[#161616]"
                          : styles.placeholder
                      }
                    />
                  )}
                </Link>
                <div
                  className={
                    tw
                      ? "flex min-h-[230px] flex-1 flex-col justify-between gap-6 p-[17px] min-[601px]:p-5"
                      : styles.body
                  }
                >
                  <div className={tw ? "flex flex-col gap-3" : styles.top}>
                    <h2
                      className={
                        tw
                          ? "m-0 text-[19px] font-semibold leading-[1.3] text-white min-[601px]:text-[21px] !text-black [&>a]:no-underline [&>a:hover]:text-[#111]"
                          : ""
                      }
                    >
                      <Link href={`/equipment/${equipment.slug}`}>
                        {equipment.title}
                      </Link>
                    </h2>
                    {excerptFor(equipment) && (
                      <p
                        className={
                          tw
                            ? "m-0 min-h-[54px] text-sm leading-[1.55] text-[#111]"
                            : styles.excerpt
                        }
                      >
                        {excerptFor(equipment)}
                      </p>
                    )}
                  </div>
                  <div className={tw ? "flex flex-col gap-3" : styles.bottom}>
                    <Link
                      className={
                        tw
                          ? "self-start text-sm font-semibold text-[#ffb716] no-underline"
                          : styles.readMore
                      }
                      href={`/equipment/${equipment.slug}`}
                    >
                      View Machine details <span aria-hidden="true">»</span>
                    </Link>
                    <div
                      className={
                        tw
                          ? "flex flex-wrap gap-x-3 gap-y-2 border-t border-[#414141] pt-3 text-[11px] text-[#111] [&>span]:inline-flex [&>span]:items-center [&>span]:gap-[5px] [&_svg]:h-[13px] [&_svg]:w-[13px]"
                          : styles.meta
                      }
                    >
                      <span>
                        <UserRound aria-hidden="true" /> admin-millennium
                      </span>
                      {date && (
                        <span>
                          <CalendarDays aria-hidden="true" />{" "}
                          {date.toLocaleDateString("en-US", {
                            month: "long",
                            day: "numeric",
                            year: "numeric",
                          })}
                        </span>
                      )}
                      <span>
                        <MessageCircle aria-hidden="true" /> No Comments
                      </span>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
      {pageCount > 1 && (
        <nav
          className={
            tw
              ? "mx-auto mt-9 flex flex-wrap items-center justify-center gap-2 text-[#ffb716]"
              : styles.pagination
          }
          aria-label="Equipments pages"
        >
          <button
            className={
              tw
                ? "min-h-[34px] min-w-[34px] px-[9px] py-[5px] text-[15px] text-[#ffb716] disabled:cursor-default disabled:text-[#777]"
                : ""
            }
            type="button"
            disabled={currentPage === 1}
            onClick={() => setPage((current) => current - 1)}
          >
            « Previous
          </button>
          {Array.from({ length: pageCount }, (_, index) => index + 1).map(
            (pageNumber) => (
              <button
                key={pageNumber}
                type="button"
                aria-current={pageNumber === currentPage ? "page" : undefined}
                className={
                  tw
                    ? `min-h-[34px] min-w-[34px] px-[9px] py-[5px] text-[15px] ${pageNumber === currentPage ? "bg-[#0872d5] text-white" : "text-[#ffb716]"}`
                    : pageNumber === currentPage
                      ? styles.current
                      : ""
                }
                onClick={() => setPage(pageNumber)}
              >
                {pageNumber}
              </button>
            ),
          )}
          <button
            className={
              tw
                ? "min-h-[34px] min-w-[34px] px-[9px] py-[5px] text-[15px] text-[#ffb716] disabled:cursor-default disabled:text-[#777]"
                : ""
            }
            type="button"
            disabled={currentPage === pageCount}
            onClick={() => setPage((current) => current + 1)}
          >
            Next »
          </button>
        </nav>
      )}
    </>
  );
}
