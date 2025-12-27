import { t } from "@shared/i18n";
import TopBar from "@/components/TopBar";

function getLang(): "fr" | "en" | "de" | "it" {
  const p = new URLSearchParams(window.location.search);
  const raw = (p.get("lang") || "fr").toLowerCase();
  return (raw === "en" || raw === "de" || raw === "it" || raw === "fr") ? (raw as any) : "fr";
}

export default function FAQ() {
  const lang = getLang();

  const questions = [
    { q: "faq.q1", a: "faq.a1" },
    { q: "faq.q2", a: "faq.a2" },
    { q: "faq.q3", a: "faq.a3" },
    { q: "faq.q4", a: "faq.a4" },
  ];

  return (
    <div className="min-h-screen bg-background text-foreground">
      <TopBar />
      <main className="max-w-2xl mx-auto px-4 py-8">
        <h1 className="text-2xl font-bold mb-6" data-testid="text-faq-title">
          {t(lang, "faq.title")}
        </h1>
        <div className="space-y-6">
          {questions.map((item, idx) => (
            <div key={idx} className="space-y-2">
              <h2 className="font-semibold" data-testid={`text-faq-q-${idx}`}>
                {t(lang, item.q as any)}
              </h2>
              <p className="text-muted-foreground" data-testid={`text-faq-a-${idx}`}>
                {t(lang, item.a as any)}
              </p>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}
