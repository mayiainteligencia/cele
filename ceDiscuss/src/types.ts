export type VoiceType = 'queja' | 'proyecto' | 'idea' | 'necesidad' | 'otro';
export type VoiceCategory = 'agua' | 'seguridad' | 'salud' | 'educacion' | 'transporte' | 'medio-ambiente' | 'servicios' | 'economia' | 'otro';

/** Una voz ciudadana. La ubicación llega solo hasta municipio: nunca se guarda dirección ni IP. */
export interface Voice {
  id: string;
  type: VoiceType;
  category: VoiceCategory;
  stateId: string;          // clave INEGI de 2 dígitos, p. ej. "09"
  municipalityId: string;   // clave INEGI de 5 dígitos, p. ej. "09007"
  title: string;
  description: string;
  contact?: string;         // opcional; nunca se muestra en el muro
  createdAt: string;        // ISO 8601
}

export type VoiceInput = Omit<Voice, 'id' | 'createdAt'>;

export interface VoiceFilter {
  type?: VoiceType;
  stateId?: string;
  category?: VoiceCategory;
}

export interface Place { id: string; name: string }
