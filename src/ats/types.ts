// ─── Workflow ─────────────────────────────────────────────────────────────────

export interface WorkflowStage {
  id: string;
  name: string;
  /** Text / border color (hex) */
  color: string;
  /** Background color (hex) */
  bg: string;
  order: number;
}

/** Default 6-stage workflow — used when campaign.workflow is empty */
export const DEFAULT_STAGES: WorkflowStage[] = [
  { id: 'cv_screened',   name: 'CV Reçu',             color: '#64748B', bg: '#F1F5F9', order: 0 },
  { id: 'shortlisted',   name: 'Présélectionné',       color: '#2563EB', bg: '#EFF6FF', order: 1 },
  { id: 'interview',     name: 'Entretien',            color: '#7C3AED', bg: '#F5F3FF', order: 2 },
  { id: 'offer',         name: 'Offre Envoyée',        color: '#D97706', bg: '#FFFBEB', order: 3 },
  { id: 'hired',         name: 'Recruté',              color: '#059669', bg: '#ECFDF5', order: 4 },
  { id: 'rejected',      name: 'Refusé',               color: '#DC2626', bg: '#FEF2F2', order: 5 },
];

export function getStageStyle(
  stageName: string,
  stages: WorkflowStage[],
): { color: string; bg: string } {
  return (
    stages.find(s => s.name === stageName) ??
    DEFAULT_STAGES.find(s => s.name === stageName) ??
    { color: '#64748B', bg: '#F1F5F9' }
  );
}

// ─── Campaign & Candidate ─────────────────────────────────────────────────────

export interface Campaign {
  id: number;
  title: string;
  description: string;
  target: number;
  createdAt: string;
  /** Custom workflow stages — empty array means use DEFAULT_STAGES */
  workflow: WorkflowStage[];
  // Champs publics (affichage page d'accueil)
  location?: string;
  contractType?: string;
  salary?: string;
  department?: string;
  requirements?: string[];
  benefits?: string[];
  published?: boolean;
  featured?: boolean;
}

export interface Candidate {
  id: number;
  campaignId: number;
  applicationId: string | null;
  filename: string;
  name: string;
  email: string;
  phone: string;
  score: number;
  rank: number;
  /** Stage name from the campaign's workflow */
  status: string;
  notes: string;
}

// ─── Legacy aliases kept for backward compat ─────────────────────────────────

export type CandidateStatus = string;

export const ALL_STATUSES = DEFAULT_STAGES.map(s => s.name);

export const STATUS_COLORS: Record<string, { text: string; bg: string }> = Object.fromEntries(
  DEFAULT_STAGES.map(s => [s.name, { text: s.color, bg: s.bg }]),
);

// ─── Application (CV soumis par le candidat) ──────────────────────────────────

export type ApplicationSource = 'online_form' | 'manual_upload';

export interface ApplicationCV {
  id: string;
  name: string;
  email: string;
  phone: string;
  position: string;
  message: string;
  filename: string;
  cvText: string | null;
  submittedAt: string;
  source: ApplicationSource;
  campaignIds: number[];
}

export interface ParsedCV {
  file: File;
  text: string | null;
  base64: string;
}
