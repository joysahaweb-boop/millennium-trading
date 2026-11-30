"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import LogoSlider from "../common/LogoSlider";

const API = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5001/api";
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

const DEFAULT_HOME_CATEGORY_NAMES = new Set([
  "1 color",
  "2 color",
  "4 color",
  "5 color",
  "6 color",
  "Bookletmaker",
  "Coater",
  "Collator",
  "CTP",
  "Cutter",
  "Die Cutter",
  "Folder/Gluer",
  "Folders",
  "Image Setter",
  "Laminator",
  "Microcut",
  "Miscellaneous",
  "Numbering",
  "Perfect Binder",
  "Perforator",
  "Stitcher",
  "Trimmer",
  "UV",
  "Web Press",
  "Windmill",
]);

function imageUrl(url) {
  if (!url) return "";
  return url.startsWith("http") ? url : `${BACKEND_ORIGIN}${url}`;
}

export default function HomeBelowLatest({
  posts = [],
  settings = {},
  logoSlides = [],
}) {
  const [activeTab, setActiveTab] = useState("categories");
  const [categories, setCategories] = useState([]);
  const [categoryError, setCategoryError] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    fetch(`${API}/categories`, { signal: controller.signal })
      .then((response) => {
        if (!response.ok) throw new Error("Could not load categories");
        return response.json();
      })
      .then((data) => setCategories(Array.isArray(data) ? data : []))
      .catch((error) => {
        if (error.name !== "AbortError") setCategoryError(true);
      });
    return () => controller.abort();
  }, []);

  const categoryLinks = useMemo(() => {
    const rootCategory = categories.find(
      (category) => !category.parent && category.name === "Categories",
    );
    const selectedIds = Array.isArray(settings.homeBrowseCategoryIds)
      ? new Set(settings.homeBrowseCategoryIds.map(String))
      : null;
    return categories.filter(
      (category) =>
        category.name &&
        category.slug &&
        category.parent &&
        String(category.parent?._id || category.parent) ===
          String(rootCategory?._id || "") &&
        (selectedIds
          ? selectedIds.has(String(category._id))
          : DEFAULT_HOME_CATEGORY_NAMES.has(category.name)),
    );
  }, [categories, settings.homeBrowseCategoryIds]);
  const manufacturersCategory = categories.find(
    (category) =>
      !category.parent &&
      category.name?.trim().toLowerCase() === "manufacturers",
  );
  const manufacturerCategories = manufacturersCategory
    ? categories.filter((category) => {
        const parentId = category.parent?._id || category.parent;
        const selectedIds = settings.homeBrowseManufacturerIds;
        return (
          String(parentId || "") === String(manufacturersCategory._id) &&
          (!Array.isArray(selectedIds) ||
            selectedIds.map(String).includes(String(category._id)))
        );
      })
    : [];
  const about = { ...ABOUT_DEFAULTS, ...settings };
  const imagePost = posts.find((post) => post.featuredImage);
  const aboutImage =
    imageUrl(about.homeAboutImageUrl) || imageUrl(imagePost?.featuredImage);
  const aboutImageAlt = about.homeAboutImageUrl
    ? about.homeAboutImageAlt
    : imagePost?.imageAlt || imagePost?.title || about.homeAboutImageAlt;

  return (
    <section
      className="bg-black px-4 py-14 text-white md:px-8 md:py-20"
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
            // eslint-disable-next-line @next/next/no-img-element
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
              className={`min-h-[84px] px-6 text-[15px] font-bold uppercase font-['Oswald',sans-serif] transition-colors md:px-9 ${activeTab === "categories" ? "border border-b-0 border-white bg-[#292929] text-white" : "text-white hover:bg-[#171717]"}`}
            >
              Categories
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "manufacturers"}
              onClick={() => setActiveTab("manufacturers")}
              className={`min-h-[84px] px-6 text-[15px] font-bold uppercase font-['Oswald',sans-serif] transition-colors md:px-9 ${activeTab === "manufacturers" ? "border border-b-0 border-white bg-[#292929] text-white" : "text-white hover:bg-[#171717]"}`}
            >
              Manufacturers
            </button>
          </div>

          <div
            className="min-h-[420px] border border-t-0 border-white px-6 py-10 md:px-10 md:py-14"
            role="tabpanel"
          >
            {activeTab === "categories" ? (
              categoryLinks.length ? (
                <ul className="grid grid-cols-1 gap-x-8 gap-y-0 sm:grid-cols-2">
                  {categoryLinks.map((category) => (
                    <li key={category._id || category.slug}>
                      <Link
                        href={`/category/${category.parent?.slug ? `${category.parent.slug}/` : ""}${category.slug}/`}
                        className="flex items-start gap-2 text-base leading-[1.5] font-['Roboto',sans-serif] text-[#0783ed] no-underline transition-colors hover:text-white"
                      >
                        <ChevronRight
                          className="mt-1 h-5 w-5 shrink-0 text-white"
                          strokeWidth={4}
                          aria-hidden="true"
                        />
                        <span>{category.name}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-[#ccc]">
                  {categoryError
                    ? "Categories are temporarily unavailable."
                    : "No categories to display yet."}
                </p>
              )
            ) : manufacturersCategory ? (
              <>
                {manufacturerCategories.length ? (
                  <ul className="grid grid-cols-1 gap-x-1 gap-y-0 sm:grid-cols-2">
                    {manufacturerCategories.map((category) => (
                      <li key={category._id || category.slug}>
                        <Link
                          href={`/category/${manufacturersCategory.slug}/${category.slug}/`}
                          className="flex items-start gap-2 text-base leading-[1.5] font-['Roboto',sans-serif] text-[#0783ed] no-underline transition-colors hover:text-white"
                        >
                          <ChevronRight
                            className="mt-1 h-5 w-5 shrink-0 text-white"
                            strokeWidth={4}
                            aria-hidden="true"
                          />
                          <span>{category.name}</span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-[#ccc]">
                    No manufacturer categories found.
                  </p>
                )}
              </>
            ) : (
              <p className="text-[#ccc]">
                {manufacturersCategory
                  ? "No manufacturer categories selected. Choose categories in Home Page Settings."
                  : "A top-level “Manufacturers” category has not been added yet."}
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
