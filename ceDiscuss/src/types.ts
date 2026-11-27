export type VoiceType = 'queja' | 'proyecto' | 'idea' | 'necesidad' | 'otro';
export type VoiceCategory = 'agua' | 'seguridad' | 'salud' | 'educacion' | 'transporte' | 'medio-ambiente' | 'servicios' | 'economia' | 'otro';
export type Urgency = 'baja' | 'media' | 'alta';

/** Clasificación para el análisis agregado. `auto` dice qué campos los estimó el sistema y cuáles los declaró la persona. */
export interface Analysis {
  topic: VoiceCategory;
  kind: Exclude<VoiceType, 'otro'>;
  urgency: Urgency;
  sdg: number | null;       // ODS 1-17; null si no se identificó
  auto: { topic: boolean; kind: boolean; urgency: boolean; sdg: boolean };
  method: string;           // p. ej. "reglas-v1"; con Gemini sería "gemini-..."
}

/** Una voz ciudadana. La ubicación llega solo hasta municipio: nunca se guarda dirección ni IP. El contacto NO vive aquí: se guarda aparte. */
export interface Voice {
  id: string;
  type: VoiceType;
  category: VoiceCategory;
  stateId: string;          // clave INEGI de 2 dígitos, p. ej. "09"
  municipalityId: string;   // clave INEGI de 5 dígitos, p. ej. "09007"
  title: string;
  description: string;
  createdAt: string;        // ISO 8601
  analysis?: Analysis;      // las voces guardadas antes de la Fase 1 no la traen; se calcula al leerlas
}

export type AnalyzedVoice = Voice & { analysis: Analysis };

/** Lo que llega del formulario. `contact` se separa de la voz al guardar. */
export type VoiceInput = Omit<Voice, 'id' | 'createdAt' | 'analysis'> & { contact?: string };

export interface VoiceFilter {
  type?: VoiceType;
  stateId?: string;
  category?: VoiceCategory;
}

export interface Place { id: string; name: string }
