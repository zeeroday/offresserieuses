import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { createSubmission, listSubmissions, getSubmission, updateSubmission } from "./storage/store";
import { checkPassword, setAdminCookie, clearAdminCookie, requireAdmin } from "./adminAuth";
import { buildSubmissionPdf } from "./pdf";
import type { Fuel, Gearbox, Status } from "../shared/types";

const VALID_FUELS: Fuel[] = ["essence", "diesel", "hybride", "électrique", "autre"];
const VALID_GEARBOXES: Gearbox[] = ["manuelle", "automatique"];
const VALID_STATUSES: Status[] = ["new", "reviewing", "offered", "rejected"];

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

    if (Object.keys(errors).length > 0) {
      return res.status(400).json({ errors });
    }

    try {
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
      });

      return res.status(200).json({ id: submission.id });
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

  return httpServer;
}
