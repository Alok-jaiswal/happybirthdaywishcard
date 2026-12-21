import { useEffect, useRef, useState } from 'react';
import { Heart } from 'lucide-react';

interface Props {
  /** Fired on the first click — used to arm the background music. */
  onOpen: () => void;
  /** Fired once the (deliberately leisurely) opening animation finishes. */
  onOpened: () => void;
}

function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * The opening experience: greeting, animated birthday-date badge,
 * glowing sealed envelope and the CTA that starts the surprise.
 * The opening sequence is intentionally slow enough to enjoy (~3s).
 */
export default function BirthdayEnvelope({ onOpen, onOpened }: Props) {
  const [opening, setOpening] = useState(false);
  const timersRef = useRef<number[]>([]);

  useEffect(
    () => () => {
      timersRef.current.forEach((t) => window.clearTimeout(t));
    },
    [],
  );

  const handleOpen = () => {
    if (opening) return;
    setOpening(true);
    onOpen();
    const reduced = prefersReducedMotion();
    // Longer viewing time: watch the flap lift, the seal break, the letter rise.
    timersRef.current.push(window.setTimeout(onOpened, reduced ? 500 : 3000));
  };

  return (
    <section className="envelope-screen">
      <div className="envelope-screen__inner">
        <p className="script-accent envelope-screen__eyebrow">a little something, just for you</p>
        <h1 className="envelope-screen__title">
          Hey Neetu! <span aria-hidden="true">🎀</span>
        </h1>
        <p className="envelope-screen__sub">
          Someone special deserves something a little more special today.
        </p>

        {/* elegant birthday date — animated celebration badge */}
        <div className="birthday-date" aria-label="Birthday date: 24 December">
          <span className="birthday-date__sparkle birthday-date__sparkle--a" aria-hidden="true">
            ✦
          </span>
          <span className="birthday-date__value">24 December</span>
          <span className="birthday-date__sparkle birthday-date__sparkle--b" aria-hidden="true">
            ✦
          </span>
        </div>
        <p className="birthday-date__label">Made Special for 24 December</p>

        <div className={`env${opening ? ' env--opening' : ''}`} aria-hidden="true">
          <span className="env__glow" />
          <span className="env__back" />
          <span className="env__letter">
            <span className="env__letter-eyebrow">for the birthday girl</span>
            <span className="env__letter-title">
              Happy Birthday,
              <br />
              <em>Neetu!</em>
            </span>
            <span className="env__letter-date">24 · 12</span>
          </span>
          <span className="env__front" />
          <span className="env__flap" />
          <span className="env__seal">N</span>
        </div>

        <button
          type="button"
          className="btn btn--primary envelope-screen__cta"
          onClick={handleOpen}
          disabled={opening}
        >
          <Heart size={16} strokeWidth={2.2} aria-hidden="true" />
          Open Your Birthday Surprise ❤️
        </button>
      </div>
    </section>
  );
}
