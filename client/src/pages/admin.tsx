import { useState, useEffect, useCallback } from "react";
import { Link, useSearch } from "wouter";
import type { Submission, Status } from "../../../shared/types";
import { t, type Lang, defaultLang, LANGS } from "../../../shared/i18n";
import TopBar from "@/components/TopBar";

function getLangFromSearch(search: string): Lang {
  const params = new URLSearchParams(search);
  const lang = params.get("lang");
  if (LANGS.includes(lang as Lang)) {
    return lang as Lang;
  }
  return defaultLang;
}

export default function Admin() {
  const search = useSearch();
  const lang = getLangFromSearch(search);

  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [loggedIn, setLoggedIn] = useState(false);
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [listLoading, setListLoading] = useState(false);
  const [filterExpert, setFilterExpert] = useState(false);
  const [loadingSession, setLoadingSession] = useState(true);

  const fetchSubmissions = useCallback(async () => {
    setListLoading(true);
    try {
      const res = await fetch("/api/admin/submissions", {
        credentials: "include",
      });
      if (res.status === 401) {
        setLoggedIn(false);
        setSubmissions([]);
        setError(t(lang, "admin.sessionExpired"));
        return;
      }
      if (res.ok) {
        const data = await res.json();
        setSubmissions(data);
      }
    } catch {
      setError(t(lang, "admin.networkError"));
    } finally {
      setListLoading(false);
    }
  }, [lang]);

  useEffect(() => {
    document.title = t(lang, "admin.title");
  }, [lang]);

  useEffect(() => {
    async function checkSession() {
      try {
        const res = await fetch("/api/admin/submissions", {
          credentials: "include",
        });
        if (res.ok) {
          const data = await res.json();
          setSubmissions(data);
          setLoggedIn(true);
        }
      } catch {
      }
      setLoadingSession(false);
    }
    checkSession();
  }, []);

  useEffect(() => {
    if (loggedIn && !loadingSession) {
      fetchSubmissions();
    }
  }, [loggedIn, fetchSubmissions, loadingSession]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ password }),
      });
      const data = await res.json();
      if (res.ok && data.ok) {
        setLoggedIn(true);
        setPassword("");
      } else {
        setError(t(lang, "admin.invalidPassword"));
      }
    } catch {
      setError(t(lang, "admin.networkError"));
    } finally {
      setLoading(false);
    }
  }

  async function handleLogout() {
    try {
      await fetch("/api/admin/logout", {
        method: "POST",
        credentials: "include",
      });
    } catch {
    }
    setLoggedIn(false);
    setSubmissions([]);
    setError("");
  }

  function formatDate(iso: string) {
    try {
      return new Date(iso).toLocaleDateString("en-GB");
    } catch {
      return iso;
    }
  }

  function translateStatus(status: Status): string {
    const key = `status.${status}` as const;
    return t(lang, key as any);
  }

  if (loadingSession) {
    return (
      <div className="min-h-screen bg-background text-foreground flex flex-col">
        <TopBar variant="admin" />
        <div className="flex-1 flex items-center justify-center">
          <p className="text-muted-foreground">Chargement…</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <TopBar variant="admin" />
      <div className="flex-1">
        <div className="max-w-4xl mx-auto px-4 py-8">
          <h1 className="text-2xl font-bold mb-1" data-testid="text-admin-title">
            {t(lang, "admin.title")}
          </h1>
          <p className="text-muted-foreground mb-6" data-testid="text-admin-subtitle">
            {t(lang, "admin.operatorLine")}
          </p>

          {error && (
            <p className="text-destructive text-sm mb-4" data-testid="text-admin-error">
              {error}
            </p>
          )}

          {loggedIn ? (
            <div>
              <div className="flex flex-wrap items-center gap-2 mb-4">
                <button
                  onClick={fetchSubmissions}
                  disabled={listLoading}
                  className="py-2 px-4 bg-secondary text-secondary-foreground rounded-md font-medium disabled:opacity-50"
                  data-testid="button-admin-refresh"
                >
                  {listLoading ? "..." : t(lang, "admin.refresh")}
                </button>
                <button
                  onClick={handleLogout}
                  className="py-2 px-4 bg-destructive text-destructive-foreground rounded-md font-medium"
                  data-testid="button-admin-logout"
                >
                  {t(lang, "admin.logout")}
                </button>
                <label className="flex items-center gap-1 text-sm cursor-pointer ml-2">
                  <input
                    type="checkbox"
                    checked={filterExpert}
                    onChange={(e) => setFilterExpert(e.target.checked)}
                    data-testid="checkbox-filter-expert"
                  />
                  {t(lang, "admin.list.filterExpert")}
                </label>
              </div>

              {(() => {
                const filtered = filterExpert ? submissions.filter((s) => s.expert_requested) : submissions;
                return filtered.length === 0 ? (
                  <p className="text-muted-foreground" data-testid="text-no-submissions">
                    {t(lang, "admin.noSubmissions")}
                  </p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm border border-border" data-testid="table-submissions">
                      <thead className="bg-muted">
                        <tr>
                          <th className="px-2 py-2 text-left border-b border-border">{t(lang, "admin.table.date")}</th>
                          <th className="px-2 py-2 text-left border-b border-border">{t(lang, "admin.table.status")}</th>
                          <th className="px-2 py-2 text-left border-b border-border">{t(lang, "admin.table.canton")}</th>
                          <th className="px-2 py-2 text-left border-b border-border">{t(lang, "admin.table.vehicle")}</th>
                          <th className="px-2 py-2 text-left border-b border-border">{t(lang, "admin.table.year")}</th>
                          <th className="px-2 py-2 text-left border-b border-border">{t(lang, "admin.table.mileage")}</th>
                          <th className="px-2 py-2 text-left border-b border-border">{t(lang, "admin.table.seller")}</th>
                          <th className="px-2 py-2 text-left border-b border-border">{t(lang, "admin.list.urgency")}</th>
                          <th className="px-2 py-2 text-left border-b border-border">{t(lang, "admin.list.expert")}</th>
                          <th className="px-2 py-2 text-left border-b border-border"></th>
                        </tr>
                      </thead>
                      <tbody>
                        {filtered.map((sub) => (
                          <tr key={sub.id} className="border-b border-border" data-testid={`row-submission-${sub.id}`}>
                            <td className="px-2 py-2">{formatDate(sub.created_at)}</td>
                            <td className="px-2 py-2">{translateStatus(sub.status)}</td>
                            <td className="px-2 py-2">{sub.canton}</td>
                            <td className="px-2 py-2">{sub.brand} {sub.model}</td>
                            <td className="px-2 py-2">{sub.year}</td>
                            <td className="px-2 py-2">{sub.mileage.toLocaleString()} km</td>
                            <td className="px-2 py-2">{sub.seller_name}</td>
                            <td className="px-2 py-2 text-xs">{sub.urgency_to_sell || "-"}</td>
                            <td className="px-2 py-2 text-xs">{sub.expert_requested ? "Yes" : "-"}</td>
                            <td className="px-2 py-2">
                              <Link
                                href={`/admin/${sub.id}?lang=${lang}`}
                                className="text-primary underline"
                                data-testid={`link-open-${sub.id}`}
                              >
                                {t(lang, "admin.open")}
                              </Link>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                );
              })()}
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4 max-w-md">
              <div>
                <label htmlFor="password" className="block text-sm font-medium mb-1">
                  {t(lang, "admin.password")}
                </label>
                <input
                  id="password"
                  name="password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-3 py-2 border border-border rounded-md bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                  data-testid="input-admin-password"
                  autoComplete="current-password"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-2 px-4 bg-primary text-primary-foreground rounded-md font-medium disabled:opacity-50"
                data-testid="button-admin-login"
              >
                {loading ? "..." : t(lang, "admin.login")}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
