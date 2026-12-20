import type { Variants } from 'framer-motion';

/** Shared easing — soft, premium decelerate curve. */
export const EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

/** Fade-up entrance used for text and media inside cards. */
export const rise = (delay = 0): Variants => ({
  hidden: { opacity: 0, y: 16 },
  show: { opacity: 1, y: 0, transition: { duration: 0.65, delay, ease: EASE } },
});

/** Slide + fade used while switching between cards. */
export const stageVariants: Variants = {
  enter: (d: number) => ({ opacity: 0, x: d > 0 ? 72 : -72, scale: 0.985 }),
  center: { opacity: 1, x: 0, scale: 1 },
  exit: (d: number) => ({ opacity: 0, x: d > 0 ? -56 : 56, scale: 0.99 }),
};

/** Gentle phase transitions (envelope → welcome → cards). */
export const phaseFade: Variants = {
  initial: { opacity: 0 },
  animate: { opacity: 1, transition: { duration: 0.5, ease: EASE } },
  exit: { opacity: 0, transition: { duration: 0.35, ease: 'easeIn' } },
};
