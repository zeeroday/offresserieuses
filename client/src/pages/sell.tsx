import { useState, useRef } from "react";
import { useSearch } from "wouter";
import { t, type Lang, defaultLang, LANGS } from "../../../shared/i18n";
import TopBar from "@/components/TopBar";
import { X, Camera, Image } from "lucide-react";

function getLangFromSearch(search: string): Lang {
  const params = new URLSearchParams(search);
  const lang = params.get("lang");
  if (LANGS.includes(lang as Lang)) {
    return lang as Lang;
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

type UploadStatus = "pending" | "uploading" | "done" | "error" | "skipped";

interface UploadState {
  status: UploadStatus;
  errorText?: string;
}

async function uploadKind(
  submissionId: string,
  kind: string,
  files: File[]
): Promise<{ ok: boolean; status?: number; text?: string }> {
  const formData = new FormData();
  formData.set("kind", kind);
  for (const file of files) {
    formData.append("files", file);
  }
  try {
    const res = await fetch(`/api/submissions/${submissionId}/upload`, {
      method: "POST",
      body: formData,
    });
    if (res.ok) {
      return { ok: true };
    }
    const text = await res.text();
    return { ok: false, status: res.status, text };
  } catch (err) {
    return { ok: false, status: 0, text: String(err) };
  }
}

export default function Sell() {
  const search = useSearch();
  const lang = getLangFromSearch(search);

  const [form, setForm] = useState(initialForm);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [successId, setSuccessId] = useState<string | null>(null);

  const [carteGrisePhotos, setCarteGrisePhotos] = useState<File[]>([]);
  const [carteGrisePhotoWarning, setCarteGrisePhotoWarning] = useState(false);
  const [carteGrisePdf, setCarteGrisePdf] = useState<File | null>(null);
  const [vehiclePhotoFiles, setVehiclePhotoFiles] = useState<File[]>([]);
  const [vehiclePhotoWarning, setVehiclePhotoWarning] = useState(false);

  const [uploadRegPhoto, setUploadRegPhoto] = useState<UploadState>({ status: "pending" });
  const [uploadRegPdf, setUploadRegPdf] = useState<UploadState>({ status: "pending" });
  const [uploadVehicle, setUploadVehicle] = useState<UploadState>({ status: "pending" });

  const carteGriseCameraRef = useRef<HTMLInputElement>(null);
  const carteGriseGalleryRef = useRef<HTMLInputElement>(null);
  const vehicleCameraRef = useRef<HTMLInputElement>(null);
  const vehicleGalleryRef = useRef<HTMLInputElement>(null);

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

  function handleCarteGrisePhotosChange(e: React.ChangeEvent<HTMLInputElement>) {
    const files = e.target.files;
    if (files && files.length > 0) {
      const newFiles = Array.from(files);
      setCarteGrisePhotos((prev) => {
        const combined = [...prev, ...newFiles];
        if (combined.length > 2) {
          setCarteGrisePhotoWarning(true);
          return combined.slice(0, 2);
        }
        setCarteGrisePhotoWarning(false);
        return combined;
      });
    }
    e.target.value = "";
  }

  function removeCarteGrisePhoto(index: number) {
    setCarteGrisePhotos((prev) => prev.filter((_, i) => i !== index));
    setCarteGrisePhotoWarning(false);
  }

  function handleCarteGrisePdfChange(e: React.ChangeEvent<HTMLInputElement>) {
    const files = e.target.files;
    if (files && files.length > 0) {
      setCarteGrisePdf(files[0]);
    }
  }

  function removeCarteGrisePdf() {
    setCarteGrisePdf(null);
  }

  function handleVehiclePhotosChange(e: React.ChangeEvent<HTMLInputElement>) {
    const files = e.target.files;
    if (files && files.length > 0) {
      const newFiles = Array.from(files);
      setVehiclePhotoFiles((prev) => {
        const combined = [...prev, ...newFiles];
        if (combined.length > 12) {
          setVehiclePhotoWarning(true);
          return combined.slice(0, 12);
        }
        setVehiclePhotoWarning(false);
        return combined;
      });
    }
    e.target.value = "";
  }

  function removeVehiclePhotoFile(index: number) {
    setVehiclePhotoFiles((prev) => prev.filter((_, i) => i !== index));
    setVehiclePhotoWarning(false);
  }

  async function runUploads(submissionId: string, retryOnly: boolean = false) {
    if (carteGrisePhotos.length > 0 && (!retryOnly || uploadRegPhoto.status === "error")) {
      setUploadRegPhoto({ status: "uploading" });
      const result = await uploadKind(submissionId, "registration_photo", carteGrisePhotos);
      if (result.ok) {
        setUploadRegPhoto({ status: "done" });
      } else {
        setUploadRegPhoto({ status: "error", errorText: `${result.status}: ${result.text}` });
      }
    } else if (carteGrisePhotos.length === 0 && !retryOnly) {
      setUploadRegPhoto({ status: "skipped" });
    }

    if (carteGrisePdf && (!retryOnly || uploadRegPdf.status === "error")) {
      setUploadRegPdf({ status: "uploading" });
      const result = await uploadKind(submissionId, "registration_pdf", [carteGrisePdf]);
      if (result.ok) {
        setUploadRegPdf({ status: "done" });
      } else {
        setUploadRegPdf({ status: "error", errorText: `${result.status}: ${result.text}` });
      }
    } else if (!carteGrisePdf && !retryOnly) {
      setUploadRegPdf({ status: "skipped" });
    }

    if (vehiclePhotoFiles.length > 0 && (!retryOnly || uploadVehicle.status === "error")) {
      setUploadVehicle({ status: "uploading" });
      const result = await uploadKind(submissionId, "vehicle_photo", vehiclePhotoFiles);
      if (result.ok) {
        setUploadVehicle({ status: "done" });
      } else {
        setUploadVehicle({ status: "error", errorText: `${result.status}: ${result.text}` });
      }
    } else if (vehiclePhotoFiles.length === 0 && !retryOnly) {
      setUploadVehicle({ status: "skipped" });
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setErrors({});
    setUploadRegPhoto({ status: "pending" });
    setUploadRegPdf({ status: "pending" });
    setUploadVehicle({ status: "pending" });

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
        runUploads(data.id);
      }
    } catch {
      setErrors({ _general: "Network error" });
    } finally {
      setLoading(false);
    }
  }

  function handleRetry() {
    if (successId) {
      runUploads(successId, true);
    }
  }

  function handleReset() {
    setForm(initialForm);
    setErrors({});
    setSuccessId(null);
    setCarteGrisePhotos([]);
    setCarteGrisePhotoWarning(false);
    setCarteGrisePdf(null);
    setVehiclePhotoFiles([]);
    setVehiclePhotoWarning(false);
    setUploadRegPhoto({ status: "pending" });
    setUploadRegPdf({ status: "pending" });
    setUploadVehicle({ status: "pending" });
  }

  const hasAnyError = uploadRegPhoto.status === "error" || uploadRegPdf.status === "error" || uploadVehicle.status === "error";

  function renderUploadStatus(label: string, state: UploadState, testId: string) {
    return (
      <div className="text-sm" data-testid={testId}>
        <span className="font-medium">{label}:</span>{" "}
        {state.status === "pending" && <span className="text-muted-foreground">{t(lang, "upload.pending")}</span>}
        {state.status === "uploading" && <span className="text-blue-600 dark:text-blue-400">{t(lang, "upload.uploading")}</span>}
        {state.status === "done" && <span className="text-green-600 dark:text-green-400">{t(lang, "upload.done")}</span>}
        {state.status === "skipped" && <span className="text-muted-foreground">{t(lang, "upload.none")}</span>}
        {state.status === "error" && (
          <span className="text-destructive">
            {t(lang, "upload.error")}
            {state.errorText && (
              <pre className="text-xs mt-1 p-2 bg-destructive/10 rounded overflow-x-auto whitespace-pre-wrap">
                {state.errorText}
              </pre>
            )}
          </span>
        )}
      </div>
    );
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

            <div className="bg-muted border border-border rounded p-4 mb-6 text-left" data-testid="panel-uploads">
              <h3 className="font-medium text-foreground mb-3">{t(lang, "upload.panelTitle")}</h3>
              <div className="space-y-2">
                {renderUploadStatus(t(lang, "upload.regPhoto"), uploadRegPhoto, "upload-status-reg-photo")}
                {renderUploadStatus(t(lang, "upload.regPdf"), uploadRegPdf, "upload-status-reg-pdf")}
                {renderUploadStatus(t(lang, "upload.vehiclePhotos"), uploadVehicle, "upload-status-vehicle")}
              </div>
              {hasAnyError && (
                <button
                  onClick={handleRetry}
                  className="mt-4 bg-destructive text-destructive-foreground px-4 py-2 rounded text-sm"
                  data-testid="button-retry-upload"
                >
                  {t(lang, "upload.retry")}
                </button>
              )}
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
                {t(lang, "sell.upload.hint")}
              </p>

              <div>
                <label className="block text-sm font-medium text-foreground mb-2">
                  {t(lang, "sell.registrationPhotos.label")}
                </label>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => carteGriseCameraRef.current?.click()}
                    className="inline-flex items-center gap-2 px-3 py-2 bg-muted border border-border rounded text-sm text-foreground"
                    data-testid="button-carte-grise-camera"
                  >
                    <Camera className="w-4 h-4" />
                    {t(lang, "sell.button.takePhoto")}
                  </button>
                  <button
                    type="button"
                    onClick={() => carteGriseGalleryRef.current?.click()}
                    className="inline-flex items-center gap-2 px-3 py-2 bg-muted border border-border rounded text-sm text-foreground"
                    data-testid="button-carte-grise-gallery"
                  >
                    <Image className="w-4 h-4" />
                    {t(lang, "sell.button.chooseGallery")}
                  </button>
                </div>
                <input
                  ref={carteGriseCameraRef}
                  type="file"
                  multiple
                  accept="image/*"
                  capture="environment"
                  onChange={handleCarteGrisePhotosChange}
                  className="hidden"
                  data-testid="input-carte-grise-camera"
                />
                <input
                  ref={carteGriseGalleryRef}
                  type="file"
                  multiple
                  accept="image/*"
                  onChange={handleCarteGrisePhotosChange}
                  className="hidden"
                  data-testid="input-carte-grise-gallery"
                />
                {carteGrisePhotoWarning && (
                  <p className="text-xs text-amber-600 dark:text-amber-400 mt-2" data-testid="text-carte-grise-photo-warning">
                    {t(lang, "sell.warning.max2")}
                  </p>
                )}
                {carteGrisePhotos.length > 0 && (
                  <div className="flex flex-wrap gap-2 mt-2" data-testid="chips-carte-grise-photos">
                    {carteGrisePhotos.map((file, idx) => (
                      <span
                        key={idx}
                        className="inline-flex items-center gap-1 bg-primary/10 text-primary text-xs px-2 py-1 rounded"
                      >
                        {file.name}
                        <button
                          type="button"
                          onClick={() => removeCarteGrisePhoto(idx)}
                          className="hover:text-destructive"
                          data-testid={`button-remove-carte-grise-photo-${idx}`}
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
                  {t(lang, "sell.registrationPdf.label")}
                </label>
                <input
                  type="file"
                  accept="application/pdf"
                  onChange={handleCarteGrisePdfChange}
                  className="w-full text-sm text-foreground file:mr-2 file:py-1 file:px-3 file:rounded file:border-0 file:text-sm file:bg-muted file:text-foreground"
                  data-testid="input-carte-grise-pdf"
                />
                {carteGrisePdf && (
                  <div className="flex flex-wrap gap-2 mt-2" data-testid="chips-carte-grise-pdf">
                    <span className="inline-flex items-center gap-1 bg-primary/10 text-primary text-xs px-2 py-1 rounded">
                      {carteGrisePdf.name}
                      <button
                        type="button"
                        onClick={removeCarteGrisePdf}
                        className="hover:text-destructive"
                        data-testid="button-remove-carte-grise-pdf"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  </div>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-foreground mb-2">
                  {t(lang, "sell.vehiclePhotos.label")}
                </label>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => vehicleCameraRef.current?.click()}
                    className="inline-flex items-center gap-2 px-3 py-2 bg-muted border border-border rounded text-sm text-foreground"
                    data-testid="button-vehicle-camera"
                  >
                    <Camera className="w-4 h-4" />
                    {t(lang, "sell.button.takePhoto")}
                  </button>
                  <button
                    type="button"
                    onClick={() => vehicleGalleryRef.current?.click()}
                    className="inline-flex items-center gap-2 px-3 py-2 bg-muted border border-border rounded text-sm text-foreground"
                    data-testid="button-vehicle-gallery"
                  >
                    <Image className="w-4 h-4" />
                    {t(lang, "sell.button.chooseGallery")}
                  </button>
                </div>
                <input
                  ref={vehicleCameraRef}
                  type="file"
                  multiple
                  accept="image/*"
                  capture="environment"
                  onChange={handleVehiclePhotosChange}
                  className="hidden"
                  data-testid="input-vehicle-camera"
                />
                <input
                  ref={vehicleGalleryRef}
                  type="file"
                  multiple
                  accept="image/*"
                  onChange={handleVehiclePhotosChange}
                  className="hidden"
                  data-testid="input-vehicle-gallery"
                />
                <ul className="text-xs text-muted-foreground mt-2 list-disc list-inside space-y-0.5">
                  <li>{t(lang, "sell.vehiclePhotos.bullet1")}</li>
                  <li>{t(lang, "sell.vehiclePhotos.bullet2")}</li>
                  <li>{t(lang, "sell.vehiclePhotos.bullet3")}</li>
                  <li>{t(lang, "sell.vehiclePhotos.bullet4")}</li>
                </ul>
                <p className="text-xs text-muted-foreground mt-2" data-testid="text-vehicle-photo-count">
                  {t(lang, "sell.count.selectedPhotos", { count: vehiclePhotoFiles.length })}
                </p>
                {vehiclePhotoWarning && (
                  <p className="text-xs text-amber-600 dark:text-amber-400 mt-1" data-testid="text-vehicle-photo-warning">
                    {t(lang, "sell.warning.max12")}
                  </p>
                )}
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

            <Field label={t(lang, "form.name")} name="seller_name" value={form.seller_name} onChange={handleChange} error={errors.seller_name} />
            <Field label={t(lang, "form.phone")} name="phone" value={form.phone} onChange={handleChange} error={errors.phone} />
            <Field label={t(lang, "form.email")} name="email" type="email" value={form.email} onChange={handleChange} error={errors.email} />
            <Field label={t(lang, "form.canton")} name="canton" value={form.canton} onChange={handleChange} error={errors.canton} />
            <Field label={t(lang, "form.brand")} name="brand" value={form.brand} onChange={handleChange} error={errors.brand} />
            <Field label={t(lang, "form.model")} name="model" value={form.model} onChange={handleChange} error={errors.model} />
            <Field label={t(lang, "form.year")} name="year" type="number" value={form.year} onChange={handleChange} error={errors.year} />
            <Field label={t(lang, "form.mileage")} name="mileage" type="number" value={form.mileage} onChange={handleChange} error={errors.mileage} />

            <div>
              <label className="block text-sm font-medium text-foreground mb-1">{t(lang, "form.fuel")}</label>
              <select
                name="fuel"
                value={form.fuel}
                onChange={handleChange}
                className="w-full border border-border rounded px-3 py-2 bg-background text-foreground"
                data-testid="select-fuel"
              >
                <option value="">--</option>
                <option value="essence">{t(lang, "form.fuel.essence")}</option>
                <option value="diesel">{t(lang, "form.fuel.diesel")}</option>
                <option value="hybride">{t(lang, "form.fuel.hybride")}</option>
                <option value="électrique">{t(lang, "form.fuel.electrique")}</option>
                <option value="autre">{t(lang, "form.fuel.autre")}</option>
              </select>
              {errors.fuel && <p className="text-destructive text-sm mt-1">{errors.fuel}</p>}
            </div>

            <div>
              <label className="block text-sm font-medium text-foreground mb-1">{t(lang, "form.gearbox")}</label>
              <select
                name="gearbox"
                value={form.gearbox}
                onChange={handleChange}
                className="w-full border border-border rounded px-3 py-2 bg-background text-foreground"
                data-testid="select-gearbox"
              >
                <option value="">--</option>
                <option value="manuelle">{t(lang, "form.gearbox.manuelle")}</option>
                <option value="automatique">{t(lang, "form.gearbox.automatique")}</option>
              </select>
              {errors.gearbox && <p className="text-destructive text-sm mt-1">{errors.gearbox}</p>}
            </div>

            <Field label={t(lang, "form.lastInspectionDate")} name="last_inspection_date" type="date" value={form.last_inspection_date} onChange={handleChange} error={errors.last_inspection_date} />

            <Field label={t(lang, "form.expectedPrice")} name="expected_price_chf" type="number" value={form.expected_price_chf} onChange={handleChange} error={errors.expected_price_chf} />

            <div>
              <label className="block text-sm font-medium text-foreground mb-1">{t(lang, "form.notes")}</label>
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
                <span className="text-sm text-foreground">{t(lang, "form.acceptTerms")}</span>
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
                <span className="text-sm text-foreground">{t(lang, "form.consentContact")}</span>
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
              {loading ? t(lang, "common.loading") : t(lang, "form.submit")}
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
