"use client";

import { getApiUrl } from "../../../lib/apiUrl";

import { useEffect, useState } from "react";
import { MediaSelectButton } from "../../../components/admin/MediaLibraryProvider";

const API = getApiUrl();
const BACKEND_ORIGIN = API.replace(/\/api\/?$/, "");
const DEFAULT_HOME_CATEGORY_NAMES = [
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
];

const EMPTY = {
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
  homeBrowseCategoryIds: null,
  homeBrowseManufacturerIds: null,
};

const TEXT_FIELDS = [
  ["homeAboutHeading", "Welcome heading", "Shown as the bold opening line."],
  ["homeAboutSubheading", "Short tagline", "Shown below the welcome heading."],
  [
    "homeAboutParagraph1",
    "About paragraph 1",
    "A short introduction to your company.",
  ],
  [
    "homeAboutParagraph2",
    "About paragraph 2",
    "Describe your equipment and export experience.",
  ],
  [
    "homeAboutParagraph3",
    "About paragraph 3",
    "Tell visitors how your team can help.",
  ],
  ["homeAboutParagraph4", "Closing message", "Shown as the final bold line."],
];

export default function HomeSettingsPage() {
  const [values, setValues] = useState(EMPTY);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [categories, setCategories] = useState([]);

  useEffect(() => {
    fetch(`${API}/settings`)
      .then((response) => {
        if (!response.ok) throw new Error("Could not load homepage settings.");
        return response.json();
      })
      .then((data) => setValues((current) => ({ ...current, ...data })))
      .catch((loadError) => setError(loadError.message));
    fetch(`${API}/categories`)
      .then((response) => {
        if (!response.ok) throw new Error("Could not load categories.");
        return response.json();
      })
      .then((data) => {
        const list = Array.isArray(data) ? data : [];
        setCategories(list);
        setValues((current) => ({
          ...current,
          homeBrowseCategoryIds: Array.isArray(current.homeBrowseCategoryIds)
            ? current.homeBrowseCategoryIds
            : list
                .filter((category) =>
                  DEFAULT_HOME_CATEGORY_NAMES.includes(category.name),
                )
                .map((category) => category._id),
          homeBrowseManufacturerIds: Array.isArray(
            current.homeBrowseManufacturerIds,
          )
            ? current.homeBrowseManufacturerIds
            : list
                .filter(
                  (category) =>
                    category.parent?.name?.toLowerCase() === "manufacturers",
                )
                .map((category) => category._id),
        }));
      })
      .catch((loadError) => setError(loadError.message));
  }, []);

  const update = (field, value) =>
    setValues((current) => ({ ...current, [field]: value }));

  const save = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const response = await fetch(`${API}/settings`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("millennium_admin_token")}`,
        },
        body: JSON.stringify(values),
      });
      const data = await response.json();
      if (!response.ok)
        throw new Error(data.error || "Could not save homepage settings.");
      setValues((current) => ({ ...current, ...data }));
      setMessage("Homepage settings saved successfully.");
    } catch (saveError) {
      setError(saveError.message);
    } finally {
      setBusy(false);
    }
  };

  const imagePreview = values.homeAboutImageUrl
    ? values.homeAboutImageUrl.startsWith("http")
      ? values.homeAboutImageUrl
      : `${BACKEND_ORIGIN}${values.homeAboutImageUrl}`
    : "";

  const homeCategoryIds = values.homeBrowseCategoryIds || [];
  const manufacturerIds = values.homeBrowseManufacturerIds || [];
  const toggleCategory = (field, id) => {
    const current = values[field] || [];
    update(
      field,
      current.includes(id)
        ? current.filter((value) => value !== id)
        : [...current, id],
    );
  };
  const categoryTree = (parentName) => {
    const parent = categories.find(
      (category) =>
        !category.parent &&
        category.name.toLowerCase() === parentName.toLowerCase(),
    );
    return parent
      ? categories.filter(
          (category) =>
            (category.parent?._id || category.parent) === parent._id,
        )
      : [];
  };
  const categoriesTree = categoryTree("Categories");
  const manufacturersTree = categoryTree("Manufacturers");

  return (
    <>
      <h1 className="mb-2 text-3xl font-bold">Home Page Settings</h1>
      <p className="mb-6 text-slate-600">
        Change the image and About Us text shown below Recently Added Equipment.
        Upload or edit your content, then press Save.
      </p>
      {error && (
        <p role="alert" className="mb-4 rounded bg-red-100 p-4 text-red-900">
          {error}
        </p>
      )}
      {message && (
        <p
          role="status"
          className="mb-4 rounded bg-emerald-100 p-4 text-emerald-900"
        >
          {message}
        </p>
      )}

      <form onSubmit={save} className="max-w-4xl">
        <section className="wp-card">
          <h2 className="mb-2 text-xl font-bold">About Us picture</h2>
          <p className="mb-4 text-sm text-slate-600">
            Choose the equipment photo shown on the homepage. The image is
            displayed inside a white frame.
          </p>
          <label
            className="mb-2 block font-semibold"
            htmlFor="home-about-image"
          >
            Upload or replace picture
          </label>
          <MediaSelectButton
            disabled={busy}
            onSelect={(url) => {
              update("homeAboutImageUrl", url);
              setMessage("Media selected. Save settings to publish it.");
            }}
          />
          {imagePreview && (
            <div className="mt-4 flex flex-wrap items-center gap-4 rounded-lg bg-slate-900 p-4">
              <img
                src={imagePreview}
                alt={values.homeAboutImageAlt || "Homepage About Us preview"}
                className="h-36 w-52 rounded bg-white object-contain p-2"
              />
              <button
                type="button"
                onClick={() => update("homeAboutImageUrl", "")}
                className="font-medium text-red-300 underline"
              >
                Remove picture
              </button>
            </div>
          )}
          <label
            className="mt-4 block font-semibold"
            htmlFor="home-about-image-alt"
          >
            Picture description (for accessibility)
            <input
              id="home-about-image-alt"
              value={values.homeAboutImageAlt}
              onChange={(event) =>
                update("homeAboutImageAlt", event.target.value)
              }
              className="mt-2 block w-full rounded-lg border border-slate-300 p-3 font-normal"
            />
          </label>
        </section>

        <section className="wp-card">
          <h2 className="mb-2 text-xl font-bold">About Us text</h2>
          <p className="mb-4 text-sm text-slate-600">
            Each box below controls one paragraph. You can edit the text without
            changing the page layout.
          </p>
          {TEXT_FIELDS.map(([field, label, help], index) => (
            <label
              key={field}
              className="mb-5 block font-semibold"
              htmlFor={field}
            >
              {index + 1}. {label}
              <span className="mt-1 block text-sm font-normal text-slate-500">
                {help}
              </span>
              {index < 2 ? (
                <input
                  id={field}
                  value={values[field]}
                  onChange={(event) => update(field, event.target.value)}
                  className="mt-2 block w-full rounded-lg border border-slate-300 p-3 font-normal"
                />
              ) : (
                <textarea
                  id={field}
                  rows={4}
                  value={values[field]}
                  onChange={(event) => update(field, event.target.value)}
                  className="mt-2 block w-full rounded-lg border border-slate-300 p-3 font-normal"
                />
              )}
            </label>
          ))}
        </section>

        <section className="wp-card">
          <h2 className="mb-2 text-xl font-bold">Homepage category lists</h2>
          <p className="mb-5 text-sm text-slate-600">
            Choose which items visitors see in each homepage tab. Unchecked
            items will not appear. Your current list is selected by default.
          </p>
          {[
            [
              "homeBrowseCategoryIds",
              "Categories tab",
              categoriesTree,
              homeCategoryIds,
            ],
            [
              "homeBrowseManufacturerIds",
              "Manufacturers tab",
              manufacturersTree,
              manufacturerIds,
            ],
          ].map(([field, title, items, selected]) => (
            <fieldset
              key={field}
              className="mb-6 rounded-lg border border-slate-200 p-4 last:mb-0"
            >
              <legend className="px-2 text-lg font-semibold">{title}</legend>
              {items.length ? (
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {items.map((category) => (
                    <label
                      key={category._id}
                      className="flex cursor-pointer items-center gap-3 rounded px-2 py-2 hover:bg-slate-50"
                    >
                      <input
                        type="checkbox"
                        checked={selected.includes(category._id)}
                        onChange={() => toggleCategory(field, category._id)}
                        className="h-5 w-5 accent-emerald-600"
                      />
                      <span>{category.name}</span>
                    </label>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-slate-500">
                  No child categories found. Add child categories under “
                  {title.startsWith("Manufacturers")
                    ? "Manufacturers"
                    : "Categories"}
                  ” first.
                </p>
              )}
            </fieldset>
          ))}
        </section>

        <section className="wp-card">
          <button
            disabled={busy}
            className="rounded-lg bg-slate-900 px-8 py-3.5 text-base font-bold text-white transition hover:bg-slate-800 disabled:opacity-60"
          >
            {busy ? "Please wait…" : "Save Home Page Settings"}
          </button>
          <p className="mt-3 text-sm text-slate-500">
            Saved changes appear on the live homepage. If you upload a new
            photo, save after the upload finishes.
          </p>
        </section>
      </form>
    </>
  );
}
