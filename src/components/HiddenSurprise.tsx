import { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Star, X } from 'lucide-react';
import { EASE } from '../utils/motion';

interface Props {
  open: boolean;
  onClose: () => void;
}

const HIDDEN_MESSAGE =
  'Just a little reminder that you deserve every beautiful thing life has to offer. Keep smiling, Neetu! ❤️';

/**
 * The hidden birthday surprise — a little golden star on card three
 * reveals a warm message with a star-burst animation.
 */
export default function HiddenSurprise({ open, onClose }: Props) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="surprise"
          role="dialog"
          aria-modal="true"
          aria-label="A hidden birthday surprise"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.3 }}
          onClick={onClose}
        >
          <motion.div
            className="surprise__panel"
            initial={{ scale: 0.7, opacity: 0, rotate: -4 }}
            animate={{ scale: 1, opacity: 1, rotate: 0 }}
            exit={{ scale: 0.8, opacity: 0 }}
            transition={{ duration: 0.5, ease: EASE }}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              className="surprise__close"
              onClick={onClose}
              aria-label="Close surprise"
              autoFocus
            >
              <X size={18} aria-hidden="true" />
            </button>

            <span className="surprise__burst" aria-hidden="true">
              {Array.from({ length: 8 }, (_, i) => (
                <span key={i} className="surprise__ray" style={{ transform: `rotate(${i * 45}deg)` }} />
              ))}
            </span>

            <motion.span
              className="surprise__star"
              initial={{ scale: 0, rotate: -90 }}
              animate={{ scale: 1, rotate: 0 }}
              transition={{ delay: 0.15, type: 'spring', stiffness: 220, damping: 14 }}
            >
              <Star size={38} fill="currentColor" strokeWidth={1} aria-hidden="true" />
            </motion.span>

            <p className="script-accent surprise__eyebrow">a little hidden surprise</p>

            <motion.p
              className="surprise__msg"
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3, duration: 0.55, ease: EASE }}
            >
              {HIDDEN_MESSAGE}
            </motion.p>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
