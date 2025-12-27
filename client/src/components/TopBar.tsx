import { useState, useEffect, useRef } from "react";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { type Lang, LANGS, t } from "../../../shared/i18n";

interface TopBarProps {
  variant: "public" | "admin";
  lang?: Lang;
  onLogout?: () => void;
  showLogout?: boolean;
}

const FLAG_MAP: Record<Lang, string> = {
  fr: "FR",
  en: "EN",
  de: "DE",
  it: "IT",
};

export default function TopBar({ variant, lang: initialLang = "fr", onLogout, showLogout }: TopBarProps) {
  const [lang, setLang] = useState<Lang>(initialLang);
  const [moreOpen, setMoreOpen] = useState(false);
  const moreRef = useRef<HTMLDivElement>(null);

  function handleLangClick(newLang: Lang) {
    if (newLang === lang) return;
    setLang(newLang);
    const url = new URL(window.location.href);
    url.searchParams.set("lang", newLang);
    window.history.replaceState({}, "", url.toString());
    setMoreOpen(false);
  }

  // Close popover on outside click
  useEffect(() => {
    if (!moreOpen) return;
    function handleClick(e: MouseEvent) {
      if (moreRef.current && !moreRef.current.contains(e.target as Node)) {
        setMoreOpen(false);
      }
    }
    document.addEventListener("click", handleClick);
    return () => document.removeEventListener("click", handleClick);
  }, [moreOpen]);

  function renderLangPills() {
    const primaryLangs: Lang[] = ["fr", "en"];
    const secondaryLangs: Lang[] = ["de", "it"];

    return (
      <div className="flex items-center gap-1" data-testid="lang-pills">
        {primaryLangs.map((l) => {
          const isActive = l === lang;
          return (
            <button
              key={l}
              type="button"
              onClick={() => handleLangClick(l)}
              className={`px-1.5 py-1 text-[10px] font-medium rounded transition-colors min-h-[36px] ${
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
        {/* More button with popover */}
        <div className="relative" ref={moreRef}>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setMoreOpen(!moreOpen);
            }}
            className={`px-1.5 py-1 text-[10px] font-medium rounded transition-colors min-h-[36px] ${
              secondaryLangs.includes(lang)
                ? "bg-primary text-primary-foreground"
                : "bg-muted text-muted-foreground hover:bg-muted/80"
            }`}
            data-testid="button-lang-more"
          >
            {t(lang, "nav.langMore")}
          </button>
          {moreOpen && (
            <div className="absolute right-0 top-full mt-1 bg-background border rounded shadow-md z-50 min-w-[60px]">
              {secondaryLangs.map((l) => {
                const isActive = l === lang;
                return (
                  <button
                    key={l}
                    type="button"
                    onClick={() => handleLangClick(l)}
                    className={`block w-full text-left px-3 py-2 text-xs hover:bg-muted transition-colors ${
                      isActive ? "bg-muted font-semibold" : ""
                    }`}
                    data-testid={`button-lang-${l}`}
                  >
                    {FLAG_MAP[l]}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    );
  }

  if (variant === "admin") {
    return (
      <header className="sticky top-0 z-50 bg-background border-b w-full overflow-x-hidden">
        <div className="max-w-4xl mx-auto px-4 py-2 flex items-center justify-between gap-2">
          <Link href={`/?lang=${lang}`}>
            <span className="text-sm text-muted-foreground cursor-pointer hover:underline whitespace-nowrap" data-testid="link-back-to-site">
              {t(lang, "nav.backToSite")}
            </span>
          </Link>
          <div className="flex items-center gap-3">
            <Link href={`/admin/list?lang=${lang}`}>
              <span className="text-sm font-semibold text-foreground cursor-pointer hover:underline whitespace-nowrap" data-testid="link-admin-list">
                {t(lang, "nav.pro")}
              </span>
            </Link>
            {showLogout && onLogout && (
              <button
                type="button"
                onClick={onLogout}
                className="text-sm font-semibold cursor-pointer underline-offset-4 hover:underline whitespace-nowrap"
                style={{ color: "#D52B1E" }}
                data-testid="button-admin-logout"
              >
                {t(lang, "admin.logout")}
              </button>
            )}
          </div>
        </div>
        <div className="max-w-4xl mx-auto px-4 py-1 flex items-center justify-center gap-1 flex-wrap border-t border-border/40">
          {renderLangPills()}
        </div>
      </header>
    );
  }

  const estimateLabel: Record<Lang, string> = {
    fr: "Estimer mon véhicule",
    en: "Estimate my car",
    de: "Fahrzeug bewerten",
    it: "Valuta il mio veicolo",
  };

  return (
    <header className="sticky top-0 z-50 bg-background border-b">
      {/* Row A: Menu row */}
      <div className="max-w-4xl mx-auto px-4 py-2 border-b border-border/40">
        {/* Row 1: Nav links */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-3 flex-wrap">
            <Link href={`/?lang=${lang}`}>
              <span className="text-sm text-muted-foreground cursor-pointer hover:text-foreground whitespace-nowrap" data-testid="link-home">
                {t(lang, "nav.home")}
              </span>
            </Link>
            <Link href={`/sell?lang=${lang}`}>
              <span className="text-sm text-muted-foreground cursor-pointer hover:text-foreground whitespace-nowrap" data-testid="link-estimate">
                {estimateLabel[lang]}
              </span>
            </Link>
            <Link href={`/about?lang=${lang}`}>
              <span className="text-sm text-muted-foreground cursor-pointer hover:text-foreground whitespace-nowrap" data-testid="link-about">
                {t(lang, "nav.about")}
              </span>
            </Link>
            <Link href={`/faq?lang=${lang}`}>
              <span className="text-sm text-muted-foreground cursor-pointer hover:text-foreground whitespace-nowrap" data-testid="link-faq">
                {t(lang, "nav.faq")}
              </span>
            </Link>
            <Link href={`/contact?lang=${lang}`}>
              <span className="text-sm text-muted-foreground cursor-pointer hover:text-foreground whitespace-nowrap" data-testid="link-contact">
                {t(lang, "nav.contact")}
              </span>
            </Link>
            <Link href={`/admin?lang=${lang}`}>
              <span className="text-sm text-muted-foreground cursor-pointer hover:text-foreground whitespace-nowrap" data-testid="link-pro">
                {t(lang, "nav.pro")}
              </span>
            </Link>
          </div>
          {/* Right: Pills */}
          {renderLangPills()}
        </div>
      </div>

      {/* Row B: Brand row */}
      <div className="text-center py-3">
        <Link href={`/?lang=${lang}`}>
          <span className="text-xl font-bold text-foreground cursor-pointer" data-testid="text-topbar-logo">
            AutoEvalSwiss
          </span>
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
