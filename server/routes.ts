import type { Express } from "express";
import { createServer, type Server } from "http";
import { createHash } from "crypto";
import { existsSync, mkdirSync, createReadStream } from "fs";
import { resolve, normalize } from "path";
import multer from "multer";
import archiver from "archiver";
import { storage } from "./storage";
import { createSubmission, listSubmissions, getSubmission, updateSubmission, addFiles } from "./storage/store";
import { checkPassword, setAdminCookie, clearAdminCookie, requireAdmin } from "./adminAuth";
import { buildSubmissionPdf } from "./pdf";
import type { Fuel, Gearbox, Status, FileRef, FileKind, UrgencyToSell } from "../shared/types";

const VALID_FUELS: Fuel[] = ["essence", "diesel", "hybride", "électrique", "autre"];
const VALID_GEARBOXES: Gearbox[] = ["manuelle", "automatique"];
const VALID_URGENCIES: UrgencyToSell[] = ["asap_7d", "weeks_2_4", "no_rush", "just_checking"];
const VALID_STATUSES: Status[] = ["new", "reviewing", "offered", "rejected", "trade_in"];
const VALID_KINDS: FileKind[] = ["registration_photo", "registration_pdf", "vehicle_photo"];

const MAX_FILE_SIZE = 8 * 1024 * 1024;
const MAX_FILES = 10;

