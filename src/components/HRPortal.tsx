import { useState, useEffect, useCallback } from 'react';
import {
  Plus, Trash2, Download, Eye, X, Globe, LogOut, FileText,
  Search, ArrowRight, Edit2, Mail, CheckCheck, Briefcase, Info,
} from 'lucide-react';
import { isAuthenticated, logout } from '../ats/auth';
import PINGate from './PINGate';
import { getCV, deleteCV } from '../ats/cv-store';
import * as storage from '../ats/storage';
import type { ContactMessage } from '../ats/storage';
import type { ApplicationCV, Campaign } from '../ats/types';

// ─── Palette ──────────────────────────────────────────────────────────────────
const NAVY   = '#2d3390';
const TEAL   = '#1a6b8a';
const DARK   = '#0F172A';
const SLATE  = '#64748B';
const LGRAY  = '#F1F5F9';
const BORDER = '#E2E8F0';

const card: React.CSSProperties = {
  background: '#fff', border: `1px solid ${BORDER}`,
  borderRadius: 14, padding: '1.2rem 1.4rem',
  boxShadow: '0 2px 8px rgba(15,23,42,0.05)',
};
const inp: React.CSSProperties = {
  width: '100%', padding: '9px 12px', borderRadius: 8,
  border: `1.5px solid ${BORDER}`, fontFamily: 'inherit',
  fontSize: '0.9rem', outline: 'none', boxSizing: 'border-box' as const,
};
const btnPrimary: React.CSSProperties = {
  background: `linear-gradient(135deg,${NAVY},${TEAL})`, color: '#fff',
  border: 'none', borderRadius: 8, padding: '0.55rem 1.2rem',
  fontWeight: 700, cursor: 'pointer', fontSize: '0.85rem',
};
const btnGhost: React.CSSProperties = {
  background: '#fff', color: SLATE, border: `1px solid ${BORDER}`,
  borderRadius: 8, padding: '0.55rem 1rem', fontWeight: 600,
  cursor: 'pointer', fontSize: '0.82rem',
};

type Tab = 'campagnes' | 'cvs' | 'demandes';

const CONTRACT_TYPES = ['CDI', 'CDD', 'Freelance', 'Télétravail'] as const;

