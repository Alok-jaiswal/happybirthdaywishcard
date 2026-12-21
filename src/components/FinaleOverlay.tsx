import { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { RotateCcw, X } from 'lucide-react';
import WhatsAppIcon from './WhatsAppIcon';
import { images } from '../config/images';
import { shareOnWhatsApp } from '../utils/share';
import { EASE } from '../utils/motion';

interface Props {
  open: boolean;
  onClose: () => void;
  onReplay: () => void;
}

/**
 * The final celebration after card six — her photograph in a premium frame,
 * a warm greeting, grand confetti (fired by the parent), the "Experience
 * Again" restart and WhatsApp sharing.
 */
export default function FinaleOverlay({ open, onClose, onReplay }: Props) {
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
          className="finale"
          role="dialog"
          aria-modal="true"
          aria-label="Final birthday celebration"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.4 }}
        >
          <span className="finale__rays" aria-hidden="true" />
          <motion.div
            className="finale__panel"
            initial={{ opacity: 0, y: 28, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.97 }}
            transition={{ duration: 0.55, delay: 0.1, ease: EASE }}
          >
            <button type="button" className="finale__close" onClick={onClose} aria-label="Close">
              <X size={18} aria-hidden="true" />
            </button>

            <motion.figure
              className="finale__photo"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.6, delay: 0.2, ease: EASE }}
            >
              <img src={images.main} alt="Neetu" width={852} height={1065} decoding="async" draggable={false} />
            </motion.figure>

            <p className="script-accent">you made it to the end</p>
            <h2 className="finale__title">
              Happiest Birthday,
              <br />
              Neetu! 🎀
            </h2>
            <p className="finale__msg">
              Bas itna sa surprise hai — aur bahut saari wishes, sirf tumhare liye. Keep smiling,
              keep shining, and never stop being this wonderful. ❤️
            </p>

            <div className="finale__actions">
              <button type="button" className="btn btn--primary" onClick={onReplay}>
                <RotateCcw size={16} aria-hidden="true" />
                Experience Again ❤️
              </button>
              <button type="button" className="btn btn--whatsapp" onClick={shareOnWhatsApp}>
                <WhatsAppIcon size={17} />
                Share on WhatsApp
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
