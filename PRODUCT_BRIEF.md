# 9BOX — Product Enhancement Brief
### Structured across Five Enhancement Layers · Prioritisation Matrix · Phased Roadmap

> **Document type:** Internal product brief  
> **Based on:** Platform audit — 2 818 lines · 13 files · 0 backend  
> **Audience:** Founders, lead consultant, eventual dev hire  
> **Purpose:** Decide what to build next, in what order, and why

---

## Current State Snapshot

```
┌─────────────────────────────────────────────────────────────────────────┐
│                         9BOX PLATFORM TODAY                             │
├─────────────────────────────────────────────────────────────────────────┤
│                                                                         │
│  PUBLIC SITE                    ATS PORTAL                              │
│  ──────────                     ──────────                              │
│  ✓ Hero + Branding              ✓ 4-tab interface                       │
│  ✓ 6 live job posts             ✓ CV DB (localStorage + IndexedDB)      │
│  ✓ 12 sector cards              ✓ TF-IDF scoring engine                 │
│  ✓ Team profiles                ✓ Custom workflows per campaign          │
│  ✓ Contact forms                ✓ PDF viewer (base64 iframe)            │
│  ✓ Client need modal            ✓ Pipeline with stage filters           │
│  ✓ Candidate apply form         ✓ Analytics (basic)                     │
│                                                                         │
│  GAPS (honest assessment)                                               │
│  ──────────────────────────────────────────────────────────────────────│
│  ✗ No authentication — ATS is open to anyone with the URL              │
│  ✗ No backup — browser clear = all data lost                           │
│  ✗ TF-IDF is a black box — no score explanation                        │
│  ✗ Pipeline is list-only — no Kanban drag                              │
│  ✗ No client-facing view — PDF reports sent by email                  │
│  ✗ Jobs hardcoded in App.tsx — no CMS or CRUD                         │
│  ✗ No email/notification system                                        │
│  ✗ Moroccan recruiting jargon not in stop-words (GMS, DN, CA)         │
└─────────────────────────────────────────────────────────────────────────┘
```

---

## Architecture Layers (today vs target)

```
TODAY                                    TARGET
─────                                    ──────
Browser ─── localStorage ─── ATS UI     Browser ─── API ─── PostgreSQL
             IndexedDB                              S3 / R2 (CVs)
             (no auth)                              Auth (JWT)
                                                    Multi-tenant
```

---

# ENHANCEMENT LAYER 1 — Harden
## Security · Persistence · Resilience

> **Why now:** Before relying on this platform for live client mandates, two vulnerabilities need closing: the ATS is publicly accessible to anyone with the URL, and all data lives exclusively in a browser that can be cleared. These are not theoretical risks — they are guaranteed incidents waiting to happen.

---

### 1.1 Access Control (ATS Portal)

**Problem:** The Portail RH button takes any visitor directly to the full ATS — candidate CVs, scores, client data. Zero authentication.

**Solution (minimal, no backend):**

```typescript
// src/ats/auth.ts  — session PIN stored in sessionStorage
const ATS_PIN_KEY = 'ats_session_valid';
const CORRECT_HASH = 'sha256_of_pin'; // stored in env or hardcoded for MVP

export function isAuthenticated(): boolean {
  return sessionStorage.getItem(ATS_PIN_KEY) === 'true';
}

export function login(pin: string): boolean {
  const hash = sha256(pin); // tiny-sha256 (1KB)
  if (hash === CORRECT_HASH) {
    sessionStorage.setItem(ATS_PIN_KEY, 'true');
    return true;
  }
  return false;
}

export function logout(): void {
  sessionStorage.removeItem(ATS_PIN_KEY);
}
```

**UX:** When `ATSPortal` mounts and `!isAuthenticated()`, render a fullscreen PIN entry screen (4–6 digits) with the 9BOX logo. No route change needed — just conditional render. PIN resets on browser close (sessionStorage), forced re-entry on each session.

**Effort:** 0.5 day  
**Risk if skipped:** Client data exposed to any visitor who clicks « Portail RH »

---

### 1.2 Data Export / Backup

**Problem:** All data in localStorage. One `Clear browsing data` click = total loss. No recovery path.

**Solution A — Manual export (immediate, 1 hour):**

```typescript
// One button in ATS sidebar: « 💾 Sauvegarder »
export function exportFullBackup(): void {
  const data = {
    version: 1,
    exportedAt: new Date().toISOString(),
    campaigns:    storage.listCampaigns(),
    candidates:   storage.listCandidates(),
    applications: storage.listApplications(),
    // Note: CV binaries from IndexedDB not included — too large
    // Recommendation: download individual CVs separately
  };
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `9box_backup_${Date.now()}.json`;
  a.click();
}

export function importBackup(file: File): Promise<void> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const data = JSON.parse(reader.result as string);
        // Validate version, then restore all collections
        restoreBackup(data);
        resolve();
      } catch (e) { reject(e); }
    };
    reader.readAsText(file);
  });
}
```

