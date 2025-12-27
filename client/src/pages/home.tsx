import { Link, useSearch } from "wouter";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import TopBar from "@/components/TopBar";
import { type Lang, defaultLang, LANGS, t } from "../../../shared/i18n";
import logoImg from "@/assets/logo_ted_2.png";
import { Check } from "lucide-react";

export default function Home() {
  const search = useSearch();
  const params = new URLSearchParams(search);
  const langParam = params.get("lang");
  const lang: Lang = LANGS.includes(langParam as Lang) ? (langParam as Lang) : defaultLang;

  const trustBadges: Record<Lang, string[]> = {
    fr: ["Suisse", "Sécurisé", "Sans engagement"],
    en: ["Swiss operated", "Secure", "No obligation"],
    de: ["Schweizer Betrieb", "Sicher", "Unverbindlich"],
    it: ["Svizzero", "Sicuro", "Senza impegno"],
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <TopBar variant="public" lang={lang} />

      <main className="flex-1 flex items-start justify-center px-4 py-6">
        <div className="text-center max-w-md mx-auto space-y-4">
          {/* Logo */}
          <img
            src={logoImg}
            alt="AutoEvalSwiss"
            className="h-12 md:h-14 mx-auto"
            width={220}
            height={56}
            decoding="async"
            loading="eager"
            data-testid="img-home-logo"
          />

          {/* Slogan */}
          <p
            className="text-xs text-muted-foreground"
            data-testid="text-slogan"
          >
            {t(lang, "home.slogan")}
          </p>

          {/* Hero headline */}
          <h1
            className="text-2xl md:text-3xl font-bold text-foreground leading-tight"
            data-testid="text-headline"
          >
            {t(lang, "home.hero.headline")}
          </h1>

          {/* Subheadline + bullets */}
          <div className="text-left space-y-1.5">
            <p
              className="text-sm text-muted-foreground"
              data-testid="text-subheadline"
            >
              {t(lang, "home.hero.subheadline")}
            </p>
            <ul className="space-y-0.5">
              <li className="flex items-center gap-2 text-sm text-foreground" data-testid="text-bullet-0">
                <Check className="w-4 h-4 text-primary flex-shrink-0" />
                {t(lang, "home.hero.bullet0")}
              </li>
              <li className="flex items-center gap-2 text-sm text-foreground" data-testid="text-bullet-1">
                <Check className="w-4 h-4 text-primary flex-shrink-0" />
                {t(lang, "home.hero.bullet1")}
              </li>
              <li className="flex items-center gap-2 text-sm text-foreground" data-testid="text-bullet-2">
                <Check className="w-4 h-4 text-primary flex-shrink-0" />
                {t(lang, "home.hero.bullet2")}
              </li>
            </ul>
          </div>

          {/* CTA button */}
          <Link href={`/sell?lang=${lang}`}>
            <Button size="lg" className="w-full" data-testid="button-cta-primary">
              {t(lang, "home.cta.primary")}
            </Button>
          </Link>

          {/* Trust badges */}
          <div className="flex items-center justify-center gap-2 flex-wrap pt-2" data-testid="trust-badges">
            <Badge variant="secondary" className="text-xs gap-1">
              <span>🇨🇭</span>
              {trustBadges[lang][0]}
            </Badge>
            <Badge variant="secondary" className="text-xs gap-1">
              <span>🔒</span>
              {trustBadges[lang][1]}
            </Badge>
            <Badge variant="secondary" className="text-xs gap-1">
              <span>📝</span>
              {trustBadges[lang][2]}
            </Badge>
          </div>
        </div>
      </main>
    </div>
  );
}
