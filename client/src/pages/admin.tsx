import { useState } from "react";

export default function Admin() {
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [loggedIn, setLoggedIn] = useState(false);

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
      } else {
        setError("Invalid password");
      }
    } catch {
      setError("Network error");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="max-w-md mx-auto px-4 py-8">
        <h1 className="text-2xl font-bold mb-1" data-testid="text-admin-title">
          Admin — AutoEvalSwiss
        </h1>
        <p className="text-muted-foreground mb-6" data-testid="text-admin-subtitle">
          TED Automobile (Switzerland)
        </p>

        {loggedIn ? (
          <div className="p-4 rounded-md bg-muted" data-testid="text-admin-logged-in">
            <p>Logged in successfully.</p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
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

            {error && (
              <p className="text-destructive text-sm" data-testid="text-admin-error">
                {error}
              </p>
            )}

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
  );
}