**Solution B — Auto-backup to file (medium term):**  
Every 24h, trigger a silent export to the user's Downloads folder using the File System Access API (Chrome/Edge only). Degrades gracefully on unsupported browsers.

**Solution C — Supabase free tier (real fix, Phase 2):**  
Replace localStorage with Supabase (PostgreSQL). Free tier: 500 MB storage, 2 GB bandwidth. Implementation time: 2 days.

**Effort:** A: 1h · B: 4h · C: 2 days  
**Risk if skipped:** Guaranteed data loss within weeks of real use

---

### 1.3 Job Posts CRUD (remove hardcoded data)

**Problem:** The 6 job posts in `sampleJobs` inside `App.tsx` cannot be updated without a code deploy. The team cannot add, close, or edit positions.

**Solution (localStorage, no backend):**

```typescript
// src/jobs/job-storage.ts
interface Job { id: string; title: string; department: string;
  location: string; salary: string; description: string;
  requirements: string[]; benefits: string[];
  status: 'Open' | 'Closed'; featured: boolean; postedAt: string; }

// Seed from sampleJobs if empty, then editable
export function listJobs(): Job[]
export function createJob(data: Omit<Job,'id'|'postedAt'>): Job
export function updateJob(id: string, patch: Partial<Job>): void
export function deleteJob(id: string): void
```

**ATS Portal addition:** New « 📋 Offres » tab in the sidebar — simple form to add/edit/close job posts, changes reflected immediately on the public site.

**Effort:** 1 day  
**Impact:** Team autonomy over the public job board

---

### Layer 1 Summary

| Enhancement | Effort | Risk if skipped | Priority |
|---|---|---|---|
| ATS PIN auth | 0.5 day | 🔴 Data breach | **Do first** |
| Manual backup/restore | 1 hour | 🔴 Data loss | **Do first** |
| Job posts CRUD | 1 day | 🟡 Team dependency on dev | Week 2 |
| Supabase migration | 2 days | — (replaces localStorage) | Phase 2 |

---

# ENHANCEMENT LAYER 2 — Sharpen AI
## TF-IDF Explainability · Moroccan Jargon · Scoring Calibration

> **Why this matters:** The TF-IDF engine is the platform's core technical differentiator. But right now it's a black box. A consultant sees "72% match" and cannot explain it to a client, cannot challenge it, cannot trust it. Score explainability is the difference between a tool consultants check and a tool consultants rely on.

---

### 2.1 Keyword Match Panel (Score Explainability)

**The idea:** For each candidate, show which terms from the job description drove their score — and which important terms were absent from their CV.

```
┌─────────────────────────────────────────────────────┐
│  Karim Benali · Score 74% ↑                         │
├─────────────────────────────────────────────────────┤
│  🟢 Matching terms          🔴 Missing terms        │
│  ─────────────────────      ──────────────────────  │
│  commercial      ████  0.31  key account        ─── │
│  négociation     ███   0.24  gms               ─── │
│  fmcg            ███   0.21  chiffre affaires   ─── │
│  distribution    ██    0.15  trade marketing    ─── │
│  résultats       ██    0.13  category           ─── │
│                             management          ─── │
└─────────────────────────────────────────────────────┘
```

**Implementation:** The TF-IDF vectors are already computed. Expose the top-N contributing terms:

```typescript
// src/ats/tfidf.ts — add to existing module

export interface ScoreBreakdown {
  score: number;
  topMatches:  { term: string; weight: number }[];  // in both job + CV
  topMissing:  { term: string; weight: number }[];  // in job, absent in CV
}

export function explainScore(
  jobDesc: string,
  cvText: string,
  topN = 8,
): ScoreBreakdown {
  const allTokens  = [jobDesc, cvText].map(tokenize);
  const idf        = computeIDF(allTokens);
  const jobVec     = tfidfVector(allTokens[0], idf);
  const cvVec      = tfidfVector(allTokens[1], idf);

  const matches: { term: string; weight: number }[] = [];
  const missing: { term: string; weight: number }[] = [];

  for (const [term, jobWeight] of jobVec) {
    const cvWeight = cvVec.get(term) ?? 0;
    if (cvWeight > 0) {
      matches.push({ term, weight: jobWeight * cvWeight });
    } else {
      missing.push({ term, weight: jobWeight });
    }
  }

  return {
    score:      cosineSimilarity(jobVec, cvVec),
    topMatches: matches.sort((a, b) => b.weight - a.weight).slice(0, topN),
    topMissing: missing.sort((a, b) => b.weight - a.weight).slice(0, topN),
  };
}
```

