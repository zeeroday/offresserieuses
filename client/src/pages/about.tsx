import { useSearch } from "wouter";
import TopBar from "@/components/TopBar";
import { type Lang, defaultLang, LANGS, t } from "../../../shared/i18n";
import { Check } from "lucide-react";

export default function About() {
  const search = useSearch();
  const params = new URLSearchParams(search);
  const langParam = params.get("lang");
  const lang: Lang = LANGS.includes(langParam as Lang) ? (langParam as Lang) : defaultLang;

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <TopBar variant="public" lang={lang} />

      <main className="flex-1 px-4 py-8">
        <div className="max-w-md mx-auto space-y-6">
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
