"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import Image from "next/image";
import { api } from "@mazaa/shared/lib/api";
import { Submission, SubmissionStatus } from "@mazaa/shared/types";
import AdminPagination from "@/components/AdminPagination";
import { CheckSummaryBadge, Spinner, StatusBadge, formatDate, inputCls, inputStyle } from "@mazaa/shared/components/dev/ui";

const FILTERS: { id: string; label: string; statuses: SubmissionStatus[] }[] = [
  { id: "queue", label: "Queue", statuses: ["submitted", "in_review"] },
  { id: "changes_requested", label: "Changes requested", statuses: ["changes_requested"] },
  { id: "approved", label: "Approved", statuses: ["approved"] },
  { id: "rejected", label: "Rejected", statuses: ["rejected"] },
  { id: "", label: "All", statuses: ["submitted", "in_review", "changes_requested", "approved", "rejected"] },
];

// useSearchParams needs a Suspense boundary on prerendered routes
export default function AdminSubmissionsPage() {
  return (
    <Suspense fallback={<Spinner />}>
      <SubmissionsList />
    </Suspense>
  );
}

function SubmissionsList() {
  // ?status=<filter id> (from dashboard links) picks the starting tab
  const initial = useSearchParams().get("status");
  const [filter, setFilter] = useState(FILTERS.some((f) => f.id === initial) ? initial! : "queue");
  const [search, setSearch] = useState("");
  const [data, setData] = useState<Submission[] | null>(null);
  const [counts, setCounts] = useState<Partial<Record<SubmissionStatus, number>>>({});
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [limit, setLimit] = useState(20);
  const [error, setError] = useState("");

  const load = useCallback((p: number) => {
    setData(null);
    api.getAdminSubmissions({ status: filter, page: p, limit, search: search || undefined })
      .then((res) => {
        setData(res.data);
        setCounts(res.counts);
        setTotal(res.total);
        setTotalPages(res.totalPages);
        setPage(res.page);
      })
      .catch((e) => setError(e.message));
  }, [filter, limit, search]);

  useEffect(() => {
    const id = setTimeout(() => load(1), 300);
    return () => clearTimeout(id);
  }, [load]);

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">Game submissions</h1>
        <input
          placeholder="Search by title…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className={`${inputCls} sm:w-64 h-11 !px-5 !rounded-full`}
          style={inputStyle}
        />
      </div>

      <div className="flex gap-2 flex-wrap">
        {FILTERS.map((f) => {
          const n = f.statuses.reduce((s, st) => s + (counts[st] ?? 0), 0);
          const active = filter === f.id;
          return (
            <button
              key={f.id}
              onClick={() => setFilter(f.id)}
              className="px-4 py-2 rounded-full text-sm font-bold cursor-pointer"
              style={
                active
                  ? { background: "var(--p-text)", color: "#160042" }
                  : { background: "var(--p-subtle-2)", color: "var(--p-text-2)" }
              }
            >
              {f.label} <span className="opacity-70">({n})</span>
            </button>
          );
        })}
      </div>

      {error && <p className="text-sm" style={{ color: "var(--p-red)" }}>{error}</p>}

      {data === null ? (
        <Spinner />
      ) : data.length === 0 ? (
        <p className="text-sm py-10 text-center" style={{ color: "var(--p-text-4)" }}>
          {filter === "queue" ? "The queue is empty. 🎉" : "No submissions here."}
        </p>
      ) : (
        <div className="panel-card rounded-2xl overflow-hidden" style={{ background: "var(--p-card)", border: "1px solid var(--p-card-border)", boxShadow: "var(--p-card-shadow)" }}>
          {data.map((s) => {
            const dev = typeof s.developer === "object" ? s.developer : null;
            const game = typeof s.game === "object" ? s.game : null;
            return (
              <Link
                key={s._id}
                href={`/submissions/${s._id}`}
                className="flex items-center gap-4 px-4 py-3 transition-colors hover:bg-white/5"
                style={{ borderBottom: "1px solid var(--p-card-border)" }}
              >
                <div className="w-24 aspect-video rounded-lg overflow-hidden relative shrink-0" style={{ background: "var(--p-subtle)" }}>
                  {s.thumbnail && <Image src={s.thumbnail} alt={s.title} fill unoptimized className="object-cover" />}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="font-bold truncate" style={{ color: "var(--p-text)" }}>
                    {s.title} {game && <span className="text-xs font-semibold" style={{ color: "var(--p-green)" }}>· update to live game</span>}
                  </p>
                  <p className="text-xs truncate" style={{ color: "var(--p-text-3)" }}>
                    {dev?.studioName || dev?.username} · {s.category || "No category"} · {s.engine || "Engine ?"}
                  </p>
                  <div className="flex gap-3 mt-1">
                    <CheckSummaryBadge status={s.build?.checkStatus} label="Build" />
                    <CheckSummaryBadge status={s.qa?.status} label="Dev test" />
                  </div>
                </div>
                <div className="text-right shrink-0 space-y-1">
                  <StatusBadge status={s.status} />
                  <p className="hidden sm:block text-[11px]" style={{ color: "var(--p-faint)" }}>{formatDate(s.submittedAt ?? s.updatedAt)}</p>
                </div>
              </Link>
            );
          })}
        </div>
      )}

      {data && data.length > 0 && (
        <AdminPagination
          page={page}
          totalPages={totalPages}
          total={total}
          limit={limit}
          onPageChange={load}
          onLimitChange={(l: number) => setLimit(l)}
        />
      )}
    </div>
  );
}
