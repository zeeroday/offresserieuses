import { useState, useEffect } from "react";
import { Link, useParams } from "wouter";
import type { Submission, Status, FileRef, FileKind } from "../../../shared/types";
import TopBar from "@/components/TopBar";
import { FileText, X, Download } from "lucide-react";

const STATUSES: Status[] = ["new", "reviewing", "offered", "rejected"];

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

function isImageMime(mime: string): boolean {
  return mime.startsWith("image/");
}

export default function AdminDetail() {
  const { id } = useParams<{ id: string }>();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [error, setError] = useState("");
  const [notFound, setNotFound] = useState(false);
  const [unauthorized, setUnauthorized] = useState(false);
  const [submission, setSubmission] = useState<Submission | null>(null);
  const [lightboxFile, setLightboxFile] = useState<FileRef | null>(null);

  const [status, setStatus] = useState<Status>("new");
  const [internalNotes, setInternalNotes] = useState("");
  const [indicativeOffer, setIndicativeOffer] = useState("");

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
          setError("Failed to load submission");
          return;
        }

        const data: Submission = await res.json();
        setSubmission(data);
        setStatus(data.status);
        setInternalNotes(data.internal_notes || "");
        setIndicativeOffer(data.indicative_offer_chf?.toString() || "");
      } catch {
        setError("Network error");
      } finally {
        setLoading(false);
      }
    }

    fetchData();
  }, [id]);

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
        setError(data.errors ? JSON.stringify(data.errors) : "Save failed");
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
      setError("Network error");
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
        setError("Session expired, please login again.");
        setDownloading(false);
        return;
      }

      if (!res.ok) {
        setError("Failed to download PDF");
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
      setError("Network error");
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

  function renderImageItem(file: FileRef) {
    const url = fileUrl(file);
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
        <a
          href={url}
          target="_blank"
          rel="noreferrer"
          className="text-xs text-primary underline"
          data-testid={`link-open-${file.id}`}
        >
          Open
        </a>
      </div>
    );
  }

  function renderPdfItem(file: FileRef) {
    const url = fileUrl(file);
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
          href={url}
          target="_blank"
          rel="noreferrer"
          className="flex items-center gap-1 text-xs text-primary underline flex-shrink-0"
          data-testid={`link-download-${file.id}`}
        >
          <Download className="w-3 h-3" />
          Download
        </a>
      </div>
    );
  }

  function renderImageSection(title: string, files: FileRef[], testIdPrefix: string) {
    return (
      <div className="space-y-2" data-testid={`section-${testIdPrefix}`}>
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm font-medium text-foreground">{title}</h3>
          <span className="text-xs text-muted-foreground" data-testid={`count-${testIdPrefix}`}>
            {files.length} fichier{files.length !== 1 ? "s" : ""}
          </span>
        </div>
        {files.length === 0 ? (
          <p className="text-xs text-muted-foreground italic">Aucun fichier</p>
        ) : (
          <div className="flex flex-wrap gap-4">
            {files.map(renderImageItem)}
          </div>
        )}
      </div>
    );
  }

  function renderPdfSection(title: string, files: FileRef[], testIdPrefix: string) {
    return (
      <div className="space-y-2" data-testid={`section-${testIdPrefix}`}>
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm font-medium text-foreground">{title}</h3>
          <span className="text-xs text-muted-foreground" data-testid={`count-${testIdPrefix}`}>
            {files.length} fichier{files.length !== 1 ? "s" : ""}
          </span>
        </div>
        {files.length === 0 ? (
          <p className="text-xs text-muted-foreground italic">Aucun fichier</p>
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
      <TopBar variant="admin" />
      <div className="flex-1">
        <div className="max-w-2xl mx-auto px-4 py-8">
          <Link href="/admin" className="text-primary underline mb-4 inline-block" data-testid="link-back">
            Back to list
          </Link>

          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <h1 className="text-2xl font-bold" data-testid="text-detail-title">
              Submission Detail
            </h1>
            {submission && !loading && !unauthorized && !notFound && (
              <button
                onClick={handleDownloadPdf}
                disabled={downloading}
                className="py-2 px-4 bg-secondary text-secondary-foreground rounded-md font-medium disabled:opacity-50"
                data-testid="button-download-pdf"
              >
                {downloading ? "Downloading..." : "Download PDF"}
              </button>
            )}
          </div>

          {loading && <p className="text-muted-foreground" data-testid="text-loading">Loading...</p>}

          {unauthorized && (
            <div>
              <p className="text-destructive mb-2" data-testid="text-unauthorized">Session expired or unauthorized.</p>
              <Link href="/admin" className="text-primary underline" data-testid="link-login">
                Go to login
              </Link>
            </div>
          )}

          {notFound && <p className="text-destructive" data-testid="text-not-found">Submission not found.</p>}

          {error && <p className="text-destructive mb-4" data-testid="text-error">{error}</p>}

          {submission && !loading && !unauthorized && !notFound && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-2 text-sm">
                <div className="text-muted-foreground">ID:</div>
                <div data-testid="text-id">{submission.id}</div>

                <div className="text-muted-foreground">Created:</div>
                <div data-testid="text-created">{formatDate(submission.created_at)}</div>

                <div className="text-muted-foreground">Seller:</div>
                <div data-testid="text-seller">{submission.seller_name}</div>

                <div className="text-muted-foreground">Phone:</div>
                <div data-testid="text-phone">{submission.phone || "-"}</div>

                <div className="text-muted-foreground">Email:</div>
                <div data-testid="text-email">{submission.email || "-"}</div>

                <div className="text-muted-foreground">Canton:</div>
                <div data-testid="text-canton">{submission.canton}</div>

                <div className="text-muted-foreground">Vehicle:</div>
                <div data-testid="text-vehicle">{submission.brand} {submission.model}</div>

                <div className="text-muted-foreground">Year:</div>
                <div data-testid="text-year">{submission.year}</div>

                <div className="text-muted-foreground">Mileage:</div>
                <div data-testid="text-mileage">{submission.mileage.toLocaleString()} km</div>

                <div className="text-muted-foreground">Fuel:</div>
                <div data-testid="text-fuel">{submission.fuel}</div>

                <div className="text-muted-foreground">Gearbox:</div>
                <div data-testid="text-gearbox">{submission.gearbox}</div>

                <div className="text-muted-foreground">Expected Price:</div>
                <div data-testid="text-expected-price">
                  {submission.expected_price_chf ? `CHF ${submission.expected_price_chf.toLocaleString()}` : "-"}
                </div>

                <div className="text-muted-foreground">Customer Notes:</div>
                <div data-testid="text-notes">{submission.notes || "-"}</div>
              </div>

              <hr className="border-border" />

              {groupedFiles && (
                <div className="space-y-4" data-testid="panel-attached-files">
                  <h2 className="text-lg font-semibold">Attached Files</h2>
                  {renderImageSection("Carte grise (photos)", groupedFiles.registration_photo, "registration-photo")}
                  {renderPdfSection("Carte grise (PDF)", groupedFiles.registration_pdf, "registration-pdf")}
                  {renderImageSection("Photos du véhicule", groupedFiles.vehicle_photo, "vehicle-photo")}
                </div>
              )}

              <hr className="border-border" />

              <div className="space-y-3">
                <div>
                  <label htmlFor="status" className="block text-sm font-medium mb-1">Status</label>
                  <select
                    id="status"
                    value={status}
                    onChange={(e) => setStatus(e.target.value as Status)}
                    className="w-full px-3 py-2 border border-border rounded-md bg-background text-foreground"
                    data-testid="select-status"
                  >
                    {STATUSES.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="indicativeOffer" className="block text-sm font-medium mb-1">
                    Indicative Offer (CHF)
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

                <div>
                  <label htmlFor="internalNotes" className="block text-sm font-medium mb-1">
                    Internal Notes
                  </label>
                  <textarea
                    id="internalNotes"
                    rows={3}
                    value={internalNotes}
                    onChange={(e) => setInternalNotes(e.target.value)}
                    className="w-full px-3 py-2 border border-border rounded-md bg-background text-foreground resize-none"
                    data-testid="textarea-internal-notes"
                    placeholder="Notes for internal use only..."
                  />
                </div>

                <button
                  onClick={handleSave}
                  disabled={saving}
                  className="py-2 px-4 bg-primary text-primary-foreground rounded-md font-medium disabled:opacity-50"
                  data-testid="button-save"
                >
                  {saving ? "Saving..." : "Save"}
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
