"use client";

import { getApiUrl } from '../../../../lib/apiUrl';

import { useEffect, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { MediaSelectButton } from "../../../../components/admin/MediaLibraryProvider";

const API = getApiUrl();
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
  gallery: [],
  youtubeUrl: "",
  relatedProducts: [],
};

export default function EditPostPage() {
  const params = useParams();
  const router = useRouter();
  const id = params.id;
  const [post, setPost] = useState(blank);
  const [savedCategoryIds, setSavedCategoryIds] = useState([]);
  const [categories, setCategories] = useState([]);
  const [categoryTab, setCategoryTab] = useState("all");
  const [dirty, setDirty] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [newCategory, setNewCategory] = useState("");
  const [newCategoryParent, setNewCategoryParent] = useState("");
  const [saving, setSaving] = useState(false);
  const [productOptions, setProductOptions] = useState([]);
  const [productSearch, setProductSearch] = useState("");
  const [editingSlug, setEditingSlug] = useState(false);
  const [editorMode, setEditorMode] = useState("visual");
  const [draggingGalleryIndex, setDraggingGalleryIndex] = useState(null);
  const [selectedGalleryItems, setSelectedGalleryItems] = useState([]);
  const editorRef = useRef(null);
  const draggedGalleryIndex = useRef(null);

  const moveGalleryImage = (fromIndex, toIndex) => {
    if (fromIndex === null || fromIndex === toIndex) return;
    setPost((old) => {
      const gallery = [...old.gallery];
      const [movedImage] = gallery.splice(fromIndex, 1);
      gallery.splice(toIndex, 0, movedImage);
      return { ...old, gallery };
    });
    setDirty(true);
  };

  useEffect(() => {
    const token = localStorage.getItem("millennium_admin_token");
    fetch(`${API}/categories`)
      .then((r) => r.json())
      .then(setCategories)
      .catch(() => {});
    fetch(`${API}/posts/product-options${id ? `?exclude=${id}` : ""}`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((r) => r.json())
      .then((data) => setProductOptions(Array.isArray(data) ? data : []))
      .catch(() => {});
    if (id)
      fetch(`${API}/posts/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      })
        .then(async (r) => {
          if (!r.ok) throw new Error("Could not load this post.");
          const data = await r.json();
          if (editorRef.current) editorRef.current.innerHTML = data.content || "";
          setPost({
            ...blank,
            ...data,
            categories: data.categories?.map((c) => c._id) || [],
            relatedProducts: data.relatedProducts?.map((p) => p._id) || [],
          });
          setSavedCategoryIds(data.categories?.map((category) => category._id) || []);
        })
        .catch((e) => setError(e.message));
  }, [id]);

  useEffect(() => {
    const warn = (event) => {
      if (dirty) {
        event.preventDefault();
        event.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  useEffect(() => {
    if (editorMode === "visual" && editorRef.current && editorRef.current.innerHTML !== post.content) {
      editorRef.current.innerHTML = post.content || "";
    }
  }, [editorMode, post.content]);

  useEffect(() => {
    if (editorMode === "visual" && editorRef.current) editorRef.current.innerHTML = post.content || "";
  }, [editorMode, post.content]);

  const update = (key, value) => {
    setPost((old) => ({ ...old, [key]: value }));
    setDirty(true);
    setSuccess("");
  };
  const updateTitle = (title) => {
    setPost((old) => ({
      ...old,
      title,
      slug: editingSlug || old.slug ? old.slug : title.toLowerCase().trim().replace(/[^\w\s-]/g, "").replace(/\s+/g, "-").replace(/-+/g, "-"),
    }));
    setDirty(true);
    setSuccess("");
  };
  const runEditorCommand = (command, value = null) => {
    editorRef.current?.focus();
    if (command === "createLink") {
      const url = window.prompt("Enter the link URL:", "https://");
      if (!url) return;
      document.execCommand(command, false, url);
    } else {
      document.execCommand(command, false, value);
    }
    if (editorRef.current) update("content", editorRef.current.innerHTML);
  };
  const addCategory = async () => {
    if (!newCategory.trim()) return;
    const r = await fetch(`${API}/categories`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${localStorage.getItem("millennium_admin_token")}`,
      },
      body: JSON.stringify({ name: newCategory.trim(), parent: newCategoryParent || null }),
    });
    const data = await r.json();
    if (!r.ok) return setError(data.error || "Could not add category.");
    setCategories((old) => [...old, data]);
    setPost((old) => ({ ...old, categories: [...old.categories, data._id] }));
    setNewCategory("");
    setNewCategoryParent("");
    setDirty(true);
  };
  const save = async (status) => {
    setSaving(true);
    setError("");
    setSuccess("");
    try {
      const content = editorMode === "visual" && editorRef.current ? editorRef.current.innerHTML : post.content;
      const payload = {
        ...post,
        content,
        status,
        excerpt:
          post.excerpt || content.replace(/<[^>]*>/g, "").slice(0, 155),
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
      const savedCategories = data.categories?.map((item) => item._id) || payload.categories;
      setPost((current) => ({ ...current, ...data, categories: savedCategories, relatedProducts: data.relatedProducts?.map((item) => item._id) || current.relatedProducts }));
      setSavedCategoryIds(savedCategories);
      setDirty(false);
      setSuccess(status === "Draft" ? "Draft saved successfully." : "Post published successfully.");
      if (!id && data._id) {
        router.replace(`/admin-millennium-trading/posts/${data._id}`);
      }
      router.refresh();
    } catch (e) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  };

  const previewText = post.content.replace(/<[^>]*>/g, " ").replace(/&nbsp;|&#160;/gi, " ").replace(/\s+/g, " ").trim();
  const categoriesArray = categories || [];
  const rootCategories = categoriesArray.filter((category) => !category.parent);
  const childCategories = categoriesArray.filter((category) => category.parent);
  const selectedCategoryIds = new Set(savedCategoryIds);
  const selectedCategoriesFirst = (left, right) => Number(selectedCategoryIds.has(right._id)) - Number(selectedCategoryIds.has(left._id)) || left.name.localeCompare(right.name);
  const postCategoryTree = rootCategories.map((category) => ({
    ...category,
    children: childCategories.filter((child) => (child.parent?._id || child.parent) === category._id).sort(selectedCategoriesFirst),
  })).sort((left, right) => {
    const leftSelected = selectedCategoryIds.has(left._id) || left.children.some((child) => selectedCategoryIds.has(child._id));
    const rightSelected = selectedCategoryIds.has(right._id) || right.children.some((child) => selectedCategoryIds.has(child._id));
    return Number(rightSelected) - Number(leftSelected) || left.name.localeCompare(right.name);
  });
  const previewKeyword = post.focusKeyword || post.title.trim().split(/\s+/).slice(0, 4).join(" ");
  const previewMetaTitle = post.metaTitle || post.title.slice(0, 60);
  const previewMetaDescription = post.metaDescription || post.excerpt || previewText;
  const keyword = previewKeyword.toLowerCase();
  const checks = [
    [Boolean(keyword), "Set a focus keyword"],
    [
      Boolean(keyword && post.title.toLowerCase().includes(keyword)),
      "Include the focus keyword in the title",
    ],
    [
      Boolean(previewMetaDescription && previewMetaDescription.length <= 160),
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
      {success && <p role="status" className="mb-4 rounded-lg bg-emerald-100 p-4 text-emerald-900">{success}</p>}
      <div className="grid lg:grid-cols-[7fr_3fr] gap-6 items-start">
        <section className="space-y-5">
          <div className="wp-card">
            <label className="block font-bold mb-2">Post title</label>
            <input
              value={post.title}
              onChange={(e) => updateTitle(e.target.value)}
              className="post-title-input w-full border rounded-lg px-5 py-4"
              placeholder="Enter post title"
            />
            <div className="post-permalink">
              <span className="post-permalink-label">Permalink:</span>
              <a className="post-permalink-url" href={`/product/${encodeURIComponent(post.slug || "post-slug")}`} target="_blank" rel="noopener noreferrer" title={`/product/${post.slug || "post-slug"}`}>
                <span className="post-permalink-origin">{typeof window !== "undefined" ? window.location.origin : ""}</span>/product/<strong>{post.slug || "post-slug"}</strong>/
              </a>
              <button type="button" onClick={() => setEditingSlug((current) => !current)} className="post-permalink-edit">
                {editingSlug ? "Done" : "Edit"}
              </button>
            </div>
            {editingSlug && (
              <div className="post-slug-editor">
                <label htmlFor="post-slug">URL slug</label>
                <input
                  id="post-slug"
                  value={post.slug}
                  onChange={(e) => update("slug", e.target.value.toLowerCase().trim().replace(/[^\w-]+/g, "-").replace(/-+/g, "-"))}
                  className="w-full border rounded-lg p-3"
                  autoFocus
                />
                <span>Only letters, numbers, underscores and hyphens.</span>
              </div>
            )}
          </div>
          <div className="wp-card">
            <div className="wordpress-editor-tabs" role="tablist" aria-label="Editor mode">
              <button type="button" className={editorMode === "visual" ? "is-active" : ""} role="tab" aria-selected={editorMode === "visual"} onClick={() => {
                setEditorMode("visual");
              }}>Visual</button>
              <button type="button" className={editorMode === "code" ? "is-active" : ""} role="tab" aria-selected={editorMode === "code"} onClick={() => {
                if (editorRef.current) setPost((current) => ({ ...current, content: editorRef.current.innerHTML }));
                setEditorMode("code");
              }}>Code</button>
            </div>
            {editorMode === "visual" && <div className="wordpress-editor-toolbar" role="toolbar" aria-label="Post formatting">
              {[
                ["Paragraph", "formatBlock", "p"],
                ["B", "bold"],
                ["I", "italic"],
                ["H2", "formatBlock", "h2"],
                ["H3", "formatBlock", "h3"],
                ["• List", "insertUnorderedList"],
                ["1. List", "insertOrderedList"],
                ["Quote", "formatBlock", "blockquote"],
                ["Link", "createLink"],
                ["Unlink", "unlink"],
              ].map(([label, command, value]) => (
                <button
                  type="button"
                  key={label}
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => runEditorCommand(command, value)}
                  className={label === "Paragraph" ? "editor-format-select" : ""}
                  aria-label={label}
                  title={label}
                >
                  {label}
                </button>
              ))}
            </div>}
            {editorMode === "visual" ? <div
              ref={editorRef}
              contentEditable
              suppressContentEditableWarning
              onInput={(e) => update("content", e.currentTarget.innerHTML)}
              onBlur={(e) => update("content", e.currentTarget.innerHTML)}
              className="editor-content"
              aria-label="Post content editor"
              data-placeholder="Start writing your post…"
            /> : <textarea aria-label="Post HTML source" value={post.content} onChange={(event) => update("content", event.target.value)} className="editor-code-content" spellCheck="false" />}
            <label className="block mt-4 font-semibold">Excerpt</label>
            <textarea
              value={post.excerpt}
              onChange={(e) => update("excerpt", e.target.value)}
              className="w-full border rounded-lg p-3 mt-2"
              rows="3"
            />
          </div>
          <div className="wp-card">
            <h2 className="text-xl font-bold mb-3">Post Data</h2>
            <section className="acf-gallery-field" aria-labelledby="post-gallery-label">
              <div className="acf-gallery-field-header">
                <div><h3 id="post-gallery-label">Gallery</h3><p>{post.gallery.length} {post.gallery.length === 1 ? "image" : "images"}</p></div>
                {selectedGalleryItems.length > 0 && <button type="button" onClick={() => { update("gallery", post.gallery.filter((url) => !selectedGalleryItems.includes(url))); setSelectedGalleryItems([]); }} className="acf-gallery-remove-selected">Remove selected ({selectedGalleryItems.length})</button>}
              </div>
              {post.gallery.length > 1 && <p className="acf-gallery-hint">Drag and drop images to change their order.</p>}
              <div className="acf-gallery-grid">
              {post.gallery.map((url, index) => <div
                key={`${url}-${index}`}
                draggable
                onDragStart={(event) => {
                  draggedGalleryIndex.current = index;
                  setDraggingGalleryIndex(index);
                  event.dataTransfer.effectAllowed = "move";
                  event.dataTransfer.setData("text/plain", String(index));
                }}
                onDragOver={(event) => {
                  event.preventDefault();
                  event.dataTransfer.dropEffect = "move";
                  const fromIndex = draggedGalleryIndex.current;
                  if (fromIndex !== null && fromIndex !== index) {
                    moveGalleryImage(fromIndex, index);
                    draggedGalleryIndex.current = index;
                    setDraggingGalleryIndex(index);
                  }
                }}
                onDrop={(event) => {
                  event.preventDefault();
                  const fromIndex = draggedGalleryIndex.current ?? Number(event.dataTransfer.getData("text/plain"));
                  moveGalleryImage(fromIndex, index);
                  draggedGalleryIndex.current = null;
                  setDraggingGalleryIndex(null);
                }}
                onDragEnd={() => { draggedGalleryIndex.current = null; setDraggingGalleryIndex(null); }}
                className={`acf-gallery-item ${draggingGalleryIndex === index ? "is-dragging" : ""} ${selectedGalleryItems.includes(url) ? "is-selected" : ""}`}
                title="Drag to reorder image"
              >
                <img src={url.startsWith("http") ? url : `${API.replace("/api", "")}${url}`} alt={`Gallery image ${index + 1}`} draggable="false" />
                <label className="acf-gallery-select"><input type="checkbox" aria-label={`Select gallery image ${index + 1}`} checked={selectedGalleryItems.includes(url)} onChange={() => setSelectedGalleryItems((current) => current.includes(url) ? current.filter((value) => value !== url) : [...current, url])} /><span className="sr-only">Select image {index + 1}</span></label>
                <span className="acf-gallery-position">{index + 1}</span>
                <button type="button" aria-label={`Remove gallery image ${index + 1}`} onClick={() => { update("gallery", post.gallery.filter((_, i) => i !== index)); setSelectedGalleryItems((current) => current.filter((value) => value !== url)); }} className="acf-gallery-remove">×</button>
              </div>)}
                <MediaSelectButton multiple attachedUrls={post.gallery} label={<><span className="acf-gallery-add-icon">+</span><span>Add to gallery</span></>} className="acf-gallery-add" onSelect={(media) => update("gallery", [...new Set([...post.gallery, ...media.map((item) => item.secureUrl)])])} />
              </div>
            </section>
            <label className="block font-semibold mt-6 mb-2">YouTube Video Link</label>
            <input type="url" value={post.youtubeUrl} onChange={(e) => update("youtubeUrl", e.target.value)} placeholder="https://www.youtube.com/watch?v=…" className="w-full border rounded-lg p-3" />
            <label className="block font-semibold mt-6 mb-2">Related products (choose max 4 items)</label>
            <input value={productSearch} onChange={(e) => setProductSearch(e.target.value)} placeholder="Search products…" className="w-full border rounded-lg p-3" />
            <p className="text-sm text-slate-600 mt-2">{post.relatedProducts.length}/4 selected</p>
            <div className="max-h-52 overflow-auto border rounded mt-2">
              {productOptions.filter((p) => p.title.toLowerCase().includes(productSearch.toLowerCase())).map((product) => {
                const selected = post.relatedProducts.includes(product._id);
                return <label key={product._id} className="flex items-center gap-2 p-2 border-b cursor-pointer">
                  <input type="checkbox" checked={selected} disabled={!selected && post.relatedProducts.length >= 4} onChange={(e) => update("relatedProducts", e.target.checked ? [...post.relatedProducts, product._id] : post.relatedProducts.filter((key) => key !== product._id))} />
                  {product.title}
                </label>;
              })}
            </div>
          </div>
          <div className="wp-card">
            <h2 className="text-xl font-bold mb-4">SEO settings <span className="text-sm font-normal text-slate-500">(auto-generated)</span></h2>
            <label className="block font-semibold mb-2">Focus keyword</label>
              <input value={post.focusKeyword} onChange={(event) => update("focusKeyword", event.target.value)} placeholder={previewKeyword || "Enter focus keyword"} className="w-full border rounded-lg p-3 mb-4 bg-white text-slate-900" />
            <label className="block font-semibold mb-2">Meta title</label>
            <input value={post.metaTitle} onChange={(event) => update("metaTitle", event.target.value)} placeholder={previewMetaTitle || "Enter meta title"} maxLength={60} className="w-full border rounded-lg p-3 mb-1 bg-white text-slate-900" />
            <p className="text-sm mb-4">{previewMetaTitle.length}/60 characters</p>
            <label className="block font-semibold mb-2">Meta description</label>
            <textarea value={post.metaDescription} onChange={(event) => update("metaDescription", event.target.value.slice(0, 160))} placeholder={previewMetaDescription.slice(0, 160) || "Enter meta description"} className="w-full border rounded-lg p-3 bg-white text-slate-900" rows="3" />
            <p className="text-sm mb-4">{previewMetaDescription.slice(0, 160).length}/160 characters</p>
            <p className="text-sm text-slate-600 mb-2">SEO fields are generated automatically from the post title and content. Add a featured image and enough useful content to improve the score.</p>
            <ul className="space-y-2">
              {checks.map(([ok, text]) => (
                <li key={text} className={ok ? "text-emerald-800" : "text-red-800"}>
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
              {id && post.status === "Published" ? "Update" : "Publish"}
            </button>
            <button type="button" onClick={() => {
              const url = post._id ? (post.status === "Published" ? `/product/${encodeURIComponent(post.slug)}` : `/admin-millennium-trading/posts/preview/${post._id}`) : "";
              if (!url) { setError("Save this post as a draft first, then preview it."); return; }
              window.open(url, "_blank", "noopener,noreferrer");
            }} className="mt-3 w-full rounded-lg border border-slate-300 p-3 font-semibold text-slate-800">Preview the changes (opens a new tab)</button>
          </div>
          <div className="wp-card">
            <h2 className="text-xl font-bold mb-3">Categories</h2>
            <div className="wordpress-category-tabs" role="tablist" aria-label="Category lists">
              <button type="button" role="tab" aria-selected={categoryTab === "all"} className={categoryTab === "all" ? "is-active" : ""} onClick={() => setCategoryTab("all")}>All Categories</button>
              <button type="button" role="tab" aria-selected={categoryTab === "used"} className={categoryTab === "used" ? "is-active" : ""} onClick={() => setCategoryTab("used")}>Most Used</button>
            </div>
            <div className="wordpress-category-list" role="tabpanel" aria-label={categoryTab === "all" ? "All categories" : "Most used categories"}>
              {categoryTab === "all" ? postCategoryTree.map((category) => (
                <div key={category._id} className={`transition-all duration-300 ease-out ${selectedCategoryIds.has(category._id) || category.children.some((child) => selectedCategoryIds.has(child._id)) ? "rounded bg-slate-50" : ""}`}>
                  <label className="wordpress-category-row">
                    <input type="checkbox" checked={post.categories.includes(category._id)} onChange={(event) => update("categories", event.target.checked ? [...post.categories, category._id] : post.categories.filter((id) => id !== category._id))} />
                    <span>{category.name}</span>
                  </label>
                  {category.children.map((child) => (
                    <label key={child._id} className="wordpress-category-row wordpress-category-child">
                      <input type="checkbox" checked={post.categories.includes(child._id)} onChange={(event) => update("categories", event.target.checked ? [...post.categories, child._id] : post.categories.filter((id) => id !== child._id))} />
                      <span>{child.name}</span>
                    </label>
                  ))}
                </div>
              )) : categories.filter((category) => post.categories.includes(category._id)).sort((left, right) => savedCategoryIds.indexOf(left._id) - savedCategoryIds.indexOf(right._id) || left.name.localeCompare(right.name)).map((category) => (
                <label key={category._id} className={`wordpress-category-row ${category.parent ? "wordpress-category-child" : ""}`}>
                  <input type="checkbox" checked onChange={() => update("categories", post.categories.filter((id) => id !== category._id))} />
                  <span>{category.name}</span>
                  <small>Selected</small>
                </label>
              ))}
              {categoryTab === "used" && !post.categories.length && <p className="text-sm text-slate-500 p-3">No categories selected yet.</p>}
            </div>
            <div className="flex gap-2 mt-3">
              <input
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value)}
                className="min-w-0 border rounded p-2"
                placeholder="New category or choose parent above"
              />
            </div>
            <label className="block text-sm font-semibold mt-3 mb-1" htmlFor="new-category-parent">Parent category (optional)</label>
            <select id="new-category-parent" value={newCategoryParent} onChange={(e) => setNewCategoryParent(e.target.value)} className="w-full border rounded p-2">
              <option value="">None — top-level category</option>
              {categories.filter((category) => !category.parent).map((category) => <option key={category._id} value={category._id}>{category.name}</option>)}
            </select>
            <button type="button" onClick={addCategory} className="border rounded px-3 py-2 mt-2 w-full">
              {newCategoryParent ? "+ Add subcategory" : "+ Add category"}
            </button>
          </div>
          <div className="wp-card">
            <h2 className="text-xl font-bold mb-3">Featured image</h2>
            <MediaSelectButton attachedUrls={post.featuredImage ? [post.featuredImage] : []} showAttachmentTabs={false} prioritizeAttached label={post.featuredImage ? "Replace featured image" : "Select / Upload Media"} onSelect={(url, media) => { update("featuredImage", url); if (!post.imageAlt && media?.altText) update("imageAlt", media.altText); }} />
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
