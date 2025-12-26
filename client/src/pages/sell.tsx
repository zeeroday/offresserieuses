import { useState } from "react";
import { useSearch } from "wouter";
import { t, type Lang, defaultLang } from "../../../shared/i18n";
import TopBar from "@/components/TopBar";
import { X } from "lucide-react";

function getLangFromSearch(search: string): Lang {
  const params = new URLSearchParams(search);
  const lang = params.get("lang");
  if (lang === "fr" || lang === "en" || lang === "de") {
    return lang;
  }
  return defaultLang;
}

const initialForm = {
  seller_name: "",
  phone: "",
  email: "",
  canton: "",
  brand: "",
  model: "",
  year: "",
  mileage: "",
  fuel: "",
  gearbox: "",
  expected_price_chf: "",
  notes: "",
  last_inspection_date: "",
  accept_terms: false,
  consent_contact: false,
};

export default function Sell() {
  const search = useSearch();
  const lang = getLangFromSearch(search);

  const [form, setForm] = useState(initialForm);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [successId, setSuccessId] = useState<string | null>(null);

  const [carteGriseFiles, setCarteGriseFiles] = useState<File[]>([]);
  const [carteGriseWarning, setCarteGriseWarning] = useState(false);
  const [vehiclePhotoFiles, setVehiclePhotoFiles] = useState<File[]>([]);

  function handleChange(e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) {
    const { name, value, type } = e.target;
    const checked = (e.target as HTMLInputElement).checked;
    setForm((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));
    if (errors[name]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[name];
        return next;
      });
    }
  }

  function handleCarteGriseChange(e: React.ChangeEvent<HTMLInputElement>) {
    const files = e.target.files;
    if (files) {
      const fileArray = Array.from(files);
      if (fileArray.length > 2) {
        setCarteGriseFiles(fileArray.slice(0, 2));
        setCarteGriseWarning(true);
      } else {
        setCarteGriseFiles(fileArray);
        setCarteGriseWarning(false);
      }
    }
  }

  function removeCarteGriseFile(index: number) {
    setCarteGriseFiles((prev) => prev.filter((_, i) => i !== index));
    setCarteGriseWarning(false);
  }

  function handleVehiclePhotosChange(e: React.ChangeEvent<HTMLInputElement>) {
    const files = e.target.files;
    if (files) {
      setVehiclePhotoFiles((prev) => [...prev, ...Array.from(files)]);
    }
  }

  function removeVehiclePhotoFile(index: number) {
    setVehiclePhotoFiles((prev) => prev.filter((_, i) => i !== index));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setErrors({});

    const payload = {
      seller_name: form.seller_name,
      phone: form.phone,
      email: form.email,
      canton: form.canton,
      brand: form.brand,
      model: form.model,
      year: form.year ? Number(form.year) : undefined,
      mileage: form.mileage ? Number(form.mileage) : undefined,
      fuel: form.fuel,
      gearbox: form.gearbox,
      expected_price_chf: form.expected_price_chf ? Number(form.expected_price_chf) : undefined,
      notes: form.notes,
      last_inspection_date: form.last_inspection_date || null,
      accept_terms: form.accept_terms,
      consent_contact: form.consent_contact,
    };

    try {
      const res = await fetch("/api/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok && data.errors) {
        setErrors(data.errors);
      } else if (data.id) {
        setSuccessId(data.id);
      }
    } catch {
      setErrors({ _general: "Network error" });
    } finally {
      setLoading(false);
    }
  }

  function handleReset() {
    setForm(initialForm);
    setErrors({});
    setSuccessId(null);
    setCarteGriseFiles([]);
    setCarteGriseWarning(false);
    setVehiclePhotoFiles([]);
  }

  if (successId) {
    return (
      <div className="min-h-screen bg-background flex flex-col">
        <TopBar variant="public" lang={lang} />
        <div className="flex-1 px-4 py-8">
          <div className="max-w-md mx-auto text-center">
            <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded p-6 mb-6">
              <h2 className="text-xl font-bold text-green-800 dark:text-green-300 mb-2" data-testid="text-success-title">
                {t(lang, "sell.success.title")}
              </h2>
              <p className="text-green-700 dark:text-green-400" data-testid="text-success-body">
                {t(lang, "sell.success.body")}
              </p>
              <p className="font-mono text-sm text-green-600 dark:text-green-500 mt-2" data-testid="text-success-id">
                {successId}
              </p>
            </div>
            <button
              onClick={handleReset}
              className="bg-foreground text-background px-6 py-2 rounded"
              data-testid="button-reset"
            >
              {t(lang, "sell.reset")}
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <TopBar variant="public" lang={lang} />
      <div className="flex-1 px-4 py-8">
        <div className="max-w-md mx-auto">
          <h1 className="text-2xl font-bold text-foreground mb-2" data-testid="text-sell-title">
            {t(lang, "sell.title")}
          </h1>
          <p className="text-muted-foreground mb-6" data-testid="text-sell-subtitle">
            {t(lang, "sell.subtitle")}
          </p>

          <div className="bg-muted border border-border rounded p-4 mb-6">
            <p className="text-sm text-muted-foreground" data-testid="text-confidentiality">
              {t(lang, "sell.confidentiality")}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="border border-border rounded p-4 space-y-4 mb-2">
              <p className="text-sm text-muted-foreground" data-testid="text-upload-hint">
                Recommandé: ajoutez votre carte grise pour accélérer l'estimation. (Remplissage automatique bientôt)
              </p>

              <div>
                <label className="block text-sm font-medium text-foreground mb-1">
                  Carte grise (1–2 fichiers: recto/verso)
                </label>
                <input
                  type="file"
                  multiple
                  accept="image/*,.pdf"
                  onChange={handleCarteGriseChange}
                  className="w-full text-sm text-foreground file:mr-2 file:py-1 file:px-3 file:rounded file:border-0 file:text-sm file:bg-muted file:text-foreground"
                  data-testid="input-carte-grise"
                />
                <p className="text-xs text-muted-foreground mt-1">
                  Ajoutez 1 ou 2 fichiers. (Recto + verso si disponible)
                </p>
                {carteGriseWarning && (
                  <p className="text-xs text-amber-600 dark:text-amber-400 mt-1" data-testid="text-carte-grise-warning">
                    Maximum 2 fichiers. Seuls les 2 premiers ont été conservés.
                  </p>
                )}
                {carteGriseFiles.length > 0 && (
                  <div className="flex flex-wrap gap-2 mt-2" data-testid="chips-carte-grise">
                    {carteGriseFiles.map((file, idx) => (
                      <span
                        key={idx}
                        className="inline-flex items-center gap-1 bg-primary/10 text-primary text-xs px-2 py-1 rounded"
                      >
                        {file.name}
                        <button
                          type="button"
                          onClick={() => removeCarteGriseFile(idx)}
                          className="hover:text-destructive"
                          data-testid={`button-remove-carte-grise-${idx}`}
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-foreground mb-1">
                  Photos du véhicule (recommandé)
                </label>
                <input
                  type="file"
                  multiple
                  accept="image/*"
                  onChange={handleVehiclePhotosChange}
                  className="w-full text-sm text-foreground file:mr-2 file:py-1 file:px-3 file:rounded file:border-0 file:text-sm file:bg-muted file:text-foreground"
                  data-testid="input-vehicle-photos"
                />
                <ul className="text-xs text-muted-foreground mt-1 list-disc list-inside space-y-0.5">
                  <li>Avant / arrière / côtés</li>
                  <li>Intérieur</li>
                  <li>Tableau de bord avec kilométrage</li>
                  <li>Dégâts éventuels</li>
                </ul>
                {vehiclePhotoFiles.length > 0 && (
                  <div className="flex flex-wrap gap-2 mt-2" data-testid="chips-vehicle-photos">
                    {vehiclePhotoFiles.map((file, idx) => (
                      <span
                        key={idx}
                        className="inline-flex items-center gap-1 bg-primary/10 text-primary text-xs px-2 py-1 rounded"
                      >
                        {file.name}
                        <button
                          type="button"
                          onClick={() => removeVehiclePhotoFile(idx)}
                          className="hover:text-destructive"
                          data-testid={`button-remove-vehicle-photo-${idx}`}
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <Field label="Nom *" name="seller_name" value={form.seller_name} onChange={handleChange} error={errors.seller_name} />
            <Field label="Téléphone" name="phone" value={form.phone} onChange={handleChange} error={errors.phone} />
            <Field label="Email" name="email" type="email" value={form.email} onChange={handleChange} error={errors.email} />
            <Field label="Canton *" name="canton" value={form.canton} onChange={handleChange} error={errors.canton} />
            <Field label="Marque *" name="brand" value={form.brand} onChange={handleChange} error={errors.brand} />
            <Field label="Modèle *" name="model" value={form.model} onChange={handleChange} error={errors.model} />
            <Field label="Année *" name="year" type="number" value={form.year} onChange={handleChange} error={errors.year} />
            <Field label="Kilométrage *" name="mileage" type="number" value={form.mileage} onChange={handleChange} error={errors.mileage} />

            <div>
              <label className="block text-sm font-medium text-foreground mb-1">Carburant *</label>
              <select
                name="fuel"
                value={form.fuel}
                onChange={handleChange}
                className="w-full border border-border rounded px-3 py-2 bg-background text-foreground"
                data-testid="select-fuel"
              >
                <option value="">--</option>
                <option value="essence">Essence</option>
                <option value="diesel">Diesel</option>
                <option value="hybride">Hybride</option>
                <option value="électrique">Électrique</option>
                <option value="autre">Autre</option>
              </select>
              {errors.fuel && <p className="text-destructive text-sm mt-1">{errors.fuel}</p>}
            </div>

            <div>
              <label className="block text-sm font-medium text-foreground mb-1">Boîte de vitesses *</label>
              <select
                name="gearbox"
                value={form.gearbox}
                onChange={handleChange}
                className="w-full border border-border rounded px-3 py-2 bg-background text-foreground"
                data-testid="select-gearbox"
              >
                <option value="">--</option>
                <option value="manuelle">Manuelle</option>
                <option value="automatique">Automatique</option>
              </select>
              {errors.gearbox && <p className="text-destructive text-sm mt-1">{errors.gearbox}</p>}
            </div>

            <Field label="Date de dernière expertise (optionnel)" name="last_inspection_date" type="date" value={form.last_inspection_date} onChange={handleChange} error={errors.last_inspection_date} />

            <Field label="Prix souhaité (CHF)" name="expected_price_chf" type="number" value={form.expected_price_chf} onChange={handleChange} error={errors.expected_price_chf} />

            <div>
              <label className="block text-sm font-medium text-foreground mb-1">Remarques</label>
              <textarea
                name="notes"
                value={form.notes}
                onChange={handleChange}
                rows={3}
                className="w-full border border-border rounded px-3 py-2 bg-background text-foreground"
                data-testid="textarea-notes"
              />
            </div>

            <div className="space-y-2">
              <label className="flex items-start gap-2">
                <input
                  type="checkbox"
                  name="accept_terms"
                  checked={form.accept_terms}
                  onChange={handleChange}
                  className="mt-1"
                  data-testid="checkbox-accept-terms"
                />
                <span className="text-sm text-foreground">J'accepte les conditions générales *</span>
              </label>
              {errors.accept_terms && <p className="text-destructive text-sm">{errors.accept_terms}</p>}

              <label className="flex items-start gap-2">
                <input
                  type="checkbox"
                  name="consent_contact"
                  checked={form.consent_contact}
                  onChange={handleChange}
                  className="mt-1"
                  data-testid="checkbox-consent-contact"
                />
                <span className="text-sm text-foreground">Je consens à être contacté *</span>
              </label>
              {errors.consent_contact && <p className="text-destructive text-sm">{errors.consent_contact}</p>}
            </div>

            {errors._general && <p className="text-destructive text-sm">{errors._general}</p>}

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-primary text-primary-foreground py-3 rounded font-medium disabled:opacity-50"
              data-testid="button-submit"
            >
              {loading ? t(lang, "common.loading") : t(lang, "common.submit")}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

function Field({
  label,
  name,
  type = "text",
  value,
  onChange,
  error,
}: {
  label: string;
  name: string;
  type?: string;
  value: string;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  error?: string;
}) {
  return (
    <div>
      <label className="block text-sm font-medium text-foreground mb-1">{label}</label>
      <input
        type={type}
        name={name}
        value={value}
        onChange={onChange}
        className="w-full border border-border rounded px-3 py-2 bg-background text-foreground"
        data-testid={`input-${name}`}
      />
      {error && <p className="text-destructive text-sm mt-1">{error}</p>}
    </div>
  );
}
