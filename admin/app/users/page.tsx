"use client";

import ThemedSelect from "@mazaa/shared/components/ThemedSelect";
import { useEffect, useState, useCallback } from "react";
import { api } from "@mazaa/shared/lib/api";
import { User } from "@mazaa/shared/types";
import { useAuth } from "@mazaa/shared/contexts/AuthContext";
import AdminPagination from "@/components/AdminPagination";

function useDebounce<T>(value: T, delay = 350): T {
  const [d, setD] = useState(value);
  useEffect(() => {
    const id = setTimeout(() => setD(value), delay);
    return () => clearTimeout(id);
  }, [value, delay]);
  return d;
}

export default function AdminUsersPage() {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState<User[]>([]);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [limit, setLimit] = useState(10);
  const debouncedSearch = useDebounce(search);

  const load = useCallback((p: number) => {
    setLoading(true);
    api.getAdminUsers({ page: p, limit, search: debouncedSearch || undefined })
      .then((res) => {
        setUsers(res.data);
        setTotal(res.total);
        setTotalPages(res.totalPages);
        setPage(res.page);
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [debouncedSearch, limit]);

  // Re-runs (and resets to page 1) whenever the debounced search term changes
  useEffect(() => { load(1); }, [load]);

  const changeRole = async (u: User, nextRole: User["role"]) => {
    if (nextRole === u.role) return;
    setUpdatingId(u._id);
    try {
      const updated = await api.updateUserRole(u._id, nextRole);
      setUsers((prev) => prev.map((x) => (x._id === u._id ? updated : x)));
    } catch (err) {
      alert(err instanceof Error ? err.message : "Failed to update role");
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <h1 className="text-2xl font-extrabold" style={{ color: "var(--p-text)" }}>Users</h1>
        <input
          type="text"
          placeholder="Search by username or email..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="px-4 py-2.5 rounded-xl text-sm outline-none w-full sm:w-64"
          style={{ background: "var(--p-field)", border: "1px solid var(--p-input-border)", color: "var(--p-input-text)" }}
        />
      </div>

      {error && <p className="text-sm font-semibold" style={{ color: "var(--p-red)" }}>{error}</p>}

      <div
        className="panel-card rounded-2xl overflow-hidden"
        style={{ background: "var(--p-card)", border: "1px solid var(--p-card-border)", boxShadow: "var(--p-card-shadow)" }}
      >
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr style={{ borderBottom: "1px solid var(--p-card-border)" }}>
                {["Username", "Email", "Role", "Joined", ""].map((h) => (
                  <th key={h} className="text-left px-4 py-3 font-bold uppercase text-xs tracking-wider" style={{ color: "var(--p-text-3)" }}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={5} className="px-4 py-8 text-center" style={{ color: "var(--p-text-3)" }}>Loading...</td></tr>
              ) : users.length === 0 ? (
                <tr><td colSpan={5} className="px-4 py-8 text-center" style={{ color: "var(--p-text-3)" }}>
                  {debouncedSearch ? `No users match "${debouncedSearch}".` : "No users yet."}
                </td></tr>
              ) : (
                users.map((u) => {
                  const isSelf = u._id === currentUser?._id;
                  return (
                    <tr key={u._id} style={{ borderBottom: "1px solid var(--p-card-border)" }}>
                      <td className="px-4 py-2.5 font-bold" style={{ color: "var(--p-text)" }}>{u.username}</td>
                      <td className="px-4 py-2.5" style={{ color: "var(--p-text-2)" }}>{u.email}</td>
                      <td className="px-4 py-2.5">
                        <span
                          className="text-xs font-bold px-2 py-0.5 rounded-full"
                          style={{
                            background: u.role === "admin" ? "rgba(251,191,36,0.2)" : u.role === "developer" ? "rgba(96,165,250,0.18)" : "var(--p-field)",
                            color: u.role === "admin" ? "var(--p-amber)" : u.role === "developer" ? "var(--p-blue)" : "var(--p-text-2)",
                          }}
                        >
                          {u.role}
                        </span>
                      </td>
                      <td className="px-4 py-2.5" style={{ color: "var(--p-text-3)" }}>
                        {u.createdAt ? new Date(u.createdAt).toLocaleDateString() : "—"}
                      </td>
                      <td className="px-4 py-2.5 text-right">
                        <div className="inline-block w-32">
                          <ThemedSelect
                            size="sm"
                            className="w-full"
                            value={u.role}
                            onChange={(v) => changeRole(u, v as User["role"])}
                            disabled={isSelf || updatingId === u._id}
                            title={isSelf ? "You cannot change your own role" : "Change role"}
                            ariaLabel={`Role for ${u.username}`}
                            options={[
                              { value: "user", label: "User" },
                              { value: "developer", label: "Developer" },
                              { value: "admin", label: "Admin" },
                            ]}
                          />
                        </div>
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
    </div>
  );
}
