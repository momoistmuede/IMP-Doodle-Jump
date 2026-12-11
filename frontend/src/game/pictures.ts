import { FINALE_PICTURES } from './finale';
import { ZONES } from './zones';

/**
 * Background pictures of the zones (public/backgrounds) and of the finale, by file name. Unlike the
 * pixel-art layer they are drawn sharp (render.ts), so the speech bubbles of the hotline stay readable.
 */
export type Pictures = ReadonlyMap<string, HTMLImageElement>;

export async function loadPictures(): Promise<Pictures> {
  const files = [...new Set([...ZONES.flatMap((zone) => (zone.picture ? [zone.picture] : [])), ...FINALE_PICTURES])];
  return new Map(await Promise.all(files.map(async (file) => [file, await loadPicture(file)] as const)));
}

async function loadPicture(file: string): Promise<HTMLImageElement> {
  const image = new Image();
  image.src = `/backgrounds/${file}`;
  try {
    await image.decode();
  } catch {
    throw new Error(`Hintergrund ${file} nicht ladbar`);
  }
  return image;
}
