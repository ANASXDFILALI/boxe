// ─── Persistence Layer (localStorage) ────────────────────────────────────────

import type { Campaign, Candidate, ApplicationCV, WorkflowStage } from './types';
import { DEFAULT_STAGES } from './types';

// ── ContactMessage ─────────────────────────────────────────────────────────────

export interface ContactMessage {
  id:          string;
  type:        'info' | 'client';
  name:        string;
  email:       string;
  phone:       string;
  message:     string;
  jobTitle?:   string;
  extra?:      string;
  submittedAt: string;
  read:        boolean;
}

const K = {
  campaigns:    'ats_campaigns',
  candidates:   'ats_candidates',
  applications: 'ats_applications',
  contacts:     'ats_contacts',
  campId:       'ats_camp_id',
  candId:       'ats_cand_id',
} as const;

// ── Helpers ───────────────────────────────────────────────────────────────────

function nextId(key: string): number {
  const n = parseInt(localStorage.getItem(key) ?? '0', 10) + 1;
  localStorage.setItem(key, String(n));
  return n;
}

function load<T>(key: string): T[] {
  try { return JSON.parse(localStorage.getItem(key) ?? '[]') as T[]; }
  catch { return []; }
}

function persist<T>(key: string, data: T[]): void {
  localStorage.setItem(key, JSON.stringify(data));
}

// ── Campaigns ─────────────────────────────────────────────────────────────────

export function listCampaigns(): Campaign[] {
  return load<Campaign>(K.campaigns)
    .map(c => ({ ...c, workflow: c.workflow ?? [] }))   // back-compat
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export function getCampaign(id: number): Campaign | undefined {
  return listCampaigns().find(c => c.id === id);
}

export function createCampaign(data: Omit<Campaign, 'id'>): Campaign {
  const list = load<Campaign>(K.campaigns);
  const item: Campaign = { ...data, id: nextId(K.campId) };
  persist(K.campaigns, [...list, item]);
  return item;
}

export function updateCampaignWorkflow(id: number, workflow: WorkflowStage[]): void {
  const list = load<Campaign>(K.campaigns);
  const idx  = list.findIndex(c => c.id === id);
  if (idx !== -1) { list[idx].workflow = workflow; persist(K.campaigns, list); }
}

export function updateCampaignDescription(id: number, description: string): void {
  const list = load<Campaign>(K.campaigns);
  const idx  = list.findIndex(c => c.id === id);
  if (idx !== -1) { list[idx].description = description; persist(K.campaigns, list); }
}

export function updateCampaign(id: number, patch: Partial<Omit<Campaign, 'id'>>): void {
  const list = load<Campaign>(K.campaigns);
  const idx  = list.findIndex(c => c.id === id);
  if (idx !== -1) { list[idx] = { ...list[idx], ...patch }; persist(K.campaigns, list); }
}

export function listPublishedCampaigns(): Campaign[] {
  return listCampaigns().filter(c => c.published === true);
}

export function deleteCampaign(id: number): void {
  persist(K.campaigns,  load<Campaign> (K.campaigns ).filter(c => c.id !== id));
  persist(K.candidates, load<Candidate>(K.candidates).filter(c => c.campaignId !== id));
}

// ── Effective workflow for a campaign ─────────────────────────────────────────

export function effectiveWorkflow(campaignId: number): WorkflowStage[] {
  const c = getCampaign(campaignId);
  return c && c.workflow.length > 0 ? c.workflow : DEFAULT_STAGES;
}

// ── Candidates ────────────────────────────────────────────────────────────────

export function listCandidates(campaignId?: number): Candidate[] {
  const all = load<Candidate>(K.candidates);
  return campaignId !== undefined
    ? all.filter(c => c.campaignId === campaignId)
    : all;
}

export function bulkInsertCandidates(rows: Omit<Candidate, 'id'>[]): void {
  const existing = load<Candidate>(K.candidates);
  const newRows  = rows.map(r => ({ ...r, id: nextId(K.candId) }));
  persist(K.candidates, [...existing, ...newRows]);
}

export function updateCandidate(id: number, patch: Partial<Omit<Candidate, 'id'>>): void {
  const all = load<Candidate>(K.candidates);
  const idx = all.findIndex(c => c.id === id);
  if (idx !== -1) { all[idx] = { ...all[idx], ...patch }; persist(K.candidates, all); }
}

// ── Applications ──────────────────────────────────────────────────────────────

export function listApplications(): ApplicationCV[] {
  return load<ApplicationCV>(K.applications).sort(
    (a, b) => b.submittedAt.localeCompare(a.submittedAt),
  );
}

export function createApplication(data: Omit<ApplicationCV, 'id' | 'campaignIds'>): ApplicationCV {
  const list = load<ApplicationCV>(K.applications);
  const item: ApplicationCV = { ...data, id: crypto.randomUUID(), campaignIds: [] };
  persist(K.applications, [...list, item]);
  return item;
}

export function deleteApplication(id: string): void {
  persist(K.applications, load<ApplicationCV>(K.applications).filter(a => a.id !== id));
}

export function markApplicationRanked(id: string, campaignId: number): void {
  const list = load<ApplicationCV>(K.applications);
  const idx  = list.findIndex(a => a.id === id);
  if (idx !== -1 && !list[idx].campaignIds.includes(campaignId)) {
    list[idx].campaignIds.push(campaignId);
    persist(K.applications, list);
  }
}

export function clearAllData(): void {
  Object.values(K).forEach(k => localStorage.removeItem(k));
}

// ── Contacts ──────────────────────────────────────────────────────────────────

export function createContact(data: Omit<ContactMessage, 'id' | 'submittedAt' | 'read'>): ContactMessage {
  const list = load<ContactMessage>(K.contacts);
  const item: ContactMessage = { ...data, id: crypto.randomUUID(), submittedAt: new Date().toISOString(), read: false };
  persist(K.contacts, [...list, item]);
  return item;
}

export function listContacts(): ContactMessage[] {
  return load<ContactMessage>(K.contacts).sort((a, b) => b.submittedAt.localeCompare(a.submittedAt));
}

export function markContactRead(id: string): void {
  const list = load<ContactMessage>(K.contacts);
  const idx  = list.findIndex(c => c.id === id);
  if (idx !== -1) { list[idx].read = true; persist(K.contacts, list); }
}

export function deleteContact(id: string): void {
  persist(K.contacts, load<ContactMessage>(K.contacts).filter(c => c.id !== id));
}
