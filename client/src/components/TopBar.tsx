import { useState } from "react";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { type Lang, LANGS, t } from "../../../shared/i18n";
import logoImg from "@/assets/logo_ted_2.png";

interface TopBarProps {
  variant: "public" | "admin";
  lang?: Lang;
}

const FLAG_MAP: Record<Lang, string> = {
  fr: "FR",
  en: "EN",
  de: "DE",
  it: "IT",
};

export default function TopBar({ variant, lang: initialLang = "fr" }: TopBarProps) {
  const [lang, setLang] = useState<Lang>(initialLang);

  function handleLangClick(newLang: Lang) {
    if (newLang === lang) return;
    setLang(newLang);
    const url = new URL(window.location.href);
    url.searchParams.set("lang", newLang);
    window.history.replaceState({}, "", url.toString());
  }

  function renderLangPills() {
    return (
      <div className="flex items-center gap-0.5" data-testid="lang-pills">
        {LANGS.map((l) => {
          const isActive = l === lang;
          return (
            <button
              key={l}
              type="button"
              onClick={() => handleLangClick(l)}
              className={`px-1 py-0.5 text-[10px] font-medium rounded transition-colors ${
                isActive
                  ? "bg-primary text-primary-foreground"
                  : "bg-muted text-muted-foreground hover:bg-muted/80"
              }`}
              data-testid={`button-lang-${l}`}
            >
              {FLAG_MAP[l]}
            </button>
          );
        })}
      </div>
    );
  }

  if (variant === "admin") {
    return (
      <header className="sticky top-0 z-50 bg-background border-b">
        <div className="max-w-4xl mx-auto px-4 py-2 flex items-center justify-between gap-2">
          <Link href={`/?lang=${lang}`}>
            <Button variant="ghost" size="sm" data-testid="button-topbar-home">
              {t(lang, "nav.backToSite")}
            </Button>
          </Link>
          <Link href={`/admin?lang=${lang}`}>
            <img src={logoImg} alt="AutoEvalSwiss" className="h-8 cursor-pointer" data-testid="img-topbar-logo" />
          </Link>
          <div className="flex items-center gap-2">
            {renderLangPills()}
            <span className="text-xs text-muted-foreground font-medium" data-testid="text-topbar-admin-label">
              {t(lang, "nav.admin")}
            </span>
          </div>
        </div>
      </header>
    );
  }

  return (
    <header className="sticky top-0 z-50 bg-background border-b">
      {/* Row A: Menu row */}
      <div className="max-w-4xl mx-auto px-4 py-2 flex items-center justify-between gap-2 border-b border-border/40">
        <div className="flex items-center gap-3">
          <Link href={`/?lang=${lang}`}>
            <span className="text-sm text-muted-foreground cursor-pointer hover:text-foreground" data-testid="link-home">
              {t(lang, "nav.home")}
            </span>
          </Link>
          <Link href={`/sell?lang=${lang}`}>
            <span className="text-sm text-muted-foreground cursor-pointer hover:text-foreground" data-testid="link-estimate">
              {t(lang, "nav.startEvaluation")}
            </span>
          </Link>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          {renderLangPills()}
          <Link href={`/sell?lang=${lang}`}>
            <Button size="sm" data-testid="button-topbar-estimate">
              {t(lang, "nav.startEvaluation")}
            </Button>
          </Link>
        </div>
      </div>

      {/* Row B: Brand row */}
      <div className="text-center py-3">
        <Link href={`/?lang=${lang}`}>
          <img src={logoImg} alt="AutoEvalSwiss" className="h-8 mx-auto cursor-pointer" data-testid="img-topbar-logo" />
        </Link>
      </div>

      {/* Row C: Operator line */}
      <div className="bg-muted/50 text-center py-1 border-t border-border">
        <span className="text-xs text-muted-foreground" data-testid="text-topbar-operator">
          {t(lang, "home.trustLine")}
        </span>
      </div>
    </header>
  );
}
