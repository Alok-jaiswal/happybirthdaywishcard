import { AnimatePresence, motion } from 'framer-motion';
import { RotateCcw, X } from 'lucide-react';
import WhatsAppIcon from './WhatsAppIcon';
import { shareOnWhatsApp } from '../utils/share';
import { EASE } from '../utils/motion';

interface Props {
  open: boolean;
  onClose: () => void;
  onReplay: () => void;
}

/**
 * The completion celebration shown after card six —
 * golden rays, grand confetti (fired by the parent), replay + WhatsApp share.
 */
export default function FinaleOverlay({ open, onClose, onReplay }: Props) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="finale"
          role="dialog"
          aria-modal="true"
          aria-label="All six surprises completed"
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

            <p className="script-accent">you made it to the end</p>
            <h2 className="finale__title">
              All six surprises,
              <br />
              just for you 🎀
            </h2>
            <p className="finale__msg">
              Bas itna sa surprise hai — aur bahut saari wishes, sirf tumhare liye. Happiest
              birthday, Neetu! Keep smiling, keep shining. ❤️
            </p>

            <div className="finale__actions">
              <button type="button" className="btn btn--primary" onClick={onReplay}>
                <RotateCcw size={16} aria-hidden="true" />
                Replay Your Surprise ❤️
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