**UI integration:** Expandable panel below each candidate card in the Pipeline tab. Collapsed by default (one click to open). Horizontal bar chart for each term, green for matches, red for missing.

**Effort:** 1 day  
**Impact:** Consultants can explain scores to clients, increasing platform credibility

---

### 2.2 Moroccan Market Stop-Words & Synonyms

**Problem:** The current stop-word list (45 words) is generic English. Moroccan B2C/B2B recruitment has specific jargon that inflates or deflates scores incorrectly.

**Terms to add to stop-words** (common across all CVs, non-discriminating):
```typescript
// These appear in almost every Commercial/Marketing CV in Morocco
// → high document frequency → near-zero IDF anyway, but explicit exclusion is cleaner
const MOROCCAN_STOPWORDS = [
  // Company types (appear everywhere)
  'sarl', 'sa', 'sas', 'groupe', 'maroc', 'morocco', 'casablanca', 'rabat',
  // Generic CV boilerplate
  'expérience', 'années', 'formation', 'université', 'diplôme', 'stage',
  'responsable', 'poste', 'mission', 'objectif', 'résultat',
  // Generic action verbs (low discriminating value)
  'gérer', 'développer', 'assurer', 'participer', 'contribuer', 'mettre',
];
```

**Synonym expansion** (map variants to canonical forms):
```typescript
const SYNONYMS: Record<string, string> = {
  // Commercial jargon
  'ca':           'chiffre_affaires',
  'c.a':          'chiffre_affaires',
  'dn':           'distribution_numerique',
  'dv':           'distribution_valeur',
  'gms':          'grande_distribution',
  'gss':          'grande_surface_speciale',
  'pdm':          'part_de_marche',
  'p&l':          'compte_resultat',
  'kpi':          'indicateur_performance',
  'kam':          'key_account_manager',
  'fdv':          'force_de_vente',
  'tm':           'trade_marketing',
  // Typos and abbreviations common in Moroccan CVs
  'negociation':  'négociation',
  'commerciale':  'commercial',
};

function normalize(token: string): string {
  return SYNONYMS[token.toLowerCase()] ?? token;
}
// Insert normalize() call inside tokenize() after stop-word filter
```

**Effort:** 0.5 day  
**Impact:** Meaningful accuracy improvement for the actual candidate pool

---

### 2.3 Score Calibration & Thresholds

**Problem:** The current 35% threshold for `Shortlisted` vs `CV Screened` is arbitrary. In a pool of 20 Marketing CVs, all scores may cluster between 0.18–0.42 because TF-IDF on similar domains produces compressed ranges.

**Solution — Relative ranking thresholds:**

```typescript
// Instead of absolute threshold (>= 0.35 → Shortlisted)
// Use relative position within the pool

export function assignStages(
  scores: number[],
  stages: WorkflowStage[],
  topPercent = 0.33,     // top 33% → stage[1] (Présélectionné)
  bottomPercent = 0.15,  // bottom 15% → stage[last] (can be Refusé)
): string[] {
  const sorted  = [...scores].sort((a, b) => b - a);
  const topCut  = sorted[Math.floor(sorted.length * topPercent)] ?? 0;
  const botCut  = sorted[Math.floor(sorted.length * (1 - bottomPercent))] ?? 0;

  return scores.map(s => {
    if (s >= topCut)  return stages[1]?.name ?? 'Présélectionné';
    if (s <= botCut)  return stages[stages.length - 1]?.name ?? 'Refusé';
    return stages[0]?.name ?? 'CV Reçu';
  });
}
```

**Configurable per campaign:** Add a slider in `NewCampaignTab` — "Taux de présélection automatique" (10%–50%), defaulting to 30%.

**Effort:** 0.5 day  
**Impact:** Eliminates the situation where 0 or all candidates are auto-shortlisted

---

### 2.4 Re-rank Against Updated Job Description

**Problem:** After reviewing 10 CVs, a consultant often refines the job description. Currently, re-ranking requires creating a new campaign.

**Solution:** Add a **Recalculer les scores** button in the Pipeline tab when a campaign is selected. Extracts CVs from existing candidates, re-runs `rankCandidates()` against the (editable) job description, updates scores and ranks in-place without creating a new campaign.