// ─── PDF Viewer ───────────────────────────────────────────────────────────────
function PDFViewer({ appId, filename, onClose }: { appId: string; filename: string; onClose: () => void }) {
  const [b64, setB64] = useState<string | null>(null);
  useEffect(() => { getCV(appId).then(setB64); }, [appId]);
  return (
    <div style={{ border: `1px solid ${BORDER}`, borderRadius: 12, overflow: 'hidden' }}>
      <div style={{ background: DARK, padding: '0.7rem 1rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span style={{ color: '#F8FAFC', fontSize: '0.85rem', fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>📄 {filename}</span>
        <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#94A3B8' }}>
          <X style={{ width: 15, height: 15 }} />
        </button>
      </div>
      {b64
        ? <iframe src={`data:application/pdf;base64,${b64}`} width="100%" height="620px" style={{ display: 'block', border: 'none' }} />
        : <div style={{ padding: '3rem', textAlign: 'center', color: SLATE }}>
            <FileText style={{ width: 36, height: 36, color: BORDER, margin: '0 auto 8px' }} />
            <div style={{ fontSize: '0.85rem' }}>CV non disponible</div>
          </div>}
    </div>
  );
}

// ─── Formulaire Campagne ──────────────────────────────────────────────────────
interface CampaignFormProps {
  existing?: Campaign;
  onSaved: () => void;
  onCancel: () => void;
}

function CampaignForm({ existing, onSaved, onCancel }: CampaignFormProps) {
  const [title,        setTitle       ] = useState(existing?.title        ?? '');
  const [description,  setDescription ] = useState(existing?.description  ?? '');
  const [department,   setDepartment  ] = useState(existing?.department   ?? '');
  const [location,     setLocation    ] = useState(existing?.location     ?? 'Casablanca, Maroc');
  const [contractType, setContractType] = useState(existing?.contractType ?? 'CDI');
  const [salary,       setSalary      ] = useState(existing?.salary       ?? '');
  const [requirements, setRequirements] = useState<string[]>(existing?.requirements?.length ? existing.requirements : ['']);
  const [benefits,     setBenefits    ] = useState<string[]>(existing?.benefits?.length     ? existing.benefits     : ['']);
  const [published,    setPublished   ] = useState(existing?.published    ?? false);
  const [featured,     setFeatured    ] = useState(existing?.featured     ?? false);
  const [error,        setError       ] = useState('');

  const lbl: React.CSSProperties = { fontSize: '0.78rem', fontWeight: 600, color: SLATE, display: 'block', marginBottom: 4 };

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim() || !description.trim()) { setError('Titre et description sont requis.'); return; }
    setError('');
    const data: Partial<Campaign> = {
      title:        title.trim(),
      description:  description.trim(),
      department:   department.trim()   || undefined,
      location:     location.trim()     || undefined,
      contractType: contractType        || undefined,
      salary:       salary.trim()       || undefined,
      requirements: requirements.filter(r => r.trim()),
      benefits:     benefits.filter(b => b.trim()),
      published,
      featured,
    };
    if (existing) {
      storage.updateCampaign(existing.id, data);
    } else {
      storage.createCampaign({
        ...(data as Omit<Campaign, 'id'>),
        target:    1,
        createdAt: new Date().toISOString(),
        workflow:  [],
      });
    }
    onSaved();
  }

  return (
    <form onSubmit={handleSubmit} style={{ ...card, border: `2px solid ${NAVY}`, padding: '1.5rem' }}>
      <div style={{ fontWeight: 700, color: DARK, marginBottom: '1.2rem', display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.95rem' }}>
        <div style={{ width: 4, height: 20, background: `linear-gradient(${NAVY},${TEAL})`, borderRadius: 2 }} />
        {existing ? 'Modifier la campagne' : 'Nouvelle campagne'}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.8rem', marginBottom: '0.8rem' }}>
        <div style={{ gridColumn: '1 / -1' }}>
          <label style={lbl}>Intitulé du poste *</label>
          <input value={title} onChange={e => setTitle(e.target.value)} placeholder="ex. Key Account Manager FMCG" required style={inp} />
        </div>
        <div>
          <label style={lbl}>Département</label>
          <input value={department} onChange={e => setDepartment(e.target.value)} placeholder="ex. Direction Commerciale" style={inp} />
        </div>
        <div>
          <label style={lbl}>Localisation</label>
          <input value={location} onChange={e => setLocation(e.target.value)} placeholder="ex. Casablanca, Maroc" style={inp} />
        </div>
        <div>
          <label style={lbl}>Type de contrat</label>
          <select value={contractType} onChange={e => setContractType(e.target.value)} style={inp}>
            {CONTRACT_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
          </select>
        </div>
        <div>
          <label style={lbl}>Salaire indicatif</label>
          <input value={salary} onChange={e => setSalary(e.target.value)} placeholder="ex. 15 000 – 22 000 MAD" style={inp} />
        </div>
        <div style={{ gridColumn: '1 / -1' }}>
          <label style={lbl}>Description complète *</label>
          <textarea value={description} onChange={e => setDescription(e.target.value)} rows={5}
            placeholder="Décrivez le poste, les responsabilités et le profil recherché…"
            required style={{ ...inp, resize: 'vertical', lineHeight: 1.6 }} />
        </div>
      </div>

      {/* Exigences */}
      <div style={{ marginBottom: '0.8rem' }}>
        <label style={lbl}>Compétences / exigences</label>
        {requirements.map((r, i) => (
          <div key={i} style={{ display: 'flex', gap: 5, marginBottom: 4 }}>
            <input value={r} onChange={e => setRequirements(p => p.map((x, j) => j === i ? e.target.value : x))}
              placeholder={`Exigence ${i + 1}`} style={{ ...inp, flex: 1 }} />
            {requirements.length > 1 && (
              <button type="button" onClick={() => setRequirements(p => p.filter((_, j) => j !== i))}
                style={{ padding: '4px 8px', borderRadius: 6, border: '1px solid #FECACA', background: '#FEF2F2', cursor: 'pointer', color: '#DC2626' }}>×</button>
            )}
          </div>
        ))}
        <button type="button" onClick={() => setRequirements(r => [...r, ''])}
          style={{ fontSize: '0.78rem', color: NAVY, background: 'none', border: 'none', cursor: 'pointer', fontWeight: 600 }}>+ Ajouter</button>
      </div>

      {/* Avantages */}
      <div style={{ marginBottom: '1rem' }}>
        <label style={lbl}>Avantages</label>
        {benefits.map((b, i) => (
          <div key={i} style={{ display: 'flex', gap: 5, marginBottom: 4 }}>
            <input value={b} onChange={e => setBenefits(p => p.map((x, j) => j === i ? e.target.value : x))}
              placeholder={`Avantage ${i + 1}`} style={{ ...inp, flex: 1 }} />
            {benefits.length > 1 && (
              <button type="button" onClick={() => setBenefits(p => p.filter((_, j) => j !== i))}
                style={{ padding: '4px 8px', borderRadius: 6, border: '1px solid #FECACA', background: '#FEF2F2', cursor: 'pointer', color: '#DC2626' }}>×</button>
            )}
          </div>
        ))}
        <button type="button" onClick={() => setBenefits(b => [...b, ''])}
          style={{ fontSize: '0.78rem', color: NAVY, background: 'none', border: 'none', cursor: 'pointer', fontWeight: 600 }}>+ Ajouter</button>
      </div>

      {/* Toggles */}
      <div style={{ display: 'flex', gap: '2rem', padding: '0.8rem 1rem', background: LGRAY, borderRadius: 8, marginBottom: '1rem' }}>
        <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: '0.88rem', fontWeight: 600 }}>
          <input type="checkbox" checked={published} onChange={e => setPublished(e.target.checked)} style={{ width: 16, height: 16, accentColor: '#059669' }} />
          <Globe style={{ width: 14, height: 14, color: published ? '#059669' : SLATE }} />
          Publier sur le site
        </label>
        <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: '0.88rem', fontWeight: 600 }}>
          <input type="checkbox" checked={featured} onChange={e => setFeatured(e.target.checked)} style={{ width: 16, height: 16, accentColor: '#D97706' }} />
          ⭐ À la une
        </label>
      </div>

      {error && (
        <div style={{ background: '#FEF2F2', border: '1px solid #FECACA', borderRadius: 8, padding: '0.6rem 1rem', color: '#DC2626', fontSize: '0.85rem', marginBottom: '0.8rem' }}>{error}</div>
      )}

      <div style={{ display: 'flex', gap: '0.6rem', justifyContent: 'flex-end' }}>
        <button type="button" onClick={onCancel} style={btnGhost}>Annuler</button>
        <button type="submit" style={btnPrimary}>{existing ? '✓ Enregistrer' : '✓ Créer la campagne'}</button>
      </div>
    </form>
  );
}

