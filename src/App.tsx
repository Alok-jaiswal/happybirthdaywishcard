import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import { ChevronLeft, ChevronRight, Sparkles } from 'lucide-react';
import BirthdayEnvelope from './components/BirthdayEnvelope';
import CardNavigation from './components/CardNavigation';
import ProgressIndicator from './components/ProgressIndicator';
import BackgroundMusic from './components/BackgroundMusic';
import ConfettiCelebration from './components/ConfettiCelebration';
import FloatingDecorations from './components/FloatingDecorations';
import FinaleOverlay from './components/FinaleOverlay';
import PhotoLightbox, { type PhotoRequest } from './components/PhotoLightbox';
import HiddenSurprise from './components/HiddenSurprise';
import WhatsAppIcon from './components/WhatsAppIcon';
import { totalCards } from './data/birthdayCards';
import { images } from './config/images';
import { shareOnWhatsApp } from './utils/share';
import { phaseFade } from './utils/motion';

type Phase = 'envelope' | 'cards';
type CelebrateMode = 'gentle' | 'grand';

/** Neetu's birthday — shown consistently everywhere, never a wrong countdown. */
const BIRTHDAY_DATE = '24 December';

const FINALE_AUTO_DELAY = 6000; // the final celebration arrives after card six

export default function App() {
  const [phase, setPhase] = useState<Phase>('envelope');
  const [index, setIndex] = useState(0);
  const [direction, setDirection] = useState(1);
  const [armed, setArmed] = useState(false); // first interaction happened
  const [runId, setRunId] = useState(0); // remounts the envelope on replay
  const [finaleOpen, setFinaleOpen] = useState(false);
  const [lightbox, setLightbox] = useState<PhotoRequest | null>(null);
  const [surpriseOpen, setSurpriseOpen] = useState(false);
  const [confetti, setConfetti] = useState<{ tick: number; mode: CelebrateMode }>({
    tick: 0,
    mode: 'gentle',
  });

  const lockRef = useRef(false); // prevents accidental double navigation
  const lastFiredRef = useRef(-1); // auto-finale only fires once per visit to card six
  const autoTimerRef = useRef<number | null>(null);
  const lastSwipeRef = useRef(0); // suppresses photo zoom when a swipe starts on a photo

  const overlayOpen = Boolean(lightbox) || surpriseOpen || finaleOpen;

  const celebrate = useCallback((mode: CelebrateMode) => {
    setConfetti((c) => ({ tick: c.tick + 1, mode }));
  }, []);

  const openFinale = useCallback(() => {
    lastFiredRef.current = totalCards - 1;
    setLightbox(null);
    setSurpriseOpen(false);
    setFinaleOpen(true);
    celebrate('grand');
  }, [celebrate]);

  /** Move by +1 / -1 with a transition lock; swiping past the end opens the finale. */
  const go = useCallback(
    (delta: number) => {
      if (lockRef.current || overlayOpen) return;
      const next = index + delta;
      if (next < 0) return;
      if (next > totalCards - 1) {
        openFinale();
        return;
      }
      lockRef.current = true;
      window.setTimeout(() => {
        lockRef.current = false;
      }, 520);
      setDirection(delta > 0 ? 1 : -1);
      setIndex(next);
    },
    [index, overlayOpen, openFinale],
  );

  /** Wrap a swipe so photo taps fired right after dragging are ignored. */
  const handleSwipe = useCallback(
    (delta: number) => {
      lastSwipeRef.current = Date.now();
      go(delta);
    },
    [go],
  );

  /** Open the photo lightbox — but never as a side effect of swiping. */
  const openPhoto = useCallback((photo: PhotoRequest) => {
    if (Date.now() - lastSwipeRef.current < 450) return;
    setLightbox(photo);
  }, []);

  /** Jump straight to a card via the progress dots. */
  const goTo = useCallback(
    (i: number) => {
      if (lockRef.current || overlayOpen || i === index || i < 0 || i >= totalCards) return;
      lockRef.current = true;
      window.setTimeout(() => {
        lockRef.current = false;
      }, 520);
      setDirection(i > index ? 1 : -1);
      setIndex(i);
    },
    [index, overlayOpen],
  );

  const handleEnvelopeOpened = useCallback(() => {
    setPhase('cards');
    celebrate('gentle'); // celebration as the first card is revealed
  }, [celebrate]);

  /** Restart the entire experience from the sealed envelope. */
  const replay = useCallback(() => {
    lastFiredRef.current = -1;
    setFinaleOpen(false);
    setLightbox(null);
    setSurpriseOpen(false);
    setIndex(0);
    setDirection(-1);
    setPhase('envelope');
    setRunId((r) => r + 1);
  }, []);

  // Warm every photo while the sealed envelope is on screen (~1 MB total), so
  // swiping into any card shows its picture instantly instead of waiting for a
  // network fetch after navigation.
  useEffect(() => {
    Object.values(images).forEach((src) => {
      const img = new Image();
      img.src = src;
    });
  }, []);

  // Desktop keyboard navigation (blocked while any overlay is open)
  useEffect(() => {
    if (phase !== 'cards') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (lightbox) setLightbox(null);
        else if (surpriseOpen) setSurpriseOpen(false);
        else if (finaleOpen) setFinaleOpen(false);
        return;
      }
      if (finaleOpen || lightbox || surpriseOpen) return;
      if (e.key === 'ArrowRight') go(1);
      else if (e.key === 'ArrowLeft') go(-1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [phase, finaleOpen, lightbox, surpriseOpen, go]);

  // The final celebration gently arrives a few seconds after card six…
  // (swiping past the end or pressing → also triggers it immediately)
  useEffect(() => {
    if (autoTimerRef.current !== null) {
      window.clearTimeout(autoTimerRef.current);
      autoTimerRef.current = null;
    }
    if (phase !== 'cards') return;
    if (index < totalCards - 1) {
      lastFiredRef.current = -1;
      return;
    }
    if (finaleOpen || lightbox || surpriseOpen) return;
    if (lastFiredRef.current === index) return;

    autoTimerRef.current = window.setTimeout(() => {
      lastFiredRef.current = index;
      setFinaleOpen(true);
      celebrate('grand');
    }, FINALE_AUTO_DELAY);

    return () => {
      if (autoTimerRef.current !== null) window.clearTimeout(autoTimerRef.current);
    };
  }, [phase, index, finaleOpen, lightbox, surpriseOpen, celebrate]);

  return (
    <MotionConfig reducedMotion="user">
      <div className="app" data-phase={phase}>
        <FloatingDecorations />

        <AnimatePresence mode="wait" initial={false}>
          {phase === 'envelope' && (
            <motion.div
              key={`envelope-${runId}`}
              className="phase phase--envelope"
              variants={phaseFade}
              initial="initial"
              animate="animate"
              exit="exit"
            >
              <BirthdayEnvelope onOpen={() => setArmed(true)} onOpened={handleEnvelopeOpened} />
            </motion.div>
          )}

          {phase === 'cards' && (
            <motion.div
              key="cards"
              className="phase phase--cards"
              variants={phaseFade}
              initial="initial"
              animate="animate"
              exit="exit"
            >
              <header className="topbar">
                <span className="topbar__brand">
                  <Sparkles size={14} strokeWidth={2} aria-hidden="true" />
                  For Neetu <span aria-hidden="true">🎀</span>
                </span>
                <span className="topbar__date">{BIRTHDAY_DATE}</span>
                <div className="topbar__actions">
                  <button
                    type="button"
                    className="icon-btn"
                    onClick={shareOnWhatsApp}
                    aria-label="Share this surprise on WhatsApp"
                    title="Share on WhatsApp"
                  >
                    <WhatsAppIcon />
                  </button>
                </div>
              </header>

              <CardNavigation
                index={index}
                direction={direction}
                onSwipe={handleSwipe}
                onCelebrate={celebrate}
                onOpenPhoto={openPhoto}
                onOpenSurprise={() => setSurpriseOpen(true)}
              />

              <footer className="control-bar">
                <button
                  type="button"
                  className="nav-arrow"
                  onClick={() => go(-1)}
                  disabled={index === 0 || overlayOpen}
                  aria-label="Previous card"
                >
                  <ChevronLeft size={22} aria-hidden="true" />
                </button>

                <ProgressIndicator index={index} total={totalCards} onSelect={goTo} />

                <button
                  type="button"
                  className="nav-arrow"
                  onClick={() => go(1)}
                  disabled={index === totalCards - 1 || overlayOpen}
                  aria-label="Next card"
                >
                  <ChevronRight size={22} aria-hidden="true" />
                </button>
              </footer>
            </motion.div>
          )}
        </AnimatePresence>

        <BackgroundMusic armed={armed} />
        <PhotoLightbox photo={lightbox} onClose={() => setLightbox(null)} />
        <HiddenSurprise open={surpriseOpen} onClose={() => setSurpriseOpen(false)} />
        <FinaleOverlay open={finaleOpen} onClose={() => setFinaleOpen(false)} onReplay={replay} />
        <ConfettiCelebration trigger={confetti.tick} mode={confetti.mode} />
      </div>
    </MotionConfig>
  );
}
