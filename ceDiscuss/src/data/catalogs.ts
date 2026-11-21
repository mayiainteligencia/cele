import type { VoiceCategory, VoiceType } from '../types';

export const VOICE_TYPES: { id: VoiceType; label: string; hint: string }[] = [
  { id: 'queja', label: 'Queja', hint: 'Algo que no funciona' },
  { id: 'proyecto', label: 'Proyecto', hint: 'Algo que se puede construir' },
  { id: 'idea', label: 'Idea', hint: 'Una propuesta para mejorar' },
  { id: 'necesidad', label: 'Necesidad', hint: 'Algo que hace falta' },
  { id: 'otro', label: 'Otro', hint: 'Lo que no encaja arriba' },
];

export const CATEGORIES: { id: VoiceCategory; label: string }[] = [
  { id: 'agua', label: 'Agua' },
  { id: 'seguridad', label: 'Seguridad' },
  { id: 'salud', label: 'Salud' },
  { id: 'educacion', label: 'Educación' },
  { id: 'transporte', label: 'Transporte' },
  { id: 'medio-ambiente', label: 'Medio ambiente' },
  { id: 'servicios', label: 'Servicios' },
  { id: 'economia', label: 'Economía' },
  { id: 'otro', label: 'Otro' },
];

export const typeLabel = (id: VoiceType): string => VOICE_TYPES.find((t) => t.id === id)?.label ?? id;
export const categoryLabel = (id: VoiceCategory): string => CATEGORIES.find((c) => c.id === id)?.label ?? id;