// ─── Onglet Campagnes ─────────────────────────────────────────────────────────
function CampagnesTab({ onRefresh }: { onRefresh: () => void }) {
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [showForm,  setShowForm ] = useState(false);
  const [editId,    setEditId   ] = useState<number | null>(null);

  const reload = useCallback(() => setCampaigns(storage.listCampaigns()), []);
  useEffect(() => { reload(); }, [reload]);

  function togglePublish(c: Campaign) {
    storage.updateCampaign(c.id, { published: !c.published });
    reload(); onRefresh();
  }
  function del(id: number) {
    if (!confirm('Supprimer cette campagne ? Les CVs liés resteront en base.')) return;
    storage.deleteCampaign(id);
    reload(); onRefresh();
  }
  function openEdit(id: number)  { setEditId(id); setShowForm(true); }
  function openCreate()          { setEditId(null); setShowForm(true); }
  function closeForm()           { setShowForm(false); setEditId(null); }
  function handleSaved()         { closeForm(); reload(); onRefresh(); }

  const editing = editId !== null ? campaigns.find(c => c.id === editId) : undefined;

  const cvCounts = campaigns.reduce<Record<number, number>>((acc, c) => {
    acc[c.id] = storage.listApplications().filter(a => a.campaignIds.includes(c.id)).length;
    return acc;
  }, {});

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h2 style={{ fontSize: '1.5rem', fontWeight: 900, color: DARK, margin: 0 }}>🏢 Campagnes</h2>
          <p style={{ color: SLATE, marginTop: 4, fontSize: '0.88rem' }}>Créez et gérez les offres publiées sur le site.</p>
        </div>
        <button onClick={openCreate} style={{ ...btnPrimary, display: 'flex', alignItems: 'center', gap: 6, padding: '0.65rem 1.2rem' }}>
          <Plus style={{ width: 15, height: 15 }} /> Nouvelle campagne
        </button>
      </div>

      {/* Métriques rapides */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: '0.8rem' }}>
        {[
          { l: 'Total campagnes', v: campaigns.length, c: NAVY },
          { l: 'Publiées',        v: campaigns.filter(c => c.published).length, c: '#059669' },
          { l: 'Brouillons',      v: campaigns.filter(c => !c.published).length, c: SLATE },
        ].map(m => (
          <div key={m.l} style={{ ...card, textAlign: 'center', padding: '0.9rem' }}>
            <div style={{ fontSize: '1.8rem', fontWeight: 800, color: m.c }}>{m.v}</div>
            <div style={{ fontSize: '0.74rem', color: SLATE, marginTop: 2, fontWeight: 500 }}>{m.l}</div>
          </div>
        ))}
      </div>

      {/* Formulaire */}
      {showForm && (
        <CampaignForm existing={editing} onSaved={handleSaved} onCancel={closeForm} />
      )}

      {/* Liste */}
      {campaigns.length === 0 && !showForm ? (
        <div style={{ ...card, textAlign: 'center', padding: '3rem' }}>
          <div style={{ fontSize: '3rem', marginBottom: 12 }}>📋</div>
          <div style={{ fontWeight: 700, color: DARK }}>Aucune campagne</div>
          <div style={{ fontSize: '0.84rem', color: SLATE, marginTop: 5 }}>Créez votre première campagne pour la publier sur le site.</div>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.7rem' }}>
          {campaigns.map(c => (
            <div key={c.id} style={{ ...card, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '1rem' }}>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '0.3rem' }}>
                  <span style={{ fontWeight: 700, color: DARK }}>{c.title}</span>
                  <span style={{ padding: '2px 9px', borderRadius: 99, fontSize: '0.71rem', fontWeight: 700,
                    background: c.published ? '#ECFDF5' : LGRAY,
                    color:      c.published ? '#059669' : SLATE,
                    border:     `1px solid ${c.published ? '#A7F3D0' : BORDER}` }}>
                    {c.published ? '● Publié' : '○ Brouillon'}
                  </span>
                  {c.featured && <span style={{ padding: '2px 8px', borderRadius: 99, fontSize: '0.71rem', fontWeight: 700, background: '#FFFBEB', color: '#D97706', border: '1px solid #FDE68A' }}>⭐ À la une</span>}
                  {c.contractType && <span style={{ padding: '2px 8px', borderRadius: 99, fontSize: '0.71rem', fontWeight: 600, background: '#EFF6FF', color: NAVY, border: `1px solid #BFDBFE` }}>{c.contractType}</span>}
                  <span style={{ padding: '2px 9px', borderRadius: 99, fontSize: '0.71rem', fontWeight: 600, background: cvCounts[c.id] > 0 ? '#F5F3FF' : LGRAY, color: cvCounts[c.id] > 0 ? '#7C3AED' : SLATE }}>
                    {cvCounts[c.id] ?? 0} CV{(cvCounts[c.id] ?? 0) !== 1 ? 's' : ''} reçu{(cvCounts[c.id] ?? 0) !== 1 ? 's' : ''}
                  </span>
                </div>
                <div style={{ fontSize: '0.78rem', color: SLATE, display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
                  {c.department && <span>🏢 {c.department}</span>}
                  {c.location   && <span>📍 {c.location}</span>}
                  {c.salary     && <span>💰 {c.salary}</span>}
                  <span>📅 {c.createdAt.slice(0, 10)}</span>
                </div>
                {c.description && (
                  <p style={{ fontSize: '0.77rem', color: '#6B7280', margin: '0.3rem 0 0', display: '-webkit-box', overflow: 'hidden', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical' as const }}>
                    {c.description}
                  </p>
                )}
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.3rem', flexShrink: 0 }}>
                <button onClick={() => togglePublish(c)}
                  style={{ display: 'flex', alignItems: 'center', gap: 4, padding: '0.35rem 0.7rem', borderRadius: 7, border: `1px solid ${c.published ? '#A7F3D0' : BORDER}`, background: c.published ? '#ECFDF5' : '#fff', cursor: 'pointer', fontSize: '0.75rem', fontWeight: 600, color: c.published ? '#059669' : SLATE, whiteSpace: 'nowrap' as const }}>
                  <Globe style={{ width: 11, height: 11 }} />
                  {c.published ? 'Dépublier' : 'Publier'}
                </button>
                <div style={{ display: 'flex', gap: '0.3rem' }}>
                  <button onClick={() => openEdit(c.id)} title="Modifier"
                    style={{ padding: '0.35rem 0.55rem', borderRadius: 7, border: `1px solid ${BORDER}`, background: '#fff', cursor: 'pointer', color: NAVY }}>
                    <Edit2 style={{ width: 13, height: 13 }} />
                  </button>
                  <button onClick={() => del(c.id)} title="Supprimer"
                    style={{ padding: '0.35rem', borderRadius: 7, border: '1px solid #FECACA', background: '#FEF2F2', cursor: 'pointer', color: '#DC2626' }}>
                    <Trash2 style={{ width: 13, height: 13 }} />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── Onglet CVs reçus ─────────────────────────────────────────────────────────
function CVsTab({ refreshKey }: { refreshKey: number }) {
  const [apps,       setApps      ] = useState<ApplicationCV[]>([]);
  const [campaigns,  setCampaigns ] = useState<Campaign[]>([]);
  const [search,     setSearch    ] = useState('');
  const [campFilter, setCampFilter] = useState<number | 'all'>('all');
  const [viewer,     setViewer    ] = useState<{ id: string; filename: string } | null>(null);

  const reload = useCallback(() => {
    setApps(storage.listApplications());
    setCampaigns(storage.listCampaigns());
  }, []);
  useEffect(() => { reload(); }, [reload, refreshKey]);

  const filtered = apps.filter(a => {
    const matchCamp = campFilter === 'all' || a.campaignIds.includes(campFilter as number);
    const matchSrc  = !search || [a.name, a.email, a.position, a.filename]
      .some(f => f.toLowerCase().includes(search.toLowerCase()));
    return matchCamp && matchSrc;
  });

  async function handleDelete(app: ApplicationCV) {
    if (!confirm(`Supprimer la candidature de ${app.name} ?`)) return;
    storage.deleteApplication(app.id);
    await deleteCV(app.id);
    setApps(prev => prev.filter(a => a.id !== app.id));
    if (viewer?.id === app.id) setViewer(null);
  }

  async function handleDownload(app: ApplicationCV) {
    const b64 = await getCV(app.id);
    if (!b64) return;
    const link = document.createElement('a');
    link.href = `data:application/pdf;base64,${b64}`;
    link.download = app.filename;
    link.click();
  }

  function getCampaignName(app: ApplicationCV): string {
    if (app.campaignIds.length === 0) return 'Candidature spontanée';
    const names = app.campaignIds
      .map(id => campaigns.find(c => c.id === id)?.title)
      .filter(Boolean);
    return names.join(', ') || 'Campagne supprimée';
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      <div>
        <h2 style={{ fontSize: '1.5rem', fontWeight: 900, color: DARK, margin: 0 }}>📥 CVs reçus</h2>
        <p style={{ color: SLATE, marginTop: 4, fontSize: '0.88rem' }}>Tous les CVs soumis via les formulaires de campagne et les candidatures spontanées.</p>
      </div>

      {/* Métriques */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: '0.8rem' }}>
        {[
          { l: 'Total CVs',           v: apps.length,                                              c: NAVY   },
          { l: 'Via campagne',        v: apps.filter(a => a.campaignIds.length > 0).length,        c: '#7C3AED' },
          { l: 'Spontanés',           v: apps.filter(a => a.campaignIds.length === 0).length,      c: TEAL   },
        ].map(m => (
          <div key={m.l} style={{ ...card, textAlign: 'center', padding: '0.9rem' }}>
            <div style={{ fontSize: '1.8rem', fontWeight: 800, color: m.c }}>{m.v}</div>
            <div style={{ fontSize: '0.74rem', color: SLATE, marginTop: 2, fontWeight: 500 }}>{m.l}</div>
          </div>
        ))}
      </div>

      {/* Filtres */}
      <div style={{ display: 'flex', gap: '0.7rem', flexWrap: 'wrap', alignItems: 'center' }}>
        {/* Recherche */}
        <div style={{ position: 'relative', flex: 1, minWidth: 200 }}>
          <Search style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', width: 15, height: 15, color: SLATE }} />
          <input value={search} onChange={e => setSearch(e.target.value)}
            placeholder="Rechercher par nom, email, poste…"
            style={{ ...inp, paddingLeft: 32 }} />
        </div>
        {/* Filtre campagne */}
        <select value={campFilter} onChange={e => setCampFilter(e.target.value === 'all' ? 'all' : parseInt(e.target.value))}
          style={{ ...inp, width: 'auto', minWidth: 180 }}>
          <option value="all">Toutes les campagnes</option>
          <option value={-1}>Candidatures spontanées</option>
          {campaigns.map(c => (
            <option key={c.id} value={c.id}>{c.title}</option>
          ))}
        </select>
      </div>

      {/* Liste + visionneuse */}
      <div style={{ display: 'grid', gridTemplateColumns: viewer ? '1fr 1fr' : '1fr', gap: '1.5rem', alignItems: 'start' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
          {filtered.length === 0 ? (
            <div style={{ ...card, textAlign: 'center', padding: '3rem' }}>
              <FileText style={{ width: 40, height: 40, color: BORDER, margin: '0 auto 10px' }} />
              <div style={{ fontWeight: 600, color: DARK }}>{apps.length === 0 ? 'Aucun CV reçu' : 'Aucun résultat'}</div>
              <div style={{ fontSize: '0.82rem', color: SLATE, marginTop: 5 }}>
                {apps.length === 0 ? 'Les CVs soumis via les formulaires apparaîtront ici.' : 'Modifiez vos filtres.'}
              </div>
            </div>
          ) : filtered.map(app => (
            <div key={app.id} style={{ ...card, padding: '1rem 1.2rem' }}>
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.8rem' }}>
                {/* Avatar */}
                <div style={{ width: 42, height: 42, borderRadius: '50%', background: `linear-gradient(135deg,${NAVY},${TEAL})`, color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: '1.1rem', flexShrink: 0 }}>
                  {app.name.charAt(0).toUpperCase()}
                </div>
                {/* Info */}
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap', marginBottom: 2 }}>
                    <span style={{ fontWeight: 700, color: DARK }}>{app.name}</span>
                    <span style={{ fontSize: '0.72rem', fontWeight: 600, color: '#7C3AED', background: '#F5F3FF', padding: '1px 7px', borderRadius: 99 }}>
                      {getCampaignName(app)}
                    </span>
                    {!app.cvText && <span style={{ fontSize: '0.71rem', color: '#D97706', background: '#FFFBEB', padding: '1px 6px', borderRadius: 99, fontWeight: 600 }}>⚠ PDF scanné</span>}
                  </div>
                  <div style={{ fontSize: '0.8rem', color: SLATE }}>
                    {app.position && <strong style={{ color: NAVY }}>{app.position} · </strong>}
                    {app.email}{app.phone ? ` · ${app.phone}` : ''}
                  </div>
                  {app.message && (
                    <div style={{ fontSize: '0.77rem', color: SLATE, marginTop: 2, fontStyle: 'italic', display: '-webkit-box', overflow: 'hidden', WebkitLineClamp: 1, WebkitBoxOrient: 'vertical' as const }}>
                      "{app.message}"
                    </div>
                  )}
                  <div style={{ fontSize: '0.71rem', color: '#9CA3AF', marginTop: 3 }}>
                    📄 {app.filename} · {new Date(app.submittedAt).toLocaleString('fr-FR')}
                  </div>
                </div>
                {/* Actions */}
                <div style={{ display: 'flex', gap: '0.35rem', flexShrink: 0 }}>
                  <button onClick={() => setViewer(v => v?.id === app.id ? null : { id: app.id, filename: app.filename })} title="Voir CV"
                    style={{ padding: '0.4rem', borderRadius: 7, border: `1px solid ${BORDER}`, background: viewer?.id === app.id ? NAVY : '#fff', cursor: 'pointer', color: viewer?.id === app.id ? '#fff' : SLATE }}>
                    <Eye style={{ width: 14, height: 14 }} />
                  </button>
                  <button onClick={() => handleDownload(app)} title="Télécharger"
                    style={{ padding: '0.4rem', borderRadius: 7, border: `1px solid ${BORDER}`, background: '#fff', cursor: 'pointer', color: SLATE }}>
                    <Download style={{ width: 14, height: 14 }} />
                  </button>
                  <button onClick={() => handleDelete(app)} title="Supprimer"
                    style={{ padding: '0.4rem', borderRadius: 7, border: '1px solid #FECACA', background: '#FEF2F2', cursor: 'pointer', color: '#DC2626' }}>
                    <Trash2 style={{ width: 14, height: 14 }} />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>

        {viewer && (
          <div style={{ position: 'sticky', top: 80 }}>
            <PDFViewer appId={viewer.id} filename={viewer.filename} onClose={() => setViewer(null)} />
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Onglet Demandes reçues ───────────────────────────────────────────────────
type DemandeFilter = 'all' | 'client' | 'info';

function DemandesTab({ onUnreadChange }: { onUnreadChange: () => void }) {
  const [contacts, setContacts] = useState<ContactMessage[]>([]);
  const [filter,   setFilter  ] = useState<DemandeFilter>('all');

  const reload = useCallback(() => setContacts(storage.listContacts()), []);
  useEffect(() => { reload(); }, [reload]);

  const filtered = contacts.filter(c => filter === 'all' || c.type === filter);

  function handleRead(id: string) {
    storage.markContactRead(id);
    reload();
    onUnreadChange();
  }

  function handleDelete(id: string, name: string) {
    if (!confirm(`Supprimer la demande de ${name} ?`)) return;
    storage.deleteContact(id);
    reload();
    onUnreadChange();
  }

  const unread   = contacts.filter(c => !c.read).length;
  const clients  = contacts.filter(c => c.type === 'client').length;
  const infos    = contacts.filter(c => c.type === 'info').length;

  const filterBtnStyle = (active: boolean): React.CSSProperties => ({
    padding: '0.4rem 1rem', borderRadius: 20, border: `1.5px solid ${active ? NAVY : BORDER}`,
    background: active ? NAVY : '#fff', color: active ? '#fff' : SLATE,
    fontWeight: 600, fontSize: '0.8rem', cursor: 'pointer',
  });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      <div>
        <h2 style={{ fontSize: '1.5rem', fontWeight: 900, color: DARK, margin: 0 }}>📬 Demandes reçues</h2>
        <p style={{ color: SLATE, marginTop: 4, fontSize: '0.88rem' }}>
          Demandes clients ("Besoin de talents ?") et demandes d'information soumises via le site.
        </p>
      </div>

      {/* Métriques */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: '0.8rem' }}>
        {[
          { l: 'Total',        v: contacts.length,  c: NAVY,      icon: '📬' },
          { l: 'Non lus',      v: unread,            c: '#DC2626', icon: '🔴' },
          { l: 'Clients',      v: clients,           c: TEAL,      icon: '💼' },
          { l: 'Info',         v: infos,             c: '#7C3AED', icon: 'ℹ️' },
        ].map(m => (
          <div key={m.l} style={{ ...card, textAlign: 'center', padding: '0.9rem' }}>
            <div style={{ fontSize: '1.4rem', marginBottom: 2 }}>{m.icon}</div>
            <div style={{ fontSize: '1.6rem', fontWeight: 800, color: m.c }}>{m.v}</div>
            <div style={{ fontSize: '0.74rem', color: SLATE, marginTop: 2, fontWeight: 500 }}>{m.l}</div>
          </div>
        ))}
      </div>

      {/* Filtres */}
      <div style={{ display: 'flex', gap: '0.5rem' }}>
        <button style={filterBtnStyle(filter === 'all')}    onClick={() => setFilter('all')}>Tous ({contacts.length})</button>
        <button style={filterBtnStyle(filter === 'client')} onClick={() => setFilter('client')}>💼 Clients ({clients})</button>
        <button style={filterBtnStyle(filter === 'info')}   onClick={() => setFilter('info')}>ℹ️ Info ({infos})</button>
      </div>

      {/* Liste */}
      {filtered.length === 0 ? (
        <div style={{ ...card, textAlign: 'center', padding: '3rem' }}>
          <Mail style={{ width: 40, height: 40, color: BORDER, margin: '0 auto 10px' }} />
          <div style={{ fontWeight: 600, color: DARK }}>Aucune demande</div>
          <div style={{ fontSize: '0.82rem', color: SLATE, marginTop: 5 }}>
            Les demandes soumises via les formulaires du site apparaîtront ici.
          </div>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
          {filtered.map(c => (
            <div key={c.id} style={{ ...card, borderLeft: `4px solid ${c.read ? BORDER : (c.type === 'client' ? TEAL : '#7C3AED')}`, opacity: c.read ? 0.8 : 1 }}>
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.9rem' }}>

                {/* Icône type */}
                <div style={{ width: 42, height: 42, borderRadius: '50%', background: c.type === 'client' ? `linear-gradient(135deg,${TEAL},${NAVY})` : 'linear-gradient(135deg,#7C3AED,#4F46E5)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                  {c.type === 'client' ? <Briefcase style={{ width: 18, height: 18 }} /> : <Info style={{ width: 18, height: 18 }} />}
                </div>

                {/* Contenu */}
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap', marginBottom: 3 }}>
                    <span style={{ fontWeight: 700, color: DARK }}>{c.name}</span>
                    {!c.read && (
                      <span style={{ fontSize: '0.68rem', fontWeight: 700, color: '#DC2626', background: '#FEF2F2', padding: '1px 6px', borderRadius: 99 }}>NOUVEAU</span>
                    )}
                    <span style={{ fontSize: '0.72rem', fontWeight: 600,
                      color:      c.type === 'client' ? TEAL      : '#7C3AED',
                      background: c.type === 'client' ? '#E0F2F1' : '#F5F3FF',
                      padding: '1px 8px', borderRadius: 99 }}>
                      {c.type === 'client' ? '💼 Besoin de talent' : 'ℹ️ Demande d\'info'}
                    </span>
                  </div>

                  <div style={{ fontSize: '0.8rem', color: SLATE, marginBottom: 4 }}>
                    📧 {c.email}
                    {c.phone && <> · 📞 {c.phone}</>}
                  </div>

                  {c.jobTitle && (
                    <div style={{ fontSize: '0.82rem', fontWeight: 600, color: NAVY, marginBottom: 3 }}>
                      🎯 Poste : {c.jobTitle}
                    </div>
                  )}

                  <div style={{ fontSize: '0.82rem', color: '#374151', background: LGRAY, padding: '0.5rem 0.75rem', borderRadius: 6, marginBottom: c.extra ? 4 : 0 }}>
                    {c.message}
                  </div>

                  {c.extra && (
                    <div style={{ fontSize: '0.78rem', color: SLATE, fontStyle: 'italic', marginTop: 3 }}>
                      Détails : {c.extra}
                    </div>
                  )}

                  <div style={{ fontSize: '0.71rem', color: '#9CA3AF', marginTop: 5 }}>
                    📅 {new Date(c.submittedAt).toLocaleString('fr-FR')}
                  </div>
                </div>

                {/* Actions */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.3rem', flexShrink: 0 }}>
                  {!c.read && (
                    <button onClick={() => handleRead(c.id)} title="Marquer comme lu"
                      style={{ display: 'flex', alignItems: 'center', gap: 4, padding: '0.35rem 0.6rem', borderRadius: 7, border: '1px solid #A7F3D0', background: '#ECFDF5', cursor: 'pointer', color: '#059669', fontSize: '0.72rem', fontWeight: 600, whiteSpace: 'nowrap' as const }}>
                      <CheckCheck style={{ width: 12, height: 12 }} /> Lu
                    </button>
                  )}
                  <button onClick={() => handleDelete(c.id, c.name)} title="Supprimer"
                    style={{ padding: '0.35rem', borderRadius: 7, border: '1px solid #FECACA', background: '#FEF2F2', cursor: 'pointer', color: '#DC2626' }}>
                    <Trash2 style={{ width: 13, height: 13 }} />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── Portail principal ────────────────────────────────────────────────────────
export default function HRPortal({ onBack }: { onBack: () => void }) {
  const [authed,       setAuthed      ] = useState(isAuthenticated());
  const [tab,          setTab         ] = useState<Tab>('campagnes');
  const [refreshKey,   setRefreshKey  ] = useState(0);
  const [unreadCount,  setUnreadCount ] = useState(0);

  useEffect(() => {
    setUnreadCount(storage.listContacts().filter(c => !c.read).length);
  }, []);

  function refreshUnread() {
    setUnreadCount(storage.listContacts().filter(c => !c.read).length);
  }

  if (!authed) {
    return <PINGate onAuthenticated={() => setAuthed(true)} />;
  }

  const totalCVs        = storage.listApplications().length;
  const spontaneousCVs  = storage.listApplications().filter(a => a.campaignIds.length === 0).length;
  const publishedCamps  = storage.listCampaigns().filter(c => c.published).length;

  const TABS: { key: Tab; label: string; count?: number; badge?: number }[] = [
    { key: 'campagnes', label: '🏢 Campagnes',        count: storage.listCampaigns().length },
    { key: 'cvs',       label: '📥 CVs reçus',        count: totalCVs },
    { key: 'demandes',  label: '📬 Demandes reçues',  count: storage.listContacts().length, badge: unreadCount },
  ];

  return (
    <div style={{ minHeight: '100vh', background: '#F0F4FF', fontFamily: "'Inter','Source Sans Pro',sans-serif", display: 'flex' }}>

      {/* Sidebar */}
      <aside style={{ width: 230, background: `linear-gradient(180deg,${DARK} 0%,#1E293B 100%)`, padding: '1.4rem 1rem', display: 'flex', flexDirection: 'column', gap: '1.2rem', flexShrink: 0 }}>
        <div>
          <div style={{ fontSize: '1.45rem', fontWeight: 900, color: '#F8FAFC', letterSpacing: '-0.04em' }}>
            9<span style={{ color: '#818CF8' }}>Box</span>
          </div>
          <div style={{ fontSize: '0.6rem', color: '#94A3B8', letterSpacing: '0.08em', textTransform: 'uppercase' as const, marginTop: 2 }}>Portail RH</div>
        </div>

        <hr style={{ border: 'none', borderTop: '1px solid #334155' }} />

        <nav style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
          {TABS.map(t => (
            <button key={t.key} onClick={() => setTab(t.key)}
              style={{ textAlign: 'left', padding: '0.55rem 0.85rem', borderRadius: 8, border: 'none', cursor: 'pointer', fontWeight: 600, fontSize: '0.83rem', background: tab === t.key ? 'rgba(99,102,241,0.22)' : 'transparent', color: tab === t.key ? '#A5B4FC' : '#94A3B8', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span>{t.label}</span>
              <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                {t.badge != null && t.badge > 0 && (
                  <span style={{ background: '#DC2626', color: '#fff', fontSize: '0.62rem', fontWeight: 800, borderRadius: 99, padding: '0px 5px', lineHeight: '16px' }}>{t.badge}</span>
                )}
                {t.count !== undefined && <span style={{ fontSize: '0.7rem', opacity: 0.7 }}>({t.count})</span>}
              </span>
            </button>
          ))}
        </nav>

        <hr style={{ border: 'none', borderTop: '1px solid #334155' }} />

        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.3rem' }}>
          {[
            { l: 'Campagnes publiées',  v: publishedCamps,  color: '#CBD5E1' },
            { l: 'CVs en base',         v: totalCVs,        color: '#CBD5E1' },
            { l: 'Spontanés',           v: spontaneousCVs,  color: '#67E8F9' },
            { l: 'Demandes non lues',   v: unreadCount,     color: unreadCount > 0 ? '#FCA5A5' : '#CBD5E1' },
          ].map(item => (
            <div key={item.l} style={{ display: 'flex', justifyContent: 'space-between', padding: '0.3rem 0.6rem', background: 'rgba(255,255,255,0.04)', borderRadius: 6 }}>
              <span style={{ color: '#94A3B8', fontSize: '0.75rem' }}>{item.l}</span>
              <span style={{ fontWeight: 700, color: item.color, fontSize: '0.78rem' }}>{item.v}</span>
            </div>
          ))}
        </div>

        <div style={{ marginTop: 'auto', display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
          <button onClick={onBack}
            style={{ display: 'flex', alignItems: 'center', gap: 6, width: '100%', padding: '0.45rem 0.85rem', borderRadius: 7, border: '1px solid #334155', background: 'transparent', cursor: 'pointer', color: '#94A3B8', fontSize: '0.77rem', fontWeight: 500 }}>
            <ArrowRight style={{ width: 12, height: 12, transform: 'rotate(180deg)' }} /> Retour au site
          </button>
          <button onClick={() => { logout(); setAuthed(false); }}
            style={{ display: 'flex', alignItems: 'center', gap: 6, width: '100%', padding: '0.45rem 0.85rem', borderRadius: 7, border: 'none', background: 'rgba(239,68,68,0.12)', cursor: 'pointer', color: '#FCA5A5', fontSize: '0.77rem', fontWeight: 600 }}>
            <LogOut style={{ width: 12, height: 12 }} /> Déconnexion
          </button>
          <div style={{ fontSize: '0.6rem', color: '#475569', textAlign: 'center', marginTop: '0.2rem' }}>9Box · Portail RH</div>
        </div>
      </aside>

      {/* Contenu principal */}
      <main style={{ flex: 1, padding: '2rem 2.5rem', overflowY: 'auto' }}>
        {tab === 'campagnes' && (
          <CampagnesTab onRefresh={() => setRefreshKey(k => k + 1)} />
        )}
        {tab === 'cvs' && (
          <CVsTab refreshKey={refreshKey} />
        )}
        {tab === 'demandes' && (
          <DemandesTab onUnreadChange={refreshUnread} />
        )}
      </main>
    </div>
  );
}
