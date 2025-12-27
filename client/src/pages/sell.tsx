import { useState, useRef } from "react";
import { useSearch } from "wouter";
import { t, type Lang, defaultLang, LANGS } from "../../../shared/i18n";
import TopBar from "@/components/TopBar";
import { Button } from "@/components/ui/button";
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
  urgency_to_sell: "just_checking",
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

function Field({
  label,
  name,
  value,
  onChange,
  error,
  type = "text",
}: {
  label: string;
  name: string;
  value: string;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  error?: string;
  type?: string;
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

export default function Sell() {
  const search = useSearch();
  const lang = getLangFromSearch(search);

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [form, setForm] = useState(initialForm);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [successId, setSuccessId] = useState<string | null>(null);
  const [stepErrors, setStepErrors] = useState<string[]>([]);
  const [aiEstimateMin, setAiEstimateMin] = useState<number | null>(null);
  const [aiEstimateMax, setAiEstimateMax] = useState<number | null>(null);
  const [expertRequested, setExpertRequested] = useState(false);
  const [expertError, setExpertError] = useState(false);
  const [expertLoading, setExpertLoading] = useState(false);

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
      urgency_to_sell: form.urgency_to_sell,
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
        setAiEstimateMin(data.ai_estimate_min_chf ?? null);
        setAiEstimateMax(data.ai_estimate_max_chf ?? null);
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
    setStep(1);
    setStepErrors([]);
    setAiEstimateMin(null);
    setAiEstimateMax(null);
    setExpertRequested(false);
    setExpertError(false);
    setExpertLoading(false);
    setCarteGrisePhotos([]);
    setCarteGrisePhotoWarning(false);
    setCarteGrisePdf(null);
    setVehiclePhotoFiles([]);
    setVehiclePhotoWarning(false);
    setUploadRegPhoto({ status: "pending" });
    setUploadRegPdf({ status: "pending" });
    setUploadVehicle({ status: "pending" });
  }

  function validateStep2(): string[] {
    const missing: string[] = [];
    if (!form.canton) missing.push(t(lang, "form.canton"));
    if (!form.brand) missing.push(t(lang, "form.brand"));
    if (!form.model) missing.push(t(lang, "form.model"));
    if (!form.year) missing.push(t(lang, "form.year"));
    if (!form.mileage) missing.push(t(lang, "form.mileage"));
    if (!form.fuel) missing.push(t(lang, "form.fuel"));
    if (!form.gearbox) missing.push(t(lang, "form.gearbox"));
    return missing;
  }

  function validateStep3(): string[] {
    const missing: string[] = [];
    if (!form.seller_name) missing.push(t(lang, "form.name"));
    if (!form.accept_terms) missing.push(t(lang, "form.acceptTerms"));
    if (!form.consent_contact) missing.push(t(lang, "form.consentContact"));
    return missing;
  }

  function handleNext() {
    setStepErrors([]);
    if (step === 1) {
      setStep(2);
    } else if (step === 2) {
      const missing = validateStep2();
      if (missing.length > 0) {
        setStepErrors(missing);
        return;
      }
      setStep(3);
    }
  }

  function handleBack() {
    setStepErrors([]);
    if (step === 2) setStep(1);
    else if (step === 3) setStep(2);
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

  const stepTitles: Record<1 | 2 | 3, string> = {
    1: t(lang, "sell.step1.title"),
    2: t(lang, "sell.step2.title"),
    3: t(lang, "sell.step3.title"),
  };

  function formatCHF(val: number | null): string {
    if (val === null) return "-";
    return val.toLocaleString("fr-CH");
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

            {/* AI Estimate Section */}
            <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded p-4 mb-4 text-left" data-testid="panel-ai-estimate">
              <h3 className="font-semibold text-blue-800 dark:text-blue-300 mb-1" data-testid="text-ai-title">
                {t(lang, "sell.ai.title")}
              </h3>
              <p className="text-sm text-blue-700 dark:text-blue-400 mb-2">
                {t(lang, "sell.ai.subtitle")}
              </p>
              <p className="text-lg font-bold text-blue-900 dark:text-blue-200" data-testid="text-ai-range">
                {t(lang, "sell.ai.rangeLabel")}: CHF {formatCHF(aiEstimateMin)} – {formatCHF(aiEstimateMax)}
              </p>
              <p className="text-xs text-blue-600 dark:text-blue-500 mt-2">
                {t(lang, "sell.ai.disclaimer")}
              </p>
            </div>

            {/* Expert 24h CTA */}
            <div className="bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded p-4 mb-6 text-left" data-testid="panel-expert">
              <h3 className="font-semibold text-amber-800 dark:text-amber-300 mb-1">
                {t(lang, "sell.expert.title")}
              </h3>
              <p className="text-sm text-amber-700 dark:text-amber-400 mb-3">
                {t(lang, "sell.expert.subtitle")}
              </p>
              {expertRequested ? (
                <p className="text-sm text-green-700 dark:text-green-400 font-medium" data-testid="text-expert-confirmation">
                  {t(lang, "sell.expert.confirmation")}
                </p>
              ) : (
                <>
                  <Button
                    onClick={async () => {
                      setExpertLoading(true);
                      setExpertError(false);
                      try {
                        const res = await fetch(`/api/submissions/${successId}/expert`, { method: "POST" });
                        if (res.ok) {
                          setExpertRequested(true);
                        } else {
                          setExpertError(true);
                        }
                      } catch {
                        setExpertError(true);
                      } finally {
                        setExpertLoading(false);
                      }
                    }}
                    disabled={expertLoading}
                    variant="default"
                    className="w-full"
                    data-testid="button-expert-cta"
                  >
                    {expertLoading ? "..." : t(lang, "sell.expert.cta")}
                  </Button>
                  {expertError && (
                    <p className="text-sm text-destructive mt-2" data-testid="text-expert-error">
                      {t(lang, "sell.expert.error")}
                    </p>
                  )}
                </>
              )}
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
      <div className="flex-1 px-4 py-6">
        <div className="max-w-md mx-auto">
          {/* Step header */}
          <div className="mb-4">
            <div className="flex items-center justify-between mb-1">
              <h1 className="text-xl font-bold text-foreground" data-testid="text-sell-title">
                {stepTitles[step]}
              </h1>
              <span className="text-sm text-muted-foreground" data-testid="text-step-label">
                {t(lang, "sell.step.label", { step, total: 3 })}
              </span>
            </div>
            <div className="h-1 bg-muted rounded overflow-hidden">
              <div
                className="h-full bg-primary transition-all"
                style={{ width: `${(step / 3) * 100}%` }}
              />
            </div>
          </div>

          {/* Step validation errors */}
          {stepErrors.length > 0 && (
            <div className="bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded p-3 mb-4">
              <p className="text-sm font-medium text-amber-800 dark:text-amber-300 mb-1">
                {t(lang, "sell.step.validationTitle")}
              </p>
              <ul className="text-sm text-amber-700 dark:text-amber-400 list-disc list-inside">
                {stepErrors.map((e, i) => (
                  <li key={i}>{e}</li>
                ))}
              </ul>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* STEP 1: Uploads */}
            {step === 1 && (
              <div className="space-y-4">
                <div className="bg-muted border border-border rounded p-4 mb-2">
                  <p className="text-sm text-muted-foreground" data-testid="text-confidentiality">
                    {t(lang, "sell.confidentiality")}
                  </p>
                </div>

                <div className="border border-border rounded p-4 space-y-4">
                  <p className="text-sm text-muted-foreground" data-testid="text-upload-hint">
                    {t(lang, "sell.upload.hint")}
                  </p>

                  {/* Carte grise photos */}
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

                  {/* Carte grise PDF */}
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

                  {/* Vehicle photos */}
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
              </div>
            )}

            {/* STEP 2: Vehicle info */}
            {step === 2 && (
              <div className="space-y-4">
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
              </div>
            )}

            {/* STEP 3: Contact + consent + submit */}
            {step === 3 && (
              <div className="space-y-4">
                <Field label={t(lang, "form.name")} name="seller_name" value={form.seller_name} onChange={handleChange} error={errors.seller_name} />
                <Field label={t(lang, "form.phone")} name="phone" value={form.phone} onChange={handleChange} error={errors.phone} />
                <Field label={t(lang, "form.email")} name="email" type="email" value={form.email} onChange={handleChange} error={errors.email} />
                <Field label={t(lang, "form.expectedPrice")} name="expected_price_chf" type="number" value={form.expected_price_chf} onChange={handleChange} error={errors.expected_price_chf} />

                <div>
                  <label className="block text-sm font-medium text-foreground mb-1">{t(lang, "form.notes")}</label>
                  <textarea
                    name="notes"
                    value={form.notes}
                    onChange={handleChange}
                    className="w-full border border-border rounded px-3 py-2 bg-background text-foreground min-h-[80px]"
                    data-testid="textarea-notes"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-foreground mb-2">{t(lang, "sell.urgency.label")}</label>
                  <div className="space-y-2" data-testid="radio-group-urgency">
                    {(["asap_7d", "weeks_2_4", "no_rush", "just_checking"] as const).map((opt) => (
                      <label key={opt} className="flex items-center gap-2 text-sm text-foreground cursor-pointer">
                        <input
                          type="radio"
                          name="urgency_to_sell"
                          value={opt}
                          checked={form.urgency_to_sell === opt}
                          onChange={handleChange}
                          data-testid={`radio-urgency-${opt}`}
                        />
                        {t(lang, `sell.urgency.${opt}` as any)}
                      </label>
                    ))}
                  </div>
                </div>

                <div className="flex items-start gap-2">
                  <input
                    type="checkbox"
                    name="accept_terms"
                    checked={form.accept_terms}
                    onChange={handleChange}
                    className="mt-1"
                    data-testid="checkbox-accept-terms"
                  />
                  <label className="text-sm text-foreground">{t(lang, "form.acceptTerms")}</label>
                </div>
                {errors.accept_terms && <p className="text-destructive text-sm">{errors.accept_terms}</p>}

                <div className="flex items-start gap-2">
                  <input
                    type="checkbox"
                    name="consent_contact"
                    checked={form.consent_contact}
                    onChange={handleChange}
                    className="mt-1"
                    data-testid="checkbox-consent-contact"
                  />
                  <label className="text-sm text-foreground">{t(lang, "form.consentContact")}</label>
                </div>
                {errors.consent_contact && <p className="text-destructive text-sm">{errors.consent_contact}</p>}

                {errors._general && <p className="text-destructive text-sm">{errors._general}</p>}
              </div>
            )}

            {/* Navigation buttons */}
            <div className="flex gap-2 pt-2">
              {step > 1 && (
                <Button type="button" variant="outline" className="flex-1" onClick={handleBack} data-testid="button-back">
                  {t(lang, "sell.step.back")}
                </Button>
              )}
              {step < 3 && (
                <Button type="button" className="flex-1" onClick={handleNext} data-testid="button-next">
                  {t(lang, "sell.step.next")}
                </Button>
              )}
              {step === 3 && (
                <Button type="submit" className="flex-1" disabled={loading} data-testid="button-submit">
                  {loading ? t(lang, "common.loading") : t(lang, "form.submit")}
                </Button>
              )}
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
