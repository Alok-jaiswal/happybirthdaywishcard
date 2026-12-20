import { motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { images } from '../config/images';
import { EASE } from '../utils/motion';

interface Props {
  onContinue: () => void;
}

/** Revealed after the envelope opens — main photograph + welcome message. */
export default function WelcomeScreen({ onContinue }: Props) {
  const dateLong = new Date().toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  return (
    <section className="welcome">
      <div className="welcome__inner">
        <motion.figure
          className="welcome__photo"
          initial={{ opacity: 0, y: 26, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.85, ease: EASE }}
        >
          <div className="welcome__frame">
            <img
              src={images.main}
              alt="Neetu, smiling"
              width={852}
              height={1065}
              decoding="async"
              fetchPriority="high"
            />
          </div>
          <figcaption className="script-accent welcome__caption">today is your day ✨</figcaption>
        </motion.figure>

        <motion.div
          className="welcome__text"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.3, ease: EASE }}
        >
          <p className="welcome__eyebrow">A little surprise, made just for you</p>
          <h1 className="welcome__title">
            Today is all about <span className="gold-text">YOU.</span>
          </h1>
          <p className="welcome__msg">
            So sit back, smile, and enjoy this little surprise made especially for you! 🎀
          </p>
          <button type="button" className="btn btn--primary" onClick={onContinue}>
            Continue
            <ArrowRight size={17} aria-hidden="true" />
          </button>
          <p className="date-chip date-chip--center">
            <span className="date-chip__dot" aria-hidden="true" />
            {dateLong} · celebrating you
          </p>
        </motion.div>
      </div>
    </section>
  );
}
