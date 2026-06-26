// ─── IndexedDB — stockage binaire des CVs ────────────────────────────────────
// localStorage est limité à ~5 MB ; IndexedDB gère les PDFs sans limite.

const DB_NAME   = 'ats_cv_files';
const STORE     = 'blobs';
const VERSION   = 1;

function open(): Promise<IDBDatabase> {
  return new Promise((res, rej) => {
    const req = indexedDB.open(DB_NAME, VERSION);
    req.onupgradeneeded = e =>
      (e.target as IDBOpenDBRequest).result.createObjectStore(STORE);
    req.onsuccess = e => res((e.target as IDBOpenDBRequest).result);
    req.onerror   = e => rej((e.target as IDBOpenDBRequest).error);
  });
}

function tx(
  db: IDBDatabase,
  mode: IDBTransactionMode,
  fn: (store: IDBObjectStore) => IDBRequest,
): Promise<any> {
  return new Promise((res, rej) => {
    const t   = db.transaction(STORE, mode);
    const req = fn(t.objectStore(STORE));
    req.onsuccess = () => res(req.result);
    req.onerror   = () => rej(req.error);
  });
}

/** Store base64 string keyed by application id. */
export async function putCV(id: string, base64: string): Promise<void> {
  const db = await open();
  await tx(db, 'readwrite', s => s.put(base64, id));
}

/** Retrieve base64 string (returns null if not found). */
export async function getCV(id: string): Promise<string | null> {
  const db  = await open();
  const val = await tx(db, 'readonly', s => s.get(id));
  return val ?? null;
}

/** Delete CV binary. */
export async function deleteCV(id: string): Promise<void> {
  const db = await open();
  await tx(db, 'readwrite', s => s.delete(id));
}
