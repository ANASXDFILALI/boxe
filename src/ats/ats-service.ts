// ─── CV Service — soumission et sauvegarde des candidatures ──────────────────

import { extractEmail, extractPhone, nameFromFilename } from './extractors';
import { extractTextFromPDF, fileToBase64 }             from './pdf-parser';
import { putCV }                                        from './cv-store';
import * as storage                                     from './storage';
import type { ApplicationCV, ParsedCV } from './types';

export type { ApplicationCV, ParsedCV };
export { storage };

// ── Candidature publique (formulaire) ────────────────────────────────────────

export interface SubmitApplicationInput {
  name: string; email: string; phone: string;
  position: string; message: string; file: File;
}

export async function submitApplication(
  input: SubmitApplicationInput,
  onProgress?: (step: string) => void,
  campaignId?: number,
): Promise<ApplicationCV> {
  onProgress?.('Lecture du PDF…');
  const [text, base64] = await Promise.all([
    extractTextFromPDF(input.file),
    fileToBase64(input.file),
  ]);
  onProgress?.('Enregistrement…');
  const app = storage.createApplication({
    name:        input.name.trim(),
    email:       input.email.trim().toLowerCase(),
    phone:       input.phone.trim(),
    position:    input.position.trim(),
    message:     input.message.trim(),
    filename:    input.file.name,
    cvText:      text,
    submittedAt: new Date().toISOString(),
    source:      'online_form',
  });
  await putCV(app.id, base64);
  if (campaignId !== undefined) {
    storage.markApplicationRanked(app.id, campaignId);
  }
  return app;
}

// ── Upload manuel (import batch) ──────────────────────────────────────────────

export interface ProgressCallback {
  (done: number, total: number, filename: string): void;
}

export async function parseManualUploads(
  files: File[],
  onProgress?: ProgressCallback,
): Promise<ParsedCV[]> {
  const results: ParsedCV[] = [];
  for (let i = 0; i < files.length; i++) {
    const file = files[i];
    onProgress?.(i, files.length, file.name);
    const [text, base64] = await Promise.all([
      extractTextFromPDF(file),
      fileToBase64(file),
    ]);
    results.push({ file, text, base64 });
  }
  onProgress?.(files.length, files.length, '');
  return results;
}

export async function saveManualUpload(parsed: ParsedCV): Promise<ApplicationCV> {
  const app = storage.createApplication({
    name:        nameFromFilename(parsed.file.name),
    email:       parsed.text ? extractEmail(parsed.text) : '',
    phone:       parsed.text ? extractPhone(parsed.text) : '',
    position: '', message: '',
    filename:    parsed.file.name,
    cvText:      parsed.text,
    submittedAt: new Date().toISOString(),
    source:      'manual_upload',
  });
  await putCV(app.id, parsed.base64);
  return app;
}

export { extractEmail, extractPhone, nameFromFilename } from './extractors';
