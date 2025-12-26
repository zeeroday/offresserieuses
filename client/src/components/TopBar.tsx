import { Link, useLocation } from "wouter";
import { Button } from "@/components/ui/button";

type Lang = "fr" | "en" | "de";

interface TopBarProps {
  variant: "public" | "admin";
  lang?: Lang;
}

export default function TopBar({ variant, lang = "fr" }: TopBarProps) {
  const [, setLocation] = useLocation();

  function switchLang(newLang: Lang) {
    setLocation(`/sell?lang=${newLang}`);
  }

  return (
    <header className="sticky top-0 z-50 bg-background border-b px-4 py-3">
      <div className="max-w-4xl mx-auto flex items-center justify-between gap-4">
        <Link href="/">
          <span className="font-semibold text-foreground cursor-pointer" data-testid="text-topbar-logo">
            AutoEvalSwiss
          </span>
        </Link>

        {variant === "public" && (
          <div className="flex items-center gap-3 flex-wrap">
            <div className="flex gap-1" data-testid="topbar-lang-switcher">
              {(["fr", "en", "de"] as Lang[]).map((l) => (
                <button
                  key={l}
                  onClick={() => switchLang(l)}
                  className={`text-xs px-2 py-1 rounded ${lang === l ? "bg-muted font-medium" : "text-muted-foreground"}`}
                  data-testid={`button-topbar-lang-${l}`}
                >
                  {l.toUpperCase()}
                </button>
              ))}
            </div>
            <Link href={`/sell?lang=${lang}`}>
              <Button size="sm" data-testid="button-topbar-estimate">
                Estimate your car
              </Button>
            </Link>
            <Link href="/admin">
              <Button variant="ghost" size="sm" data-testid="button-topbar-admin">
                Admin
              </Button>
            </Link>
          </div>
        )}

        {variant === "admin" && (
          <div className="flex items-center gap-3 flex-wrap">
            <Link href="/">
              <Button variant="ghost" size="sm" data-testid="button-topbar-home">
                Home
              </Button>
            </Link>
            <span className="text-xs text-muted-foreground font-medium" data-testid="text-topbar-admin-label">
              Admin
            </span>
          </div>
        )}
      </div>
    </header>
  );
}
