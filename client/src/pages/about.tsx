import { useSearch } from "wouter";
import TopBar from "@/components/TopBar";
import { Badge } from "@/components/ui/badge";
import { type Lang, defaultLang, LANGS, t } from "../../../shared/i18n";
import { Check } from "lucide-react";
import logoImg from "@/assets/logo_ted_2.png";

export default function About() {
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

      <main className="flex-1 px-4 py-6">
        <div className="max-w-md mx-auto space-y-6">
          {/* Brand header */}
          <div className="text-center space-y-3">
            <img
              src={logoImg}
              alt="TED Automobile"
              className="h-12 md:h-14 mx-auto"
              width={220}
              height={56}
              decoding="async"
              loading="eager"
              data-testid="img-about-logo"
            />
            <p className="text-xs text-muted-foreground" data-testid="text-about-slogan">
              {t(lang, "home.slogan")}
            </p>
            <div className="flex items-center justify-center gap-2 flex-wrap" data-testid="about-trust-badges">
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

          {/* Title */}
          <h1 className="text-2xl font-bold text-foreground" data-testid="text-about-title">
            {t(lang, "about.title")}
          </h1>

          {/* Lead */}
          <p className="text-base text-muted-foreground" data-testid="text-about-lead">
            {t(lang, "about.lead")}
          </p>

          {/* Body paragraph */}
          <p className="text-sm text-foreground" data-testid="text-about-body">
            {t(lang, "about.body.0")}
          </p>

          {/* Mission section */}
          <div className="space-y-2">
            <h2 className="text-lg font-semibold text-foreground" data-testid="text-about-mission-heading">
              {t(lang, "about.section.mission")}
            </h2>
            <p className="text-sm text-muted-foreground" data-testid="text-about-mission-text">
              {t(lang, "about.mission.text")}
            </p>
          </div>

          {/* Why section */}
          <div className="space-y-2">
            <h2 className="text-lg font-semibold text-foreground" data-testid="text-about-why-heading">
              {t(lang, "about.section.why")}
            </h2>
            <ul className="space-y-1">
              <li className="flex items-start gap-2 text-sm text-foreground" data-testid="text-about-bullet-0">
                <Check className="w-4 h-4 text-primary flex-shrink-0 mt-0.5" />
                {t(lang, "about.bullets.0")}
              </li>
              <li className="flex items-start gap-2 text-sm text-foreground" data-testid="text-about-bullet-1">
                <Check className="w-4 h-4 text-primary flex-shrink-0 mt-0.5" />
                {t(lang, "about.bullets.1")}
              </li>
              <li className="flex items-start gap-2 text-sm text-foreground" data-testid="text-about-bullet-2">
                <Check className="w-4 h-4 text-primary flex-shrink-0 mt-0.5" />
                {t(lang, "about.bullets.2")}
              </li>
              <li className="flex items-start gap-2 text-sm text-foreground" data-testid="text-about-bullet-3">
                <Check className="w-4 h-4 text-primary flex-shrink-0 mt-0.5" />
                {t(lang, "about.bullets.3")}
              </li>
            </ul>
          </div>

          {/* Promise section */}
          <div className="space-y-2">
            <h2 className="text-lg font-semibold text-foreground" data-testid="text-about-promise-heading">
              {t(lang, "about.section.promise")}
            </h2>
            <p className="text-sm text-muted-foreground" data-testid="text-about-promise-text">
              {t(lang, "about.promise.text")}
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
