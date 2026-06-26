// ─── Browser-side PDF Text Extraction ────────────────────────────────────────
// Uses pdfjs-dist (same library as PyMuPDF's text layer equivalent).
// The worker src is loaded from CDN to avoid Vite/bundler complexity.

import type { PDFDocumentProxy, TextItem } from 'pdfjs-dist/types/src/display/api';

let _lib: typeof import('pdfjs-dist') | null = null;

async function lib() {
  if (!_lib) {
    _lib = await import('pdfjs-dist');
    // Use CDN worker — avoids Vite worker bundling issues
    (_lib as any).GlobalWorkerOptions.workerSrc =
      `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${_lib.version}/pdf.worker.min.js`;
  }
  return _lib;
}

/** Extract all text from a PDF File object. Returns null on failure. */
export async function extractTextFromPDF(file: File): Promise<string | null> {
  try {
    const pdfjs = await lib();
    const buffer = await file.arrayBuffer();
    const doc: PDFDocumentProxy = await pdfjs.getDocument({ data: buffer }).promise;
    const pages: string[] = [];
    for (let i = 1; i <= doc.numPages; i++) {
      const page   = await doc.getPage(i);
      const content = await page.getTextContent();
      const line = (content.items as TextItem[]).map(item => item.str).join(' ');
      pages.push(line);
    }
    const text = pages.join('\n').trim();
    return text.length > 10 ? text : null;
  } catch {
    return null;
  }
}

/** Read a File as a base64 string (for iframe PDF preview). */
export function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload  = () => resolve((reader.result as string).split(',')[1]);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}
