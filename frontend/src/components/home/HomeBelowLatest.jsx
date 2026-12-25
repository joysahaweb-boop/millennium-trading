"use client";

import { getApiUrl } from "../../lib/apiUrl";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import LogoSlider from "../common/LogoSlider";

const API = getApiUrl();
const BACKEND_ORIGIN = API.replace(/\/api\/?$/, "");

const ABOUT_DEFAULTS = {
  homeAboutImageUrl: "",
  homeAboutImageAlt: "Millennium Trading Welcome",
  homeAboutHeading: "Welcome to Millennium Trading Company LLC",
  homeAboutSubheading: "Your Global Partner in Used Printing Equipment",
  homeAboutParagraph1:
    "At Millennium Trading, we specialize in sourcing and exporting high-quality used printing equipment. With years of industry expertise, we help print businesses around the world find the right machines to meet their production goals.",
  homeAboutParagraph2:
    "From offset presses to finishing equipment, our team understands the importance of precision, reliability, and value. We have successfully exported equipment around the world — ensuring every piece is carefully dismantled, professionally packed, and shipped with confidence.",
  homeAboutParagraph3:
    "Let our knowledge work for you. Whether you’re upgrading, expanding, or just getting started, Millennium Trading is here to help you succeed.",
  homeAboutParagraph4:
    "Get in touch today to find the equipment that fits your needs.",
};

function imageUrl(url) {
  if (!url) return "";
  return url.startsWith("http") ? url : `${BACKEND_ORIGIN}${url}`;
}

