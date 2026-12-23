/**
 * Cuadros de Twenty One Pilots en la pared del estudio.
 * Sin `cover` se dibuja un póster geométrico propio; con `cover` se usa esa imagen
 * cuadrada (por ejemplo '/albums/trench.webp', guardada en public/albums/).
 */
export interface Album {
  title: string;
  motif: 'vessel' | 'blurryface' | 'trench' | 'scaled' | 'clancy' | 'breach';
  cover?: string;
}

export const albums: Album[] = [
  { title: 'Vessel', motif: 'vessel' },
  { title: 'Blurryface', motif: 'blurryface' },
  { title: 'Trench', motif: 'trench' },
  { title: 'Scaled and Icy', motif: 'scaled' },
  { title: 'Clancy', motif: 'clancy' },
  { title: 'Breach', motif: 'breach' },
];