```typescript
// In PipelineTab: "✦ Recalculer" button
async function rerank(campaignId: number, newDesc: string) {
  const cands  = storage.listCandidates(campaignId);
  const apps   = cands
    .filter(c => c.applicationId)
    .map(c => storage.listApplications().find(a => a.id === c.applicationId))
    .filter(Boolean) as ApplicationCV[];

  const scores = rankCandidates(newDesc, apps.map(a => a.cvText ?? ''));
  const ranked = apps
    .map((a, i) => ({ id: cands.find(c => c.applicationId === a.id)!.id, score: scores[i] }))
    .sort((a, b) => b.score - a.score);

  ranked.forEach(({ id, score }, idx) => {
    storage.updateCandidate(id, { score, rank: idx + 1 });
  });
}
```

**Effort:** 0.5 day  
**Impact:** Iterative refinement without data duplication

---

### Layer 2 Summary

| Enhancement | Effort | Impact | Priority |
|---|---|---|---|
| Keyword match panel | 1 day | 🟢 Trust + adoption | **High** |
| Moroccan stop-words | 0.5 day | 🟢 Accuracy | **High** |
| Relative ranking thresholds | 0.5 day | 🟡 Calibration | Medium |
| Re-rank on updated JD | 0.5 day | 🟡 Workflow efficiency | Medium |

---

# ENHANCEMENT LAYER 3 — Elevate UX
## Kanban · Bulk Actions · Keyboard Navigation · Mobile

> **Why this matters:** The pipeline is the screen consultants live in. Every friction point here compounds across hundreds of status updates per week. A consultant updating 15 candidates from « Entretien » to « Offre » currently makes 15 individual select interactions. One Kanban drag-and-drop is faster and more satisfying.

---

### 3.1 Kanban Board (Pipeline alternative view)

**The gap:** List view is fine for reading. Kanban is the standard for *managing* a pipeline. Every recruiter expects it.

**Layout:**

```
┌──────────────┬──────────────┬──────────────┬──────────────┬──────────────┐
│  CV Reçu (4) │Présélect.(3) │ Entretien(2) │ Offre (1)    │ Recruté (1)  │
│  ──────────  │  ──────────  │  ──────────  │  ──────────  │  ──────────  │
│ ┌──────────┐ │ ┌──────────┐ │ ┌──────────┐ │ ┌──────────┐ │ ┌──────────┐ │
│ │ K. Benali│ │ │N. Chraibi│ │ │Y.El Fassi│ │ │ S. Tazi  │ │ │ M. Alami │ │
│ │   18%    │ │ │   74%    │ │ │   61%    │ │ │   82%    │ │ │   91%    │ │
│ │ ████░░░  │ │ │████████░ │ │ │███████░░ │ │ │█████████ │ │ │█████████ │ │
│ └──────────┘ │ └──────────┘ │ └──────────┘ │ └──────────┘ │ └──────────┘ │
│ ┌──────────┐ │ ┌──────────┐ │ ┌──────────┐ │              │              │
│ │ ...      │ │ │ ...      │ │ │ ...      │ │              │              │
└──────────────┴──────────────┴──────────────┴──────────────┴──────────────┘
      Drop zone: drag card left/right to change stage
```

**Implementation approach:**

Option A — **`@dnd-kit/core`** (12 KB, React-native DnD):
```bash
npm install @dnd-kit/core @dnd-kit/sortable
```
Most robust, handles touch, keyboard accessible, well-maintained.

Option B — **Native HTML5 drag** (0 KB, works today):
```typescript
// Each card: draggable, onDragStart stores candidateId in dataTransfer
// Each column: onDragOver + onDrop calls storage.updateCandidate({ status: colStageName })
```
Simpler, no dependency, but no animations and poor mobile experience.

**Recommendation:** Start with Option B (2 hours), migrate to `@dnd-kit` when touch support is needed.

**Toggle:** Add a grid/list icon pair in the Pipeline header to switch between views. Persisted in localStorage.

**Effort:** Option B: 0.5 day · Option A: 1.5 days  
**Impact:** Reduces status update interactions by ~70%

---

### 3.2 Bulk Actions

**Problem:** Advancing 12 candidates from Présélectionné to Entretien requires 12 individual select interactions.

**Solution:** Checkboxes on candidate cards in list view (or multi-select in Kanban). Floating action bar appears when selection > 0:

```
┌─────────────────────────────────────────────────────┐
│  3 candidats sélectionnés                           │
│  [ Changer statut ▾ ]  [ Ajouter note ]  [ ✗ ]     │
└─────────────────────────────────────────────────────┘
```

**Effort:** 0.5 day  
**Impact:** Meaningful time saving on post-interview batch updates

---

### 3.3 Keyboard Shortcuts

Power users (consultants who live in the ATS) will eventually want keyboard navigation:

| Shortcut | Action |
|---|---|
| `N` | New Campaign |
| `Tab` | Navigate between candidates |
| `→` / `←` | Advance / retreat stage (Kanban) |
| `Space` | Open/close PDF viewer |
| `E` | Edit notes on focused card |
| `Ctrl+S` / `⌘S` | Save backup |
| `Ctrl+F` | Focus search |
| `Esc` | Close modal / deselect |

**Implementation:** Single `useEffect` on `document` in `ATSPortal`, `switch` on `e.key`, dispatch via state setters. 

**Effort:** 0.5 day  
**Impact:** Low adoption initially, high satisfaction once discovered

---

### 3.4 Mobile Responsiveness

**Current state:** The ATS Portal sidebar at 244 px plus main content overflows on screens < 768 px. The public site is responsive; the ATS is not.

**Minimum viable mobile ATS:**
- Sidebar collapses to bottom nav bar on mobile
- Kanban becomes vertical (one column at a time with left/right swipe)
- PDF viewer opens as full-screen modal on mobile
- Candidate cards stack vertically, actions move to a swipe-left reveal

**Effort:** 1 day  
**When:** After Kanban is implemented (shares breakpoint logic)

---

### 3.5 Candidate Quick-View Panel

**Problem:** To see a candidate's full details (message, campaigns ranked in, complete CV), the consultant must navigate to the DB tab or scroll through the pipeline.

**Solution:** Clicking a candidate name in pipeline opens a right-side drawer (400 px) without leaving the pipeline:

```
┌─────────────────────────────────────────────────────┐
│ ← Karim Benali                          ✕            │
├─────────────────────────────────────────────────────┤
│ 📧 k.benali@email.ma  📞 +212 661...               │
│ 🎯 Poste visé : Directeur Commercial               │
│ 📅 Candidaté le 2025-05-23                         │
│ 🏆 Rang #1 sur 12 · Score 74%                      │
│ 💬 "Fort profil FMCG, 12 ans chez Danone..."       │
├─────────────────────────────────────────────────────┤
│ Matching terms    Missing terms                     │
│ [Keyword panel — Layer 2.1]                        │
├─────────────────────────────────────────────────────┤
│ Historique statuts                                  │
│ 23/05 → CV Reçu                                    │
│ 25/05 → Présélectionné (Hassan S.)                 │
│ 28/05 → Entretien                                  │
├─────────────────────────────────────────────────────┤
│ [Voir CV plein écran]  [Changer statut]            │
└─────────────────────────────────────────────────────┘
```

**Requires:** Activity log storage (see Layer 5).

**Effort:** 1 day  
**Impact:** Eliminates tab switching for candidate review

---

### Layer 3 Summary

| Enhancement | Effort | Impact | Priority |
|---|---|---|---|
| Kanban board (native DnD) | 0.5 day | 🟢 Core UX gap | **High** |
| Bulk status actions | 0.5 day | 🟢 Efficiency | **High** |
| Quick-view drawer | 1 day | 🟢 Workflow | High |
| Keyboard shortcuts | 0.5 day | 🟡 Power users | Medium |
| Mobile responsiveness | 1 day | 🟡 Accessibility | Medium |

---

# ENHANCEMENT LAYER 4 — Client Portal
## The Strategic Bet

> **Why this changes the product category:** Right now, 9BOX competes as a boutique service firm. The differentiator is consultant expertise. With a client-facing portal, 9BOX starts competing as a SaaS product — the platform itself becomes part of the value proposition. This is worth thinking about early because the architecture already supports it. It's mostly a routing and token-sharing problem, not a rebuild.

---

### 4.1 Architecture

**Today:** Consultant reviews CVs → sends shortlist by email as PDF/Excel  
**With portal:** Consultant shares a secure link → client logs into a filtered view

```
Consultant (full ATS)
    │
    ├── Creates campaign: "KAM - BMCE Account"
    ├── Ranks 20 CVs
    ├── Shortlists 5
    └── Clicks "Partager avec le client" → generates token
            │
            ▼
    9box.ma/client/abc123xyz
            │
            ▼
    Client (read-only, filtered view)
        ├── Sees only their 5 shortlisted candidates
        ├── Can like / dislike / comment on each
        ├── Can view CV PDF
        ├── Cannot see scores, other campaigns, or DB
        └── Feedback syncs back to consultant ATS in real time
```

**Token implementation (no backend, localStorage-based MVP):**

```typescript
// src/portal/share.ts

interface ShareToken {
  token: string;            // crypto.randomUUID()
  campaignId: number;
  stages: string[];         // which stages to include, e.g. ['Présélectionné']
  expiresAt: string;        // ISO date
  clientName: string;
  clientEmail: string;
  allowCV: boolean;         // can client download CVs?
}

// Encoded in URL: ?t=base64(JSON.stringify(token))
// Consultant generates it, shares link
// Client view decodes it, filters ATS data accordingly
// Client feedback (like/dislike) written back to localStorage under token key
```