export default function HomeBelowLatest({
  equipments = [],
  settings = {},
  initialCategories = [],
  logoSlides = [],
}) {
  const initialList = Array.isArray(initialCategories) ? initialCategories : [];
  const [activeTab, setActiveTab] = useState("categories");
  const [categories, setCategories] = useState(initialList);
  const [categoryError, setCategoryError] = useState(false);
  const [categoriesLoading, setCategoriesLoading] = useState(
    initialList.length === 0,
  );

  useEffect(() => {
    const controller = new AbortController();
    fetch(`${API}/categories`, { signal: controller.signal, cache: "no-store" })
      .then((response) => {
        if (!response.ok) throw new Error("Could not load categories");
        return response.json();
      })
      .then((data) => {
        if (Array.isArray(data) && data.length) {
          setCategories(data);
          setCategoryError(false);
        }
      })
      .catch((error) => {
        if (error.name !== "AbortError") setCategoryError(true);
      })
      .finally(() => setCategoriesLoading(false));
    return () => controller.abort();
  }, []);

  const categoryLinks = useMemo(() => {
    const rootCategory = categories.find(
      (category) =>
        !category.parent &&
        category.name?.trim().toLowerCase() === "categories",
    );
    const manufacturersRoot = categories.find(
      (category) =>
        !category.parent &&
        category.name?.trim().toLowerCase() === "manufacturers",
    );
    const children = categories.filter((category) => {
      if (!category.name || !category.slug) return false;
      const parentId = String(category.parent?._id || category.parent || "");
      if (rootCategory) {
        return parentId === String(rootCategory._id);
      }
      return (
        !category.parent &&
        String(category._id) !== String(manufacturersRoot?._id || "")
      );
    });
    return [...children].sort((a, b) => a.name.localeCompare(b.name));
  }, [categories]);

  const manufacturersCategory = useMemo(
    () =>
      categories.find(
        (category) =>
          !category.parent &&
          category.name?.trim().toLowerCase() === "manufacturers",
      ),
    [categories],
  );

  const visibleManufacturerCategories = useMemo(() => {
    if (!manufacturersCategory) return [];
    const children = categories.filter((category) => {
      if (!category.name || !category.slug) return false;
      const parentId = category.parent?._id || category.parent;
      return String(parentId || "") === String(manufacturersCategory._id);
    });
    return [...children].sort((a, b) => a.name.localeCompare(b.name));
  }, [categories, manufacturersCategory]);

  const about = { ...ABOUT_DEFAULTS, ...settings };
  const imagePost = equipments.find((equipment) => equipment.featuredImage);
  const aboutImage =
    imageUrl(about.homeAboutImageUrl) || imageUrl(imagePost?.featuredImage);
  const aboutImageAlt = about.homeAboutImageUrl
    ? about.homeAboutImageAlt
    : imagePost?.imageAlt || imagePost?.title || about.homeAboutImageAlt;

  const renderColumnList = (items, getHref, gapXClass = "md:gap-x-8") => {
    const midpoint = Math.ceil(items.length / 2);
    const columns = [items.slice(0, midpoint), items.slice(midpoint)].filter(
      (column) => column.length > 0,
    );

    return (
      <div className={`grid grid-cols-2 gap-y-1 ${gapXClass}`}>
        {columns.map((column, colIndex) => (
          <ul key={colIndex} className="space-y-1">
            {column.map((item) => (
              <li key={item._id || item.slug} className="min-w-0">
                <Link
                  href={getHref(item)}
                  className="group flex items-start gap-2 rounded text-base leading-[1.45] font-['Roboto',sans-serif] text-[#0783ed] no-underline font-medium"
                >
                  <ChevronRight
                    className="mt-1 h-4 w-4 shrink-0 text-white transition-transform group-hover:translate-x-0.5"
                    strokeWidth={3.5}
                    aria-hidden="true"
                  />
                  <span className="min-w-0 break-words">{item.name}</span>
                </Link>
              </li>
            ))}
          </ul>
        ))}
      </div>
    );
  };

  return (
    <section
      className="site-container px-4 py-14 text-white md:px-8 md:py-20"
      aria-label="About and browse equipment"
    >
      <div className="mx-auto grid w-full max-w-[1180px] grid-cols-1 gap-12 lg:grid-cols-2 lg:gap-14">
        <section aria-labelledby="home-about-title">
          <h2
            id="home-about-title"
            className="mb-8 text-[30px] font-semibold text-white md:text-[38px]"
          >
            About Us
          </h2>
          {aboutImage ? (
            <img
              src={aboutImage}
              alt={aboutImageAlt}
              className="mb-7 max-w-[80%] aspect-[1.4/1] w-full bg-white object-contain"
              loading="lazy"
            />
          ) : (
            <div
              className="mb-7 aspect-[1.4/1] w-full bg-gradient-to-br from-[#252525] to-black"
              aria-hidden="true"
            />
          )}
          <div className="max-w-[700px] space-y-7 text-base leading-relaxed text-white md:text-lg">
            <p className="font-semibold">{about.homeAboutHeading}</p>
            <p className="font-semibold">{about.homeAboutSubheading}</p>
            {[1, 2, 3].map((index) => (
              <p key={index}>{about[`homeAboutParagraph${index}`]}</p>
            ))}
            <p className="font-semibold">{about.homeAboutParagraph4}</p>
          </div>
        </section>

        <section aria-label="Browse equipment">
          <div
            className="flex border-b border-white"
            role="tablist"
            aria-label="Browse by category or manufacturer"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "categories"}
              onClick={() => setActiveTab("categories")}
              className={`min-h-[60px] px-6 text-[15px] font-bold uppercase font-['Oswald',sans-serif] border border-b-0 border-white transition-colors md:px-9 ${activeTab === "categories" ? "bg-[#292929] text-white" : "text-white hover:bg-[#171717]"}`}
            >
              Categories
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "manufacturers"}
              onClick={() => setActiveTab("manufacturers")}
              className={`min-h-[60px] px-6 text-[15px] font-bold uppercase font-['Oswald',sans-serif] border border-b-0 border-white transition-colors md:px-9 ${activeTab === "manufacturers" ? "bg-[#292929] text-white" : "text-white hover:bg-[#171717]"}`}
            >
              Manufacturers
            </button>
          </div>
          <div
            className="min-h-auto md:min-h-[360px] border border-t-0 border-white px-2 py-4 md:px-6 md:py-6"
            role="tabpanel"
          >
            {categoriesLoading ? (
              <p className="text-[#ccc]" role="status">
                Loading categories…
              </p>
            ) : activeTab === "categories" ? (
              categoryLinks.length ? (
                renderColumnList(
                  categoryLinks,
                  (category) =>
                    `/category/${category.parent?.slug ? `${category.parent.slug}/` : ""}${category.slug}/`,
                  "md:gap-x-8",
                )
              ) : (
                <p className="text-[#ccc]">
                  {categoryError
                    ? "Categories are temporarily unavailable."
                    : "No categories to display yet."}
                </p>
              )
            ) : manufacturersCategory ? (
              visibleManufacturerCategories.length ? (
                renderColumnList(
                  visibleManufacturerCategories,
                  (category) =>
                    `/category/${manufacturersCategory.slug}/${category.slug}/`,
                  "md:gap-x-4",
                )
              ) : (
                <p className="text-[#ccc]">No manufacturer categories found.</p>
              )
            ) : (
              <p className="text-[#ccc]">
                A top-level “Manufacturers” category has not been added yet.
              </p>
            )}
          </div>
        </section>
      </div>
      <div className="mx-auto mt-14 w-full max-w-[1180px] md:mt-20">
        <LogoSlider slides={logoSlides} />
      </div>
    </section>
  );
}
