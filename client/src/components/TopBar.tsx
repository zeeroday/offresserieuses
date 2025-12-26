import { Link, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { type Lang, LANGS, t } from "../../../shared/i18n";

interface TopBarProps {
  variant: "public" | "admin";
  lang?: Lang;
}

export default function TopBar({ variant, lang = "fr" }: TopBarProps) {
  const [location] = useLocation();

  function handleLangChange(e: React.ChangeEvent<HTMLSelectElement>) {
    const newLang = e.target.value as Lang;
    const base = location.split("?")[0];
    window.location.href = `${base}?lang=${newLang}`;
  }

  return (
    <>
      <header className="sticky top-0 z-50 bg-background border-b px-4 py-3">
        <div className="max-w-4xl mx-auto flex items-center justify-between gap-4">
          <Link href={variant === "public" ? `/?lang=${lang}` : "/"}>
            <span className="font-semibold text-foreground cursor-pointer" data-testid="text-topbar-logo">
              AutoEvalSwiss
            </span>
          </Link>

          {variant === "public" && (
            <div className="flex items-center gap-3 flex-wrap">
              <select
                value={lang}
                onChange={handleLangChange}
                className="text-sm px-2 py-1 rounded border border-border bg-background text-foreground"
                data-testid="select-topbar-lang"
              >
                {LANGS.map((l) => (
                  <option key={l} value={l}>
                    {l.toUpperCase()}
                  </option>
                ))}
              </select>
              <Link href={`/sell?lang=${lang}`}>
                <Button size="sm" data-testid="button-topbar-estimate">
                  {t(lang, "nav.startEvaluation")}
                </Button>
              </Link>
            </div>
          )}

          {variant === "admin" && (
            <div className="flex items-center gap-3 flex-wrap">
              <Link href="/">
                <Button variant="ghost" size="sm" data-testid="button-topbar-home">
                  {t("en", "nav.backToSite")}
                </Button>
              </Link>
              <span className="text-xs text-muted-foreground font-medium" data-testid="text-topbar-admin-label">
                Admin
              </span>
            </div>
          )}
        </div>
      </header>
      {variant === "public" && (
        <div className="bg-muted/50 text-center py-1 border-b border-border">
          <span className="text-xs text-muted-foreground" data-testid="text-topbar-operator">
            {t(lang, "home.trustLine")}
          </span>
        </div>
      )}
    </>
  );
}
