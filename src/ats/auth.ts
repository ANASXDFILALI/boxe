// ─── Authentification PIN ─────────────────────────────────────────────────────

const SESSION_KEY  = 'ats_authenticated';
const PIN_HASH_KEY = 'ats_pin_hash';
const DEFAULT_PIN  = '9BOX2025';

async function sha256(msg: string): Promise<string> {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(msg));
  return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('');
}

async function ensureHash(): Promise<string> {
  let hash = localStorage.getItem(PIN_HASH_KEY);
  if (!hash) {
    hash = await sha256(DEFAULT_PIN);
    localStorage.setItem(PIN_HASH_KEY, hash);
  }
  return hash;
}

export function isAuthenticated(): boolean {
  return sessionStorage.getItem(SESSION_KEY) === 'true';
}

export async function login(pin: string): Promise<boolean> {
  const stored  = await ensureHash();
  const attempt = await sha256(pin);
  if (attempt !== stored) return false;
  sessionStorage.setItem(SESSION_KEY, 'true');
  return true;
}

export function logout(): void {
  sessionStorage.removeItem(SESSION_KEY);
}

export async function changePin(current: string, next: string): Promise<boolean> {
  const stored  = await ensureHash();
  const attempt = await sha256(current);
  if (attempt !== stored) return false;
  localStorage.setItem(PIN_HASH_KEY, await sha256(next));
  return true;
}
