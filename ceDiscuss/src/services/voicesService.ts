import { DEMO_VOICES } from '../data/demoVoices';
import { SEED_VOICES } from '../data/seedVoices';
import type { AnalyzedVoice, Voice, VoiceFilter, VoiceInput } from '../types';
import { analysisService } from './analysisService';

/**
 * Capa de servicio de voces. HOY guarda en localStorage del navegador; para migrar a Firebase (Firestore) se cambia solo
 * la implementación de create(), list(), listForAnalysis() y deleteLocalData() — el resto de la aplicación solo conoce esta interfaz.
 * La ubicación llega hasta municipio: no hay campos de dirección ni de IP.
 * El contacto se guarda en otra llave (otra colección con Firestore) y NUNCA sale de esta capa.
 */
export interface VoicesService {
  create(input: VoiceInput): Promise<Voice>;
  list(filter?: VoiceFilter): Promise<Voice[]>;
  /** Para el panel: voces reales y de ejemplo SEPARADAS, ambas con clasificación. Sin contacto. */
  listForAnalysis(): Promise<{ real: AnalyzedVoice[]; examples: AnalyzedVoice[] }>;
  /** Borra todo lo guardado en este navegador (voces y contactos). */
  deleteLocalData(): Promise<void>;
}

const KEY = 'cediscuss:voices:v1';
const CONTACTS_KEY = 'cediscuss:contacts:v1';
// Con Firestore esta espera desaparece sola; aquí evita que el estado "enviando" parpadee de forma ilegible.
const LATENCY_MS = 350;
const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

export const isExample = (v: Voice): boolean => v.id.startsWith('ejemplo-');

function readContacts(): Record<string, string> {
  try { return JSON.parse(localStorage.getItem(CONTACTS_KEY) ?? '{}') as Record<string, string>; } catch { return {}; }
}

function readStored(): Voice[] {
  try {
    const raw = localStorage.getItem(KEY);
    const stored = raw ? (JSON.parse(raw) as (Voice & { contact?: string })[]) : [];
    // Migración: las voces guardadas antes de la Fase 1 traían el contacto dentro; se separa una sola vez.
    if (stored.some((v) => 'contact' in v)) {
      const contacts = readContacts();
      stored.forEach((v) => { if (v.contact) contacts[v.id] = v.contact; delete v.contact; });
      localStorage.setItem(CONTACTS_KEY, JSON.stringify(contacts));
      localStorage.setItem(KEY, JSON.stringify(stored));
    }
    return stored;
  } catch {
    return [];   // almacenamiento bloqueado o dañado: se trabaja sin lo guardado
  }
}

const newId = (): string => (typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : `v-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`);

async function analyzed(vs: Voice[]): Promise<AnalyzedVoice[]> {
  return Promise.all(vs.map(async (v) => (v.analysis ? (v as AnalyzedVoice) : { ...v, analysis: await analysisService.classify(v) })));
}

export const voicesService: VoicesService = {
  async create(input) {
    await wait(LATENCY_MS);
    const id = newId();
    const voice: Voice = {
      id, type: input.type, category: input.category, stateId: input.stateId, municipalityId: input.municipalityId,
      title: input.title.trim(), description: input.description.trim(), createdAt: new Date().toISOString(),
      analysis: await analysisService.classify({ title: input.title, description: input.description, type: input.type, category: input.category }),
    };
    try {
      localStorage.setItem(KEY, JSON.stringify([voice, ...readStored()]));
      if (input.contact?.trim()) localStorage.setItem(CONTACTS_KEY, JSON.stringify({ ...readContacts(), [id]: input.contact.trim() }));
    } catch {
      throw new Error('No se pudo guardar en este navegador (almacenamiento lleno o bloqueado).');
    }
    return voice;
  },

  async list(filter = {}) {
    const all = [...readStored(), ...SEED_VOICES].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    return all.filter((v) => (!filter.type || v.type === filter.type) && (!filter.stateId || v.stateId === filter.stateId) && (!filter.category || v.category === filter.category));
  },

  async listForAnalysis() {
    const [real, examples] = await Promise.all([analyzed(readStored()), analyzed([...SEED_VOICES, ...DEMO_VOICES])]);
    return { real, examples };
  },

  async deleteLocalData() {
    localStorage.removeItem(KEY);
    localStorage.removeItem(CONTACTS_KEY);
  },
};
