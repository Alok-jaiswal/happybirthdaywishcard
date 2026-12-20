import { useState, type CSSProperties } from 'react';
import { motion } from 'framer-motion';
import { Wind } from 'lucide-react';
import { images } from '../config/images';
import type { BirthdayCardData } from '../data/birthdayCards';
import { rise } from '../utils/motion';

interface Props {
  card: BirthdayCardData;
  onCelebrate: (mode: 'gentle' | 'grand') => void;
  onOpenFinale: () => void;
  onReplay: () => void;
}

/** Delicate gold corner flourish used by the framed layouts. */
function Flourish({ className }: { className: string }) {
  return (
    <svg className={className} viewBox="0 0 64 64" fill="none" aria-hidden="true">
      <path d="M4 60 C4 30 30 4 60 4" stroke="#D6B477" strokeWidth="1.5" strokeLinecap="round" />
      <path
        d="M11 60 C11 37 37 11 60 11"
        stroke="#D6B477"
        strokeWidth="0.9"
        strokeLinecap="round"
        opacity="0.6"
      />
      <path d="M20 54 c5 -7 12 -10 20 -11" stroke="#C47B9C" strokeWidth="1.1" strokeLinecap="round" opacity="0.75" />
      <circle cx="17" cy="45" r="3" fill="#C47B9C" opacity="0.85" />
      <circle cx="45" cy="17" r="3" fill="#C47B9C" opacity="0.85" />
      <circle cx="31" cy="31" r="2" fill="#D6B477" />
      <circle cx="52" cy="7" r="1.6" fill="#D6B477" opacity="0.8" />
      <circle cx="7" cy="52" r="1.6" fill="#D6B477" opacity="0.8" />
    </svg>
  );
}

const PETAL_SPOTS = [6, 22, 44, 63, 82, 93];

/**
 * One birthday card. Every layout is visually distinct — photo placement,
 * colour treatment and motion all vary while staying inside the palette.
 */
