export type Lang = "fr" | "en" | "de";

export const defaultLang: Lang = "fr";

export const dict = {
  fr: {
    "app.name": "AutoEvalSwiss",
    "app.tagline": "Service d'estimation et de rachat de véhicules",
    "sell.title": "Vendez votre véhicule",
    "sell.subtitle": "Recevez une estimation gratuite en quelques minutes",
    "sell.confidentiality": "Vos données restent confidentielles et ne sont utilisées que pour l'évaluation de votre véhicule.",
    "sell.success.title": "Demande envoyée",
    "sell.success.body": "Nous avons bien reçu votre demande. Référence:",
    "sell.reset": "Nouvelle demande",
    "common.submit": "Envoyer",
    "common.loading": "Chargement...",
  },
  en: {
    "app.name": "AutoEvalSwiss",
    "app.tagline": "Vehicle valuation and purchase service",
    "sell.title": "Sell your vehicle",
    "sell.subtitle": "Receive a free estimate in a few minutes",
    "sell.confidentiality": "Your data remains confidential and is only used to evaluate your vehicle.",
    "sell.success.title": "Request submitted",
    "sell.success.body": "We have received your request. Reference:",
    "sell.reset": "New request",
    "common.submit": "Submit",
    "common.loading": "Loading...",
  },
  de: {
    "app.name": "AutoEvalSwiss",
    "app.tagline": "Fahrzeugbewertung und Ankaufsservice",
    "sell.title": "Verkaufen Sie Ihr Fahrzeug",
    "sell.subtitle": "Erhalten Sie in wenigen Minuten eine kostenlose Schätzung",
    "sell.confidentiality": "Ihre Daten bleiben vertraulich und werden nur zur Bewertung Ihres Fahrzeugs verwendet.",
    "sell.success.title": "Anfrage gesendet",
    "sell.success.body": "Wir haben Ihre Anfrage erhalten. Referenz:",
    "sell.reset": "Neue Anfrage",
    "common.submit": "Absenden",
    "common.loading": "Wird geladen...",
  },
} as const;

type DictKey = keyof typeof dict.fr;

export function t(lang: Lang, key: DictKey): string {
  return dict[lang]?.[key] ?? dict.fr[key] ?? key;
}
