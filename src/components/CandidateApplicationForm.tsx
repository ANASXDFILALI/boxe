import { useState, useRef } from 'react';
import { X, Upload, FileText, CheckCircle, Loader, Sparkles } from 'lucide-react';
import { submitApplication } from '../ats/ats-service';
import { extractTextFromPDF } from '../ats/pdf-parser';
import { extractEmail, extractPhone } from '../ats/extractors';

// ─── Palette (identique site 9BOX) ───────────────────────────────────────────
const NAVY  = '#2d3390';
const TEAL  = '#1a6b8a';
const LGRAY = '#f5f6fa';
const MGRAY = '#e4e6f0';
const DGRAY = '#4a4a5a';

const inp: React.CSSProperties = {
  width: '100%', padding: '11px 14px', borderRadius: 8,
  border: `1.5px solid ${MGRAY}`, fontFamily: 'inherit',
  fontSize: '0.95rem', outline: 'none', boxSizing: 'border-box' as const,
  transition: 'border-color 0.2s',
};
const label: React.CSSProperties = {
  display: 'block', fontSize: '0.8rem', fontWeight: 600,
  color: DGRAY, marginBottom: 5,
};

interface Props {
  /** Poste pré-rempli (ex. cliqué depuis une fiche poste) */
  prefilledPosition?: string;
  /** ID de la campagne ATS à lier à la candidature */
  campaignId?: number;
  onClose: () => void;
}

type Step = 'form' | 'loading' | 'success';

