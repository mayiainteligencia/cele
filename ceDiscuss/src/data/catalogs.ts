import type { Urgency, VoiceCategory, VoiceType } from '../types';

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

export const URGENCIES: { id: Urgency; label: string }[] = [
  { id: 'baja', label: 'Baja' },
  { id: 'media', label: 'Media' },
  { id: 'alta', label: 'Alta' },
];

export const SDG_NAMES = ['Fin de la pobreza', 'Hambre cero', 'Salud y bienestar', 'Educación de calidad', 'Igualdad de género', 'Agua limpia y saneamiento', 'Energía asequible y no contaminante',
  'Trabajo decente y crecimiento económico', 'Industria, innovación e infraestructura', 'Reducción de las desigualdades', 'Ciudades y comunidades sostenibles', 'Producción y consumo responsables',
  'Acción por el clima', 'Vida submarina', 'Vida de ecosistemas terrestres', 'Paz, justicia e instituciones sólidas', 'Alianzas para lograr los objetivos'];

export const sdgLabel = (n: number | null): string => (n ? `ODS ${n}: ${SDG_NAMES[n - 1]}` : 'Sin ODS identificado');
export const urgencyLabel = (id: Urgency): string => URGENCIES.find((u) => u.id === id)?.label ?? id;

export const typeLabel = (id: VoiceType): string => VOICE_TYPES.find((t) => t.id === id)?.label ?? id;
export const categoryLabel = (id: VoiceCategory): string => CATEGORIES.find((c) => c.id === id)?.label ?? id;
