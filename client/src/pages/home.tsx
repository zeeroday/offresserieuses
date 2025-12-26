import { Link, useSearch } from "wouter";
import { Button } from "@/components/ui/button";
import TopBar from "@/components/TopBar";
import { type Lang, defaultLang, LANGS, t } from "../../../shared/i18n";

export default function Home() {
  const search = useSearch();
  const params = new URLSearchParams(search);
  const langParam = params.get("lang");
  const lang: Lang = LANGS.includes(langParam as Lang) ? (langParam as Lang) : defaultLang;

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <TopBar variant="public" lang={lang} />

      <main className="flex-1 flex items-center justify-center px-4 py-12">
        <div className="text-center max-w-md mx-auto">
          <h1 
            className="text-2xl sm:text-3xl font-bold text-foreground mb-3"
            data-testid="text-title"
          >
            {t(lang, "home.title")}
          </h1>
          <p 
            className="text-base text-muted-foreground mb-6"
            data-testid="text-subtitle"
          >
            {t(lang, "home.subtitle")}
          </p>
          <Link href={`/sell?lang=${lang}`}>
            <Button size="lg" className="w-full sm:w-auto" data-testid="button-cta-start">
              {t(lang, "home.cta")}
            </Button>
          </Link>
        </div>
      </main>
    </div>
  );
}
