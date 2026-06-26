// ─── Text Extraction Utilities ────────────────────────────────────────────────
// Mirrors the Python extract_email / extract_phone / extract_name helpers.

export function extractEmail(text: string): string {
  const m = text.match(/[a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,}/);
  return m ? m[0].toLowerCase() : '';
}

export function extractPhone(text: string): string {
  const phoneRe = /(?:(?:\+|00)[1-9]{1,3}[-\s.]?)?(?:\(?\d{2,4}\)?[-\s.]?){1,4}\d{2,4}/g;
  const dateRe  = /^[\d]{1,4}([/\-\.])[\d]{1,2}\1[\d]{1,4}$/;
  const matches = text.match(phoneRe) ?? [];
  for (const raw of matches) {
    const c = raw.trim();
    if (dateRe.test(c)) continue;
    if (/^[\d]{4}-[\d]{4}$/.test(c)) continue;
    if ((c.match(/\d/g) ?? []).length >= 7) return c;
  }
  return '';
}

/** Derive a display name from a CV filename (e.g. "john_doe_cv.pdf" → "John Doe Cv") */
export function nameFromFilename(filename: string): string {
  const stem = filename.replace(/\.[^.]+$/, '').replace(/[_\-]/g, ' ');
  return stem
    .split(/\s+/)
    .map(w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
    .join(' ');
}

// ─── Score Utilities ──────────────────────────────────────────────────────────

export function scoreColor(score: number): string {
  if (score < 0.30) return '#EF4444';
  if (score < 0.50) return '#F59E0B';
  if (score < 0.70) return '#3B82F6';
  return '#10B981';
}

export function scoreLabel(score: number): string {
  if (score < 0.30) return 'Faible';
  if (score < 0.50) return 'Correct';
  if (score < 0.70) return 'Bon';
  return 'Excellent';
}

export function fmt(score: number): string {
  return `${(score * 100).toFixed(0)}%`;
}