**Limitation of this approach:** The token is in the URL — anyone with the URL can access it. For a true secure client portal, this requires a real backend. But for early-stage demos and trusted clients, it's sufficient and takes 1 day to implement.

---

### 4.2 Client View Features

```
Client Portal Layout
═══════════════════

HEADER: 9BOX logo + "Shortlist — KAM BMCE Account" + client company name

CANDIDATE CARDS (shortlisted only):
  ┌─────────────────────────────────────────┐
  │ 🙂 Karim Benali                         │
  │ Directeur Commercial · 12 ans exp.      │
  │ [Voir le CV]  [👍 Retenir]  [👎 Passer] │
  │ Votre commentaire : ___________         │
  └─────────────────────────────────────────┘

FOOTER: "Propulsé par 9BOX · contact@9box.ma"

WHAT'S HIDDEN: Scores, ranks, other campaigns, full DB, workflow config
```

**Feedback model:**
```typescript
interface ClientFeedback {
  token: string;
  candidateId: number;
  reaction: 'like' | 'dislike' | 'neutral';
  comment: string;
  submittedAt: string;
}
// Stored in localStorage under key: `client_feedback_${token}`
// Consultant reads it back in their ATS pipeline view
```

---

### 4.3 Shareable PDF Shortlist Report

Even without the full portal, a one-click PDF report is immediately valuable. React PDF (`@react-pdf/renderer`) generates a branded shortlist document:

```
9BOX — SHORTLIST RAPPORT                          [logo]
═══════════════════════════════════════════════

Campagne : Key Account Manager — BMCE Account
Date : 28 mai 2025
Préparé par : Hassan SEFFAR, Senior HR Consultant

─────────────────────────────────────────────────
CANDIDAT #1 — Karim Benali                 ████ Excellent
─────────────────────────────────────────────────
Expérience    : 12 ans — Danone Maroc, OCP
Formation     : MBA Finance, ISCAE
Disponibilité : Immédiate
Prétentions   : 25-30 K MAD
Recommandation: ★★★★★ Profil à rencontrer en priorité

[2 paragraphes de synthèse consultant]
─────────────────────────────────────────────────
CANDIDAT #2 — Nadia Chraibi               ███  Bon
...
```

**Effort:** 1.5 days (PDF library + template)  
**Impact:** Immediately professionalises client deliverable without portal complexity

---

### 4.4 WhatsApp Integration (Moroccan market specific)

WhatsApp is the primary business communication channel in Morocco. A one-click action to send a candidate summary to a client via WhatsApp:

```typescript
// Simple — no API needed, uses wa.me deep link
function shareToWhatsApp(candidate: Candidate, campaign: Campaign): void {
  const text = `*9BOX — Candidat recommandé*\n\n` +
    `📋 Poste : ${campaign.title}\n` +
    `👤 Nom : ${candidate.name}\n` +
    `📊 Correspondance : ${fmt(candidate.score)}\n` +
    `📧 Email : ${candidate.email}\n` +
    `📞 Téléphone : ${candidate.phone}\n\n` +
    `_Rapport complet disponible sur demande — 9BOX Recrutement_`;
  window.open(`https://wa.me/?text=${encodeURIComponent(text)}`);
}
```

**Effort:** 30 minutes  
**Impact:** Native to how consultants already communicate with clients

---

### Layer 4 Summary

| Enhancement | Effort | Impact | Priority |
|---|---|---|---|
| WhatsApp share button | 0.5h | 🟢 Immediate client comms | **Do now** |
| PDF shortlist report | 1.5 days | 🟢 Professional deliverable | **High** |
| Token-based client view | 1 day | 🟡 Product category shift | Phase 2 |
| Full client portal | 3+ days | 🟢 Strategic (needs backend) | Phase 3 |

---

# ENHANCEMENT LAYER 5 — Platform Intelligence
## Activity Log · Predictive Signals · Reporting

> **Why:** Data without memory is not intelligence. The platform currently captures moments (a score, a status) but not motion (who changed what, when, why). Activity logging unlocks reporting, accountability, and eventually predictive features.

---

### 5.1 Activity Log

Every action in the ATS should be timestamped and attributed:

```typescript
// src/ats/activity.ts

