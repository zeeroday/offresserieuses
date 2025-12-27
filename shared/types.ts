export type Status = "new" | "reviewing" | "offered" | "rejected";

export type Fuel = "essence" | "diesel" | "hybride" | "électrique" | "autre";

export type UrgencyToSell = "asap_7d" | "weeks_2_4" | "no_rush" | "just_checking";

export type Gearbox = "manuelle" | "automatique";

export type FileKind = "registration_photo" | "registration_pdf" | "vehicle_photo";

export interface FileRef {
  id: string;
  kind: FileKind;
  name: string;
  mime: string;
  size: number;
  path: string;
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
  ai_estimate_min_chf?: number | null;
  ai_estimate_max_chf?: number | null;
  valuation_track?: "ai_free" | "expert_24h" | null;
  expert_requested?: boolean | null;
  expert_requested_at?: string | null;
  urgency_to_sell?: UrgencyToSell | null;
  ai_fingerprint?: string | null;
  files?: FileRef[];
}
