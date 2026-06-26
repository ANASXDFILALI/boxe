import { useState } from 'react';
import { login } from '../ats/auth';

const NAVY = '#2d3390';
const TEAL = '#1a6b8a';

interface Props { onAuthenticated: () => void; }

export default function PINGate({ onAuthenticated }: Props) {
  const [pin,     setPin    ] = useState('');
  const [error,   setError  ] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (pin.length < 4) { setError('PIN trop court.'); return; }
    setLoading(true);
    setError('');
    const ok = await login(pin);
    setLoading(false);
    if (ok) { onAuthenticated(); }
    else    { setError('PIN incorrect.'); setPin(''); }
  }

  return (
    <div style={{ minHeight: '100vh', background: `linear-gradient(135deg, ${NAVY} 0%, #1a2575 100%)`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: "'Source Sans Pro',sans-serif" }}>
      <div style={{ background: '#fff', borderRadius: 20, padding: '2.5rem 2rem', width: '100%', maxWidth: 360, boxShadow: '0 24px 80px rgba(14,22,64,0.4)' }}>
        <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
          <svg viewBox="0 0 240 80" style={{ width: 160, height: 'auto' }}>
            <text x="0" y="60" fontFamily="'Source Sans Pro',Arial Black,sans-serif" fontSize="62" fontWeight="800" fill={NAVY} letterSpacing="-1">9 BOX</text>
            <line x1="0" y1="65" x2="160" y2="65" stroke="#b0b8d8" strokeWidth="1"/>
            <text x="1" y="78" fontFamily="'Source Sans Pro',Arial,sans-serif" fontSize="20" fontWeight="700" fill={TEAL} letterSpacing="2">HIRE SMART !</text>
          </svg>
          <div style={{ fontSize: '0.78rem', color: '#64748B', marginTop: 6, fontWeight: 600, letterSpacing: '0.06em', textTransform: 'uppercase' as const }}>Portail RH</div>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div>
            <label style={{ fontSize: '0.8rem', fontWeight: 600, color: '#64748B', display: 'block', marginBottom: 5 }}>Code PIN</label>
            <input
              type="password" value={pin} onChange={e => setPin(e.target.value)}
              placeholder="••••••" autoFocus
              style={{ width: '100%', padding: '11px 14px', borderRadius: 8, border: `1.5px solid ${error ? '#FECACA' : '#E2E8F0'}`, fontFamily: 'inherit', fontSize: '1rem', outline: 'none', letterSpacing: '0.35em', boxSizing: 'border-box' as const }}
            />
          </div>

          {error && (
            <div style={{ background: '#FEF2F2', border: '1px solid #FECACA', borderRadius: 8, padding: '0.6rem 0.9rem', color: '#DC2626', fontSize: '0.82rem' }}>
              {error}
            </div>
          )}

          <button type="submit" disabled={loading || pin.length < 4}
            style={{ background: loading || pin.length < 4 ? '#94A3B8' : `linear-gradient(135deg, ${NAVY}, ${TEAL})`, color: '#fff', border: 'none', borderRadius: 10, padding: '0.85rem', fontWeight: 700, fontSize: '0.95rem', cursor: loading || pin.length < 4 ? 'not-allowed' : 'pointer', marginTop: '0.3rem' }}>
            {loading ? 'Vérification…' : '🔐 Accéder'}
          </button>
        </form>

      </div>
    </div>
  );
}
