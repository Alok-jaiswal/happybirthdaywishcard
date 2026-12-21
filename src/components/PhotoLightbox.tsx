import { useEffect, useRef } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { X, ZoomIn } from 'lucide-react';
import { EASE } from '../utils/motion';

export interface PhotoRequest {
  src: string;
  alt: string;
}

interface Props {
  photo: PhotoRequest | null;
  onClose: () => void;
}

/**
 * Elegant full-screen photo enlargement.
 * Opens with a smooth zoom-in, closes via the X, backdrop tap or Escape.
 * While open, card navigation is blocked (the overlay covers the stage).
 */
export default function PhotoLightbox({ photo, onClose }: Props) {
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!photo) return;
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [photo, onClose]);

  return (
    <AnimatePresence>
      {photo && (
        <motion.div
          className="lightbox"
          role="dialog"
          aria-modal="true"
          aria-label={photo.alt || 'Enlarged photograph'}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.3 }}
          onClick={onClose}
        >
          <motion.div
            className="lightbox__frame"
            initial={{ scale: 0.82, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.88, opacity: 0 }}
            transition={{ duration: 0.45, ease: EASE }}
            onClick={(e) => e.stopPropagation()}
          >
            <img src={photo.src} alt={photo.alt} draggable={false} />
            <button
              ref={closeRef}
              type="button"
              className="lightbox__close"
              onClick={onClose}
              aria-label="Close photo"
            >
              <X size={20} aria-hidden="true" />
            </button>
            <span className="lightbox__badge" aria-hidden="true">
              <ZoomIn size={14} />
            </span>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
