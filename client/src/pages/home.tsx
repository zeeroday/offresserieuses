import { Link, useSearch } from "wouter";
import { Button } from "@/components/ui/button";
import TopBar from "@/components/TopBar";
import { type Lang, defaultLang, LANGS, t } from "../../../shared/i18n";
import logoImg from "@/assets/logo_ted_2.png";
import { Check } from "lucide-react";

export default function Home() {
  const search = useSearch();
  const params = new URLSearchParams(search);
  const langParam = params.get("lang");
  const lang: Lang = LANGS.includes(langParam as Lang) ? (langParam as Lang) : defaultLang;

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <TopBar variant="public" lang={lang} />

      <main className="flex-1 flex items-center justify-center px-4 py-8">
        <div className="text-center max-w-md mx-auto space-y-6">
          {/* Logo */}
          <img
            src={logoImg}
            alt="AutoEvalSwiss"
            className="h-14 mx-auto"
            data-testid="img-home-logo"
          />

          {/* Slogan */}
          <p
            className="text-sm text-muted-foreground"
            data-testid="text-slogan"
          >
            {t(lang, "home.slogan")}
          </p>

          {/* Hero headline */}
          <h1
            className="text-2xl sm:text-3xl font-bold text-foreground"
            data-testid="text-headline"
          >
            {t(lang, "home.hero.headline")}
          </h1>

          {/* Subheadline + bullets */}
          <div className="text-left space-y-2">
            <p
              className="text-base text-muted-foreground"
              data-testid="text-subheadline"
            >
              {t(lang, "home.hero.subheadline")}
            </p>
            <ul className="space-y-1">
              <li className="flex items-center gap-2 text-foreground" data-testid="text-bullet-0">
                <Check className="w-4 h-4 text-primary flex-shrink-0" />
                {t(lang, "home.hero.bullet0")}
              </li>
              <li className="flex items-center gap-2 text-foreground" data-testid="text-bullet-1">
                <Check className="w-4 h-4 text-primary flex-shrink-0" />
                {t(lang, "home.hero.bullet1")}
              </li>
              <li className="flex items-center gap-2 text-foreground" data-testid="text-bullet-2">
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

          {/* Trust line */}
          <p
            className="text-xs text-muted-foreground"
            data-testid="text-trustline"
          >
            {t(lang, "home.trustLine")}
          </p>
        </div>
      </main>
    </div>
  );
}
