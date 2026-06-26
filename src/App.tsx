import { useState, useEffect } from 'react';
import { Send, DollarSign, CheckCircle, MapPin, ArrowRight, X, Calendar } from 'lucide-react';
import CandidateApplicationForm from './components/CandidateApplicationForm';
import HRPortal from './components/HRPortal';
import { listPublishedCampaigns, createContact } from './ats/storage';
import type { Campaign } from './ats/types';

// ==================== PALETTE ====================
const NAVY   = '#2d3390';
const TEAL   = '#1a6b8a';
const LGRAY  = '#f5f6fa';
const MGRAY  = '#e4e6f0';
const TDARK  = '#1e2340';
const DGRAY  = '#4a4a5a';

// ==================== SHARED STYLES ====================
const navLinkStyle: React.CSSProperties = {
  textDecoration: 'none', color: TDARK, fontWeight: 600,
  fontSize: '0.9rem', textTransform: 'uppercase', letterSpacing: '0.5px',
};
const btnPrimary: React.CSSProperties = {
  padding: '0.9rem 2.2rem', textDecoration: 'none', fontWeight: 700,
  borderRadius: 3, display: 'inline-block', textTransform: 'uppercase',
  letterSpacing: 1, fontSize: '0.9rem', background: TEAL,
  color: '#fff', border: `2px solid ${TEAL}`, cursor: 'pointer',
};
const btnSecondary: React.CSSProperties = {
  padding: '0.9rem 2.2rem', fontWeight: 700, borderRadius: 3,
  display: 'inline-block', textTransform: 'uppercase', letterSpacing: 1,
  fontSize: '0.9rem', background: 'transparent',
  color: '#fff', border: '2px solid #fff', cursor: 'pointer',
};
const inputStyle: React.CSSProperties = {
  width: '100%', padding: '12px 14px', borderRadius: 8,
  border: `1px solid ${MGRAY}`, fontFamily: 'inherit',
  fontSize: '1rem', outline: 'none',
};
const tagStyle: React.CSSProperties = {
  display: 'inline-flex', alignItems: 'center',
  padding: '0.3rem 0.8rem', background: '#eef0f8',
  color: DGRAY, borderRadius: 20, fontSize: '0.82rem',
};

// ==================== TYPES ====================
interface Job {
  id: string; title: string; department: string; location: string;
  type: 'CDI' | 'CDD' | 'Freelance' | 'Télétravail';
  salary: string; posted: string; description: string;
  requirements: string[]; benefits: string[];
  applicants: number; status: 'Open' | 'Closed' | 'On Hold';
  featured?: boolean;
  /** ID de la campagne ATS associée (postes créés depuis le portail) */
  campaignId?: number;
}

// ==================== LOGO ====================
function NineBoxLogo() {
  return (
    <svg viewBox="0 0 320 110" xmlns="http://www.w3.org/2000/svg" style={{ height: 58, width: 'auto', display: 'block' }}>
      <g transform="translate(224,4)">
        <rect x="10" y="0"  width="7"  height="7"  rx="1.5" fill="#3d3d8f" opacity="0.55"/>
        <rect x="20" y="0"  width="7"  height="7"  rx="1.5" fill="#6b4fa0" opacity="0.6"/>
        <rect x="30" y="0"  width="7"  height="7"  rx="1.5" fill="#8b3090" opacity="0.55"/>
        <rect x="4"  y="11" width="8"  height="8"  rx="1.5" fill="#2e7abf" opacity="0.65"/>
        <rect x="16" y="11" width="9"  height="9"  rx="1.5" fill="#3d3d8f" opacity="0.7"/>
        <rect x="29" y="11" width="9"  height="9"  rx="1.5" fill="#7b3598" opacity="0.6"/>
        <rect x="0"  y="23" width="9"  height="9"  rx="1.5" fill="#29a886" opacity="0.65"/>
        <rect x="14" y="23" width="10" height="10" rx="1.5" fill="#2e7abf" opacity="0.7"/>
        <rect x="28" y="22" width="12" height="12" rx="2"   fill="#3d3d8f" opacity="0.85"/>
        <rect x="4"  y="37" width="9"  height="9"  rx="1.5" fill="#3aac7a" opacity="0.6"/>
        <rect x="17" y="36" width="11" height="11" rx="2"   fill="#45a8d0" opacity="0.7"/>
        <rect x="32" y="35" width="15" height="15" rx="2.5" fill="#4060c8" opacity="0.9"/>
        <rect x="10" y="53" width="9"  height="9"  rx="1.5" fill="#4ab87a" opacity="0.55"/>
        <rect x="23" y="52" width="11" height="11" rx="2"   fill="#3ab0c8" opacity="0.65"/>
        <rect x="38" y="51" width="13" height="13" rx="2"   fill="#e07a20" opacity="0.8"/>
      </g>
      <text x="0" y="74" fontFamily="'Source Sans Pro','Arial Black',sans-serif" fontSize="82" fontWeight="800" fill="#2d3390" letterSpacing="-2">9 BOX</text>
      <line x1="0" y1="80" x2="220" y2="80" stroke="#b0b8d8" strokeWidth="1.2"/>
      <text x="2" y="102" fontFamily="'Source Sans Pro',Arial,sans-serif" fontSize="28" fontWeight="700" fill="#1a6b8a" letterSpacing="3">HIRE SMART !</text>
    </svg>
  );
}

// ==================== SECTION HEADER ====================
function SectionHeader({ title, subtitle }: { title: string; subtitle: string }) {
  return (
    <div style={{ textAlign: 'center', marginBottom: '3rem' }}>
      <h2 style={{ fontFamily: "'Playfair Display', serif", fontSize: '2.6rem', color: NAVY, marginBottom: '1.2rem', display: 'inline-block', position: 'relative' }}>
        {title}
        <span style={{ position: 'absolute', bottom: -10, left: '50%', transform: 'translateX(-50%)', width: 80, height: 3, background: `linear-gradient(90deg,${NAVY},${TEAL})`, display: 'block' }} />
      </h2>
      <p style={{ fontSize: '1.1rem', color: DGRAY, maxWidth: 680, margin: '1.8rem auto 0' }}>{subtitle}</p>
    </div>
  );
}

