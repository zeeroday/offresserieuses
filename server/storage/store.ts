import { readFileSync, writeFileSync, existsSync, mkdirSync, renameSync } from "fs";
import { resolve, dirname } from "path";
import type { Submission, FileRef } from "../../shared/types";

const DATA_PATH = resolve(process.cwd(), "server", "storage", "submissions.json");

function ensureDir() {
  const dir = dirname(DATA_PATH);
  if (!existsSync(dir)) {
    mkdirSync(dir, { recursive: true });
  }
}

function readData(): Submission[] {
  ensureDir();
  if (!existsSync(DATA_PATH)) {
    return [];
  }
  try {
    const raw = readFileSync(DATA_PATH, "utf-8").trim();
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed;
  } catch {
    return [];
  }
}

function writeData(data: Submission[]) {
  ensureDir();
  const json = JSON.stringify(data, null, 2) + "\n";
  const tmpPath = DATA_PATH + ".tmp";
  writeFileSync(tmpPath, json, "utf-8");
  renameSync(tmpPath, DATA_PATH);
}

export function listSubmissions(): Submission[] {
  const data = readData();
  return data.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
}

export function getSubmission(id: string): Submission | undefined {
  const data = readData();
  return data.find((s) => s.id === id);
}

export function createSubmission(input: Omit<Submission, "id" | "created_at" | "status" | "internal_notes" | "indicative_offer_chf" | "files">): Submission {
  const data = readData();
  const submission: Submission = {
    ...input,
    id: crypto.randomUUID(),
    created_at: new Date().toISOString(),
    status: "new",
    internal_notes: null,
    indicative_offer_chf: null,
    files: [],
  };
  data.push(submission);
  writeData(data);
  return submission;
}

export function updateSubmission(id: string, patch: Partial<Submission>): Submission | undefined {
  const data = readData();
  const index = data.findIndex((s) => s.id === id);
  if (index === -1) return undefined;
  data[index] = { ...data[index], ...patch };
  writeData(data);
  return data[index];
}

export function addFiles(submissionId: string, newFiles: FileRef[]): Submission | null {
  const data = readData();
  const index = data.findIndex((s) => s.id === submissionId);
  if (index === -1) return null;
  if (!data[index].files) {
    data[index].files = [];
  }
  data[index].files!.push(...newFiles);
  writeData(data);
  return data[index];
}
