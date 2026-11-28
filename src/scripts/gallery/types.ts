/* Shapes shared by the gallery scripts (serialised by GalleryExperience.astro). */
export interface GItem {
  id: string;
  album: string;
  type: 'photo' | 'video';
  w: number;
  h: number;
  caption: string;
  alt: string;
  credit: string;
  videoUrl?: string;
  thumb: string;   // ~800px rendition (grid, lightbox first paint)
  full: string;    // largest rendition (lightbox)
  field: string;   // texture for the WebGL field (~512px)
}
export interface GData {
  album: string;
  base: string;
  albums: { slug: string; title: string }[];
  items: GItem[];
}
export interface FieldApi {
  setActive(on: boolean): void;
  setFilter(slug: string, jump?: boolean): void;
  getRect(idx: number): DOMRect | null;
  destroy(): void;
}