// ==================== CLIENT MODAL ====================
function ClientJobModal({ onClose }: { onClose: () => void }) {
  const [form, setForm] = useState({ name: '', email: '', phone: '', jobTitle: '', description: '', extra: '' });
  const [feedback, setFeedback] = useState<'ok' | 'err' | ''>('');

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const { name, email, jobTitle, description } = form;
    if (!name || !email || !jobTitle || !description) { setFeedback('err'); return; }
    createContact({
      type:     'client',
      name,     email,
      phone:    form.phone,
      message:  description,
      jobTitle,
      extra:    form.extra || undefined,
    });
    setFeedback('ok');
    setTimeout(onClose, 2500);
  }

  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.72)', zIndex: 2000, display: 'flex', justifyContent: 'center', alignItems: 'center', padding: '1rem' }}>
      <div className="animate-fade-in-up" style={{ background: '#fff', maxWidth: 550, width: '100%', borderRadius: 20, padding: '2.2rem', position: 'relative', maxHeight: '90vh', overflowY: 'auto' }}>
        <button onClick={onClose} style={{ position: 'absolute', top: 14, right: 18, fontSize: 28, background: 'none', border: 'none', cursor: 'pointer', color: DGRAY, lineHeight: 1 }}>×</button>
        <h3 style={{ fontFamily: "'Playfair Display', serif", color: NAVY, marginBottom: '0.5rem', fontSize: '1.8rem' }}>
          <i className="fas fa-bullhorn" style={{ marginRight: 10, color: TEAL }}></i>Déposez votre besoin
        </h3>
        <p style={{ color: DGRAY, marginBottom: '1.5rem' }}>Vous cherchez des commerciaux ou profils marketing ? Remplissez ce formulaire, nous étudions votre demande sous 24 h.</p>
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem' }}>
          <input placeholder="Nom complet *" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} required style={inputStyle} />
          <input type="email" placeholder="Email *" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} required style={inputStyle} />
          <input type="tel" placeholder="Téléphone" value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} style={inputStyle} />
          <input placeholder="Intitulé du poste *" value={form.jobTitle} onChange={e => setForm({ ...form, jobTitle: e.target.value })} required style={inputStyle} />
          <textarea rows={4} placeholder="Description du profil recherché (compétences, expérience…) *" value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} required style={{ ...inputStyle, resize: 'vertical' }} />
          <textarea rows={3} placeholder="Détails supplémentaires (localisation, contrat, salaire indicatif…)" value={form.extra} onChange={e => setForm({ ...form, extra: e.target.value })} style={{ ...inputStyle, resize: 'vertical' }} />
          <button type="submit" style={{ background: TEAL, color: '#fff', padding: '12px 20px', border: 'none', borderRadius: 30, fontWeight: 700, cursor: 'pointer', fontSize: '1rem', marginTop: '0.5rem' }}>
            <i className="fas fa-paper-plane" style={{ marginRight: 8 }}></i>Envoyer la demande
          </button>
        </form>
        {feedback === 'ok'  && <p style={{ color: 'green', marginTop: '1rem' }}>✓ Demande reçue ! Nos consultants l'examineront et vous contacteront sous 24 h.</p>}
        {feedback === 'err' && <p style={{ color: 'red',   marginTop: '1rem' }}>Veuillez remplir tous les champs obligatoires (*).</p>}
      </div>
    </div>
  );
}

// ==================== JOB DETAIL MODAL ====================
function JobDetailModal({ job, onClose, onApply }: { job: Job; onClose: () => void; onApply: (j: Job) => void }) {
  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.62)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 2000, padding: '1rem' }}>
      <div className="animate-fade-in-up" style={{ background: '#fff', borderRadius: 12, maxWidth: 700, width: '100%', maxHeight: '90vh', overflowY: 'auto' }}>
        {/* Header */}
        <div style={{ padding: '1.8rem 2rem', borderBottom: `1px solid ${MGRAY}`, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <div>
            <div style={{ display: 'flex', gap: '0.6rem', marginBottom: '0.7rem', flexWrap: 'wrap' }}>
              <span style={{ background: '#e8f5e9', color: '#2e7d32', padding: '0.25rem 0.8rem', borderRadius: 20, fontSize: '0.8rem', fontWeight: 600 }}>{job.type}</span>
              {job.featured && <span style={{ background: '#fff3cd', color: '#856404', padding: '0.25rem 0.8rem', borderRadius: 20, fontSize: '0.8rem', fontWeight: 600 }}>⭐ À la une</span>}
            </div>
            <h2 style={{ fontFamily: "'Playfair Display', serif", fontSize: '1.8rem', color: NAVY, margin: 0 }}>{job.title}</h2>
            <p style={{ color: DGRAY, marginTop: '0.4rem' }}>{job.department} · {job.location}</p>
          </div>
          <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 6 }}>
            <X style={{ color: DGRAY, width: 22, height: 22 }} />
          </button>
        </div>

        {/* Body */}
        <div style={{ padding: '2rem', display: 'flex', flexDirection: 'column', gap: '1.8rem' }}>
          <div>
            <h3 style={{ fontFamily: "'Playfair Display', serif", color: NAVY, marginBottom: '0.8rem' }}>À propos de ce poste</h3>
            <p style={{ color: DGRAY, lineHeight: 1.7 }}>{job.description}</p>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            <div style={{ background: LGRAY, padding: '1rem', borderRadius: 8 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4 }}>
                <DollarSign style={{ width: 16, height: 16, color: DGRAY }} />
                <span style={{ fontSize: '0.85rem', color: DGRAY }}>Rémunération</span>
              </div>
              <p style={{ fontWeight: 700, color: TDARK, margin: 0 }}>{job.salary}</p>
            </div>
            <div style={{ background: LGRAY, padding: '1rem', borderRadius: 8 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4 }}>
                <MapPin style={{ width: 16, height: 16, color: DGRAY }} />
                <span style={{ fontSize: '0.85rem', color: DGRAY }}>Localisation</span>
              </div>
              <p style={{ fontWeight: 700, color: TDARK, margin: 0 }}>{job.location}</p>
            </div>
          </div>

          <div>
            <h3 style={{ fontFamily: "'Playfair Display', serif", color: NAVY, marginBottom: '0.8rem' }}>Profil recherché</h3>
            <ul style={{ padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              {job.requirements.map((r, i) => (
                <li key={i} style={{ display: 'flex', alignItems: 'flex-start', gap: '0.6rem', listStyle: 'none' }}>
                  <CheckCircle style={{ width: 18, height: 18, color: TEAL, flexShrink: 0, marginTop: 2 }} />
                  <span style={{ color: DGRAY }}>{r}</span>
                </li>
              ))}
            </ul>
          </div>

          {job.benefits.length > 0 && (
            <div>
              <h3 style={{ fontFamily: "'Playfair Display', serif", color: NAVY, marginBottom: '0.8rem' }}>Avantages</h3>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                {job.benefits.map((b, i) => (
                  <span key={i} style={{ background: '#e0f2f1', color: '#00695c', padding: '0.35rem 0.9rem', borderRadius: 20, fontSize: '0.85rem', fontWeight: 600 }}>{b}</span>
                ))}
              </div>
            </div>
          )}

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: '1.2rem', borderTop: `1px solid ${MGRAY}` }}>
            <span style={{ fontSize: '0.85rem', color: DGRAY, display: 'flex', alignItems: 'center', gap: 4 }}>
              <Calendar style={{ width: 14, height: 14 }} /> Publié le {job.posted}
            </span>
            <div style={{ display: 'flex', gap: '0.8rem' }}>
              <button onClick={onClose} style={{ padding: '0.6rem 1.4rem', border: `1px solid ${MGRAY}`, borderRadius: 6, background: '#fff', cursor: 'pointer', color: DGRAY, fontWeight: 600 }}>Fermer</button>
              <button onClick={() => { onClose(); onApply(job); }} disabled={job.status !== 'Open'}
                style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '0.6rem 1.6rem', background: job.status === 'Open' ? TEAL : '#ccc', color: '#fff', border: 'none', borderRadius: 6, cursor: job.status === 'Open' ? 'pointer' : 'not-allowed', fontWeight: 700 }}>
                <Send style={{ width: 16, height: 16 }} /> Postuler
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}


