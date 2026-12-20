import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import { ChevronLeft, ChevronRight, Sparkles } from 'lucide-react';
import BirthdayEnvelope from './components/BirthdayEnvelope';
import WelcomeScreen from './components/WelcomeScreen';
import CardNavigation from './components/CardNavigation';
import ProgressIndicator from './components/ProgressIndicator';
import BackgroundMusic from './components/BackgroundMusic';
import ConfettiCelebration from './components/ConfettiCelebration';
import FloatingDecorations from './components/FloatingDecorations';
import FinaleOverlay from './components/FinaleOverlay';
import WhatsAppIcon from './components/WhatsAppIcon';
import { totalCards } from './data/birthdayCards';
import { shareOnWhatsApp } from './utils/share';
import { phaseFade } from './utils/motion';

type Phase = 'envelope' | 'welcome' | 'cards';
type CelebrateMode = 'gentle' | 'grand';

const dateLabel = new Date().toLocaleDateString('en-GB', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
});

export default function App() {
  const [phase, setPhase] = useState<Phase>('envelope');
  const [index, setIndex] = useState(0);
  const [direction, setDirection] = useState(1);
  const [armed, setArmed] = useState(false); // first interaction happened
  const [runId, setRunId] = useState(0); // remounts the envelope on replay
  const [finaleOpen, setFinaleOpen] = useState(false);
  const [confetti, setConfetti] = useState<{ tick: number; mode: CelebrateMode }>({
    tick: 0,
    mode: 'gentle',
  });

  const lockRef = useRef(false); // prevents accidental double navigation

  const celebrate = useCallback((mode: CelebrateMode) => {
    setConfetti((c) => ({ tick: c.tick + 1, mode }));
  }, []);

  const openFinale = useCallback(() => {
    setFinaleOpen(true);
    celebrate('grand');
  }, [celebrate]);

  /** Move by +1 / -1 with a transition lock; swiping past the end opens the finale. */
  const go = useCallback(
    (delta: number) => {
      if (lockRef.current || finaleOpen) return;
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
    [index, finaleOpen, openFinale],
  );

  /** Jump straight to a card via the progress dots. */
  const goTo = useCallback(
    (i: number) => {
      if (lockRef.current || finaleOpen || i === index || i < 0 || i >= totalCards) return;
      lockRef.current = true;
      window.setTimeout(() => {
        lockRef.current = false;
      }, 520);
      setDirection(i > index ? 1 : -1);
      setIndex(i);
    },
    [index, finaleOpen],
  );

  const handleEnvelopeOpened = useCallback(() => {
    setPhase('welcome');
    celebrate('gentle');
  }, [celebrate]);

  const handleContinue = useCallback(() => setPhase('cards'), []);

  /** Replay the whole surprise from the sealed envelope. */
  const replay = useCallback(() => {
    setFinaleOpen(false);
    setIndex(0);
    setDirection(-1);
    setPhase('envelope');
    setRunId((r) => r + 1);
  }, []);

  // Desktop keyboard navigation
  useEffect(() => {
    if (phase !== 'cards' || finaleOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') go(1);
      else if (e.key === 'ArrowLeft') go(-1);
      else if (e.key === 'Escape') setFinaleOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [phase, finaleOpen, go]);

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

          {phase === 'welcome' && (
            <motion.div
              key="welcome"
              className="phase phase--welcome"
              variants={phaseFade}
              initial="initial"
              animate="animate"
              exit="exit"
            >
              <WelcomeScreen onContinue={handleContinue} />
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
                <span className="topbar__date">{dateLabel}</span>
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
                onSwipe={go}
                onCelebrate={celebrate}
                onOpenFinale={openFinale}
                onReplay={replay}
              />

              <footer className="control-bar">
                <button
                  type="button"
                  className="nav-arrow"
                  onClick={() => go(-1)}
                  disabled={index === 0}
                  aria-label="Previous card"
                >
                  <ChevronLeft size={22} aria-hidden="true" />
                </button>

                <ProgressIndicator index={index} total={totalCards} onSelect={goTo} />

                <button
                  type="button"
                  className="nav-arrow"
                  onClick={() => go(1)}
                  disabled={index === totalCards - 1}
                  aria-label="Next card"
                >
                  <ChevronRight size={22} aria-hidden="true" />
                </button>
              </footer>
            </motion.div>
          )}
        </AnimatePresence>

        <BackgroundMusic armed={armed} />
        <FinaleOverlay open={finaleOpen} onClose={() => setFinaleOpen(false)} onReplay={replay} />
        <ConfettiCelebration trigger={confetti.tick} mode={confetti.mode} />
      </div>
    </MotionConfig>
  );
}