export default function CandidateApplicationForm({ prefilledPosition = '', campaignId, onClose }: Props) {
  const [step,     setStep    ] = useState<Step>('form');
  const [progress, setProgress] = useState('');
  const [error,    setError   ] = useState('');

  const [form, setForm] = useState({
    name:     '',
    email:    '',
    phone:    '',
    position: prefilledPosition,
    message:  '',
  });
  const [file,        setFile       ] = useState<File | null>(null);
  const [extracting,  setExtracting ] = useState(false);
  const [autoFilled,  setAutoFilled ] = useState<Set<string>>(new Set());
  const fileRef = useRef<HTMLInputElement>(null);

  function set(field: keyof typeof form) {
    return (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      setForm(prev => ({ ...prev, [field]: e.target.value }));
      // L'utilisateur a modifié manuellement le champ — retirer le marqueur auto
      setAutoFilled(prev => { const n = new Set(prev); n.delete(field); return n; });
    };
  }

  async function handleFile(f: File | null) {
    if (!f) return;
    if (f.type !== 'application/pdf') {
      setError('Seuls les fichiers PDF sont acceptés.');
      return;
    }
    setError('');
    setFile(f);
    setAutoFilled(new Set());

    // Extraction automatique email / téléphone
    setExtracting(true);
    try {
      const text = await extractTextFromPDF(f);
      if (text) {
        const filled = new Set<string>();
        const email = extractEmail(text);
        const phone = extractPhone(text);
        setForm(prev => {
          const next = { ...prev };
          if (email && !prev.email) { next.email = email; filled.add('email'); }
          if (phone && !prev.phone) { next.phone = phone; filled.add('phone'); }
          return next;
        });
        setAutoFilled(filled);
      }
    } finally {
      setExtracting(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!file) { setError('Veuillez joindre votre CV en PDF.'); return; }
    if (!form.name || !form.email || !form.position) {
      setError('Les champs marqués * sont obligatoires.');
      return;
    }
    setError('');
    setStep('loading');
    try {
      await submitApplication(
        { ...form, file },
        step => setProgress(step),
        campaignId,
      );
      setStep('success');
    } catch (err: any) {
      setError(String(err?.message ?? err));
      setStep('form');
    }
  }

  return (
    <div style={{
      position: 'fixed', inset: 0, background: 'rgba(14,22,64,0.72)',
      zIndex: 3000, display: 'flex', alignItems: 'center', justifyContent: 'center',
      padding: '1rem',
    }}>
      <div style={{
        background: '#fff', borderRadius: 20, maxWidth: 580, width: '100%',
        maxHeight: '92vh', overflowY: 'auto', position: 'relative',
        boxShadow: '0 24px 80px rgba(14,22,64,0.25)',
      }}>
        {/* Header */}
        <div style={{
          background: `linear-gradient(135deg, ${NAVY}, #1a2575)`,
          padding: '1.6rem 2rem', borderRadius: '20px 20px 0 0',
          display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start',
        }}>
          <div>
            <h2 style={{ fontFamily: "'Playfair Display', serif", color: '#fff', margin: 0, fontSize: '1.5rem' }}>
              Soumettre ma candidature
            </h2>
            {prefilledPosition && (
              <p style={{ color: '#6ec6e6', margin: '4px 0 0', fontSize: '0.9rem' }}>
                Poste : {prefilledPosition}
              </p>
            )}
          </div>
          <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 4 }}>
            <X style={{ color: 'rgba(255,255,255,0.6)', width: 22, height: 22 }} />
          </button>
        </div>

        {/* ── LOADING ── */}
        {step === 'loading' && (
          <div style={{ padding: '4rem 2rem', textAlign: 'center' }}>
            <Loader style={{ width: 48, height: 48, color: TEAL, margin: '0 auto 16px', animation: 'spin 1s linear infinite' }} />
            <p style={{ color: DGRAY, fontWeight: 600 }}>{progress || 'Traitement en cours…'}</p>
          </div>
        )}

        {/* ── SUCCESS ── */}
        {step === 'success' && (
          <div style={{ padding: '4rem 2rem', textAlign: 'center' }}>
            <CheckCircle style={{ width: 56, height: 56, color: '#059669', margin: '0 auto 16px' }} />
            <h3 style={{ fontFamily: "'Playfair Display', serif", fontSize: '1.5rem', color: NAVY, marginBottom: '0.8rem' }}>
              Candidature reçue !
            </h3>
            <p style={{ color: DGRAY, maxWidth: 380, margin: '0 auto 2rem' }}>
              Merci <strong>{form.name}</strong>. Votre CV a été enregistré dans notre base de données. Nos consultants l'examineront et vous contacteront si votre profil correspond à une offre.
            </p>
            <button onClick={onClose} style={{ background: TEAL, color: '#fff', border: 'none', padding: '0.8rem 2.5rem', borderRadius: 30, fontWeight: 700, cursor: 'pointer', fontSize: '0.95rem' }}>
              Fermer
            </button>
          </div>
        )}

        {/* ── FORM ── */}
        {step === 'form' && (
          <form onSubmit={handleSubmit} style={{ padding: '2rem' }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
              <div>
                <label style={label}>Nom complet *</label>
                <input value={form.name} onChange={set('name')} placeholder="Mohamed Alami" required style={inp} />
              </div>
              <div>
                <label style={label}>
                  Email *
                  {autoFilled.has('email') && (
                    <span style={{ marginLeft: 6, fontSize: '0.72rem', fontWeight: 700, color: '#059669', display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                      <Sparkles style={{ width: 11, height: 11 }} /> extrait du CV
                    </span>
                  )}
                </label>
                <input type="email" value={form.email} onChange={set('email')} placeholder="m.alami@email.ma" required
                  style={{ ...inp, borderColor: autoFilled.has('email') ? '#86efac' : undefined, background: autoFilled.has('email') ? '#f0fdf4' : undefined }} />
              </div>
              <div>
                <label style={label}>
                  Téléphone
                  {autoFilled.has('phone') && (
                    <span style={{ marginLeft: 6, fontSize: '0.72rem', fontWeight: 700, color: '#059669', display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                      <Sparkles style={{ width: 11, height: 11 }} /> extrait du CV
                    </span>
                  )}
                  {extracting && (
                    <span style={{ marginLeft: 6, fontSize: '0.72rem', color: '#6b7280', display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                      <Loader style={{ width: 11, height: 11, animation: 'spin 1s linear infinite' }} /> lecture…
                    </span>
                  )}
                </label>
                <input type="tel" value={form.phone} onChange={set('phone')} placeholder="+212 6XX XXX XXX"
                  style={{ ...inp, borderColor: autoFilled.has('phone') ? '#86efac' : undefined, background: autoFilled.has('phone') ? '#f0fdf4' : undefined }} />
              </div>
              <div>
                <label style={label}>Poste souhaité *</label>
                <input value={form.position} onChange={set('position')} placeholder="ex. Key Account Manager" required style={inp} />
              </div>
            </div>

            <div style={{ marginBottom: '1rem' }}>
              <label style={label}>Lettre de motivation</label>
              <textarea
                value={form.message}
                onChange={set('message' as any)}
                rows={4}
                placeholder="Décrivez brièvement votre parcours et votre motivation…"
                style={{ ...inp, resize: 'vertical', lineHeight: 1.6 }}
              />
            </div>

            {/* CV Upload */}
            <div style={{ marginBottom: '1.2rem' }}>
              <label style={label}>CV (PDF) *</label>
              {file ? (
                <div style={{
                  display: 'flex', alignItems: 'center', gap: '0.8rem',
                  background: '#f0fdf4', border: '1.5px solid #86efac',
                  borderRadius: 8, padding: '0.8rem 1rem',
                }}>
                  <FileText style={{ width: 20, height: 20, color: '#059669', flexShrink: 0 }} />
                  <span style={{ flex: 1, fontSize: '0.9rem', color: '#065f46', fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{file.name}</span>
                  <span style={{ fontSize: '0.78rem', color: '#6b7280' }}>
                    {(file.size / 1024).toFixed(0)} KB
                  </span>
                  <button type="button" onClick={() => setFile(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 2 }}>
                    <X style={{ width: 15, height: 15, color: '#6b7280' }} />
                  </button>
                </div>
              ) : (
                <div
                  onDragOver={e => { e.preventDefault(); (e.currentTarget as HTMLDivElement).style.borderColor = TEAL; }}
                  onDragLeave={e => { (e.currentTarget as HTMLDivElement).style.borderColor = MGRAY; }}
                  onDrop={e => { e.preventDefault(); (e.currentTarget as HTMLDivElement).style.borderColor = MGRAY; handleFile(e.dataTransfer.files[0]); }}
                  onClick={() => fileRef.current?.click()}
                  style={{
                    border: `2px dashed ${MGRAY}`, borderRadius: 10,
                    padding: '1.8rem', textAlign: 'center', cursor: 'pointer',
                    background: LGRAY, transition: 'border-color 0.2s',
                  }}
                >
                  <Upload style={{ width: 30, height: 30, color: DGRAY, margin: '0 auto 8px' }} />
                  <div style={{ fontWeight: 600, color: DGRAY, fontSize: '0.9rem' }}>Glissez votre CV ici ou cliquez pour sélectionner</div>
                  <div style={{ fontSize: '0.78rem', color: '#9ca3af', marginTop: 3 }}>PDF uniquement</div>
                  <input ref={fileRef} type="file" accept="application/pdf" style={{ display: 'none' }} onChange={e => handleFile(e.target.files?.[0] ?? null)} />
                </div>
              )}
            </div>

            {error && (
              <div style={{ background: '#FEF2F2', border: '1px solid #FECACA', borderRadius: 8, padding: '0.7rem 1rem', color: '#DC2626', fontSize: '0.85rem', marginBottom: '1rem' }}>
                {error}
              </div>
            )}

            <div style={{ display: 'flex', gap: '0.8rem', justifyContent: 'flex-end' }}>
              <button type="button" onClick={onClose}
                style={{ padding: '0.7rem 1.4rem', border: `1px solid ${MGRAY}`, borderRadius: 8, background: '#fff', cursor: 'pointer', color: DGRAY, fontWeight: 600 }}>
                Annuler
              </button>
              <button type="submit"
                style={{ background: `linear-gradient(135deg, ${NAVY}, ${TEAL})`, color: '#fff', border: 'none', padding: '0.7rem 2rem', borderRadius: 8, fontWeight: 700, cursor: 'pointer', fontSize: '0.95rem', boxShadow: '0 4px 14px rgba(45,51,144,0.25)' }}>
                <i className="fas fa-paper-plane" style={{ marginRight: 8 }}></i>
                Envoyer ma candidature
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
