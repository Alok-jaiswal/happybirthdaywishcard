import neetuMain from '../assets/neetu/neetu-main.webp';
import neetuTraditional from '../assets/neetu/neetu-traditional.webp';
import neetuCasual from '../assets/neetu/neetu-casual.webp';
import neetuCool from '../assets/neetu/neetu-cool.webp';
import neetuEvening from '../assets/neetu/neetu-evening.webp';
import neetuPortrait from '../assets/neetu/neetu-portrait.webp';
import neetuDreamy from '../assets/neetu/neetu-dreamy.webp';
import neetuCake from '../assets/neetu/neetu-cake.webp';
import neetuSmile from '../assets/neetu/neetu-smile.webp';

/**
 * Central photo configuration.
 * To replace a photograph, drop the new file into `src/assets/neetu/`
 * (same file name, or update the import here) — nothing else needs to change.
 */
export const images = {
  /** Welcome screen — bright, sunny smile */
  main: neetuMain,
  /** Card 01 — red saree, full-length portrait */
  traditional: neetuTraditional,
  /** Card 02 polaroid — casual selfie */
  casual: neetuCasual,
  /** Card 02 polaroid — sunglasses + greenery */
  cool: neetuCool,
  /** Card 02 polaroid — evening outing */
  evening: neetuEvening,
  /** Card 03 — relaxed café portrait */
  portrait: neetuPortrait,
  /** Card 04 — dreamy pink saree at night */
  dreamy: neetuDreamy,
  /** Card 05 — with the birthday cake */
  cake: neetuCake,
  /** Card 06 — close-up smile */
  smile: neetuSmile,
} as const;

export type ImageKey = keyof typeof images;
