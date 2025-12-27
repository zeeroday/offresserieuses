import { useState, useEffect } from "react";
import { Link, useParams, useSearch } from "wouter";
import type { Submission, Status, FileRef, FileKind } from "../../../shared/types";
import { t, type Lang, defaultLang, LANGS } from "../../../shared/i18n";
import TopBar from "@/components/TopBar";
import { FileText, X, Download, ExternalLink, Copy, Check } from "lucide-react";
import { Button } from "@/components/ui/button";

const STATUSES: Status[] = ["new", "reviewing", "offered", "rejected"];
const QUICK_STATUSES: Status[] = ["new", "reviewing", "offered"];

function getLangFromSearch(search: string): Lang {
  const params = new URLSearchParams(search);
  const lang = params.get("lang");
  if (LANGS.includes(lang as Lang)) {
    return lang as Lang;
  }
  return defaultLang;
}

function groupFilesByKind(files: FileRef[] | undefined): Record<FileKind, FileRef[]> {
  const grouped: Record<FileKind, FileRef[]> = {
    registration_photo: [],
    registration_pdf: [],
    vehicle_photo: [],
  };
  if (!files) return grouped;
  for (const f of files) {
    if (grouped[f.kind]) {
      grouped[f.kind].push(f);
    }
  }
  return grouped;
}

