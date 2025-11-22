import { sendOtpEmail } from "@/lib/email";

const AUTH_KEY = "auth:isAuthenticated";
const OTP_STORE_KEY = "auth:otpStore";

export function isAuthenticated(): boolean {
  try {
    return localStorage.getItem(AUTH_KEY) === "true";
  } catch {
    return false;
  }
}

export function login(email: string, password: string): { ok: boolean; message?: string } {
  if (!email || !password) {
    return { ok: false, message: "Please enter both email and password" };
  }
  try {
    localStorage.setItem(AUTH_KEY, "true");
  } catch {}
  return { ok: true };
}

export function logout() {
  try {
    localStorage.removeItem(AUTH_KEY);
  } catch {}
}

function generateOtp(): string {
  return String(Math.floor(100000 + Math.random() * 900000));
}

function loadOtpStore(): Record<string, { code: string; expiresAt: number }> {
  try {
    const raw = localStorage.getItem(OTP_STORE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function saveOtpStore(store: Record<string, { code: string; expiresAt: number }>) {
  try {
    localStorage.setItem(OTP_STORE_KEY, JSON.stringify(store));
  } catch {}
}

export async function sendOtp(identifier: string): Promise<{ ok: boolean; message?: string }> {
  const trimmed = identifier.trim();
  if (!trimmed) return { ok: false, message: "Enter your email" };
  const isEmail = /@/.test(trimmed);
  if (!isEmail) return { ok: false, message: "Only email OTP is supported in this demo" };

  const code = generateOtp();
  const expiresAt = Date.now() + 5 * 60 * 1000;
  const store = loadOtpStore();
  store[trimmed.toLowerCase()] = { code, expiresAt };
  saveOtpStore(store);

  try {
    await sendOtpEmail(trimmed, code);
    return { ok: true };
  } catch (e: any) {
    // Dev fallback: allow login testing without EmailJS OTP template
    return { ok: true, message: `Dev-only: OTP is ${code}` };
  }
}

export function verifyOtp(identifier: string, code: string): { ok: boolean; message?: string } {
  const trimmed = identifier.trim().toLowerCase();
  if (!trimmed || !code) return { ok: false, message: "Enter email and OTP" };
  const store = loadOtpStore();
  const entry = store[trimmed];
  if (!entry) return { ok: false, message: "No OTP requested for this email" };
  if (Date.now() > entry.expiresAt) {
    delete store[trimmed];
    saveOtpStore(store);
    return { ok: false, message: "OTP expired" };
  }
  if (entry.code !== code.trim()) return { ok: false, message: "Invalid OTP" };

  try {
    localStorage.setItem(AUTH_KEY, "true");
  } catch {}
  delete store[trimmed];
  saveOtpStore(store);
  return { ok: true };
}
