"use client";

import { getApiUrl } from "../../../lib/apiUrl";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Eye } from "lucide-react";

const API = getApiUrl();
const emptyForm = { name: "", slug: "", description: "", parent: "" };

function slugify(value) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^\w ]+/g, "")
    .replace(/\s+/g, "-");
}

export default function CategoriesPage() {
  const [items, setItems] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [edit, setEdit] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const load = async () => {
    try {
      const response = await fetch(`${API}/categories`);
      if (!response.ok) throw new Error("Could not load categories.");
      setItems(await response.json());
    } catch (loadError) {
      setError(loadError.message || "Could not load categories.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(load, 0);
    return () => clearTimeout(timer);
  }, []);

  const roots = useMemo(() => items.filter((item) => !item.parent), [items]);
  const orderedItems = useMemo(() => {
    const childrenByParent = new Map();
    items
      .filter((item) => item.parent)
      .forEach((item) => {
        const parentId = item.parent._id || item.parent;
        childrenByParent.set(parentId, [
          ...(childrenByParent.get(parentId) || []),
          item,
        ]);
      });
    return roots.flatMap((root) => [
      root,
      ...(childrenByParent.get(root._id) || []),
    ]);
  }, [items, roots]);

  const resetForm = () => {
    setForm(emptyForm);
    setEdit("");
  };

  const save = async (event) => {
    event.preventDefault();
    setError("");
    const token = localStorage.getItem("millennium_admin_token");
    const url = `${API}/categories${edit ? `/${edit}` : ""}`;
    try {
      const response = await fetch(url, {
        method: edit ? "PUT" : "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ ...form, parent: form.parent || null }),
      });
      const data = await response.json();
      if (!response.ok)
        throw new Error(data.error || "Could not save category.");
      resetForm();
      await load();
    } catch (saveError) {
      setError(saveError.message || "Could not save category.");
    }
  };

  const remove = async (item) => {
    if (!confirm(`Delete category “${item.name}”?`)) return;
    setError("");
    const response = await fetch(`${API}/categories/${item._id}`, {
      method: "DELETE",
      headers: {
        Authorization: `Bearer ${localStorage.getItem("millennium_admin_token")}`,
      },
    });
    const data = await response.json();
    if (!response.ok)
      return setError(data.error || "Could not delete category.");
    load();
  };

  return (
    <>
      <h1 className="text-3xl font-bold mb-6">Categories</h1>
      {error && (
        <p role="alert" className="bg-red-100 text-red-900 p-4 mb-4 rounded">
          {error}
        </p>
      )}
      <div className="grid lg:grid-cols-3 gap-6">
        <form onSubmit={save} className="wp-card h-fit">
          <h2 className="text-xl font-bold mb-4">
            {edit ? "Edit category" : "Add new category"}
          </h2>
          <label className="block font-semibold mb-2" htmlFor="category-name">
            Name
          </label>
          <input
            id="category-name"
            required
            value={form.name}
            onChange={(event) =>
              setForm((current) => ({
                ...current,
                name: event.target.value,
                slug: edit ? current.slug : slugify(event.target.value),
              }))
            }
            className="w-full border p-3 rounded mb-4"
          />
          <label className="block font-semibold mb-2" htmlFor="category-slug">
            Slug
          </label>
          <input
            id="category-slug"
            value={form.slug}
            onChange={(event) => setForm({ ...form, slug: event.target.value })}
            className="w-full border p-3 rounded mb-4"
          />
          <label className="block font-semibold mb-2" htmlFor="category-parent">
            Parent Category
          </label>
          <select
            id="category-parent"
            value={form.parent}
            onChange={(event) =>
              setForm({ ...form, parent: event.target.value })
            }
            className="w-full border p-3 rounded mb-2"
          >
            <option value="">None</option>
            {roots
              .filter((item) => item._id !== edit)
              .map((item) => (
                <option key={item._id} value={item._id}>
                  {item.name}
                </option>
              ))}
          </select>
          <p className="text-sm text-slate-600 mb-4">
            Choose a parent to make this a subcategory. Subcategories can be
            assigned to equipments like regular categories.
          </p>
          <label
            className="block font-semibold mb-2"
            htmlFor="category-description"
          >
            Description
          </label>
          <textarea
            id="category-description"
            value={form.description}
            onChange={(event) =>
              setForm({ ...form, description: event.target.value })
            }
            className="w-full border p-3 rounded mb-4"
            rows="4"
          />
          <button className="bg-slate-900 text-white rounded p-3 font-bold w-full">
            {edit ? "Save changes" : "Add category"}
          </button>
          {edit && (
            <button
              type="button"
              onClick={resetForm}
              className="w-full mt-3 border rounded p-3"
            >
              Cancel edit
            </button>
          )}
        </form>

        <div className="lg:col-span-2 wp-card overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b">
                <th className="p-3">Name</th>
                <th className="p-3">Slug</th>
                <th className="p-3">Equipments</th>
                <th className="p-3">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading && (
                <tr>
                  <td colSpan="4" className="p-4">
                    Loading categories…
                  </td>
                </tr>
              )}
              {!loading &&
                orderedItems.map((item) => {
                  const isChild = Boolean(item.parent);
                  return (
                    <tr key={item._id} className="border-b">
                      <td className="p-3">
                        {isChild && (
                          <span className="text-slate-400 mr-2">—</span>
                        )}
                        {item.name}
                      </td>
                      <td className="p-3">{item.slug}</td>
                      <td className="p-3">{item.postCount || 0}</td>
                      <td className="p-3 whitespace-nowrap">
                        <a
                          href={`/${item.parent?.slug ? `${item.parent.slug}/` : ''}${item.slug}/`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="mr-4 text-emerald-700 underline"
                          aria-label={`Open live ${item.name} category page`}
                        >
                          Live
                        </a>
                        <Link
                          href={`/admin-millennium-trading/equipments?category=${item._id}`}
                          className="mr-4 inline-flex items-center gap-1 text-slate-700 underline"
                          aria-label={`View equipments in ${item.name}`}
                        >
                          View
                        </Link>
                        <button
                          onClick={() => {
                            setEdit(item._id);
                            setForm({
                              name: item.name,
                              slug: item.slug,
                              description: item.description || "",
                              parent: item.parent?._id || "",
                            });
                          }}
                          className="underline mr-4"
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => remove(item)}
                          className="text-red-700 underline"
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  );
                })}
              {!loading && !orderedItems.length && (
                <tr>
                  <td colSpan="4" className="p-4 text-slate-500">
                    No categories yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
