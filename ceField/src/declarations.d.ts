declare module 'polylabel' {
  /** Punto más lejano a cualquier borde del polígono (anillo exterior + huecos). */
  export default function polylabel(polygon: number[][][], precision?: number, debug?: boolean): [number, number] & { distance: number };
}
