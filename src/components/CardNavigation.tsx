import { useSwipeable } from 'react-swipeable';
import { AnimatePresence, motion } from 'framer-motion';
import BirthdayCard from './BirthdayCard';
import { birthdayCards } from '../data/birthdayCards';
import { stageVariants } from '../utils/motion';
import type { PhotoRequest } from './PhotoLightbox';

interface Props {
  index: number;
  direction: number;
  onSwipe: (delta: number) => void;
  onCelebrate: (mode: 'gentle' | 'grand') => void;
  onOpenPhoto: (photo: PhotoRequest) => void;
  onOpenSurprise: () => void;
}

/**
 * One card at a time with touch swipe, mouse drag and slide + fade
 * transitions. Vertical page scrolling is never hijacked (react-swipeable
 * only fires on clearly horizontal gestures, and cards never scroll).
 */
export default function CardNavigation({
  index,
  direction,
  onSwipe,
  onCelebrate,
  onOpenPhoto,
  onOpenSurprise,
}: Props) {
  const card = birthdayCards[index];

  const swipeable = useSwipeable({
    onSwipedLeft: () => onSwipe(1),
    onSwipedRight: () => onSwipe(-1),
    delta: 55,
    trackTouch: true,
    trackMouse: true,
    preventScrollOnSwipe: false,
  });

  return (
    <div className="stage" {...swipeable}>
      <AnimatePresence initial={false} custom={direction}>
        <motion.div
          key={card.id}
          className="stage__item"
          custom={direction}
          variants={stageVariants}
          initial="enter"
          animate="center"
          exit="exit"
          transition={{ duration: 0.48, ease: [0.22, 1, 0.36, 1] }}
        >
          <BirthdayCard
            card={card}
            onCelebrate={onCelebrate}
            onOpenPhoto={onOpenPhoto}
            onOpenSurprise={onOpenSurprise}
          />
        </motion.div>
      </AnimatePresence>

      {index === 0 && card.instruction && (
        <div className="swipe-hint stage__hint" aria-hidden="true">
          <span className="swipe-hint__text">{card.instruction}</span>
          <span className="swipe-hint__arrow">→</span>
        </div>
      )}
    </div>
  );
}