function sanitizeFilename(name: string): string {
  return name.replace(/[^a-zA-Z0-9._-]/g, "_").substring(0, 100);
}

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  // put application routes here
  // prefix all routes with /api

  // use storage to perform CRUD operations on the storage interface
  // e.g. storage.insertUser(user) or storage.getUserByUsername(username)

  app.post("/api/submit", async (req, res) => {
    const body = req.body || {};
    const errors: Record<string, string> = {};

    // Required string fields
    if (!body.seller_name || typeof body.seller_name !== "string" || !body.seller_name.trim()) {
      errors.seller_name = "Nom requis";
    }
    if ((!body.phone || !body.phone.trim()) && (!body.email || !body.email.trim())) {
      errors.phone = "Téléphone ou email requis";
      errors.email = "Téléphone ou email requis";
    }
    if (!body.canton || typeof body.canton !== "string" || !body.canton.trim()) {
      errors.canton = "Canton requis";
    }
    if (!body.brand || typeof body.brand !== "string" || !body.brand.trim()) {
      errors.brand = "Marque requise";
    }
    if (!body.model || typeof body.model !== "string" || !body.model.trim()) {
      errors.model = "Modèle requis";
    }

    // Year
    const year = Number(body.year);
    if (!body.year || isNaN(year) || year < 1900 || year > new Date().getFullYear() + 1) {
      errors.year = "Année invalide";
    }

    // Mileage
    const mileage = Number(body.mileage);
    if (body.mileage === undefined || body.mileage === "" || isNaN(mileage) || mileage < 0) {
      errors.mileage = "Kilométrage invalide";
    }

    // Fuel
    if (!body.fuel || !VALID_FUELS.includes(body.fuel)) {
      errors.fuel = "Carburant requis";
    }

    // Gearbox
    if (!body.gearbox || !VALID_GEARBOXES.includes(body.gearbox)) {
      errors.gearbox = "Boîte de vitesses requise";
    }

    // last_inspection_date validation
    let lastInspectionDate: string | null = null;
    if (body.last_inspection_date !== undefined && body.last_inspection_date !== null && body.last_inspection_date !== "") {
      const dateStr = String(body.last_inspection_date);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
        errors.last_inspection_date = "Invalid date format (YYYY-MM-DD)";
      } else {
        lastInspectionDate = dateStr;
      }
    }

    // Terms
    if (body.accept_terms !== true) {
      errors.accept_terms = "Vous devez accepter les conditions";
    }
    if (body.consent_contact !== true) {
      errors.consent_contact = "Vous devez consentir à être contacté";
    }

    // Urgency
    const urgency_to_sell: UrgencyToSell = body.urgency_to_sell && VALID_URGENCIES.includes(body.urgency_to_sell)
      ? body.urgency_to_sell
      : "just_checking";

    if (Object.keys(errors).length > 0) {
      return res.status(400).json({ errors });
    }

    // Create fingerprint for duplicate detection
    const normalize = (s: string | undefined | null) =>
      (s || "").trim().toLowerCase().replace(/\s+/g, " ").replace(/[^a-z0-9 ]/g, "");
    const fpParts = [
      normalize(body.brand),
      normalize(body.model),
      String(year),
      String(mileage),
      normalize(body.canton),
      normalize(body.email),
      normalize(body.phone),
    ];
    const fpString = fpParts.join("|");
    const ai_fingerprint = createHash("sha256").update(fpString).digest("hex").slice(0, 16);

    // Check for existing AI estimate with same fingerprint
    const existingSubs = listSubmissions();
    const duplicate = existingSubs.find(
      (s) => s.ai_fingerprint === ai_fingerprint && s.ai_estimate_min_chf != null
    );
    if (duplicate) {
      return res.status(429).json({ errors: { global: "AI estimation already used for this vehicle." } });
    }

    try {
      // Compute AI indicative price range
      const currentYear = new Date().getFullYear();
      const age = Math.max(0, currentYear - year);
      const base = 35000;
      const ageFactor = Math.pow(0.88, age);
      const mileagePenalty = mileage * 0.03;
      const raw = Math.max(1000, base * ageFactor - mileagePenalty);
      const rounded = Math.round(raw / 100) * 100;
      const ai_estimate_min_chf = Math.round((rounded * 0.92) / 100) * 100;
      const ai_estimate_max_chf = Math.round((rounded * 1.08) / 100) * 100;
      const valuation_track = "ai_free" as const;

      const submission = createSubmission({
        seller_name: body.seller_name.trim(),
        phone: body.phone?.trim() || "",
        email: body.email?.trim() || "",
        canton: body.canton.trim(),
        brand: body.brand.trim(),
        model: body.model.trim(),
        year,
        mileage,
        fuel: body.fuel,
        gearbox: body.gearbox,
        expected_price_chf: body.expected_price_chf ? Number(body.expected_price_chf) : null,
        notes: body.notes?.trim() || null,
        last_inspection_date: lastInspectionDate,
        ai_estimate_min_chf,
        ai_estimate_max_chf,
        valuation_track,
        urgency_to_sell,
        ai_fingerprint,
      });

      return res.status(200).json({
        id: submission.id,
        ai_estimate_min_chf,
        ai_estimate_max_chf,
        valuation_track,
      });
    } catch {
      return res.status(500).json({ error: "storage_failed" });
    }
  });

  // Admin login
  app.post("/api/admin/login", (req, res) => {
    const { password } = req.body || {};
    if (checkPassword(password)) {
      setAdminCookie(res);
      return res.status(200).json({ ok: true });
    }
    return res.status(401).json({ ok: false });
  });

  // Admin logout
  app.post("/api/admin/logout", (req, res) => {
    clearAdminCookie(res);
    return res.status(200).json({ ok: true });
  });

  // Admin list submissions
  app.get("/api/admin/submissions", (req, res) => {
    if (!requireAdmin(req, res)) return;
    const submissions = listSubmissions();
    return res.status(200).json(submissions);
  });

  // Admin get single submission
  app.get("/api/admin/submissions/:id", (req, res) => {
    if (!requireAdmin(req, res)) return;
    const submission = getSubmission(req.params.id);
    if (!submission) {
      return res.status(404).json({ error: "not_found" });
    }
    return res.status(200).json(submission);
  });

  // Admin update submission
  app.post("/api/admin/submissions/:id", (req, res) => {
    if (!requireAdmin(req, res)) return;

    const existing = getSubmission(req.params.id);
    if (!existing) {
      return res.status(404).json({ error: "not_found" });
    }

    const body = req.body || {};
    const errors: Record<string, string> = {};
    const patch: { status?: Status; internal_notes?: string | null; indicative_offer_chf?: number | null } = {};

    // Validate status
    if (body.status !== undefined) {
      if (!VALID_STATUSES.includes(body.status)) {
        errors.status = "Invalid status";
      } else {
        patch.status = body.status;
      }
    }

    // Validate internal_notes
    if (body.internal_notes !== undefined) {
      if (body.internal_notes !== null && typeof body.internal_notes !== "string") {
        errors.internal_notes = "Must be string or null";
      } else {
        patch.internal_notes = body.internal_notes;
      }
    }

    // Validate indicative_offer_chf
    if (body.indicative_offer_chf !== undefined) {
      if (body.indicative_offer_chf !== null) {
        const val = Number(body.indicative_offer_chf);
        if (isNaN(val) || val < 0) {
          errors.indicative_offer_chf = "Must be positive number or null";
        } else {
          patch.indicative_offer_chf = val;
        }
      } else {
        patch.indicative_offer_chf = null;
      }
    }

    if (Object.keys(errors).length > 0) {
      return res.status(400).json({ errors });
    }

    updateSubmission(req.params.id, patch);
    return res.status(200).json({ ok: true });
  });

  // Admin download submission PDF
  app.get("/api/admin/submissions/:id/pdf", async (req, res) => {
    if (!requireAdmin(req, res)) return;

    const submission = getSubmission(req.params.id);
    if (!submission) {
      return res.status(404).json({ error: "not_found" });
    }

    try {
      const pdfBuffer = await buildSubmissionPdf(submission);
      res.setHeader("Content-Type", "application/pdf");
      res.setHeader("Content-Disposition", `attachment; filename="AutoEvalSwiss_${submission.id}.pdf"`);
      return res.send(pdfBuffer);
    } catch {
      return res.status(500).json({ error: "pdf_generation_failed" });
    }
  });

  // Admin download all photos as ZIP
  app.get("/api/admin/submissions/:id/photos.zip", (req, res) => {
    if (!requireAdmin(req, res)) return;

    const submission = getSubmission(req.params.id);
    if (!submission) {
      return res.status(404).json({ error: "not_found" });
    }

    const imageMimes = ["image/jpeg", "image/png", "image/webp"];
    const imageKinds: FileKind[] = ["registration_photo", "vehicle_photo"];

    const imageFiles = (submission.files || []).filter(
      (f) => imageMimes.includes(f.mime) && imageKinds.includes(f.kind)
    );

    if (imageFiles.length === 0) {
      return res.status(404).json({ error: "no_images" });
    }

    res.setHeader("Content-Type", "application/zip");
    res.setHeader("Content-Disposition", `attachment; filename="AutoEvalSwiss_${submission.id}_photos.zip"`);

    const archive = archiver("zip", { zlib: { level: 5 } });
    archive.on("error", () => {
      res.status(500).end();
    });
    archive.pipe(res);

    const allowedBase = resolve(process.cwd(), "server", "storage", "uploads", req.params.id);

    for (const file of imageFiles) {
      const normalizedPath = normalize(resolve(file.path));
      if (normalizedPath.startsWith(allowedBase) && existsSync(normalizedPath)) {
        archive.file(normalizedPath, { name: file.name });
      }
    }

    archive.finalize();
  });

  // Admin view/download uploaded file by fileId
  app.get("/api/admin/submissions/:id/files/:fileId", (req, res) => {
    if (!requireAdmin(req, res)) return;

    const submission = getSubmission(req.params.id);
    if (!submission) {
      return res.status(404).json({ error: "not_found" });
    }

    const fileRef = submission.files?.find((f) => f.id === req.params.fileId);
    if (!fileRef) {
      return res.status(404).json({ error: "file_not_found" });
    }

    const allowedBase = resolve(process.cwd(), "server", "storage", "uploads", req.params.id);
    const normalizedPath = normalize(resolve(fileRef.path));
    if (!normalizedPath.startsWith(allowedBase)) {
      return res.status(400).json({ error: "invalid_path" });
    }

    if (!existsSync(normalizedPath)) {
      return res.status(404).json({ error: "file_not_found" });
    }

    const contentType = fileRef.mime || "application/octet-stream";
    res.setHeader("Content-Type", contentType);

    // Force download if ?download=1 query parameter is present
    const forceDownload = req.query.download === "1";

    if (forceDownload || contentType === "application/pdf") {
      res.setHeader("Content-Disposition", `attachment; filename="${fileRef.name}"`);
    } else {
      res.setHeader("Content-Disposition", `inline; filename="${fileRef.name}"`);
    }

    const stream = createReadStream(normalizedPath);
    stream.pipe(res);
  });

  // Public endpoint: request expert offer
  app.post("/api/submissions/:id/expert", (req, res) => {
    const submission = getSubmission(req.params.id);
    if (!submission) {
      return res.status(404).json({ error: "not_found" });
    }
    updateSubmission(req.params.id, {
      expert_requested: true,
      expert_requested_at: new Date().toISOString(),
    } as any);
    return res.status(200).json({ ok: true });
  });

  // File upload for submissions
  app.post("/api/submissions/:id/upload", (req, res) => {
    const submissionId = req.params.id;
    const submission = getSubmission(submissionId);
    if (!submission) {
      return res.status(404).json({ error: "not_found" });
    }

    const uploadDir = resolve(process.cwd(), "server", "storage", "uploads", submissionId);
    if (!existsSync(uploadDir)) {
      mkdirSync(uploadDir, { recursive: true });
    }

    const multerStorage = multer.diskStorage({
      destination: (_req, _file, cb) => {
        cb(null, uploadDir);
      },
      filename: (_req, file, cb) => {
        const timestamp = Date.now();
        const sanitized = sanitizeFilename(file.originalname);
        cb(null, `${timestamp}_${sanitized}`);
      },
    });

    const upload = multer({
      storage: multerStorage,
      limits: {
        fileSize: MAX_FILE_SIZE,
        files: MAX_FILES,
      },
      fileFilter: (_req, file, cb) => {
        const kind = _req.body?.kind as string;
        if (kind === "registration_pdf") {
          if (file.mimetype !== "application/pdf") {
            cb(new Error("Only PDF allowed for registration_pdf"));
            return;
          }
        } else if (kind === "registration_photo" || kind === "vehicle_photo") {
          if (!file.mimetype.startsWith("image/")) {
            cb(new Error("Only images allowed for photo uploads"));
            return;
          }
        }
        cb(null, true);
      },
    }).array("files", MAX_FILES);

    upload(req, res, (err) => {
      if (err) {
        if (err instanceof multer.MulterError) {
          if (err.code === "LIMIT_FILE_SIZE") {
            return res.status(400).json({ error: "invalid_request", message: "File too large (max 8MB)" });
          }
          if (err.code === "LIMIT_FILE_COUNT") {
            return res.status(400).json({ error: "invalid_request", message: "Too many files (max 10)" });
          }
        }
        return res.status(400).json({ error: "invalid_request", message: err.message });
      }

      const kind = req.body?.kind as string;
      if (!kind || !VALID_KINDS.includes(kind as FileKind)) {
        return res.status(400).json({ error: "invalid_request", message: "kind must be registration_photo, registration_pdf, or vehicle_photo" });
      }

      const files = req.files as Express.Multer.File[];
      if (!files || files.length === 0) {
        return res.status(400).json({ error: "invalid_request", message: "No files provided" });
      }

      const fileRefs: FileRef[] = files.map((f) => ({
        id: crypto.randomUUID(),
        kind: kind as FileKind,
        name: f.originalname,
        mime: f.mimetype,
        size: f.size,
        path: f.path,
        created_at: new Date().toISOString(),
      }));

      try {
        const updated = addFiles(submissionId, fileRefs);
        if (!updated) {
          return res.status(500).json({ error: "storage_failed" });
        }
        return res.status(200).json({ ok: true, files: fileRefs });
      } catch {
        return res.status(500).json({ error: "storage_failed" });
      }
    });
  });

  return httpServer;
}
