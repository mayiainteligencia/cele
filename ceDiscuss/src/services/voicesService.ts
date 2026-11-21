import { SEED_VOICES } from '../data/seedVoices';
import type { Voice, VoiceFilter, VoiceInput } from '../types';

/**
 * Capa de servicio de voces. HOY guarda en localStorage del navegador; para migrar a Firebase (Firestore) se cambia solo
 * la implementación de create() y list() — el resto de la aplicación solo conoce esta interfaz.
 * La ubicación llega hasta municipio: no hay campos de dirección ni de IP.
 */
export interface VoicesService {
  create(input: VoiceInput): Promise<Voice>;
  list(filter?: VoiceFilter): Promise<Voice[]>;
}

const KEY = 'cediscuss:voices:v1';
// Con Firestore esta espera desaparece sola; aquí evita que el estado "enviando" parpadee de forma ilegible.
const LATENCY_MS = 350;
const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

export const isExample = (v: Voice): boolean => v.id.startsWith('ejemplo-');

function readStored(): Voice[] {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as Voice[]) : [];
  } catch {
    return [];   // almacenamiento bloqueado o dañado: se trabaja sin lo guardado
  }
}

const newId = (): string => (typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : `v-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`);

export const voicesService: VoicesService = {
  async create(input) {
    await wait(LATENCY_MS);
    const voice: Voice = {
      id: newId(), type: input.type, category: input.category, stateId: input.stateId, municipalityId: input.municipalityId,
      title: input.title.trim(), description: input.description.trim(), createdAt: new Date().toISOString(),
      ...(input.contact?.trim() ? { contact: input.contact.trim() } : {}),
    };
    try {
      localStorage.setItem(KEY, JSON.stringify([voice, ...readStored()]));
    } catch {
      throw new Error('No se pudo guardar en este navegador (almacenamiento lleno o bloqueado).');
    }
    return voice;
  },

  async list(filter = {}) {
    const all = [...readStored(), ...SEED_VOICES].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    return all.filter((v) => (!filter.type || v.type === filter.type) && (!filter.stateId || v.stateId === filter.stateId) && (!filter.category || v.category === filter.category))
      // el contacto es privado: nunca sale de la capa de servicio hacia el muro
      .map(({ contact: _contact, ...rest }) => rest);
  },
};