interface ActivityEntry {
  id: string;
  candidateId: number;
  campaignId: number;
  type: 'STATUS_CHANGE' | 'NOTE_ADDED' | 'CV_VIEWED'
      | 'RANKED' | 'CLIENT_FEEDBACK' | 'CAMPAIGN_CREATED';
  from?: string;        // previous status (for STATUS_CHANGE)
  to?: string;          // new status
  note?: string;        // note content
  actor: string;        // consultant name (from PIN session)
  timestamp: string;
}

// Stored in: localStorage['ats_activity']
// Max 1000 entries (FIFO), sufficient for months of use
```

**UI: Timeline per candidate** (in the Quick-View drawer from Layer 3.5):
```
📅 28/05 14:32  Classé #1 · Score 74%           (Nouvelle Campagne)
📅 28/05 15:10  CV consulté                      (Hassan S.)
📅 29/05 09:22  → Présélectionné                 (Hassan S.)
📅 30/05 16:45  Note : "Disponible sous 30j"     (Eyad SM.)
📅 31/05 11:00  → Entretien planifié             (Hassan S.)
```

**Effort:** 1 day  
**Impact:** Unlocks all downstream reporting features

---

### 5.2 Recruitment Funnel Report

With activity logging, a funnel becomes trivial to compute:

```
CAMPAGNE : Key Account Manager — BMCE Account
═══════════════════════════════════════════════
CVs analysés          ████████████████████  20 (100%)
Présélectionnés       ████████████          6  (30%)
Entretiens planifiés  ████████              4  (20%)
Offres envoyées       ████                  2  (10%)
Recrutés              ██                    1  (5%)

Temps moyen par étape:
  CV Reçu → Présélectionné    : 1.2 jours
  Présélectionné → Entretien  : 3.4 jours
  Entretien → Offre           : 5.1 jours
  Offre → Recruté             : 2.0 jours
  ─────────────────────────────────────────
  Time-to-hire total          : 11.7 jours
```

**Effort:** 0.5 day (given activity log)

---

### 5.3 Predictive Signals (Medium term)

With 6+ months of historical data:

**"Profiles like this are typically shortlisted"**  
When a new CV is uploaded, compare its TF-IDF vector against historically-hired candidates. If cosine similarity > threshold, surface a yellow flag: *"Profil similaire à 3 candidats recrutés précédemment."*

**"This campaign is moving slower than average"**  
If time-in-stage exceeds historical average by 2×, alert the consultant: *"L'étape Entretien dure 8 jours (moyenne : 3.4 j) — relance recommandée."*

**Effort:** 2 days (requires activity log + sufficient history)

---

### 5.4 Consultant Performance Dashboard (Multi-consultant future)

Once multiple consultants use the platform:

```
TABLEAU DE BORD — Mai 2025
═══════════════════════════
              Campagnes  Candidats  Recrutés  TTH moyen
Hassan S.         8          94         7      14.2 j
Eyad SM.          3          41         3       9.8 j
─────────────────────────────────────────────────────
Total            11         135        10      12.8 j
```

**Effort:** 0.5 day (given activity log with actor attribution)

---

### Layer 5 Summary

| Enhancement | Effort | Dependency | Priority |
|---|---|---|---|
| Activity log | 1 day | None | **Foundation for all** |
| Funnel report | 0.5 day | Activity log | High (post-log) |
| Candidate timeline | 0.5 day | Activity log | High (post-log) |
| Predictive signals | 2 days | 6mo of data | Phase 3 |
| Consultant dashboard | 0.5 day | Activity log | Phase 2 |

---

# PRIORITISATION MATRIX

```
                    HIGH IMPACT
                         │
    PDF Report     ██████│██████ Kanban Board
    (1.5d)               │      (0.5d)
                         │
    Activity Log   ██████│███   Keyword Panel
    (1d)                 │      (1d)
────────────────────────ー│─────────────────── HIGH EFFORT
                         │
    WhatsApp Share  █████│███   Bulk Actions
    (0.5h)               │      (0.5d)
                         │
    PIN Auth        █████│██    Moroccan Stopwords
    (0.5d)               │      (0.5d)
                         │
                    LOW IMPACT
```

```
QUADRANT ASSIGNMENT
───────────────────
DO NOW (Low effort, High impact):
  ● PIN Authentication          0.5d
  ● Manual Backup/Restore       1h
  ● WhatsApp Share              0.5h
  ● Moroccan Stop-words         0.5d
  ● Bulk Status Actions         0.5d
  ● Relative Score Thresholds   0.5d

SCHEDULE NEXT (Medium effort, High impact):
  ● Kanban Board                0.5d (native) / 1.5d (@dnd-kit)
  ● Keyword Match Panel         1d
  ● Activity Log                1d
  ● Quick-View Drawer           1d
  ● PDF Shortlist Report        1.5d
  ● Job Posts CRUD              1d

