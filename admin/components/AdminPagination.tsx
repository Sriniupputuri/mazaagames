"use client";

import ThemedSelect from "@mazaa/shared/components/ThemedSelect";
import { ChevronLeftIcon, ChevronRightIcon } from "@mazaa/shared/components/icons";

interface Props {
  page: number;
  totalPages: number;
  total: number;
  limit: number;
  onPageChange: (page: number) => void;
  onLimitChange: (limit: number) => void;
}

const LIMIT_OPTIONS = [10, 20, 50, 100, 1000];

export default function AdminPagination({ page, totalPages, total, limit, onPageChange, onLimitChange }: Props) {
  if (total === 0) return null;

  const from = (page - 1) * limit + 1;
  const to = Math.min(page * limit, total);

  return (
    <div className="flex items-center justify-between flex-wrap gap-3 px-4 py-3" style={{ borderTop: "1px solid var(--p-card-border)" }}>
      <div className="flex items-center flex-wrap gap-3">
        <p className="text-xs font-semibold" style={{ color: "var(--p-text-3)" }}>
          Showing {from}–{to} of {total}
        </p>
        <label className="flex items-center gap-1.5 text-xs font-semibold" style={{ color: "var(--p-text-3)" }}>
          Rows:
          <ThemedSelect
            size="sm"
            value={String(limit)}
            onChange={(v) => onLimitChange(Number(v))}
            options={LIMIT_OPTIONS.map(String)}
            ariaLabel="Rows per page"
          />
        </label>
      </div>
      <div className="flex items-center gap-2">
        <button
          onClick={() => onPageChange(page - 1)}
          disabled={page <= 1}
          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
          style={{ background: "var(--p-field)", color: "var(--p-text)" }}
        >
          <ChevronLeftIcon className="w-3.5 h-3.5" /> Prev
        </button>
        <span className="text-xs font-bold" style={{ color: "var(--p-text-2)" }}>
          Page {page} of {totalPages}
        </span>
        <button
          onClick={() => onPageChange(page + 1)}
          disabled={page >= totalPages}
          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
          style={{ background: "var(--p-field)", color: "var(--p-text)" }}
        >
          Next <ChevronRightIcon className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}