export default function AdminDetail() {
  const { id } = useParams<{ id: string }>();
  const search = useSearch();
  const lang = getLangFromSearch(search);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [error, setError] = useState("");
  const [notFound, setNotFound] = useState(false);
  const [unauthorized, setUnauthorized] = useState(false);
  const [submission, setSubmission] = useState<Submission | null>(null);
  const [lightboxFile, setLightboxFile] = useState<FileRef | null>(null);
  const [copied, setCopied] = useState(false);

  const [status, setStatus] = useState<Status>("new");
  const [internalNotes, setInternalNotes] = useState("");
  const [indicativeOffer, setIndicativeOffer] = useState("");
  const [quickStatus, setQuickStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [contactMsg, setContactMsg] = useState("");
  const [messageDirty, setMessageDirty] = useState(false);
  const [msgCopied, setMsgCopied] = useState(false);

  function normalizePhoneToE164(phone: string): string | null {
    let cleaned = phone.replace(/[\s\-().]/g, "");
    if (cleaned.startsWith("+")) {
      const digits = cleaned.slice(1).replace(/\D/g, "");
      return digits.length >= 9 ? "+" + digits : null;
    }
    cleaned = cleaned.replace(/\D/g, "");
    if (cleaned.startsWith("00")) {
      cleaned = cleaned.slice(2);
      return cleaned.length >= 9 ? "+" + cleaned : null;
    }
    if (cleaned.startsWith("0")) {
      cleaned = "41" + cleaned.slice(1);
      return cleaned.length >= 9 ? "+" + cleaned : null;
    }
    if (cleaned.length >= 9) {
      return "+41" + cleaned;
    }
    return null;
  }

  async function handleLogout() {
    try {
      await fetch("/api/admin/logout", {
        method: "POST",
        credentials: "include",
      });
    } catch {}
    window.location.href = `/admin?lang=${lang}`;
  }

  function buildMessageTemplate(forStatus?: string): string {
    if (!submission) return "";
    const s = forStatus ?? status;
    if (s === "trade_in") return "";
    const name = submission.seller_name || "";
    const brand = submission.brand || "";
    const model = submission.model || "";
    const idStr = submission.id?.toString() || "";
    const offerNum = indicativeOffer ? Number(indicativeOffer) : null;
    const offer = offerNum != null ? offerNum.toLocaleString("de-CH") : "—";
    let key: string;
    if (s === "offered") key = "admin.msg.offered";
    else if (s === "rejected") key = "admin.msg.notSelected";
    else key = "admin.msg.processing";
    return t(lang, key as any)
      .replace("{name}", name)
      .replace("{brand}", brand)
      .replace("{model}", model)
      .replace("{id}", idStr)
      .replace("{offer}", offer);
  }

  function maybeResetMessage(newStatus: string) {
    setContactMsg(buildMessageTemplate(newStatus));
    setMessageDirty(false);
  }

  async function applyDecision(nextStatus: string) {
    const prevStatus = status;
    const prevOffer = indicativeOffer;
    const prevNotes = internalNotes;
    setStatus(nextStatus as Status);
    setQuickStatus("saving");
    maybeResetMessage(nextStatus);
    try {
      const body: { status: string; internal_notes: string | null; indicative_offer_chf: number | null } = {
        status: nextStatus,
        internal_notes: internalNotes.trim() || null,
        indicative_offer_chf: indicativeOffer.trim() ? Number(indicativeOffer) : null,
      };
      const res = await fetch(`/api/admin/submissions/${id}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(body),
      });
      if (!res.ok) {
        setStatus(prevStatus);
        setIndicativeOffer(prevOffer);
        setInternalNotes(prevNotes);
        setQuickStatus("error");
        setTimeout(() => setQuickStatus("idle"), 3000);
        return;
      }
      await res.json();
      setQuickStatus("saved");
      setTimeout(() => setQuickStatus("idle"), 1500);
    } catch {
      setStatus(prevStatus);
      setIndicativeOffer(prevOffer);
      setInternalNotes(prevNotes);
      setQuickStatus("error");
      setTimeout(() => setQuickStatus("idle"), 3000);
    }
  }

  useEffect(() => {
    document.title = t(lang, "admin.title");
  }, [lang]);

  useEffect(() => {
    async function fetchData() {
      setLoading(true);
      setError("");
      setNotFound(false);
      setUnauthorized(false);

      try {
        const res = await fetch(`/api/admin/submissions/${id}`, {
          credentials: "include",
        });

        if (res.status === 401) {
          setUnauthorized(true);
          return;
        }

        if (res.status === 404) {
          setNotFound(true);
          return;
        }

        if (!res.ok) {
          setError(t(lang, "admin.detail.failedLoad"));
          return;
        }

        const data: Submission = await res.json();
        setSubmission(data);
        setStatus(data.status);
        setInternalNotes(data.internal_notes || "");
        setIndicativeOffer(data.indicative_offer_chf?.toString() || "");
        setContactMsg("");
      } catch {
        setError(t(lang, "admin.networkError"));
      } finally {
        setLoading(false);
      }
    }

    fetchData();
  }, [id, lang]);

  useEffect(() => {
    if (status === "offered" && !messageDirty && submission) {
      const newMsg = buildMessageTemplate("offered");
      if (newMsg !== contactMsg) {
        setContactMsg(newMsg);
      }
    }
  }, [indicativeOffer, status, messageDirty, lang]);

  async function handleSave() {
    setSaving(true);
    setError("");

    try {
      const body: { status: Status; internal_notes: string | null; indicative_offer_chf: number | null } = {
        status,
        internal_notes: internalNotes.trim() || null,
        indicative_offer_chf: indicativeOffer.trim() ? Number(indicativeOffer) : null,
      };

      const res = await fetch(`/api/admin/submissions/${id}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(body),
      });

      if (res.status === 401) {
        setUnauthorized(true);
        return;
      }

      if (!res.ok) {
        const data = await res.json();
        setError(data.errors ? JSON.stringify(data.errors) : t(lang, "admin.detail.failedLoad"));
        return;
      }

      setError("");
      if (submission) {
        setSubmission({
          ...submission,
          status,
          internal_notes: body.internal_notes,
          indicative_offer_chf: body.indicative_offer_chf,
        });
      }
    } catch {
      setError(t(lang, "admin.networkError"));
    } finally {
      setSaving(false);
    }
  }

  async function handleDownloadPdf() {
    setDownloading(true);
    setError("");

    try {
      const res = await fetch(`/api/admin/submissions/${id}/pdf`, {
        credentials: "include",
      });

      if (res.status === 401) {
        setError(t(lang, "admin.sessionExpired"));
        setDownloading(false);
        return;
      }

      if (!res.ok) {
        setError(t(lang, "admin.detail.failedPdf"));
        setDownloading(false);
        return;
      }

      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `AutoEvalSwiss_${id}.pdf`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch {
      setError(t(lang, "admin.networkError"));
    } finally {
      setDownloading(false);
    }
  }

  function formatDate(iso: string) {
    try {
      return new Date(iso).toLocaleString("en-GB");
    } catch {
      return iso;
    }
  }

  function formatFileSize(bytes: number): string {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }

  function fileUrl(file: FileRef): string {
    return `/api/admin/submissions/${id}/files/${file.id}`;
  }

  function fileDownloadUrl(file: FileRef): string {
    return `/api/admin/submissions/${id}/files/${file.id}?download=1`;
  }

  function translateStatus(s: Status): string {
    const key = `status.${s}` as const;
    return t(lang, key as any);
  }

  async function handleCopyMessage() {
    if (!submission) return;
    const offerLine = indicativeOffer.trim()
      ? `${t(lang, "admin.message.offerLine")} ${Number(indicativeOffer).toLocaleString()}`
      : t(lang, "admin.message.offerPending");
    const pdfUrl = `${window.location.origin}/api/admin/submissions/${id}/pdf`;
    const message = `${t(lang, "admin.message.greeting")}

${submission.brand} ${submission.model}, ${submission.year}, ${typeof submission.mileage === "number" ? submission.mileage.toLocaleString() : "-"} km

${offerLine}

${t(lang, "admin.message.dossier")} ${pdfUrl}`;

    try {
      await navigator.clipboard.writeText(message);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback: do nothing
    }
  }

  function renderImageItem(file: FileRef) {
    const url = fileUrl(file);
    const downloadUrl = fileDownloadUrl(file);
    return (
      <div
        key={file.id}
        className="flex flex-col items-center gap-1"
        data-testid={`file-item-${file.id}`}
      >
        <button
          type="button"
          onClick={() => setLightboxFile(file)}
          className="block rounded overflow-hidden border border-border hover-elevate focus:outline-none focus:ring-2 focus:ring-primary"
          data-testid={`button-thumbnail-${file.id}`}
        >
          <img
            src={url}
            alt={file.name}
            className="object-cover"
            style={{ maxHeight: "96px", maxWidth: "128px" }}
          />
        </button>
        <div className="text-xs text-center max-w-[128px]">
          <div className="truncate" title={file.name}>{file.name}</div>
          <div className="text-muted-foreground">{formatFileSize(file.size)}</div>
        </div>
        <div className="flex items-center gap-2">
          <a
            href={url}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 text-xs text-primary underline"
            data-testid={`link-open-${file.id}`}
          >
            <ExternalLink className="w-3 h-3" />
            {t(lang, "admin.files.open")}
          </a>
          <a
            href={downloadUrl}
            className="inline-flex items-center gap-1 text-xs text-primary underline"
            data-testid={`link-download-${file.id}`}
          >
            <Download className="w-3 h-3" />
            {t(lang, "admin.files.download")}
          </a>
        </div>
      </div>
    );
  }

  function renderPdfItem(file: FileRef) {
    const downloadUrl = fileDownloadUrl(file);
    return (
      <div
        key={file.id}
        className="flex items-center gap-3 p-2 bg-muted rounded text-sm"
        data-testid={`file-item-${file.id}`}
      >
        <FileText className="w-5 h-5 text-muted-foreground flex-shrink-0" />
        <div className="flex-1 min-w-0">
          <div className="font-medium truncate" title={file.name}>{file.name}</div>
          <div className="text-xs text-muted-foreground">{formatFileSize(file.size)}</div>
        </div>
        <a
          href={downloadUrl}
          className="flex items-center gap-1 text-xs text-primary underline flex-shrink-0"
          data-testid={`link-download-${file.id}`}
        >
          <Download className="w-3 h-3" />
          {t(lang, "admin.files.download")}
        </a>
      </div>
    );
  }

  function renderImageSection(titleKey: keyof typeof import("../../../shared/i18n").dict.fr, files: FileRef[], testIdPrefix: string) {
    return (
      <div className="space-y-2" data-testid={`section-${testIdPrefix}`}>
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm font-medium text-foreground">{t(lang, titleKey as any)}</h3>
          <span className="text-xs text-muted-foreground" data-testid={`count-${testIdPrefix}`}>
            {t(lang, "admin.files.count", { count: files.length })}
          </span>
        </div>
        {files.length === 0 ? (
          <p className="text-xs text-muted-foreground italic">{t(lang, "admin.files.none")}</p>
        ) : (
          <div className="flex flex-wrap gap-4">
            {files.map(renderImageItem)}
          </div>
        )}
      </div>
    );
  }

  function renderPdfSection(titleKey: keyof typeof import("../../../shared/i18n").dict.fr, files: FileRef[], testIdPrefix: string) {
    return (
      <div className="space-y-2" data-testid={`section-${testIdPrefix}`}>
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm font-medium text-foreground">{t(lang, titleKey as any)}</h3>
          <span className="text-xs text-muted-foreground" data-testid={`count-${testIdPrefix}`}>
            {t(lang, "admin.files.count", { count: files.length })}
          </span>
        </div>
        {files.length === 0 ? (
          <p className="text-xs text-muted-foreground italic">{t(lang, "admin.files.none")}</p>
        ) : (
          <div className="space-y-2">
            {files.map(renderPdfItem)}
          </div>
        )}
      </div>
    );
  }

  const groupedFiles = submission ? groupFilesByKind(submission.files) : null;

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <TopBar variant="admin" showLogout={true} onLogout={handleLogout} />
      <div className="flex-1">
        <div className="max-w-2xl mx-auto px-4 py-8">
          <Link href={`/admin/list?lang=${lang}`} className="text-primary underline mb-4 inline-block" data-testid="link-back">
            {t(lang, "admin.detail.backToList")}
          </Link>

          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <h1 className="text-2xl font-bold" data-testid="text-detail-title">
              {t(lang, "admin.detail.title")}
            </h1>
            {submission && !loading && !unauthorized && !notFound && (
              <div className="flex items-center gap-2 flex-wrap">
                <button
                  onClick={handleDownloadPdf}
                  disabled={downloading}
                  className="py-2 px-4 bg-secondary text-secondary-foreground rounded-md font-medium disabled:opacity-50"
                  data-testid="button-download-pdf"
                >
                  {downloading ? t(lang, "admin.detail.downloading") : t(lang, "admin.detail.downloadPdf")}
                </button>
                <a
                  href={`/api/admin/submissions/${id}/photos.zip`}
                  target="_blank"
                  rel="noreferrer"
                  className="py-2 px-4 bg-muted text-foreground rounded-md font-medium inline-block"
                  data-testid="button-download-photos-zip"
                >
                  {t(lang, "admin.detail.downloadPhotos")}
                </a>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleCopyMessage}
                  className="gap-1"
                  data-testid="button-copy-message"
                >
                  {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                  {copied ? t(lang, "admin.copied") : t(lang, "admin.copyMessage")}
                </Button>
              </div>
            )}
          </div>

          {loading && <p className="text-muted-foreground" data-testid="text-loading">{t(lang, "admin.detail.loading")}</p>}

          {unauthorized && (
            <div>
              <p className="text-destructive mb-2" data-testid="text-unauthorized">{t(lang, "admin.detail.unauthorized")}</p>
              <Link href={`/admin/list?lang=${lang}`} className="text-primary underline" data-testid="link-login">
                {t(lang, "admin.detail.goToLogin")}
              </Link>
            </div>
          )}

          {notFound && <p className="text-destructive" data-testid="text-not-found">{t(lang, "admin.detail.notFound")}</p>}

          {error && <p className="text-destructive mb-4" data-testid="text-error">{error}</p>}

          {submission && !loading && !unauthorized && !notFound && (
            <div className="space-y-4">

              <div className="grid grid-cols-2 gap-2 text-sm">
                <div className="text-muted-foreground">{t(lang, "admin.info.id")}:</div>
                <div data-testid="text-id">{submission.id}</div>

                <div className="text-muted-foreground">{t(lang, "admin.info.created")}:</div>
                <div data-testid="text-created">{formatDate(submission.created_at)}</div>

                <div className="text-muted-foreground">{t(lang, "admin.info.seller")}:</div>
                <div data-testid="text-seller">{submission.seller_name}</div>

                <div className="text-muted-foreground">{t(lang, "admin.info.phone")}:</div>
                <div data-testid="text-phone">{submission.phone || "-"}</div>

                <div className="text-muted-foreground">{t(lang, "admin.info.email")}:</div>
                <div data-testid="text-email">{submission.email || "-"}</div>

                <div className="text-muted-foreground">{t(lang, "admin.info.canton")}:</div>
                <div data-testid="text-canton">{submission.canton}</div>

                <div className="text-muted-foreground">{t(lang, "admin.info.vehicle")}:</div>
                <div data-testid="text-vehicle">{submission.brand} {submission.model}</div>

                <div className="text-muted-foreground">{t(lang, "admin.info.year")}:</div>
                <div data-testid="text-year">{submission.year}</div>

                <div className="text-muted-foreground">{t(lang, "admin.info.mileage")}:</div>
                <div data-testid="text-mileage">{typeof submission.mileage === "number" ? submission.mileage.toLocaleString() : "-"} km</div>

                <div className="text-muted-foreground">{t(lang, "admin.info.fuel")}:</div>
                <div data-testid="text-fuel">{submission.fuel}</div>

                <div className="text-muted-foreground">{t(lang, "admin.info.gearbox")}:</div>
                <div data-testid="text-gearbox">{submission.gearbox}</div>

                <div className="text-muted-foreground">{t(lang, "admin.info.expectedPrice")}:</div>
                <div data-testid="text-expected-price">
                  {submission.expected_price_chf ? `CHF ${submission.expected_price_chf.toLocaleString()}` : "-"}
                </div>

                <div className="text-muted-foreground">{t(lang, "admin.info.customerNotes")}:</div>
                <div data-testid="text-notes">{submission.notes || "-"}</div>

                <div className="text-muted-foreground">{t(lang, "admin.expertRequested.label")}:</div>
                <div data-testid="text-expert-requested">
                  {submission.expert_requested
                    ? `${t(lang, "admin.expertRequested.yes")}${submission.expert_requested_at ? ` (${formatDate(submission.expert_requested_at)})` : ""}`
                    : t(lang, "admin.expertRequested.no")}
                </div>

                <div className="text-muted-foreground">{t(lang, "admin.urgency.label")}:</div>
                <div data-testid="text-urgency">
                  {submission.urgency_to_sell
                    ? t(lang, `sell.urgency.${submission.urgency_to_sell}` as any)
                    : "-"}
                </div>
              </div>

              <hr className="border-border" />

              {groupedFiles && (
                <div className="space-y-4" data-testid="panel-attached-files">
                  <h2 className="text-lg font-semibold">{t(lang, "admin.files.title")}</h2>
                  {renderImageSection("admin.files.registrationPhotos", groupedFiles.registration_photo, "registration-photo")}
                  {renderPdfSection("admin.files.registrationPdf", groupedFiles.registration_pdf, "registration-pdf")}
                  {renderImageSection("admin.files.vehiclePhotos", groupedFiles.vehicle_photo, "vehicle-photo")}
                </div>
              )}

              <hr className="border-border" />

              <div className="space-y-4 p-4 bg-muted rounded-md">
                <div>
                  <h3 className="text-sm font-semibold mb-1">{t(lang, "admin.decision.title")}</h3>
                  <p className="text-xs text-muted-foreground mb-3">{t(lang, "admin.decision.hint")}</p>
                  <div className="flex flex-wrap gap-2" data-testid="decision-buttons">
                    <Button
                      size="sm"
                      variant={status === "reviewing" ? "default" : "outline"}
                      disabled={quickStatus === "saving"}
                      onClick={() => applyDecision("reviewing")}
                      data-testid="button-decision-processing"
                    >
                      {t(lang, "admin.decision.processing")}
                    </Button>
                    <Button
                      size="sm"
                      variant={status === "offered" ? "default" : "outline"}
                      disabled={quickStatus === "saving"}
                      onClick={() => applyDecision("offered")}
                      data-testid="button-decision-cash"
                    >
                      {t(lang, "admin.decision.cashOffer")}
                    </Button>
                    <Button
                      size="sm"
                      variant={status === "trade_in" ? "default" : "outline"}
                      disabled={quickStatus === "saving"}
                      onClick={() => applyDecision("trade_in")}
                      data-testid="button-decision-tradein"
                    >
                      {t(lang, "admin.decision.tradeIn")}
                    </Button>
                    <Button
                      size="sm"
                      variant={status === "rejected" ? "destructive" : "outline"}
                      disabled={quickStatus === "saving"}
                      onClick={() => applyDecision("rejected")}
                      data-testid="button-decision-rejected"
                    >
                      {t(lang, "admin.decision.notSelected")}
                    </Button>
                    {quickStatus === "saving" && <span className="text-xs text-muted-foreground">{t(lang, "admin.optimistic.saving")}</span>}
                    {quickStatus === "saved" && <span className="text-xs text-green-600 dark:text-green-400">{t(lang, "admin.decision.saved")}</span>}
                    {quickStatus === "error" && <span className="text-xs text-destructive">{t(lang, "admin.optimistic.failed")}</span>}
                  </div>
                </div>

                {status === "offered" && (
                  <div>
                    <label htmlFor="indicativeOffer" className="block text-sm font-medium mb-1">
                      {t(lang, "admin.fields.offerLabel")}
                    </label>
                    <input
                      id="indicativeOffer"
                      type="number"
                      min="0"
                      value={indicativeOffer}
                      onChange={(e) => setIndicativeOffer(e.target.value)}
                      className="w-full px-3 py-2 border border-border rounded-md bg-background text-foreground"
                      data-testid="input-indicative-offer"
                      placeholder="e.g. 15000"
                    />
                  </div>
                )}

                {status === "trade_in" && (
                  <div>
                    <label htmlFor="tradeInDetails" className="block text-sm font-medium mb-1">
                      {t(lang, "admin.fields.tradeInLabel")}
                    </label>
                    <textarea
                      id="tradeInDetails"
                      rows={3}
                      value={internalNotes.startsWith("[TRADE_IN] ") ? internalNotes.slice(11) : ""}
                      onChange={(e) => setInternalNotes("[TRADE_IN] " + e.target.value)}
                      className="w-full px-3 py-2 border border-border rounded-md bg-background text-foreground resize-none"
                      data-testid="textarea-trade-in"
                      placeholder={t(lang, "admin.fields.tradeInPlaceholder")}
                    />
                  </div>
                )}

                <div className="space-y-2 pt-2 border-t border-border">
                  <h4 className="text-sm font-medium">{t(lang, "admin.contact.title")}</h4>
                  <p className="text-xs text-muted-foreground">{t(lang, "admin.contact.hint")}</p>
                  <textarea
                    rows={5}
                    value={contactMsg || buildMessageTemplate()}
                    onChange={(e) => { setContactMsg(e.target.value); setMessageDirty(true); }}
                    className="w-full px-3 py-2 border border-border rounded-md bg-background text-foreground resize-none text-sm"
                    data-testid="textarea-contact-msg"
                  />
                  <div className="flex flex-wrap gap-2 items-center">
                    {(() => {
                      const phone = submission?.phone || "";
                      const e164 = normalizePhoneToE164(phone);
                      const msg = contactMsg || buildMessageTemplate();
                      if (!e164) {
                        return <span className="text-xs text-muted-foreground">{t(lang, "admin.contact.noPhone")}</span>;
                      }
                      const waUrl = `https://wa.me/${e164.slice(1)}?text=${encodeURIComponent(msg)}`;
                      return (
                        <Button size="sm" variant="outline" asChild data-testid="button-whatsapp">
                          <a href={waUrl} target="_blank" rel="noreferrer">{t(lang, "admin.contact.whatsapp")}</a>
                        </Button>
                      );
                    })()}
                    {(() => {
                      const email = submission?.email;
                      const msg = contactMsg || buildMessageTemplate();
                      if (!email) {
                        return <span className="text-xs text-muted-foreground">{t(lang, "admin.contact.noEmail")}</span>;
                      }
                      const subject = encodeURIComponent(`AutoEvalSwiss – dossier #${submission?.id || ""}`);
                      const body = encodeURIComponent(msg);
                      return (
                        <Button size="sm" variant="outline" asChild data-testid="button-email">
                          <a href={`mailto:${email}?subject=${subject}&body=${body}`}>{t(lang, "admin.contact.email")}</a>
                        </Button>
                      );
                    })()}
                    <Button
                      size="sm"
                      variant="outline"
                      data-testid="button-copy-contact"
                      onClick={() => {
                        navigator.clipboard.writeText(contactMsg || buildMessageTemplate());
                        setMsgCopied(true);
                        setTimeout(() => setMsgCopied(false), 1500);
                      }}
                    >
                      {msgCopied ? t(lang, "admin.contact.copied") : t(lang, "admin.contact.copy")}
                    </Button>
                  </div>
                </div>

                <div>
                  <label htmlFor="internalNotes" className="block text-sm font-medium mb-1">
                    {t(lang, "admin.fields.internalNotesLabel")}
                  </label>
                  <textarea
                    id="internalNotes"
                    rows={3}
                    value={status === "trade_in" && internalNotes.startsWith("[TRADE_IN] ") ? "" : internalNotes}
                    onChange={(e) => setInternalNotes(e.target.value)}
                    className="w-full px-3 py-2 border border-border rounded-md bg-background text-foreground resize-none"
                    data-testid="textarea-internal-notes"
                  />
                </div>

                <button
                  onClick={handleSave}
                  disabled={saving}
                  className="py-2 px-4 bg-primary text-primary-foreground rounded-md font-medium disabled:opacity-50"
                  data-testid="button-save"
                >
                  {saving ? t(lang, "admin.detail.saving") : t(lang, "admin.save")}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {lightboxFile && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80"
          onClick={() => setLightboxFile(null)}
          data-testid="lightbox-backdrop"
        >
          <div
            className="relative max-w-[90vw] max-h-[90vh]"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setLightboxFile(null)}
              className="absolute -top-10 right-0 text-white p-2"
              data-testid="button-lightbox-close"
            >
              <X className="w-6 h-6" />
            </button>
            <img
              src={fileUrl(lightboxFile)}
              alt={lightboxFile.name}
              className="max-w-full max-h-[85vh] object-contain rounded"
            />
            <div className="text-white text-center mt-2 text-sm">
              {lightboxFile.name}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
