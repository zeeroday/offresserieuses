import { t } from "@shared/i18n";
import TopBar from "@/components/TopBar";

function getLang(): "fr" | "en" | "de" | "it" {
  const p = new URLSearchParams(window.location.search);
  const raw = (p.get("lang") || "fr").toLowerCase();
  return (raw === "en" || raw === "de" || raw === "it" || raw === "fr") ? (raw as any) : "fr";
}

export default function Contact() {
  const lang = getLang();

  const email = "ted@automobile.ch";
  const phone = "+41 76 753 92 00";
  const telegramInvite = "https://t.me/+ZMjLALoIByczMjM0";

  return (
    <div className="min-h-screen bg-background text-foreground">
      <TopBar />
      <main className="max-w-2xl mx-auto px-4 py-8">
        <h1 className="text-2xl font-bold mb-2" data-testid="text-contact-title">
          {t(lang, "contact.title")}
        </h1>
        <p className="text-muted-foreground mb-6" data-testid="text-contact-subtitle">
          {t(lang, "contact.subtitle")}
        </p>
        <div className="space-y-4">
          <div>
            <span className="font-medium">{t(lang, "contact.emailLabel")}: </span>
            <a
              href={`mailto:${email}`}
              className="text-primary underline"
              data-testid="link-email"
            >
              {email}
            </a>
          </div>
          <div>
            <span className="font-medium">{t(lang, "contact.phoneLabel")}: </span>
            <a
              href={`tel:${phone.replace(/\s/g, "")}`}
              className="text-primary underline"
              data-testid="link-phone"
            >
              {phone}
            </a>
          </div>
          <div>
            <span className="font-medium">{t(lang, "contact.whatsappLabel")}: </span>
            <a
              href="https://wa.me/41767539200"
              target="_blank"
              rel="noopener noreferrer"
              className="text-primary underline"
              data-testid="link-whatsapp"
            >
              {lang === "de" ? "Öffnen" : lang === "it" ? "Apri" : lang === "en" ? "Open" : "Ouvrir"}
            </a>
          </div>
          <div>
            <span className="font-medium">{t(lang, "contact.telegramLabel")}: </span>
            <a
              href={telegramInvite}
              target="_blank"
              rel="noopener noreferrer"
              className="text-primary underline"
              data-testid="link-telegram"
            >
              Telegram
            </a>
          </div>
          <div className="pt-4">
            <img
              src="/telegram-qr.png"
              alt="Telegram QR"
              loading="lazy"
              className="w-40 h-40 object-contain"
              data-testid="img-telegram-qr"
            />
            <p className="text-xs text-muted-foreground mt-1">Scanner pour rejoindre Telegram</p>
          </div>
        </div>
      </main>
    </div>
  );
}