PLAN CAREFULLY (High effort, High impact):
  ● Client Portal (token)       1d
  ● Re-rank on updated JD       0.5d
  ● Mobile responsiveness       1d
  ● Supabase migration          2d

SKIP OR DEFER (Low impact / requires data):
  ● Predictive signals          (needs 6mo data)
  ● Consultant dashboard        (needs multiple users)
  ● Keyboard shortcuts          (nice-to-have)
```

---

# PHASED ROADMAP

```
PHASE 0 — Harden (Week 1)           Estimated: 2–3 days
═════════════════════════
□ ATS PIN authentication             0.5d
□ Manual backup + restore            0.5d
□ Job posts CRUD (localStorage)      1d
□ WhatsApp share button              0.5h
□ Moroccan stop-words                0.5d
─────────────────────────────────────────────────────────
Outcome: Platform safe to use for real client mandates

PHASE 1 — Sharpen (Weeks 2–3)       Estimated: 4–5 days
══════════════════════════════
□ Keyword match panel (score XAI)    1d
□ Relative ranking thresholds        0.5d
□ Re-rank on updated job desc        0.5d
□ Kanban board (native HTML5 DnD)    0.5d
□ Bulk status actions                0.5d
□ Activity log (foundation)          1d
□ Candidate quick-view drawer        1d
─────────────────────────────────────────────────────────
Outcome: Consultants use the pipeline daily, confidently

PHASE 2 — Deliver (Weeks 4–6)       Estimated: 5–6 days
══════════════════════════════
□ PDF shortlist report               1.5d
□ Funnel report + TTH metrics        0.5d
□ Candidate activity timeline        0.5d
□ Token-based client portal          1d
□ Supabase migration                 2d
─────────────────────────────────────────────────────────
Outcome: Client deliverables are platform-native, data is safe

PHASE 3 — Scale (Month 2+)          Estimated: 2+ weeks
═══════════════════════════
□ @dnd-kit Kanban (touch/mobile)
□ Full client portal (React Router)
□ Email notifications (Resend)
□ Multi-consultant auth (JWT)
□ Predictive profile matching
□ LinkedIn CV import (URL parsing)
□ Mobile-first ATS redesign
─────────────────────────────────────────────────────────
Outcome: 9BOX becomes a SaaS product, not just a tool
```

---

# QUICK WIN CHECKLIST
### Things that can be done in < 2 hours total, right now

```
□ [30min] Add WhatsApp share button to candidate pipeline cards
□ [1h]    Implement manual JSON backup + restore in ATS sidebar
□ [30min] Expand stop-word list with Moroccan market jargon
□ [1h]    Add relative ranking thresholds (config slider in campaign form)
□ [30min] Add "Copy email" and "Copy phone" buttons on candidate cards
□ [30min] Add campaign creation date + candidate count to Analytics header
□ [30min] Empty state illustrations for DB tab when no CVs exist
□ [30min] Add score percentage to Kanban card preview
```

---

# TECHNICAL DEBT REGISTER

| Item | Risk | Fix |
|---|---|---|
| `ApplicationModal` in App.tsx marked `@ts-expect-error` | Low | Delete it — fully replaced by `CandidateApplicationForm` |
| `sampleJobs` hardcoded in App.tsx | Medium | Move to `job-storage.ts` (Layer 1.3) |
| `HRPortal` component never rendered | Low | Remove or absorb into ATSPortal |
| TF-IDF stop-word list is English-only | Medium | Layer 2.2 fix |
| PDF viewer reloads from IndexedDB on every re-render | Low | Cache in `useRef` after first load |
| No loading state when PDF is fetching from IndexedDB | Low | Add skeleton / spinner |
| `crypto.randomUUID()` not polyfilled for older browsers | Low | Add `uuid` package as fallback |
| Base64 CVs are never purged from IndexedDB | Medium | Add retention policy (e.g. delete after 90 days) |

---

# DECISION LOG

| Decision | Rationale | Revisit when |
|---|---|---|
| localStorage over IndexedDB for metadata | Simpler API, sufficient for < 1000 records | > 500 campaigns created |
| PDF base64 in IndexedDB | No file size limit, browser-native | Moving to real backend |
| TF-IDF over embeddings | Zero cost, zero API calls, works offline | Client demands > 80% accuracy |
| No backend | Fastest path to working product | Multi-consultant use required |
| PIN auth over JWT | No backend required | Second consultant joins the team |
| Workflow stored in Campaign object | Simpler than separate Workflow entity | Reusable workflow templates needed |

---

*9BOX Product Brief · v1.0 · May 2025*  
*Prepared from platform audit of 2,818 lines across 13 TypeScript/React files*
