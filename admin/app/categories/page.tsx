"use client";

import { useEffect, useState, useCallback } from "react";
import { Icon } from "@iconify/react";
import { api } from "@mazaa/shared/lib/api";
import { Category } from "@mazaa/shared/types";
import AdminCategoryForm from "@/components/AdminCategoryForm";
import AdminPagination from "@/components/AdminPagination";
import ConfirmDialog from "@mazaa/shared/components/ConfirmDialog";

function useDebounce<T>(value: T, delay = 350): T {
  const [d, setD] = useState(value);
  useEffect(() => {
    const id = setTimeout(() => setD(value), delay);
    return () => clearTimeout(id);
  }, [value, delay]);
  return d;
}

export default function AdminCategoriesPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Category | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [confirmTarget, setConfirmTarget] = useState<Category | null>(null);
  const [search, setSearch] = useState("");
  const [limit, setLimit] = useState(20);
  const debouncedSearch = useDebounce(search);

  const load = useCallback((p: number) => {
    setLoading(true);
    api.getAdminCategories({ page: p, limit, search: debouncedSearch || undefined })
      .then((res) => {
        setCategories(res.data);
        setTotal(res.total);
        setTotalPages(res.totalPages);
        setPage(res.page);
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [debouncedSearch, limit]);

  useEffect(() => { load(1); }, [load]);

  const openAdd = () => { setEditing(null); setFormOpen(true); };
  const openEdit = (category: Category) => { setEditing(category); setFormOpen(true); };

  const handleSaved = () => load(editing ? page : 1);

  const handleDelete = async () => {
    if (!confirmTarget) return;
    const id = (confirmTarget._id ?? confirmTarget.id)!;
    setDeletingId(id);
    try {
      await api.deleteCategory(id);
      const isLastOnPage = categories.length === 1 && page > 1;
      load(isLastOnPage ? page - 1 : page);
      setConfirmTarget(null);
    } catch (err) {
      alert(err instanceof Error ? err.message : "Failed to delete category");
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <h1 className="text-2xl font-extrabold" style={{ color: "var(--p-text)" }}>Categories</h1>
        <div className="flex items-center gap-3 w-full sm:w-auto">
          <input
            type="text"
            placeholder="Search by label..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="px-4 py-2.5 rounded-xl text-sm outline-none flex-1 sm:w-56 sm:flex-initial"
            style={{ background: "var(--p-field)", border: "1px solid var(--p-input-border)", color: "var(--p-input-text)" }}
          />
          <button
            onClick={openAdd}
            className="px-5 py-2.5 rounded-xl text-sm font-bold text-white cursor-pointer transition-all hover:-translate-y-0.5 whitespace-nowrap"
            style={{ background: "linear-gradient(135deg,#ff9800,#ff2975)" }}
          >
            + Add Category
          </button>
        </div>
      </div>

      <p className="text-sm font-medium" style={{ color: "var(--p-text-3)" }}>
        These power the filter cards (&quot;Car Games&quot;, &quot;Puzzle Games&quot;, etc.) shown on the homepage.
      </p>

      {error && <p className="text-sm font-semibold" style={{ color: "var(--p-red)" }}>{error}</p>}

      <div
        className="panel-card rounded-2xl overflow-hidden"
        style={{ background: "var(--p-card)", border: "1px solid var(--p-card-border)", boxShadow: "var(--p-card-shadow)" }}
      >
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr style={{ borderBottom: "1px solid var(--p-card-border)" }}>
                {["", "Label", "Filter", "Section", "Order", ""].map((h, i) => (
                  <th key={i} className="text-left px-4 py-3 font-bold uppercase text-xs tracking-wider" style={{ color: "var(--p-text-3)" }}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={6} className="px-4 py-8 text-center" style={{ color: "var(--p-text-3)" }}>Loading...</td></tr>
              ) : categories.length === 0 ? (
                <tr><td colSpan={6} className="px-4 py-8 text-center" style={{ color: "var(--p-text-3)" }}>
                  {debouncedSearch ? `No categories match "${debouncedSearch}".` : "No categories yet."}
                </td></tr>
              ) : (
                categories.map((category) => {
                  const id = category._id ?? category.id ?? category.label;
                  return (
                    <tr key={id} style={{ borderBottom: "1px solid var(--p-card-border)" }}>
                      <td className="px-4 py-2.5">
                        <div className="w-9 h-9 rounded-lg flex items-center justify-center" style={{ background: "var(--p-subtle)" }}>
                          <Icon icon={category.icon} width={20} height={20} />
                        </div>
                      </td>
                      <td className="px-4 py-2.5 font-bold" style={{ color: "var(--p-text)" }}>{category.label}</td>
                      <td className="px-4 py-2.5" style={{ color: "var(--p-text-2)" }}>
                        {category.filterType === "all" ? "All games" : `${category.filterType}: ${category.filterValue}`}
                      </td>
                      <td className="px-4 py-2.5 capitalize" style={{ color: "var(--p-text-2)" }}>{category.section}</td>
                      <td className="px-4 py-2.5" style={{ color: "var(--p-text-2)" }}>{category.order}</td>
                      <td className="px-4 py-2.5 text-right whitespace-nowrap">
                        <button
                          onClick={() => openEdit(category)}
                          className="px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer mr-2"
                          style={{ background: "var(--p-field)", color: "var(--p-text)" }}
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => setConfirmTarget(category)}
                          disabled={deletingId === id}
                          className="px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer disabled:opacity-50"
                          style={{ background: "rgba(248,113,113,0.15)", color: "var(--p-red)" }}
                        >
                          {deletingId === id ? "..." : "Delete"}
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <AdminPagination
          page={page}
          totalPages={totalPages}
          total={total}
          limit={limit}
          onPageChange={load}
          onLimitChange={setLimit}
        />
      </div>

      <AdminCategoryForm
        isOpen={formOpen}
        onClose={() => setFormOpen(false)}
        onSaved={handleSaved}
        editing={editing}
      />

      <ConfirmDialog
        isOpen={!!confirmTarget}
        title="Delete category?"
        message={`Delete "${confirmTarget?.label}"? This cannot be undone.`}
        loading={!!deletingId}
        onConfirm={handleDelete}
        onCancel={() => setConfirmTarget(null)}
      />
    </div>
  );
}
