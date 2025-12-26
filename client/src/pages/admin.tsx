import { useState, useEffect, useCallback } from "react";
import { Link } from "wouter";
import type { Submission } from "../../../shared/types";
import TopBar from "@/components/TopBar";

export default function Admin() {
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [loggedIn, setLoggedIn] = useState(false);
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [listLoading, setListLoading] = useState(false);

  const fetchSubmissions = useCallback(async () => {
    setListLoading(true);
    try {
      const res = await fetch("/api/admin/submissions", {
        credentials: "include",
      });
      if (res.status === 401) {
        setLoggedIn(false);
        setSubmissions([]);
        setError("Session expired, please login again.");
        return;
      }
      if (res.ok) {
        const data = await res.json();
        setSubmissions(data);
      }
    } catch {
      setError("Network error");
    } finally {
      setListLoading(false);
    }
  }, []);

  useEffect(() => {
    if (loggedIn) {
      fetchSubmissions();
    }
  }, [loggedIn, fetchSubmissions]);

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
        setError("Invalid password");
      }
    } catch {
      setError("Network error");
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
      // ignore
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

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <TopBar variant="admin" />
      <div className="flex-1">
        <div className="max-w-4xl mx-auto px-4 py-8">
          <h1 className="text-2xl font-bold mb-1" data-testid="text-admin-title">
            Admin — AutoEvalSwiss
          </h1>
          <p className="text-muted-foreground mb-6" data-testid="text-admin-subtitle">
            TED Automobile (Switzerland)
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
                  {listLoading ? "..." : "Refresh"}
                </button>
                <button
                  onClick={handleLogout}
                  className="py-2 px-4 bg-destructive text-destructive-foreground rounded-md font-medium"
                  data-testid="button-admin-logout"
                >
                  Logout
                </button>
              </div>

              {submissions.length === 0 ? (
                <p className="text-muted-foreground" data-testid="text-no-submissions">
                  No submissions yet.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm border border-border" data-testid="table-submissions">
                    <thead className="bg-muted">
                      <tr>
                        <th className="px-2 py-2 text-left border-b border-border">Date</th>
                        <th className="px-2 py-2 text-left border-b border-border">Status</th>
                        <th className="px-2 py-2 text-left border-b border-border">Canton</th>
                        <th className="px-2 py-2 text-left border-b border-border">Vehicle</th>
                        <th className="px-2 py-2 text-left border-b border-border">Year</th>
                        <th className="px-2 py-2 text-left border-b border-border">Mileage</th>
                        <th className="px-2 py-2 text-left border-b border-border">Seller</th>
                        <th className="px-2 py-2 text-left border-b border-border"></th>
                      </tr>
                    </thead>
                    <tbody>
                      {submissions.map((sub) => (
                        <tr key={sub.id} className="border-b border-border" data-testid={`row-submission-${sub.id}`}>
                          <td className="px-2 py-2">{formatDate(sub.created_at)}</td>
                          <td className="px-2 py-2">{sub.status}</td>
                          <td className="px-2 py-2">{sub.canton}</td>
                          <td className="px-2 py-2">{sub.brand} {sub.model}</td>
                          <td className="px-2 py-2">{sub.year}</td>
                          <td className="px-2 py-2">{sub.mileage.toLocaleString()} km</td>
                          <td className="px-2 py-2">{sub.seller_name}</td>
                          <td className="px-2 py-2">
                            <Link
                              href={`/admin/${sub.id}`}
                              className="text-primary underline"
                              data-testid={`link-open-${sub.id}`}
                            >
                              Open
                            </Link>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4 max-w-md">
              <div>
                <label htmlFor="password" className="block text-sm font-medium mb-1">
                  Password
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
                {loading ? "..." : "Login"}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
