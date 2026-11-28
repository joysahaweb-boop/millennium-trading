"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";

const API = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";
const blank = {
  title: "",
  slug: "",
  content: "",
  excerpt: "",
  categories: [],
  status: "Draft",
  focusKeyword: "",
  metaTitle: "",
  metaDescription: "",
  featuredImage: "",
  imageAlt: "",
};

export default function EditPostPage() {
  const params = useParams();
  const router = useRouter();
  const id = params.id;
  const [post, setPost] = useState(blank);
  const [categories, setCategories] = useState([]);
  const [dirty, setDirty] = useState(false);
  const [error, setError] = useState("");
  const [newCategory, setNewCategory] = useState("");
  const [saving, setSaving] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem("millennium_admin_token");
    fetch(`${API}/categories`)
      .then((r) => r.json())
      .then(setCategories)
      .catch(() => {});
    if (id)
      fetch(`${API}/posts/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      })
        .then(async (r) => {
          if (!r.ok) throw new Error("Could not load this post.");
          const data = await r.json();
          setPost({
            ...blank,
            ...data,
            categories: data.categories?.map((c) => c._id) || [],
          });
        })
        .catch((e) => setError(e.message));
    const warn = (event) => {
      if (dirty) {
        event.preventDefault();
        event.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [id, dirty]);

  const update = (key, value) => {
    setPost((old) => ({ ...old, [key]: value }));
    setDirty(true);
  };
  const addCategory = async () => {
    if (!newCategory.trim()) return;
    const r = await fetch(`${API}/categories`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${localStorage.getItem("millennium_admin_token")}`,
      },
      body: JSON.stringify({ name: newCategory }),
    });
    const data = await r.json();
    if (!r.ok) return setError(data.error || "Could not add category.");
    setCategories((old) => [...old, data]);
    setPost((old) => ({ ...old, categories: [...old.categories, data._id] }));
    setNewCategory("");
    setDirty(true);
  };
  const save = async (status) => {
    if (uploadingImage) {
      setError(
        "Please wait for the featured image upload to finish before saving.",
      );
      return;
    }
    setSaving(true);
    setError("");
    try {
      const payload = {
        ...post,
        status,
        excerpt:
          post.excerpt || post.content.replace(/<[^>]*>/g, "").slice(0, 155),
      };
      const r = await fetch(`${API}/posts${id ? `/${id}` : ""}`, {
        method: id ? "PUT" : "POST",
        headers: {
          Authorization: `Bearer ${localStorage.getItem("millennium_admin_token")}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });
      const data = await r.json();
      if (!r.ok) throw new Error(data.error || "Could not save post.");
      if (post.featuredImage && data.featuredImage !== post.featuredImage)
        throw new Error(
          "The post was saved, but the featured image did not persist. Please edit the post and try uploading the image again.",
        );
      setDirty(false);
      router.push("/admin-millennium-trading/posts");
    } catch (e) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  };

  const keyword = post.focusKeyword.toLowerCase();
  const checks = [
    [Boolean(keyword), "Set a focus keyword"],
    [
      Boolean(keyword && post.title.toLowerCase().includes(keyword)),
      "Include the focus keyword in the title",
    ],
    [
      Boolean(post.metaDescription && post.metaDescription.length <= 160),
      "Add a meta description under 160 characters",
    ],
    [
      Boolean(post.featuredImage && post.imageAlt),
      "Add a featured image and alt text",
    ],
  ];

  return (
    <>
      <h1 className="text-3xl font-bold mb-6">
        {id ? "Edit Post" : "Add New Post"}
      </h1>
      {error && (
        <p role="alert" className="bg-red-100 text-red-900 p-4 rounded-lg mb-4">
          {error}
        </p>
      )}
      <div className="grid lg:grid-cols-[7fr_3fr] gap-6 items-start">
        <section className="space-y-5">
          <div className="wp-card">
            <label className="block font-bold mb-2">Post title</label>
            <input
              value={post.title}
              onChange={(e) => {
                const title = e.target.value;
                setPost((old) => ({
                  ...old,
                  title,
                  slug:
                    old.slug ||
                    title
                      .toLowerCase()
                      .trim()
                      .replace(/[^\w ]+/g, "")
                      .replace(/\s+/g, "-"),
                }));
                setDirty(true);
              }}
              className="w-full border rounded-lg p-4 text-2xl"
              placeholder="Enter post title"
            />
            <label className="block font-semibold mt-4 mb-2">URL slug</label>
            <input
              value={post.slug}
              onChange={(e) => update("slug", e.target.value)}
              className="w-full border rounded-lg p-3"
            />
          </div>
          <div className="wp-card">
            <div className="flex flex-wrap gap-2 mb-3">
              {[
                ["B", "bold"],
                ["I", "italic"],
                ["H2", "formatBlock", "h2"],
                ["• List", "insertUnorderedList"],
                ["1. List", "insertOrderedList"],
                ["Link", "createLink"],
              ].map(([label, command, value]) => (
                <button
                  type="button"
                  key={label}
                  onClick={() => {
                    document.execCommand(command, false, value);
                    setDirty(true);
                  }}
                  className="border px-3 py-2 rounded font-semibold"
                >
                  {label}
                </button>
              ))}
            </div>
            <div
              contentEditable
              suppressContentEditableWarning
              onInput={(e) => update("content", e.currentTarget.innerHTML)}
              dangerouslySetInnerHTML={{ __html: post.content }}
              className="editor-content border rounded-lg p-4"
              aria-label="Post content editor"
            />
            <label className="block mt-4 font-semibold">Excerpt</label>
            <textarea
              value={post.excerpt}
              onChange={(e) => update("excerpt", e.target.value)}
              className="w-full border rounded-lg p-3 mt-2"
              rows="3"
            />
          </div>
          <div className="wp-card">
            <h2 className="text-xl font-bold mb-4">SEO settings</h2>
            <label className="block font-semibold mb-2">Focus keyword</label>
            <input
              value={post.focusKeyword}
              onChange={(e) => update("focusKeyword", e.target.value)}
              className="w-full border rounded-lg p-3 mb-4"
            />
            <label className="block font-semibold mb-2">Meta title</label>
            <input
              value={post.metaTitle}
              onChange={(e) => update("metaTitle", e.target.value)}
              className="w-full border rounded-lg p-3 mb-1"
            />
            <p className="text-sm mb-4">
              {post.metaTitle.length}/60 characters
            </p>
            <label className="block font-semibold mb-2">Meta description</label>
            <textarea
              value={post.metaDescription}
              onChange={(e) => update("metaDescription", e.target.value)}
              className="w-full border rounded-lg p-3"
              rows="3"
            />
            <p className="text-sm mb-4">
              {post.metaDescription.length}/160 characters
            </p>
            <ul className="space-y-2">
              {checks.map(([ok, text]) => (
                <li
                  key={text}
                  className={ok ? "text-emerald-800" : "text-red-800"}
                >
                  {ok ? "✓" : "•"} {text}
                </li>
              ))}
            </ul>
          </div>
        </section>
        <aside className="space-y-5">
          <div className="wp-card">
            <h2 className="text-xl font-bold mb-3">Publish</h2>
            <label className="block font-semibold mb-2">Status</label>
            <select
              value={post.status}
              onChange={(e) => update("status", e.target.value)}
              className="w-full border rounded-lg p-3 mb-4"
            >
              <option>Draft</option>
              <option>Published</option>
            </select>
            <button
              disabled={saving}
              onClick={() => save("Draft")}
              className="w-full border rounded-lg p-3 font-bold mb-3"
            >
              Save Draft
            </button>
            <button
              disabled={saving}
              onClick={() => save("Published")}
              className="w-full bg-emerald-700 text-white rounded-lg p-3 font-bold"
            >
              {id ? "Update" : "Publish"}
            </button>
          </div>
          <div className="wp-card">
            <h2 className="text-xl font-bold mb-3">Categories</h2>
            {categories.map((c) => (
              <label key={c._id} className="flex gap-3 py-2">
                <input
                  type="checkbox"
                  checked={post.categories.includes(c._id)}
                  onChange={(e) =>
                    update(
                      "categories",
                      e.target.checked
                        ? [...post.categories, c._id]
                        : post.categories.filter((x) => x !== c._id),
                    )
                  }
                />
                {c.name}
              </label>
            ))}
            <div className="flex gap-2 mt-3">
              <input
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value)}
                className="min-w-0 border rounded p-2"
                placeholder="New category"
              />
              <button onClick={addCategory} className="border rounded px-3">
                + Add
              </button>
            </div>
          </div>
          <div className="wp-card">
            <h2 className="text-xl font-bold mb-3">Featured image</h2>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              disabled={uploadingImage}
              onChange={async (e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                setError("");
                setUploadingImage(true);
                const form = new FormData();
                form.append("featuredImage", file);
                try {
                  const r = await fetch(`${API}/posts/upload`, {
                    method: "POST",
                    headers: {
                      Authorization: `Bearer ${localStorage.getItem("millennium_admin_token")}`,
                    },
                    body: form,
                  });
                  const d = await r.json();
                  if (!r.ok || !d.url)
                    throw new Error(d.error || "Image upload failed.");
                  update("featuredImage", d.url);
                } catch (uploadError) {
                  setError(uploadError.message);
                } finally {
                  setUploadingImage(false);
                  e.target.value = "";
                }
              }}
              className="w-full"
            />
            {uploadingImage && (
              <p className="mt-2 text-blue-700">
                Uploading and optimizing image…
              </p>
            )}
            {post.featuredImage && (
              <>
                <img
                  src={
                    post.featuredImage.startsWith("http")
                      ? post.featuredImage
                      : `${API.replace("/api", "")}${post.featuredImage}`
                  }
                  alt={post.imageAlt || post.title || "Featured image preview"}
                  className="w-full rounded mt-3"
                />
                <p className="mt-2 text-emerald-800">
                  Featured image uploaded. Save the post to publish it.
                </p>
                <button
                  type="button"
                  onClick={() => update("featuredImage", "")}
                  className="mt-2 text-red-700 underline"
                >
                  Remove featured image
                </button>
              </>
            )}
            <label className="block font-semibold mt-3 mb-2">
              Image alt text
            </label>
            <input
              value={post.imageAlt}
              onChange={(e) => update("imageAlt", e.target.value)}
              className="w-full border rounded-lg p-3"
            />
          </div>
        </aside>
      </div>
    </>
  );
}
