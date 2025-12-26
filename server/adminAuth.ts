import { createHmac } from "crypto";
import type { Request, Response } from "express";

const COOKIE_NAME = "admin_session";
const COOKIE_VALUE = "authed";

function getSecret(): string {
  return process.env.ADMIN_SESSION_SECRET || "dev-secret-change-me";
}

function getPassword(): string {
  return process.env.ADMIN_PASSWORD || "admin";
}

export function sign(value: string): string {
  const hmac = createHmac("sha256", getSecret());
  hmac.update(value);
  return value + "." + hmac.digest("hex");
}

export function verify(cookieValue: string): boolean {
  if (!cookieValue || typeof cookieValue !== "string") return false;
  const parts = cookieValue.split(".");
  if (parts.length !== 2) return false;
  const [value] = parts;
  const expected = sign(value);
  return cookieValue === expected;
}

export function checkPassword(password: string): boolean {
  return password === getPassword();
}

export function setAdminCookie(res: Response): void {
  const signed = sign(COOKIE_VALUE);
  res.cookie(COOKIE_NAME, signed, {
    httpOnly: true,
    sameSite: "lax",
    maxAge: 24 * 60 * 60 * 1000, // 1 day
  });
}

export function clearAdminCookie(res: Response): void {
  res.clearCookie(COOKIE_NAME);
}

function parseCookies(req: Request): Record<string, string> {
  const header = req.headers.cookie || "";
  const cookies: Record<string, string> = {};
  header.split(";").forEach((pair) => {
    const idx = pair.indexOf("=");
    if (idx > 0) {
      const key = pair.substring(0, idx).trim();
      const val = pair.substring(idx + 1).trim();
      cookies[key] = decodeURIComponent(val);
    }
  });
  return cookies;
}

export function requireAdmin(req: Request, res: Response): boolean {
  const cookies = parseCookies(req);
  const cookie = cookies[COOKIE_NAME];
  if (!verify(cookie)) {
    res.status(401).json({ error: "unauthorized" });
    return false;
  }
  return true;
}
