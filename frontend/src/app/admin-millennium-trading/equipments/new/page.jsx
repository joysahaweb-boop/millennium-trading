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
  relatedEquipments: [],
};

export default function EditPostPage() {
  const params = useParams();
  const router = useRouter();
  const id = params.id;
  const [equipment, setPost] = useState(blank);
  const [savedCategoryIds, setSavedCategoryIds] = useState([]);
  const [categories, setCategories] = useState([]);
  const [categoryTab, setCategoryTab] = useState("all");
  const [dirty, setDirty] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [newCategory, setNewCategory] = useState("");
  const [newCategoryParent, setNewCategoryParent] = useState("");
  const [saving, setSaving] = useState(false);
  const [equipmentOptions, setEquipmentOptions] = useState([]);
  const [equipmentSearch, setEquipmentSearch] = useState("");
  const [editingSlug, setEditingSlug] = useState(false);
  const [editorMode, setEditorMode] = useState("visual");
  const [draggingGalleryIndex, setDraggingGalleryIndex] = useState(null);
  const [selectedGalleryItems, setSelectedGalleryItems] = useState([]);
  const [origin, setOrigin] = useState("");
  const editorRef = useRef(null);
  const draggedGalleryIndex = useRef(null);

  useEffect(() => {
    const timer = setTimeout(() => setOrigin(window.location.origin), 0);
    return () => clearTimeout(timer);
  }, []);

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
    fetch(`${API}/equipments/equipment-options${id ? `?exclude=${id}` : ""}`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((r) => r.json())
      .then((data) => setEquipmentOptions(Array.isArray(data) ? data : []))
      .catch(() => {});
    if (id)
      fetch(`${API}/equipments/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      })
        .then(async (r) => {
          if (!r.ok) throw new Error("Could not load this equipment.");
          const data = await r.json();
          if (editorRef.current) editorRef.current.innerHTML = data.content || "";
          setPost({
            ...blank,
            ...data,
            categories: data.categories?.map((c) => c._id) || [],
            relatedEquipments: data.relatedEquipments?.map((p) => p._id) || [],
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
    if (editorMode === "visual" && editorRef.current && editorRef.current.innerHTML !== equipment.content) {
      editorRef.current.innerHTML = equipment.content || "";
    }
  }, [editorMode, equipment.content]);

  useEffect(() => {
    if (editorMode === "visual" && editorRef.current) editorRef.current.innerHTML = equipment.content || "";
  }, [editorMode, equipment.content]);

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
      const content = editorMode === "visual" && editorRef.current ? editorRef.current.innerHTML : equipment.content;
      const payload = {
        ...equipment,
        content,
        status,
        excerpt:
          equipment.excerpt || content.replace(/<[^>]*>/g, "").slice(0, 155),
      };
      const r = await fetch(`${API}/equipments${id ? `/${id}` : ""}`, {
        method: id ? "PUT" : "POST",
        headers: {
          Authorization: `Bearer ${localStorage.getItem("millennium_admin_token")}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });
      const data = await r.json();
      if (!r.ok) throw new Error(data.error || "Could not save equipment.");
      const savedCategories = data.categories?.map((item) => item._id) || payload.categories;
      setPost((current) => ({ ...current, ...data, categories: savedCategories, relatedEquipments: data.relatedEquipments?.map((item) => item._id) || current.relatedEquipments }));
      setSavedCategoryIds(savedCategories);
      setDirty(false);
      setSuccess(status === "Draft" ? "Draft saved successfully." : "Equipment published successfully.");
      if (!id && data._id) {
        router.replace(`/admin-millennium-trading/equipments/${data._id}`);
      }
      router.refresh();
    } catch (e) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  };

  const previewText = equipment.content.replace(/<[^>]*>/g, " ").replace(/&nbsp;|&#160;/gi, " ").replace(/\s+/g, " ").trim();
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
  const previewKeyword = equipment.focusKeyword || equipment.title.trim().split(/\s+/).slice(0, 4).join(" ");
  const previewMetaTitle = equipment.metaTitle || equipment.title.slice(0, 60);
  const previewMetaDescription = equipment.metaDescription || equipment.excerpt || previewText;
  const keyword = previewKeyword.toLowerCase();
  const checks = [
    [Boolean(keyword), "Set a focus keyword"],
    [
      Boolean(keyword && equipment.title.toLowerCase().includes(keyword)),
      "Include the focus keyword in the title",
    ],
    [
      Boolean(previewMetaDescription && previewMetaDescription.length <= 160),
      "Add a meta description under 160 characters",
    ],
    [
      Boolean(equipment.featuredImage && equipment.imageAlt),
      "Add a featured image and alt text",
    ],
  ];

  return (
    <>
      <h1 className="text-3xl font-bold mb-6">
        {id ? "Edit Equipment" : "Add New Equipment"}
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
            <label className="block font-bold mb-2">Equipment title</label>
            <input
              value={equipment.title}
              onChange={(e) => updateTitle(e.target.value)}
              className="equipment-title-input w-full border rounded-lg px-5 py-4"
              placeholder="Enter equipment title"
            />
            <div className="equipment-permalink">
              <span className="equipment-permalink-label">Permalink:</span>
              <a className="equipment-permalink-url" href={`/equipment/${encodeURIComponent(equipment.slug || "equipment-slug")}`} target="_blank" rel="noopener noreferrer" title={`/equipment/${equipment.slug || "equipment-slug"}`}>
                <span className="equipment-permalink-origin">{origin}</span>/equipment/<strong>{equipment.slug || "equipment-slug"}</strong>/
              </a>
              <button type="button" onClick={() => setEditingSlug((current) => !current)} className="equipment-permalink-edit">
                {editingSlug ? "Done" : "Edit"}
              </button>
            </div>
            {editingSlug && (
              <div className="equipment-slug-editor">
                <label htmlFor="equipment-slug">URL slug</label>
                <input
                  id="equipment-slug"
                  value={equipment.slug}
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
            {editorMode === "visual" && <div className="wordpress-editor-toolbar" role="toolbar" aria-label="Equipment formatting">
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
              aria-label="Equipment content editor"
              data-placeholder="Start writing your equipment…"
            /> : <textarea aria-label="Equipment HTML source" value={equipment.content} onChange={(event) => update("content", event.target.value)} className="editor-code-content" spellCheck="false" />}
            <label className="block mt-4 font-semibold">Excerpt</label>
            <textarea
              value={equipment.excerpt}
              onChange={(e) => update("excerpt", e.target.value)}
              className="w-full border rounded-lg p-3 mt-2"
              rows="3"
            />
          </div>
          <div className="wp-card">
            <h2 className="text-xl font-bold mb-3">Equipment Data</h2>
            <section className="acf-gallery-field" aria-labelledby="equipment-gallery-label">
              <div className="acf-gallery-field-header">
                <div><h3 id="equipment-gallery-label">Gallery</h3><p>{equipment.gallery.length} {equipment.gallery.length === 1 ? "image" : "images"}</p></div>
                {selectedGalleryItems.length > 0 && <button type="button" onClick={() => { update("gallery", equipment.gallery.filter((url) => !selectedGalleryItems.includes(url))); setSelectedGalleryItems([]); }} className="acf-gallery-remove-selected">Remove selected ({selectedGalleryItems.length})</button>}
              </div>
              {equipment.gallery.length > 1 && <p className="acf-gallery-hint">Drag and drop images to change their order.</p>}
              <div className="acf-gallery-grid">
              {equipment.gallery.map((url, index) => <div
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
                <button type="button" aria-label={`Remove gallery image ${index + 1}`} onClick={() => { update("gallery", equipment.gallery.filter((_, i) => i !== index)); setSelectedGalleryItems((current) => current.filter((value) => value !== url)); }} className="acf-gallery-remove">×</button>
              </div>)}
                <MediaSelectButton multiple attachedUrls={equipment.gallery} label={<><span className="acf-gallery-add-icon">+</span><span>Add to gallery</span></>} className="acf-gallery-add" onSelect={(media) => update("gallery", [...new Set([...equipment.gallery, ...media.map((item) => item.secureUrl)])])} />
              </div>
            </section>
            <label className="block font-semibold mt-6 mb-2">YouTube Video Link</label>
            <input type="url" value={equipment.youtubeUrl} onChange={(e) => update("youtubeUrl", e.target.value)} placeholder="https://www.youtube.com/watch?v=…" className="w-full border rounded-lg p-3" />
            <label className="block font-semibold mt-6 mb-2">Related Equipments (choose max 4 items)</label>
            <input value={equipmentSearch} onChange={(e) => setEquipmentSearch(e.target.value)} placeholder="Search equipments…" className="w-full border rounded-lg p-3" />
            <p className="text-sm text-slate-600 mt-2">{Array.isArray(equipment.relatedEquipments) ? equipment.relatedEquipments.length : 0}/4 selected</p>
            <div className="max-h-52 overflow-auto border rounded mt-2">
              {equipmentOptions
                .filter((option) => option.title.toLowerCase().includes(equipmentSearch.toLowerCase()))
                .map((option) => {
                  const selectedEquipments = Array.isArray(equipment.relatedEquipments) ? equipment.relatedEquipments : [];
                  const selected = selectedEquipments.includes(option._id);
                  return <label key={option._id} className="flex items-center gap-2 p-2 border-b cursor-pointer">
                    <input
                      type="checkbox"
                      checked={selected}
                      disabled={!selected && selectedEquipments.length >= 4}
                      onChange={(event) => update(
                        "relatedEquipments",
                        event.target.checked
                          ? [...selectedEquipments, option._id]
                          : selectedEquipments.filter((key) => key !== option._id),
                      )}
                    />
                    {option.title}
                  </label>;
                })}
            </div>
          </div>
          <div className="wp-card">
            <h2 className="text-xl font-bold mb-4">SEO settings <span className="text-sm font-normal text-slate-500">(auto-generated)</span></h2>
            <label className="block font-semibold mb-2">Focus keyword</label>
              <input value={equipment.focusKeyword} onChange={(event) => update("focusKeyword", event.target.value)} placeholder={previewKeyword || "Enter focus keyword"} className="w-full border rounded-lg p-3 mb-4 bg-white text-slate-900" />
            <label className="block font-semibold mb-2">Meta title</label>
            <input value={equipment.metaTitle} onChange={(event) => update("metaTitle", event.target.value)} placeholder={previewMetaTitle || "Enter meta title"} maxLength={60} className="w-full border rounded-lg p-3 mb-1 bg-white text-slate-900" />
            <p className="text-sm mb-4">{previewMetaTitle.length}/60 characters</p>
            <label className="block font-semibold mb-2">Meta description</label>
            <textarea value={equipment.metaDescription} onChange={(event) => update("metaDescription", event.target.value.slice(0, 160))} placeholder={previewMetaDescription.slice(0, 160) || "Enter meta description"} className="w-full border rounded-lg p-3 bg-white text-slate-900" rows="3" />
            <p className="text-sm mb-4">{previewMetaDescription.slice(0, 160).length}/160 characters</p>
            <p className="text-sm text-slate-600 mb-2">SEO fields are generated automatically from the equipment title and content. Add a featured image and enough useful content to improve the score.</p>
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
              value={equipment.status}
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
              {id && equipment.status === "Published" ? "Update" : "Publish"}
            </button>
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
                    <input type="checkbox" checked={equipment.categories.includes(category._id)} onChange={(event) => update("categories", event.target.checked ? [...equipment.categories, category._id] : equipment.categories.filter((id) => id !== category._id))} />
                    <span>{category.name}</span>
                  </label>
                  {category.children.map((child) => (
                    <label key={child._id} className="wordpress-category-row wordpress-category-child">
                      <input type="checkbox" checked={equipment.categories.includes(child._id)} onChange={(event) => update("categories", event.target.checked ? [...equipment.categories, child._id] : equipment.categories.filter((id) => id !== child._id))} />
                      <span>{child.name}</span>
                    </label>
                  ))}
                </div>
              )) : categories.filter((category) => equipment.categories.includes(category._id)).sort((left, right) => savedCategoryIds.indexOf(left._id) - savedCategoryIds.indexOf(right._id) || left.name.localeCompare(right.name)).map((category) => (
                <label key={category._id} className={`wordpress-category-row ${category.parent ? "wordpress-category-child" : ""}`}>
                  <input type="checkbox" checked onChange={() => update("categories", equipment.categories.filter((id) => id !== category._id))} />
                  <span>{category.name}</span>
                  <small>Selected</small>
                </label>
              ))}
              {categoryTab === "used" && !equipment.categories.length && <p className="text-sm text-slate-500 p-3">No categories selected yet.</p>}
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
            <MediaSelectButton attachedUrls={equipment.featuredImage ? [equipment.featuredImage] : []} showAttachmentTabs={false} prioritizeAttached label={equipment.featuredImage ? "Replace featured image" : "Select / Upload Media"} onSelect={(url, media) => { update("featuredImage", url); if (!equipment.imageAlt && media?.altText) update("imageAlt", media.altText); }} />
            {equipment.featuredImage && (
              <>
                <img
                  src={
                    equipment.featuredImage.startsWith("http")
                      ? equipment.featuredImage
                      : `${API.replace("/api", "")}${equipment.featuredImage}`
                  }
                  alt={equipment.imageAlt || equipment.title || "Featured image preview"}
                  className="w-full rounded mt-3"
                />
                <p className="mt-2 text-emerald-800">
                  Featured image uploaded. Save the equipment to publish it.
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
              value={equipment.imageAlt}
              onChange={(e) => update("imageAlt", e.target.value)}
              className="w-full border rounded-lg p-3"
            />
          </div>
        </aside>
      </div>
    </>
  );
}