export default function BirthdayCard({ card, onCelebrate, onOpenFinale, onReplay }: Props) {
  const [wished, setWished] = useState(false);

  const themeStyle = {
    '--card-bg': card.theme.bg,
    '--accent': card.theme.accent,
    '--ink': card.theme.ink,
  } as CSSProperties;

  const heading = (
    <motion.h2 className="card__heading" variants={rise(0.06)} initial="hidden" animate="show">
      {card.heading}
    </motion.h2>
  );

  const headingGold = (
    <motion.h2
      className="card__heading card__heading--gold"
      variants={rise(0.06)}
      initial="hidden"
      animate="show"
    >
      {(() => {
        const split = card.heading.match(
          /^(.*?)\s*(\p{Extended_Pictographic}(?:\uFE0F)?)\s*$/u,
        );
        return split ? (
          <>
            {split[1]}
            <span className="card__emoji">{split[2]}</span>
          </>
        ) : (
          card.heading
        );
      })()}
    </motion.h2>
  );

  const paragraphs = (base = 0.3) => (
    <>
      {card.paragraphs.map((p, i) => (
        <motion.p
          key={`p-${i}`}
          className="card__p"
          variants={rise(base + i * 0.14)}
          initial="hidden"
          animate="show"
        >
          {p}
        </motion.p>
      ))}
    </>
  );

  const footnote = (delay = 0.95) =>
    card.footnote ? (
      <motion.p className="card__footnote" variants={rise(delay)} initial="hidden" animate="show">
        {card.footnote}
      </motion.p>
    ) : null;

  const floatingPetals = (
    <span className="card__petals" aria-hidden="true">
      {PETAL_SPOTS.map((left, i) => (
        <span
          key={i}
          className={`card__petal card__petal--${i % 3}`}
          style={{
            left: `${left}%`,
            animationDelay: `${i * -2.3}s`,
            animationDuration: `${10 + (i % 3) * 3.5}s`,
          }}
        />
      ))}
    </span>
  );

  const stars = (
    <span className="card__stars" aria-hidden="true">
      {[
        { left: '4%', top: '8%', delay: '0s', size: 15 },
        { left: '88%', top: '4%', delay: '1.1s', size: 12 },
        { left: '94%', top: '46%', delay: '2s', size: 16 },
        { left: '2%', top: '58%', delay: '0.6s', size: 11 },
        { left: '10%', top: '90%', delay: '1.6s', size: 13 },
        { left: '84%', top: '86%', delay: '2.6s', size: 14 },
      ].map((s, i) => (
        <span
          key={i}
          className="card__star"
          style={{
            left: s.left,
            top: s.top,
            fontSize: `${s.size}px`,
            animationDelay: s.delay,
            animationDuration: `${2.8 + (i % 3) * 0.9}s`,
          }}
        >
          ✦
        </span>
      ))}
    </span>
  );

  const corners = (
    <>
      <Flourish className="floral-frame__corner floral-frame__corner--tl" />
      <Flourish className="floral-frame__corner floral-frame__corner--tr" />
      <Flourish className="floral-frame__corner floral-frame__corner--br" />
      <Flourish className="floral-frame__corner floral-frame__corner--bl" />
    </>
  );

  const renderLayout = () => {
    switch (card.layout) {
      case 'hero':
        return (
          <div className="layout layout--hero">
            <div className="hero__media">
              <motion.figure
                className="photo-frame photo-frame--hero"
                variants={rise(0.12)}
                initial="hidden"
                animate="show"
              >
                <img src={images[card.image]} alt={card.imageAlt} loading="lazy" decoding="async" />
              </motion.figure>
              {floatingPetals}
            </div>
            <div className="hero__copy">
              <span className="card__eyebrow">card {card.number} · for you</span>
              {headingGold}
              {paragraphs(0.32)}
              {footnote(0.95)}
            </div>
          </div>
        );

      case 'collage':
        return (
          <div className="layout layout--collage">
            <div className="collage__head">
              <motion.span className="card__eyebrow" variants={rise(0.02)} initial="hidden" animate="show">
                little moments
              </motion.span>
              {heading}
            </div>
            <div className="polaroids">
              {card.polaroids?.map((poly, i) => (
                <motion.figure
                  key={poly.image}
                  className={`polaroid-wrap polaroid-wrap--${i + 1}`}
                  variants={rise(0.24 + i * 0.16)}
                  initial="hidden"
                  animate="show"
                >
                  <div className="polaroid">
                    <span className="polaroid__tape" aria-hidden="true" />
                    <span className="polaroid__photo">
                      <img
                        src={images[poly.image]}
                        alt={`Neetu — ${poly.caption}`}
                        loading="lazy"
                        decoding="async"
                      />
                    </span>
                    <figcaption>{poly.caption}</figcaption>
                  </div>
                </motion.figure>
              ))}
            </div>
            {paragraphs(0.8)}
            {footnote(1.25)}
          </div>
        );

      case 'portrait':
        return (
          <div className="layout layout--portrait">
            <motion.figure
              className="photo-frame photo-frame--portrait"
              variants={rise(0.1)}
              initial="hidden"
              animate="show"
            >
              <img src={images[card.image]} alt={card.imageAlt} loading="lazy" decoding="async" />
            </motion.figure>
            <motion.div
              className="portrait__panel"
              variants={rise(0.34)}
              initial="hidden"
              animate="show"
            >
              <span className="card__eyebrow">a little appreciation</span>
              {heading}
              {paragraphs(0.46)}
              {footnote(1.05)}
            </motion.div>
          </div>
        );

      case 'framed':
        return (
          <div className="layout layout--framed">
            <div className="framed__media">
              <motion.figure
                className="floral-frame"
                variants={rise(0.12)}
                initial="hidden"
                animate="show"
              >
                <img src={images[card.image]} alt={card.imageAlt} loading="lazy" decoding="async" />
                {corners}
              </motion.figure>
              {stars}
            </div>
            <div className="framed__copy">
              {heading}
              {paragraphs(0.36)}
              {footnote(1)}
            </div>
          </div>
        );

      case 'cake':
        return (
          <div className="layout layout--cake">
            <div className="cake__head">
              <motion.span
                className="card__eyebrow"
                variants={rise(0.02)}
                initial="hidden"
                animate="show"
              >
                make a wish
              </motion.span>
              {heading}
            </div>

            <div className="cake__media">
              <motion.figure
                className="photo-frame photo-frame--cake"
                variants={rise(0.16)}
                initial="hidden"
                animate="show"
              >
                <img src={images[card.image]} alt={card.imageAlt} loading="lazy" decoding="async" />
              </motion.figure>

              <motion.div
                className={`cake${wished ? ' cake--wished' : ''}`}
                variants={rise(0.55)}
                initial="hidden"
                animate="show"
                aria-hidden="true"
              >
                <span className="cake__candles">
                  {[0, 1, 2].map((i) => (
                    <span key={i} className={`cake__candle cake__candle--${i + 1}`}>
                      <span className="cake__flame" />
                      <span className="cake__smoke" />
                    </span>
                  ))}
                </span>
                <span className="cake__tier cake__tier--top" />
                <span className="cake__tier cake__tier--bottom" />
                <span className="cake__plate" />
              </motion.div>

              <motion.div
                className="cake__actions"
                variants={rise(0.95)}
                initial="hidden"
                animate="show"
              >
                <button
                  type="button"
                  className={`btn ${wished ? 'btn--ghost' : 'btn--primary'}`}
                  onClick={() => {
                    if (!wished) {
                      setWished(true);
                      onCelebrate('grand');
                    }
                  }}
                  disabled={wished}
                >
                  {wished ? (
                    'Wish granted ✨'
                  ) : (
                    <>
                      Blow the candles
                      <Wind size={17} aria-hidden="true" />
                    </>
                  )}
                </button>
              </motion.div>
            </div>

            <div className="cake__copy">
              {paragraphs(0.7)}
              {footnote(1.3)}
            </div>
          </div>
        );

      case 'finale':
        return (
          <div className="layout layout--finale">
            <div className="finale-card__media">
              <motion.figure
                className="floral-frame floral-frame--tall"
                variants={rise(0.12)}
                initial="hidden"
                animate="show"
              >
                <img src={images[card.image]} alt={card.imageAlt} loading="lazy" decoding="async" />
                {corners}
              </motion.figure>
              {floatingPetals}
            </div>
            <div className="finale-card__copy">
              <motion.span className="card__eyebrow" variants={rise(0.02)} initial="hidden" animate="show">
                one last thing
              </motion.span>
              {heading}
              {paragraphs(0.34)}
              <motion.div
                className="finale-card__actions"
                variants={rise(1.2)}
                initial="hidden"
                animate="show"
              >
                <button type="button" className="btn btn--primary" onClick={onReplay}>
                  Replay Your Surprise ❤️
                </button>
                <button type="button" className="btn btn--ghost" onClick={onOpenFinale}>
                  Open your finale ✨
                </button>
              </motion.div>
            </div>
          </div>
        );
    }
  };

  return (
    <article className={`card card--${card.layout}`} style={themeStyle}>
      <span className="card__watermark" aria-hidden="true">
        {card.number}
      </span>
      <div className="card__scroll">{renderLayout()}</div>
    </article>
  );
}
