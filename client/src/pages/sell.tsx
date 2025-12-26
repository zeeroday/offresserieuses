import { useSearch, useLocation } from "wouter";
import { t, type Lang, defaultLang } from "../../../shared/i18n";

function getLangFromSearch(search: string): Lang {
  const params = new URLSearchParams(search);
  const lang = params.get("lang");
  if (lang === "fr" || lang === "en" || lang === "de") {
    return lang;
  }
  return defaultLang;
}

export default function Sell() {
  const search = useSearch();
  const [, setLocation] = useLocation();
  const lang = getLangFromSearch(search);

  function switchLang(newLang: Lang) {
    setLocation(`/sell?lang=${newLang}`);
  }

  return (
    <div className="min-h-screen bg-white px-4 py-8">
      <div className="max-w-md mx-auto">
        <div className="flex justify-end gap-2 mb-6" data-testid="lang-switcher">
          <button
            onClick={() => switchLang("fr")}
            className={`text-sm px-2 py-1 rounded ${lang === "fr" ? "bg-gray-200 font-medium" : "text-gray-500"}`}
            data-testid="button-lang-fr"
          >
            FR
          </button>
          <button
            onClick={() => switchLang("en")}
            className={`text-sm px-2 py-1 rounded ${lang === "en" ? "bg-gray-200 font-medium" : "text-gray-500"}`}
            data-testid="button-lang-en"
          >
            EN
          </button>
          <button
            onClick={() => switchLang("de")}
            className={`text-sm px-2 py-1 rounded ${lang === "de" ? "bg-gray-200 font-medium" : "text-gray-500"}`}
            data-testid="button-lang-de"
          >
            DE
          </button>
        </div>

        <h1 className="text-2xl font-bold text-gray-900 mb-2" data-testid="text-sell-title">
          {t(lang, "sell.title")}
        </h1>
        <p className="text-gray-600 mb-6" data-testid="text-sell-subtitle">
          {t(lang, "sell.subtitle")}
        </p>

        <div className="bg-gray-50 border border-gray-200 rounded p-4 mb-8">
          <p className="text-sm text-gray-500" data-testid="text-confidentiality">
            {t(lang, "sell.confidentiality")}
          </p>
        </div>

        <p className="text-gray-400 text-center" data-testid="text-form-placeholder">
          [Form will be added here]
        </p>
      </div>
    </div>
  );
}
