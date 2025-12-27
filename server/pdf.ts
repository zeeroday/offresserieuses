import PDFDocument from "pdfkit";
import { existsSync, readFileSync } from "fs";
import type { Submission, FileRef } from "../shared/types";

const FUEL_MAP: Record<string, string> = {
  essence: "Gasoline",
  diesel: "Diesel",
  hybride: "Hybrid",
  électrique: "Electric",
  electrique: "Electric",
  autre: "Other",
};

const GEARBOX_MAP: Record<string, string> = {
  manuelle: "Manual",
  automatique: "Automatic",
};

const STATUS_MAP: Record<string, string> = {
  new: "New",
  reviewing: "Reviewing",
  offered: "Offered",
  rejected: "Rejected",
};

function normalizeFuel(fuel: string): string {
  return FUEL_MAP[fuel.toLowerCase()] || fuel;
}

function normalizeGearbox(gearbox: string): string {
  return GEARBOX_MAP[gearbox.toLowerCase()] || gearbox;
}

function normalizeStatus(status: string): string {
  return STATUS_MAP[status.toLowerCase()] || status;
}

function isSupportedImage(mime: string): boolean {
  const supported = ["image/jpeg", "image/jpg", "image/png"];
  return supported.includes(mime.toLowerCase());
}

function groupFilesByKind(files: FileRef[] | undefined): { registration_photo: FileRef[]; registration_pdf: FileRef[]; vehicle_photo: FileRef[] } {
  const grouped = {
    registration_photo: [] as FileRef[],
    registration_pdf: [] as FileRef[],
    vehicle_photo: [] as FileRef[],
  };
  if (!files) return grouped;
  for (const f of files) {
    if (grouped[f.kind]) {
      grouped[f.kind].push(f);
    }
  }
  return grouped;
}

export function buildSubmissionPdf(submission: Submission): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: "A4", margin: 50 });
    const chunks: Buffer[] = [];

    doc.on("data", (chunk: Buffer) => chunks.push(chunk));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);

    const val = (v: string | number | null | undefined): string => {
      if (v === null || v === undefined || v === "") return "-";
      return String(v);
    };

    const emVal = (v: string | number | null | undefined): string => {
      if (v === null || v === undefined || v === "") return "—";
      return String(v);
    };

    const formatDate = (iso: string): string => {
      try {
        return new Date(iso).toLocaleString("en-GB");
      } catch {
        return iso;
      }
    };

    doc.fontSize(20).text("AutoEvalSwiss — Vehicle Dossier", { align: "center" });
    doc.moveDown(0.3);
    doc.fontSize(10).fillColor("#666").text("Operated by TED Automobile (Switzerland)", { align: "center" });
    doc.fillColor("#000");
    doc.moveDown(1.5);

    doc.fontSize(9).text(`Generated: ${new Date().toLocaleString("en-GB")}`, { align: "right" });
    doc.text(`Submission ID: ${submission.id}`, { align: "right" });
    doc.text(`Created: ${formatDate(submission.created_at)}`, { align: "right" });
    doc.moveDown(1.5);

    doc.fontSize(14).text("Seller", { underline: true });
    doc.moveDown(0.5);
    doc.fontSize(11);
    doc.text(`Name: ${val(submission.seller_name)}`);
    doc.text(`Phone: ${val(submission.phone)}`);
    doc.text(`Email: ${emVal(submission.email)}`);
    doc.text(`Canton: ${val(submission.canton)}`);
    doc.moveDown(1);

    doc.fontSize(14).text("Vehicle", { underline: true });
    doc.moveDown(0.5);
    doc.fontSize(11);
    doc.text(`Brand: ${val(submission.brand)}`);
    doc.text(`Model: ${val(submission.model)}`);
    doc.text(`Year: ${val(submission.year)}`);
    doc.text(`Mileage: ${submission.mileage ? submission.mileage.toLocaleString() + " km" : "-"}`);
    doc.text(`Fuel: ${normalizeFuel(submission.fuel)}`);
    doc.text(`Gearbox: ${normalizeGearbox(submission.gearbox)}`);
    doc.moveDown(1);

    doc.fontSize(14).text("Customer", { underline: true });
    doc.moveDown(0.5);
    doc.fontSize(11);
    doc.text(`Expected Price: ${submission.expected_price_chf ? "CHF " + submission.expected_price_chf.toLocaleString() : "—"}`);
    doc.text(`Notes: ${emVal(submission.notes)}`);
    doc.moveDown(1);

    doc.fontSize(14).text("Internal", { underline: true });
    doc.moveDown(0.5);
    doc.fontSize(11);
    doc.text(`Status: ${normalizeStatus(submission.status)}`);
    doc.text(`Indicative Offer: ${submission.indicative_offer_chf ? "CHF " + submission.indicative_offer_chf.toLocaleString() : "—"}`);
    doc.text(`Expert 24h requested: ${submission.expert_requested ? "Yes" : "No"}${submission.expert_requested_at ? ` (${formatDate(submission.expert_requested_at)})` : ""}`);
    doc.text(`Urgency: ${submission.urgency_to_sell || "-"}`);
    doc.text("Internal Notes:");
    doc.text(emVal(submission.internal_notes));
    doc.moveDown(1);

    const grouped = groupFilesByKind(submission.files);

    doc.fontSize(14).text("Carte grise (PDF)", { underline: true });
    doc.moveDown(0.5);
    doc.fontSize(11);
    if (grouped.registration_pdf.length > 0) {
      for (const file of grouped.registration_pdf) {
        doc.text(`- ${file.name}`);
      }
    } else {
      doc.text("None");
    }
    doc.moveDown(1);

    const embedImage = (file: FileRef, label: string) => {
      if (!isSupportedImage(file.mime)) {
        doc.fontSize(10).fillColor("#999").text(`Image skipped (unsupported format): ${file.name}`);
        doc.fillColor("#000");
        return;
      }
      if (!existsSync(file.path)) {
        doc.fontSize(10).fillColor("#999").text(`Image skipped (file missing): ${file.name}`);
        doc.fillColor("#000");
        return;
      }
      try {
        const imgBuffer = readFileSync(file.path);
        doc.addPage();
        doc.fontSize(12).text(label, { align: "center" });
        doc.moveDown(0.5);
        doc.fontSize(9).text(file.name, { align: "center" });
        doc.moveDown(0.5);
        const pageWidth = doc.page.width - doc.page.margins.left - doc.page.margins.right;
        const maxHeight = doc.page.height - doc.page.margins.top - doc.page.margins.bottom - 80;
        doc.image(imgBuffer, {
          fit: [pageWidth, maxHeight],
          align: "center",
          valign: "top",
        });
      } catch {
        doc.fontSize(10).fillColor("#999").text(`Image skipped (read error): ${file.name}`);
        doc.fillColor("#000");
      }
    };

    const regPhotos = grouped.registration_photo.slice(0, 2);
    if (regPhotos.length > 0) {
      for (let i = 0; i < regPhotos.length; i++) {
        embedImage(regPhotos[i], `Carte grise (${i + 1}/${regPhotos.length})`);
      }
    }

    const vehiclePhotos = grouped.vehicle_photo.slice(0, 6);
    if (vehiclePhotos.length > 0) {
      for (let i = 0; i < vehiclePhotos.length; i++) {
        embedImage(vehiclePhotos[i], `Photo véhicule (${i + 1}/${vehiclePhotos.length})`);
      }
    }

    doc.end();
  });
}