// ==================== HOME PAGE ====================
function HomePage({ jobs, onViewJob, onSpontaneousApply, onOpenPortal }: { jobs: Job[]; onViewJob: (j: Job) => void; onSpontaneousApply: () => void; onOpenPortal: () => void }) {
  const [showClientModal, setShowClientModal] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [infoForm, setInfoForm] = useState({ name: '', email: '', phone: '', message: '' });
  const [infoFeedback, setInfoFeedback] = useState<'ok' | 'err' | ''>('');

  const featuredJobs = jobs.filter(j => j.featured && j.status === 'Open');
  const openJobs     = jobs.filter(j => j.status === 'Open');

  function handleInfoSubmit(e: React.FormEvent) {
    e.preventDefault();
    const { name, email, message } = infoForm;
    if (!name || !email || !message) { setInfoFeedback('err'); return; }
    createContact({ type: 'info', name, email, phone: infoForm.phone, message });
    setInfoFeedback('ok');
    setInfoForm({ name: '', email: '', phone: '', message: '' });
    setTimeout(() => setInfoFeedback(''), 5000);
  }

  return (
    <div style={{ fontFamily: "'Source Sans Pro', sans-serif", color: TDARK }}>

      {/* ===== NAV ===== */}
      <nav style={{ background: '#fff', boxShadow: '0 2px 12px rgba(45,51,144,0.12)', position: 'fixed', width: '100%', top: 0, zIndex: 1000, padding: '0.6rem 0' }}>
        <div style={{ maxWidth: 1200, margin: '0 auto', padding: '0 2rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
          <a href="#" aria-label="9BOX"><NineBoxLogo /></a>

          <ul className="nav-links-desktop" style={{ display: 'flex', gap: '1.6rem', listStyle: 'none', alignItems: 'center', margin: 0, padding: 0 }}>
            {[['#approche','Notre Approche'],['#postes','Postes Ouverts'],['#pourquoi','Pourquoi Nous'],['#secteurs','Secteurs'],['#contact','Contact']].map(([href, label]) => (
              <li key={href}><a href={href} style={navLinkStyle}>{label}</a></li>
            ))}
            <li>
              <button onClick={() => setShowClientModal(true)} style={{ background: TEAL, color: '#fff', padding: '0.5rem 1.2rem', borderRadius: 30, border: 'none', cursor: 'pointer', fontWeight: 700, fontSize: '0.85rem' }}>
                <i className="fas fa-briefcase" style={{ marginRight: 6 }}></i>Besoin de talents ?
              </button>
            </li>
            <li>
              <button onClick={onSpontaneousApply} style={{ background: NAVY, color: '#fff', padding: '0.5rem 1.1rem', borderRadius: 30, border: 'none', cursor: 'pointer', fontWeight: 600, fontSize: '0.82rem' }}>
                Candidature spontanée
              </button>
            </li>
            <li>
              <button onClick={onOpenPortal} style={{ background: 'transparent', color: NAVY, padding: '0.45rem 1rem', borderRadius: 30, border: `2px solid ${NAVY}`, cursor: 'pointer', fontWeight: 700, fontSize: '0.78rem', letterSpacing: '0.03em' }}>
                🔒 Portail RH
              </button>
            </li>
          </ul>

          <button className="mobile-menu-btn" onClick={() => setMobileOpen(!mobileOpen)}
            style={{ display: 'none', background: 'none', border: 'none', cursor: 'pointer', fontSize: '1.5rem', color: NAVY }}>
            <i className={mobileOpen ? 'fas fa-times' : 'fas fa-bars'}></i>
          </button>
        </div>

        {mobileOpen && (
          <div style={{ background: '#fff', padding: '1rem 2rem', display: 'flex', flexDirection: 'column', gap: '0.9rem', borderTop: `1px solid ${MGRAY}` }}>
            {[['#approche','Notre Approche'],['#postes','Postes Ouverts'],['#pourquoi','Pourquoi Nous'],['#secteurs','Secteurs'],['#contact','Contact']].map(([href, label]) => (
              <a key={href} href={href} onClick={() => setMobileOpen(false)} style={{ ...navLinkStyle, display: 'block' }}>{label}</a>
            ))}
            <button onClick={() => { setShowClientModal(true); setMobileOpen(false); }} style={{ background: TEAL, color: '#fff', padding: '0.7rem', borderRadius: 30, border: 'none', cursor: 'pointer', fontWeight: 700 }}>Besoin de talents ?</button>
            <button onClick={() => { onSpontaneousApply(); setMobileOpen(false); }} style={{ background: NAVY, color: '#fff', padding: '0.7rem', borderRadius: 30, border: 'none', cursor: 'pointer', fontWeight: 600 }}>Candidature spontanée</button>
            <button onClick={() => { onOpenPortal(); setMobileOpen(false); }} style={{ background: 'transparent', color: NAVY, padding: '0.7rem', borderRadius: 30, border: `2px solid ${NAVY}`, cursor: 'pointer', fontWeight: 700 }}>🔒 Portail RH</button>
          </div>
        )}
      </nav>

      {/* ===== HERO ===== */}
      <section style={{ marginTop: 74, background: `linear-gradient(135deg, ${NAVY} 0%, #1a2575 100%)`, color: '#fff', padding: '6rem 2rem', position: 'relative', overflow: 'hidden' }}>
        <div style={{ position: 'absolute', top: 0, right: 0, width: '50%', height: '100%', background: "url('https://images.unsplash.com/photo-1556761175-5973dc0f32e7?auto=format&fit=crop&w=1200&q=80') center/cover", opacity: 0.12 }} />
        <div className="hero-grid" style={{ maxWidth: 1200, margin: '0 auto', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '4rem', alignItems: 'center', position: 'relative', zIndex: 1 }}>
          <div>
            <h1 style={{ fontFamily: "'Playfair Display', serif", fontSize: '3.2rem', marginBottom: '1rem', lineHeight: 1.2 }}>
              Spécialiste Recrutement<br />Commercial &amp; Marketing
            </h1>
            <p style={{ fontSize: '1.5rem', color: '#6ec6e6', marginBottom: '1.5rem', fontWeight: 300 }}>Recrutez Malin. Gagnez le Marché.</p>
            <p style={{ fontSize: '1.1rem', marginBottom: '2rem', opacity: 0.95, maxWidth: 500 }}>
              9 BOX est votre partenaire expert en recrutement de profils Commerciaux et Marketing au Maroc. Nous identifions, évaluons et plaçons les talents d'exception qui font la différence.
            </p>
            <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
              <a href="#contact" style={btnPrimary}>Nous Contacter</a>
              <button onClick={() => setShowClientModal(true)} style={btnSecondary}>Déposer une offre</button>
            </div>
          </div>
          <div style={{ borderRadius: 6, overflow: 'hidden', boxShadow: '0 20px 60px rgba(0,0,0,0.35)' }}>
            <img src="https://images.unsplash.com/photo-1552664730-d307ca884978?auto=format&fit=crop&w=800&q=80" alt="Recrutement Commercial" style={{ width: '100%', height: 'auto', display: 'block' }} />
          </div>
        </div>
      </section>

      {/* ===== STATS BAR ===== */}
      <div style={{ background: TEAL, padding: '2.5rem 0' }}>
        <div className="stats-grid" style={{ maxWidth: 1200, margin: '0 auto', display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: '2rem', textAlign: 'center', padding: '0 2rem' }}>
          {[['100%','Spécialisation Commercial & Marketing'],['IA',"Outils d'Évaluation"],['360°','Accompagnement'],['Garantie','Résultat']].map(([v, l], i) => (
            <div key={i}>
              <h3 style={{ fontFamily: "'Playfair Display', serif", fontSize: '2.5rem', color: '#fff', marginBottom: '0.4rem' }}>{v}</h3>
              <p style={{ fontSize: '0.85rem', color: 'rgba(255,255,255,0.9)', fontWeight: 600, textTransform: 'uppercase', margin: 0 }}>{l}</p>
            </div>
          ))}
        </div>
      </div>

      {/* ===== APPROACH ===== */}
      <section id="approche" style={{ padding: '5rem 0', background: LGRAY, overflow: 'hidden' }}>
        <div style={{ maxWidth: 1200, margin: '0 auto', padding: '0 2rem' }}>
          <SectionHeader title="Notre Approche" subtitle="Une expertise sectorielle combinée à des outils d'évaluation avancés pour des recrutements réussis" />
        </div>
        {(() => {
          const cards = [
            { icon: 'fa-bullseye',  title: 'Expertise Sectorielle',   text: "Nos consultants maîtrisent les métiers commerciaux et marketing avec une expérience terrain concrète." },
            { icon: 'fa-robot',     title: "Outils d'Évaluation IA",  text: "Tests à base d'IA et techniques de gaming pour une évaluation objective et approfondie des profils." },
            { icon: 'fa-handshake', title: 'Partenaire Bout en Bout', text: "De la définition du besoin jusqu'à l'intégration réussie des collaborateurs dans vos équipes." },
            { icon: 'fa-shield-alt',title: 'Garantie Résultat',       text: "Remplacement sans frais si la période d'essai n'est pas concluante. Notre engagement concret." },
          ];
          return (
            <div className="marquee-wrap" style={{ padding: '0.5rem 0' }}>
              <div className="marquee-track" style={{ gap: '1.5rem', animationDuration: '22s' }}>
                {[...cards, ...cards, ...cards].map((card, i) => (
                  <div key={i} style={{ width: 290, flexShrink: 0, background: '#fff', padding: '2.5rem 2rem', textAlign: 'center', borderRadius: 8, boxShadow: '0 5px 20px rgba(45,51,144,0.08)', borderTop: `4px solid ${TEAL}`, transition: 'transform 0.3s', cursor: 'default' }}
                    onMouseEnter={e => { (e.currentTarget as HTMLDivElement).style.transform = 'translateY(-10px)'; }}
                    onMouseLeave={e => { (e.currentTarget as HTMLDivElement).style.transform = 'translateY(0)'; }}>
                    <i className={`fas ${card.icon}`} style={{ fontSize: '3rem', color: TEAL, marginBottom: '1.5rem', display: 'block' }}></i>
                    <h3 style={{ fontFamily: "'Playfair Display', serif", fontSize: '1.2rem', color: NAVY, marginBottom: '0.8rem' }}>{card.title}</h3>
                    <p style={{ color: DGRAY, margin: 0, fontSize: '0.95rem', lineHeight: 1.6 }}>{card.text}</p>
                  </div>
                ))}
              </div>
            </div>
          );
        })()}
      </section>

      {/* ===== PROCESS ===== */}
      <section style={{ padding: '5rem 2rem', background: '#fff' }}>
        <div style={{ maxWidth: 1200, margin: '0 auto' }}>
          <SectionHeader title="Notre Processus" subtitle="Une Approche Structurée en 5 Étapes" />
          <div className="process-grid" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '4rem', alignItems: 'center' }}>
            <div style={{ borderRadius: 6, overflow: 'hidden', boxShadow: '0 15px 50px rgba(45,51,144,0.15)' }}>
              <img src="https://images.unsplash.com/photo-1556761175-b413da4baf72?auto=format&fit=crop&w=800&q=80" alt="Processus de recrutement" style={{ width: '100%', height: 'auto', display: 'block' }} />
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.2rem' }}>
              {[
                ['01', 'Compréhension de votre Besoin',   "Écoute approfondie pour cerner vos enjeux, culture d'entreprise et profil idéal."],
                ['02', "Recherche des Profils d'Exception","Multidiffusion et approche directe (chasse) pour les profils rares."],
                ['03', 'Présélection des Candidats',      "Shortlist qualifiée avec rapports d'évaluation personnalisés."],
                ['04', 'Préparation de vos Entretiens',   "Accompagnement dans l'exécution de votre processus de sélection final."],
                ['05', 'Tests & Contrôle de Références',  "Tests psychométriques, outils IA, gaming et contrôle de références rigoureux."],
              ].map(([num, title, text]) => (
                <div key={num} style={{ display: 'flex', gap: '1.2rem', alignItems: 'flex-start', padding: '1.3rem', background: LGRAY, borderRadius: 5, borderLeft: `5px solid ${TEAL}` }}>
                  <div style={{ background: NAVY, color: '#6ec6e6', width: 48, height: 48, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: '1.1rem', flexShrink: 0 }}>{num}</div>
                  <div>
                    <h3 style={{ fontFamily: "'Playfair Display', serif", color: NAVY, marginBottom: '0.3rem', fontSize: '1.05rem' }}>{title}</h3>
                    <p style={{ color: DGRAY, margin: 0, fontSize: '0.92rem' }}>{text}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ===== JOB POSTINGS ===== */}
      <section id="postes" style={{ padding: '5rem 2rem', background: LGRAY }}>
        <div style={{ maxWidth: 1200, margin: '0 auto' }}>
          <SectionHeader
            title="Postes Ouverts"
            subtitle={openJobs.length > 0
              ? `${openJobs.length} opportunité${openJobs.length > 1 ? 's' : ''} active${openJobs.length > 1 ? 's' : ''} en Commercial & Marketing au Maroc`
              : 'Nos prochaines offres seront publiées ici — contactez-nous pour une candidature spontanée'}
          />

          {openJobs.length === 0 ? (
            /* ── État vide ── */
            <div style={{ textAlign: 'center', padding: '4rem 2rem', background: '#fff', borderRadius: 12, border: `2px dashed ${MGRAY}` }}>
              <i className="fas fa-briefcase" style={{ fontSize: '3.5rem', color: MGRAY, display: 'block', marginBottom: '1.2rem' }}></i>
              <h3 style={{ fontFamily: "'Playfair Display', serif", color: NAVY, fontSize: '1.6rem', marginBottom: '0.7rem' }}>Aucune offre publiée pour le moment</h3>
              <p style={{ color: DGRAY, maxWidth: 440, margin: '0 auto 1.8rem', fontSize: '1rem', lineHeight: 1.7 }}>
                Nos consultants mettent régulièrement à jour leurs offres. En attendant, déposez votre candidature spontanée — nous l'examinons et vous contacterons dès qu'un poste correspond à votre profil.
              </p>
              <button onClick={onSpontaneousApply}
                style={{ background: TEAL, color: '#fff', padding: '0.85rem 2.4rem', borderRadius: 30, border: 'none', cursor: 'pointer', fontWeight: 700, fontSize: '0.95rem', marginRight: '1rem' }}>
                <i className="fas fa-paper-plane" style={{ marginRight: 8 }}></i>Candidature spontanée
              </button>
              <a href="#contact" style={{ ...btnPrimary, background: 'transparent', color: NAVY, border: `2px solid ${NAVY}`, fontSize: '0.9rem', padding: '0.8rem 2rem' }}>
                Nous contacter
              </a>
            </div>
          ) : (
          <>
          {/* Featured cards */}
          {featuredJobs.length > 0 && (
          <div className="jobs-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: '1.5rem', marginBottom: '3rem' }}>
            {featuredJobs.map(job => (
              <div key={job.id} style={{ background: '#fff', borderRadius: 8, border: `1px solid ${MGRAY}`, padding: '1.8rem', boxShadow: '0 4px 16px rgba(45,51,144,0.07)', transition: 'all 0.3s', cursor: 'pointer' }}
                onMouseEnter={e => { const el = e.currentTarget as HTMLDivElement; el.style.boxShadow = '0 12px 36px rgba(45,51,144,0.15)'; el.style.borderColor = TEAL; }}
                onMouseLeave={e => { const el = e.currentTarget as HTMLDivElement; el.style.boxShadow = '0 4px 16px rgba(45,51,144,0.07)'; el.style.borderColor = MGRAY; }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1rem' }}>
                  <div style={{ width: 46, height: 46, background: NAVY, borderRadius: 10, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#6ec6e6', fontWeight: 700, fontSize: '1.2rem' }}>{job.department.charAt(0)}</div>
                  <span style={{ background: '#fff3cd', color: '#856404', padding: '0.25rem 0.7rem', borderRadius: 20, fontSize: '0.74rem', fontWeight: 600 }}>⭐ À la une</span>
                </div>
                <h3 style={{ fontFamily: "'Playfair Display', serif", fontSize: '1.15rem', color: NAVY, marginBottom: '0.35rem' }}>{job.title}</h3>
                <p style={{ color: DGRAY, fontSize: '0.88rem', marginBottom: '0.8rem' }}>{job.department}</p>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem', marginBottom: '1rem' }}>
                  <span style={tagStyle}><i className="fas fa-map-marker-alt" style={{ marginRight: 4 }}></i>{job.location}</span>
                  <span style={tagStyle}><i className="fas fa-briefcase" style={{ marginRight: 4 }}></i>{job.type}</span>
                </div>
                <p className="line-clamp-2" style={{ fontSize: '0.88rem', color: DGRAY, marginBottom: '1.2rem' }}>{job.description}</p>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: '1rem', borderTop: `1px solid ${MGRAY}` }}>
                  <span style={{ fontWeight: 700, color: TDARK, fontSize: '0.92rem' }}>{job.salary}</span>
                  <button onClick={() => onViewJob(job)} style={{ color: TEAL, fontWeight: 700, background: 'none', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 4, fontSize: '0.9rem' }}>
                    Détail <i className="fas fa-chevron-right"></i>
                  </button>
                </div>
              </div>
            ))}
          </div>
          )}

          {/* All positions list */}
          <h3 style={{ fontFamily: "'Playfair Display', serif", fontSize: '1.7rem', color: NAVY, marginBottom: '1.2rem', textAlign: 'center' }}>Tous les postes disponibles</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {openJobs.map(job => (
              <div key={job.id} style={{ background: '#fff', borderRadius: 8, border: `1px solid ${MGRAY}`, padding: '1.4rem 1.8rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem', transition: 'box-shadow 0.2s' }}
                onMouseEnter={e => { (e.currentTarget as HTMLDivElement).style.boxShadow = '0 6px 24px rgba(45,51,144,0.10)'; }}
                onMouseLeave={e => { (e.currentTarget as HTMLDivElement).style.boxShadow = 'none'; }}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.7rem', marginBottom: '0.4rem', flexWrap: 'wrap' }}>
                    <h4 style={{ fontFamily: "'Playfair Display', serif", fontSize: '1.05rem', color: NAVY, margin: 0 }}>{job.title}</h4>
                    <span style={{ background: '#e8f5e9', color: '#2e7d32', padding: '0.2rem 0.7rem', borderRadius: 20, fontSize: '0.74rem', fontWeight: 600 }}>{job.type}</span>
                    {job.featured && <span style={{ background: '#fff3cd', color: '#856404', padding: '0.2rem 0.6rem', borderRadius: 20, fontSize: '0.7rem', fontWeight: 600 }}>⭐ À la une</span>}
                  </div>
                  <div style={{ display: 'flex', gap: '1.5rem', fontSize: '0.88rem', color: DGRAY, flexWrap: 'wrap' }}>
                    <span><i className="fas fa-map-marker-alt" style={{ marginRight: 4, color: TEAL }}></i>{job.location}</span>
                    <span><i className="fas fa-coins" style={{ marginRight: 4, color: TEAL }}></i>{job.salary}</span>
                  </div>
                </div>
                <button onClick={() => onViewJob(job)} style={{ background: TEAL, color: '#fff', padding: '0.65rem 1.6rem', borderRadius: 4, border: 'none', cursor: 'pointer', fontWeight: 700, fontSize: '0.88rem', display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
                  Postuler <ArrowRight style={{ width: 15, height: 15 }} />
                </button>
              </div>
            ))}
          </div>
          </>
          )}
        </div>
      </section>

      {/* ===== WHY CHOOSE US ===== */}
      <section id="pourquoi" style={{ padding: '5rem 2rem', background: '#fff' }}>
        <div style={{ maxWidth: 1200, margin: '0 auto' }}>
          <SectionHeader title="Pourquoi Nous Choisir" subtitle="La Double Expertise qui Fait la Différence" />
          <div className="why-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: '3rem', marginBottom: '4rem' }}>
            {[
              { icon: 'fa-bullseye',  title: 'Expertise Commercial & Marketing', text: "Nos consultants maîtrisent les métiers commerciaux avec une expérience terrain concrète dans les FMCG, B2B et services." },
              { icon: 'fa-robot',     title: "Outils d'Évaluation Avancés",      text: "Tests IA, psychométrie et gaming pour une évaluation approfondie des compétences techniques et soft skills." },
              { icon: 'fa-handshake', title: 'Partenaire de Bout en Bout',       text: "De la définition du profil à l'intégration dans vos équipes. Un suivi post-placement inclus dans notre prestation." },
            ].map((card, i) => (
              <div key={i} style={{ background: '#fff', padding: '3rem 2.5rem', borderRadius: 5, textAlign: 'center', boxShadow: '0 10px 30px rgba(45,51,144,0.10)' }}>
                <div style={{ width: 80, height: 80, background: NAVY, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 2rem', fontSize: '2.2rem', color: '#6ec6e6' }}>
                  <i className={`fas ${card.icon}`}></i>
                </div>
                <h3 style={{ fontFamily: "'Playfair Display', serif", fontSize: '1.25rem', color: NAVY, marginBottom: '0.8rem' }}>{card.title}</h3>
                <p style={{ color: DGRAY, margin: 0 }}>{card.text}</p>
              </div>
            ))}
          </div>

          {/* Guarantee block */}
          <div className="guarantee-grid" style={{ background: NAVY, color: '#fff', padding: '4rem', borderRadius: 6, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '4rem', alignItems: 'center' }}>
            <div>
              <h3 style={{ fontFamily: "'Playfair Display', serif", fontSize: '2rem', marginBottom: '1.2rem', color: '#6ec6e6' }}>Garantie Résultat</h3>
              <p style={{ marginBottom: '1.5rem', opacity: 0.9 }}>Nous engageons notre responsabilité sur le long terme. Votre réussite est notre priorité absolue.</p>
              <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', background: 'rgba(255,255,255,0.1)', padding: '1.5rem', borderRadius: 5 }}>
                <i className="fas fa-shield-alt" style={{ fontSize: '2.2rem', color: '#6ec6e6', flexShrink: 0 }}></i>
                <div>
                  <h4 style={{ color: '#6ec6e6', marginBottom: '0.3rem' }}>Garantie de Remplacement</h4>
                  <p style={{ margin: 0, opacity: 0.9, fontSize: '0.92rem' }}>Si la période d'essai n'est pas concluante, nous remplaçons le profil sans frais supplémentaires.</p>
                </div>
              </div>
            </div>
            <div>
              <img src="https://images.unsplash.com/photo-1521791136064-7986c2920216?auto=format&fit=crop&w=600&q=80" alt="Partenariat" style={{ width: '100%', borderRadius: 8, opacity: 0.88 }} />
            </div>
          </div>
        </div>
      </section>

      {/* ===== SECTORS ===== */}
      <section id="secteurs" style={{ padding: '5rem 0', background: LGRAY, overflow: 'hidden' }}>
        <div style={{ maxWidth: 1200, margin: '0 auto', padding: '0 2rem' }}>
          <SectionHeader title="Nos Domaines d'Intervention" subtitle="Commerciaux & Marketing — tous secteurs de la vente" />
        </div>
        {(() => {
          const sectors = [
            { icon: 'fa-chart-line',    label: 'Direction Commerciale' },
            { icon: 'fa-users',         label: 'Key Account Manager' },
            { icon: 'fa-map-marked-alt',label: 'Chef de Secteur' },
            { icon: 'fa-shopping-cart', label: 'Trade Marketing' },
            { icon: 'fa-box',           label: 'Chef de Produit' },
            { icon: 'fa-th',            label: 'Category Manager' },
            { icon: 'fa-bullhorn',      label: 'Directeur Marketing' },
            { icon: 'fa-tag',           label: 'Brand Manager' },
            { icon: 'fa-user-tie',      label: 'Force de Vente' },
            { icon: 'fa-briefcase',     label: 'Business Developer' },
            { icon: 'fa-coins',         label: 'Revenue Management' },
            { icon: 'fa-store',         label: 'Sales Manager' },
          ];
          return (
            <div className="marquee-wrap" style={{ padding: '0.5rem 0' }}>
              <div className="marquee-track" style={{ gap: '1rem', animationDuration: '32s' }}>
                {[...sectors, ...sectors].map((item, i) => (
                  <div key={i} style={{ width: 180, flexShrink: 0, background: '#fff', padding: '1.5rem 1rem', textAlign: 'center', borderRadius: 8, cursor: 'default', transition: 'all 0.25s' }}
                    onMouseEnter={e => { const el = e.currentTarget as HTMLDivElement; el.style.background = NAVY; el.style.transform = 'translateY(-6px)'; el.style.boxShadow = '0 12px 32px rgba(45,51,144,0.18)'; (el.querySelector('i') as HTMLElement).style.color = '#6ec6e6'; (el.querySelector('h4') as HTMLElement).style.color = '#fff'; }}
                    onMouseLeave={e => { const el = e.currentTarget as HTMLDivElement; el.style.background = '#fff'; el.style.transform = 'translateY(0)'; el.style.boxShadow = 'none'; (el.querySelector('i') as HTMLElement).style.color = TEAL; (el.querySelector('h4') as HTMLElement).style.color = TDARK; }}>
                    <i className={`fas ${item.icon}`} style={{ fontSize: '2.4rem', color: TEAL, marginBottom: '0.8rem', display: 'block', transition: 'color 0.25s' }}></i>
                    <h4 style={{ fontSize: '0.92rem', color: TDARK, margin: 0, transition: 'color 0.25s', lineHeight: 1.4 }}>{item.label}</h4>
                  </div>
                ))}
              </div>
            </div>
          );
        })()}
      </section>

      {/* ===== TEAM ===== */}
      <section style={{ padding: '5rem 2rem', background: '#fff' }}>
        <div style={{ maxWidth: 1200, margin: '0 auto' }}>
          <SectionHeader title="Nos Consultants" subtitle="Des experts à votre écoute" />
          <div className="team-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(2,1fr)', gap: '3rem' }}>
            {[
              { name: 'Eyad SOBH MANSOUR', title: 'Managing Partner',     exp: "30+ ans d'expérience en Agroalimentaire",
                bio: "Leader chevronné des marchés exigeants : Maroc, Soudan, Jordanie. Managing Partner chez REDMAC Consulting.",
                highlights: ['General Manager chez MATHEI', 'Dirigeant chez Savola Foods, Cadbury Adams', 'Président Commission Commerce Extérieur FENAGRI'],
                phone: '+212 661 25 72 50', tel: '+212661257250' },
              { name: 'Hassan SEFFAR',       title: 'Senior HR Consultant', exp: "20+ ans en RH Multinationales Commerciales & Marketing",
                bio: "Cadre supérieur RH avec expertise chez Nestlé Maroc et Moyen-Orient.",
                highlights: ['Directeur RH Nestlé Maroc', 'Head of HR expatrié Iran', 'Spécialiste Développement organisationnel'],
                phone: '+212 608 90 09 00', tel: '+212608900900' },
            ].map((m, i) => (
              <div key={i} style={{ background: '#fff', borderRadius: 8, overflow: 'hidden', boxShadow: '0 10px 40px rgba(45,51,144,0.12)' }}>
                <div style={{ background: `linear-gradient(135deg, ${NAVY}, #1a2575)`, padding: '2rem', textAlign: 'center', color: '#fff' }}>
                  <div style={{ width: 110, height: 110, borderRadius: '50%', background: TEAL, display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1.2rem', fontSize: '2.8rem', border: '4px solid #fff' }}>
                    <i className="fas fa-user-tie"></i>
                  </div>
                  <h3 style={{ fontFamily: "'Playfair Display', serif", fontSize: '1.35rem', marginBottom: '0.4rem' }}>{m.name}</h3>
                  <p style={{ color: '#6ec6e6', fontWeight: 600, marginBottom: '0.3rem' }}>{m.title}</p>
                  <p style={{ fontSize: '0.85rem', opacity: 0.85, margin: 0 }}>{m.exp}</p>
                </div>
                <div style={{ padding: '2rem' }}>
                  <p style={{ color: DGRAY, marginBottom: '1.2rem' }}>{m.bio}</p>
                  <ul style={{ listStyle: 'none', padding: 0, margin: '0 0 1.4rem' }}>
                    {m.highlights.map((h, j) => (
                      <li key={j} style={{ padding: '0.28rem 0', display: 'flex', alignItems: 'center', gap: '0.5rem', color: DGRAY, fontSize: '0.95rem' }}>
                        <span style={{ color: TEAL, fontWeight: 700 }}>✓</span>{h}
                      </li>
                    ))}
                  </ul>
                  <a href={`tel:${m.tel}`} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: NAVY, fontWeight: 600, textDecoration: 'none' }}>
                    <i className="fas fa-phone"></i>{m.phone}
                  </a>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ===== CONTACT ===== */}
      <section id="contact" style={{ padding: '5rem 2rem', background: LGRAY }}>
        <div style={{ maxWidth: 1000, margin: '0 auto', textAlign: 'center', background: `linear-gradient(135deg, ${NAVY} 0%, ${TEAL} 100%)`, color: '#fff', padding: '4rem 2rem', borderRadius: 20 }}>
          <h2 style={{ fontFamily: "'Playfair Display', serif", fontSize: '2.6rem', marginBottom: '0.8rem' }}>Contactez-Nous</h2>
          <p style={{ fontSize: '1.1rem', opacity: 0.9, marginBottom: '1.5rem' }}>Vous Recrutez ? Parlons-en.</p>
          <a href="mailto:contact@9box.ma" style={{ display: 'inline-block', background: '#fff', color: NAVY, padding: '0.85rem 2.4rem', borderRadius: 4, fontWeight: 700, textDecoration: 'none', marginBottom: '2rem', textTransform: 'uppercase', letterSpacing: 1 }}>
            contact@9box.ma
          </a>
          <div style={{ display: 'flex', justifyContent: 'center', gap: '3rem', flexWrap: 'wrap' }}>
            {['+212 661 25 72 50', '+212 608 90 09 00'].map((p, i) => (
              <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <i className="fas fa-phone"></i><span>{p}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ===== INFO FORM ===== */}
      <section style={{ padding: '5rem 2rem', background: '#fff' }}>
        <div style={{ maxWidth: 1200, margin: '0 auto' }}>
          <SectionHeader title="Demande d'information" subtitle="Une question, un besoin spécifique ? Écrivez-nous" />
          <div style={{ maxWidth: 800, margin: '0 auto', background: LGRAY, padding: '2.5rem', borderRadius: 20 }}>
            <form onSubmit={handleInfoSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <input placeholder="Votre nom complet *" value={infoForm.name} onChange={e => setInfoForm({ ...infoForm, name: e.target.value })} required style={inputStyle} />
              <input type="email" placeholder="Votre email *" value={infoForm.email} onChange={e => setInfoForm({ ...infoForm, email: e.target.value })} required style={inputStyle} />
              <input type="tel" placeholder="Téléphone" value={infoForm.phone} onChange={e => setInfoForm({ ...infoForm, phone: e.target.value })} style={inputStyle} />
              <textarea rows={4} placeholder="Détails de votre demande (type de profil, besoins, etc.) *" value={infoForm.message} onChange={e => setInfoForm({ ...infoForm, message: e.target.value })} required style={{ ...inputStyle, resize: 'vertical' }} />
              <button type="submit" style={{ background: NAVY, color: '#fff', padding: '0.9rem 2rem', borderRadius: 40, border: 'none', cursor: 'pointer', fontWeight: 700, fontSize: '1rem', alignSelf: 'flex-start' }}>
                <i className="fas fa-paper-plane" style={{ marginRight: 8 }}></i>Envoyer la demande
              </button>
            </form>
            {infoFeedback === 'ok'  && <p style={{ color: 'green', marginTop: '1rem' }}>✓ Message reçu ! Nos consultants vous répondront dans les meilleurs délais.</p>}
            {infoFeedback === 'err' && <p style={{ color: 'red',   marginTop: '1rem' }}>Merci de remplir les champs obligatoires (*).</p>}
          </div>
        </div>
      </section>

      {/* ===== FOOTER ===== */}
      <footer style={{ background: '#0e1640', color: '#fff', textAlign: 'center', padding: '2rem' }}>
        <p style={{ margin: 0 }}>&copy; 2025 9BOX — Spécialiste Recrutement Commercial &amp; Marketing Maroc</p>
      </footer>

      {showClientModal && <ClientJobModal onClose={() => setShowClientModal(false)} />}
    </div>
  );
}

// ─── Conversion campagne ATS → fiche Job ─────────────────────────────────────
function campaignToJob(c: Campaign): Job {
  const CONTRACT_MAP: Record<string, Job['type']> = {
    CDI: 'CDI', CDD: 'CDD', Freelance: 'Freelance', Télétravail: 'Télétravail',
  };
  return {
    id:           `c-${c.id}`,
    campaignId:   c.id,
    title:        c.title,
    department:   c.department   ?? 'Commercial & Marketing',
    location:     c.location     ?? 'Maroc',
    type:         CONTRACT_MAP[c.contractType ?? ''] ?? 'CDI',
    salary:       c.salary       ?? 'À négocier',
    posted:       c.createdAt.slice(0, 10),
    description:  c.description,
    requirements: c.requirements ?? [],
    benefits:     c.benefits     ?? [],
    applicants:   0,
    status:       'Open',
    featured:     c.featured,
  };
}

// ==================== MAIN APP ====================
type AppView = 'site' | 'portail';

function App() {
  const [view,               setView              ] = useState<AppView>('site');
  const [publishedCampaigns, setPublishedCampaigns] = useState<Campaign[]>([]);
  const [selectedJob,        setSelectedJob       ] = useState<Job | null>(null);
  const [applyingTo,         setApplyingTo        ] = useState<Job | null>(null);
  const [spontaneousForm,    setSpontaneousForm   ] = useState(false);

  useEffect(() => {
    setPublishedCampaigns(listPublishedCampaigns());
  }, []);

  // Actualise les campagnes publiées quand on revient du portail
  function handleBackFromPortal() {
    setPublishedCampaigns(listPublishedCampaigns());
    setView('site');
  }

  const allJobs: Job[] = publishedCampaigns.map(campaignToJob);

  function openSpontaneous() {
    setApplyingTo(null);
    setSpontaneousForm(true);
  }

  if (view === 'portail') {
    return <HRPortal onBack={handleBackFromPortal} />;
  }

  return (
    <>
      <HomePage
        jobs={allJobs}
        onViewJob={setSelectedJob}
        onSpontaneousApply={openSpontaneous}
        onOpenPortal={() => setView('portail')}
      />

      {/* Détail d'une offre */}
      {selectedJob && (
        <JobDetailModal
          job={selectedJob}
          onClose={() => setSelectedJob(null)}
          onApply={j => { setSelectedJob(null); setApplyingTo(j); }}
        />
      )}

      {/* Formulaire candidature sur offre spécifique */}
      {applyingTo && (
        <CandidateApplicationForm
          prefilledPosition={applyingTo.title}
          campaignId={applyingTo.campaignId}
          onClose={() => setApplyingTo(null)}
        />
      )}

      {/* Formulaire candidature spontanée */}
      {spontaneousForm && (
        <CandidateApplicationForm
          prefilledPosition=""
          onClose={() => setSpontaneousForm(false)}
        />
      )}
    </>
  );
}

export default App;
