import type { MultiPolygon, Polygon } from 'geojson';
export interface Place { id: string; name: string }
export type Role = 'brigadista' | 'coordinador';
export type Coverage = 'sin-tocar' | 'parcial' | 'cubierta';
export type SyncStatus = 'device' | 'pending' | 'synced';
export type Result = 'atendio' | 'no-estaba' | 'rechazo';
export type Intent = 'favorable' | 'indeciso' | 'contrario';

export interface Factors { persuadibles: number; participacion: number; margen: number; cobertura: number }
export interface Section {
  id: string;            // número de sección (real) o "D-01" (forma aproximada de demostración)
  n: number;
  geometry: Polygon | MultiPolygon;
  center: [number, number];   // punto interior (polylabel)
  score: number;         // 0-100
  factors: Factors;
  motive: string;
  streetsTotal: number;
  streetsDone: number;
  brigadistaId: string;
  dayId: string;
}
export interface Visit {
  id: string; sectionId: string; municipioId: string; result: Result; intent: Intent | null;
  themes: string[]; note: string; at: number; status: SyncStatus;
}
