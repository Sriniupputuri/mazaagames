"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import FacetBackground from "@mazaa/shared/components/FacetBackground";
import { Icon } from "@iconify/react";
import { api } from "@mazaa/shared/lib/api";
import ThemedSelect from "@mazaa/shared/components/ThemedSelect";
import { Category } from "@mazaa/shared/types";

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onSaved: (category: Category) => void;
  editing: Category | null;
}

const emptyForm = {
  label: "",
  icon: "",
  filterType: "category" as Category["filterType"],
  filterValue: "",
  section: "regular" as Category["section"],
  order: 0,
};

const inputStyle = {
  background: "var(--p-field)",
  border: "1px solid var(--p-input-border)",
  color: "var(--p-input-text)",
} as const;

export default function AdminCategoryForm({ isOpen, onClose, onSaved, editing }: Props) {
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => { setMounted(true); }, []);

  useEffect(() => {
    if (!isOpen) return;
    setError("");
    if (editing) {
      setForm({
        label: editing.label,
        icon: editing.icon,
        filterType: editing.filterType,
        filterValue: editing.filterValue,
        section: editing.section,
        order: editing.order,
      });
    } else {
      setForm(emptyForm);
    }
  }, [isOpen, editing]);

  if (!mounted || !isOpen) return null;

  const set = <K extends keyof typeof form>(key: K, val: (typeof form)[K]) =>
    setForm((f) => ({ ...f, [key]: val }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!form.label.trim() || !form.icon.trim() || (form.filterType !== "all" && !form.filterValue.trim())) {
      setError("Label, icon, and filter value are required");
      return;
    }

    const payload: Partial<Category> = {
      label: form.label.trim(),
      icon: form.icon.trim(),
      filterType: form.filterType,
      filterValue: form.filterType === "all" ? "" : form.filterValue.trim(),
      section: form.section,
      order: Number(form.order) || 0,
    };

    setSaving(true);
    try {
      const saved = editing
        ? await api.updateCategory((editing._id ?? editing.id)!, payload)
        : await api.createCategory(payload);
      onSaved(saved);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setSaving(false);
    }
  };

  const modal = (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 overflow-y-auto"
      style={{ background: "rgba(11,0,33,0.45)" }}
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        className="panel-card w-full max-w-lg rounded-3xl relative isolate overflow-hidden flex flex-col"
        style={{
          background: "#160042",
          border: "1px solid rgba(255,255,255,0.25)",
          boxShadow: "0 24px 70px rgba(10,0,35,0.6), inset 0 1px 0 rgba(255,255,255,0.3)",
          maxHeight: "min(600px, 85vh)",
        }}
      >
        <div className="absolute inset-0 -z-10" aria-hidden><FacetBackground night /></div>
        <div className="flex items-center justify-between px-6 pt-6 pb-4 shrink-0">
          <h2 className="text-lg font-extrabold" style={{ color: "var(--p-text)" }}>
            {editing ? "Edit Category" : "Add Category"}
          </h2>
          <button
            onClick={onClose}
            className="p-1 rounded-lg transition-opacity hover:opacity-60 cursor-pointer"
            style={{ color: "var(--p-faint)" }}
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <form
          onSubmit={handleSubmit}
          className="space-y-3 overflow-y-auto px-6 pb-6 modal-scroll"
        >
          <input
            placeholder="Label (e.g. Car Games)"
            value={form.label}
            onChange={(e) => set("label", e.target.value)}
            required
            className="w-full px-4 py-2.5 rounded-xl text-sm outline-none"
            style={inputStyle}
          />

          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl flex items-center justify-center shrink-0" style={inputStyle}>
              {form.icon ? (
                <Icon icon={form.icon} width={28} height={28} />
              ) : (
                <span className="text-xs" style={{ color: "var(--p-text-4)" }}>?</span>
              )}
            </div>
            <input
              placeholder="Iconify icon name (e.g. fluent-emoji:racing-car)"
              value={form.icon}
              onChange={(e) => set("icon", e.target.value)}
              required
              className="flex-1 px-4 py-2.5 rounded-xl text-sm outline-none"
              style={inputStyle}
            />
          </div>
          <p className="text-xs -mt-1.5" style={{ color: "var(--p-text-4)" }}>
            Browse icon names at{" "}
            <a
              href="https://icon-sets.iconify.design/fluent-emoji/"
              target="_blank"
              rel="noopener noreferrer"
              className="underline"
            >
              icon-sets.iconify.design
            </a>
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <ThemedSelect
              value={form.filterType}
              onChange={(v) => set("filterType", v as Category["filterType"])}
              options={[
                { value: "category", label: "Category" },
                { value: "tag", label: "Tag" },
                { value: "all", label: "All games" },
              ]}
            />
            <input
              placeholder={
                form.filterType === "category" ? "e.g. Racing" : form.filterType === "tag" ? "e.g. zombie" : "—"
              }
              value={form.filterValue}
              onChange={(e) => set("filterValue", e.target.value)}
              disabled={form.filterType === "all"}
              className="w-full px-4 py-2.5 rounded-xl text-sm outline-none disabled:opacity-40"
              style={inputStyle}
            />
          </div>
          <p className="text-xs -mt-1.5" style={{ color: "var(--p-text-4)" }}>
            &quot;Category&quot; must match a game&apos;s Category field exactly; &quot;Tag&quot; matches any of a game&apos;s tags.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <ThemedSelect
              value={form.section}
              onChange={(v) => set("section", v as Category["section"])}
              options={[
                { value: "featured", label: "Featured (large cards)" },
                { value: "regular", label: "Regular (small cards)" },
              ]}
            />
            <input
              type="number"
              placeholder="Sort order"
              value={form.order}
              onChange={(e) => set("order", Number(e.target.value))}
              className="w-full px-4 py-2.5 rounded-xl text-sm outline-none"
              style={inputStyle}
            />
          </div>

          {error && (
            <p className="text-sm text-center" style={{ color: "var(--p-red)" }}>{error}</p>
          )}

          <button
            type="submit"
            disabled={saving}
            className="w-full h-12 rounded-full font-extrabold text-sm transition hover:brightness-110 mt-2 cursor-pointer disabled:cursor-not-allowed"
            style={{
              background: "#ff9800",
              color: "#160042",
              opacity: saving ? 0.7 : 1,
            }}
          >
            {saving ? "Saving..." : editing ? "Save Changes" : "Add Category"}
          </button>
        </form>
      </div>
    </div>
  );

  return createPortal(modal, document.body);
}
