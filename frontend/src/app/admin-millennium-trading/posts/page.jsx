'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { Plus, Eye, Edit, Trash2 } from 'lucide-react';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5001/api';

export default function AdminPostsPage() {
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [deleteModalPost, setDeleteModalPost] = useState(null);
  const [categories, setCategories] = useState([]);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');

  useEffect(() => {
    fetchPosts();
    fetch(`${API_URL}/categories`).then((r) => r.json()).then(setCategories).catch(() => {});
  }, []);

  const fetchPosts = async (term = search, selected = category) => {
    setLoading(true);
    try {
      const token = localStorage.getItem('millennium_admin_token');
      const params = new URLSearchParams();
      if (term) params.set('search', term);
      if (selected) params.set('category', selected);
      const res = await fetch(`${API_URL}/posts?${params}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) setPosts(await res.json());
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteModalPost) return;
    try {
      const token = localStorage.getItem('millennium_admin_token');
      const res = await fetch(`${API_URL}/posts/${deleteModalPost._id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        setPosts(posts.filter(p => p._id !== deleteModalPost._id));
        setDeleteModalPost(null);
      } else {
        alert('Failed to delete post.');
      }
    } catch (err) {
      alert('Delete error.');
    }
  };

  return (
    <>
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">All Posts</h1>
          <p className="text-slate-600 text-sm mt-1">Manage articles and drafts.</p>
        </div>
        <Link href="/admin-millennium-trading/posts/new" className="bg-emerald-600 hover:bg-emerald-700 text-white px-5 py-3 rounded-lg font-semibold flex items-center gap-2">
          <Plus className="w-5 h-5" /> Add New Post
        </Link>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
        <div className="flex flex-col sm:flex-row gap-3 p-4 border-b">
          <input aria-label="Search posts" placeholder="Search posts" value={search} onChange={(e) => { setSearch(e.target.value); fetchPosts(e.target.value, category); }} className="border rounded-lg px-4 py-3 text-base" />
          <select aria-label="Filter by category" value={category} onChange={(e) => { setCategory(e.target.value); fetchPosts(search, e.target.value); }} className="border rounded-lg px-4 py-3 text-base"><option value="">All categories</option>{categories.map((c) => <option key={c._id} value={c._id}>{c.parent ? `— ${c.parent.name} → ` : ''}{c.name}</option>)}</select>
        </div>
        {loading ? (
          <div className="p-12 text-center text-slate-500 text-lg">Loading posts...</div>
        ) : posts.length === 0 ? (
          <div className="p-12 text-center text-slate-500 text-lg">No posts found. Create your first post!</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-100 border-b border-slate-200 text-slate-700 text-sm font-semibold">
                  <th className="p-4">Title</th>
                  <th className="p-4">Categories</th>
                  <th className="p-4">Status</th>
                  <th className="p-4">Views</th>
                  <th className="p-4">Avg. time</th>
                  <th className="p-4">Publish date</th>
                  <th className="p-4">SEO Health</th>
                  <th className="p-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-slate-800 text-base">
                {posts.map((post) => (
                  <tr key={post._id} className="hover:bg-slate-50">
                    <td className="p-4 font-medium">
                      <Link href={`/admin-millennium-trading/posts/${post._id}`} className="hover:text-emerald-700">{post.title}</Link>
                    </td>
                    <td className="p-4">{post.categories?.map((c) => c.name).join(', ') || '—'}</td>
                    <td className="p-4">
                      <span className={`px-2.5 py-1 rounded text-xs font-semibold ${post.status === 'Published' ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'}`}>{post.status}</span>
                    </td>
                    <td className="p-4 font-semibold">{post.views || 0}</td>
                    <td className="p-4">{Math.floor((post.averageTimeSpentSeconds || 0) / 60)}m {Math.round((post.averageTimeSpentSeconds || 0) % 60)}s</td>
                    <td className="p-4">{post.publishedAt ? new Date(post.publishedAt).toLocaleDateString() : '—'}</td>
                    <td className="p-4">
                      <span title={post.seoSuggestions?.join('\n') || 'No suggestions'} className={`px-2.5 py-1 rounded-full text-sm font-bold ${post.seoScore === 'Good' ? 'bg-emerald-100 text-emerald-800' : post.seoScore === 'Needs Improvement' ? 'bg-amber-100 text-amber-900' : 'bg-red-100 text-red-800'}`}>{post.seoScore || 'Poor'}</span>
                    </td>
                    <td className="p-4 text-right">
                      <div className="flex items-center justify-end gap-3">
                        {post.status === 'Published' && (
                          <a href={`/blog/${post.slug}`} target="_blank" rel="noopener noreferrer" className="p-2 text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-lg"><Eye className="w-4 h-4" /></a>
                        )}
                        <Link href={`/admin-millennium-trading/posts/${post._id}`} className="p-2 text-emerald-700 bg-emerald-50 hover:bg-emerald-100 rounded-lg"><Edit className="w-4 h-4" /></Link>
                        <button onClick={() => setDeleteModalPost(post)} className="p-2 text-red-600 bg-red-50 hover:bg-red-100 rounded-lg"><Trash2 className="w-4 h-4" /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {deleteModalPost && (
        <div className="fixed inset-0 bg-slate-900/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl max-w-md w-full p-6 shadow-2xl border">
            <h3 className="text-xl font-bold text-slate-900 mb-2">Delete Post</h3>
            <p className="text-slate-600 mb-6">Are you sure you want to delete "{deleteModalPost.title}"?</p>
            <div className="flex items-center justify-end gap-3">
              <button onClick={() => setDeleteModalPost(null)} className="px-4 py-2 bg-slate-100 rounded-lg">Cancel</button>
              <button onClick={handleDelete} className="px-4 py-2 bg-red-600 text-white rounded-lg">Delete</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
