export type Status = "new" | "reviewing" | "offered" | "rejected";

export type Fuel = "essence" | "diesel" | "hybride" | "électrique" | "autre";

export type Gearbox = "manuelle" | "automatique";

export type FileKind = "carte_grise" | "photo" | "pdf";

export interface FileRef {
  id: string;
  submission_id: string;
  kind: FileKind;
  url: string;
  created_at: string;
}

export interface Submission {
  id: string;
  created_at: string;
  status: Status;
  seller_name: string;
  phone: string;
  email: string;
  canton: string;
  brand: string;
  model: string;
  year: number;
  mileage: number;
  fuel: Fuel;
  gearbox: Gearbox;
  expected_price_chf?: number | null;
  notes?: string | null;
  internal_notes?: string | null;
  indicative_offer_chf?: number | null;
  last_inspection_date?: string | null;
  files?: FileRef[];
}
