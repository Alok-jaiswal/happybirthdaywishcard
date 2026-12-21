import { useState, type CSSProperties, type MouseEvent } from 'react';
import { motion } from 'framer-motion';
import { Star, ZoomIn } from 'lucide-react';
import { images } from '../config/images';
import type { BirthdayCardData } from '../data/birthdayCards';
import { rise } from '../utils/motion';
import type { PhotoRequest } from './PhotoLightbox';

interface Props {
  card: BirthdayCardData;
  onCelebrate: (mode: 'gentle' | 'grand') => void;
  onOpenPhoto: (photo: PhotoRequest) => void;
  onOpenSurprise: () => void;
}

const BIRTHDAY_DATE = '24 December';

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
 * One birthday card — every layout fits a single mobile viewport
 * (no internal scrolling): label → heading → photo → complete message.
 */
export default function BirthdayCard({ card, onCelebrate, onOpenPhoto, onOpenSurprise }: Props) {
  const [blown, setBlown] = useState<boolean[]>([false, false, false]);

  const themeStyle = {
    '--card-bg': card.theme.bg,
    '--accent': card.theme.accent,
    '--ink': card.theme.ink,
  } as CSSProperties;

  const openPhoto = (src: string, alt: string) => (e: MouseEvent) => {
    e.stopPropagation();
    onOpenPhoto({ src, alt });
  };

  const label = (
    <motion.div className="card__label" variants={rise(0)} initial="hidden" animate="show">
      <span className="card__label-num">Card {card.number}</span>
      <span className="card__label-dot" aria-hidden="true">
        ·
      </span>
      <span className="card__label-date">{BIRTHDAY_DATE}</span>
    </motion.div>
  );

  const heading = (
    <motion.h2 className="card__heading" variants={rise(0.05)} initial="hidden" animate="show">
      {card.heading}
    </motion.h2>
  );

  const headingGold = (
    <motion.h2
      className="card__heading card__heading--gold"
      variants={rise(0.05)}
      initial="hidden"
      animate="show"
    >
      {(() => {
        const split = card.heading.match(/^(.*?)\s*(\p{Extended_Pictographic}(?:\uFE0F)?)\s*$/u);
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

  const body = (base = 0.28) => (
    <>
      {card.paragraphs.map((p, i) => (
        <motion.p
          key={`p-${i}`}
          className="card__p"
          variants={rise(base + i * 0.1)}
          initial="hidden"
          animate="show"
        >
          {p}
        </motion.p>
      ))}
      {card.footnote && (
        <motion.p className="card__footnote" variants={rise(base + 0.45)} initial="hidden" animate="show">
          {card.footnote}
        </motion.p>
      )}
    </>
  );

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
        { left: '86%', top: '4%', delay: '1.1s', size: 12 },
        { left: '92%', top: '46%', delay: '2s', size: 16 },
        { left: '2%', top: '56%', delay: '0.6s', size: 11 },
        { left: '8%', top: '88%', delay: '1.6s', size: 13 },
        { left: '82%', top: '84%', delay: '2.6s', size: 14 },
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

  const allBlown = blown.every(Boolean);

  const blowCandle = (i: number) => {
    if (blown[i]) return;
    const next = blown.map((v, j) => (j === i ? true : v));
    setBlown(next);
    if (next.every(Boolean)) onCelebrate('grand'); // all candles out -> confetti
  };

  const renderMedia = () => {
    switch (card.layout) {
      case 'hero':
        return (
          <div className="card__media media-hero">
            <motion.button
              type="button"
              className="photo-frame photo-tap"
              variants={rise(0.1)}
              initial="hidden"
              animate="show"
              onClick={openPhoto(images[card.image], card.imageAlt)}
              aria-label={`View photograph: ${card.imageAlt}`}
            >
              <img src={images[card.image]} alt={card.imageAlt} loading="lazy" decoding="async" draggable={false} />
              <span className="photo-tap__hint" aria-hidden="true">
                <ZoomIn size={13} />
              </span>
            </motion.button>
            {floatingPetals}
          </div>
        );

      case 'collage':
        return (
          <div className="card__media media-collage">
            <div className="polaroids">
              {card.polaroids?.map((poly, i) => (
                <motion.button
                  key={poly.image}
                  type="button"
                  className={`polaroid-wrap polaroid-wrap--${i + 1}`}
                  variants={rise(0.2 + i * 0.12)}
                  initial="hidden"
                  animate="show"
                  onClick={openPhoto(images[poly.image], `Neetu — ${poly.caption}`)}
                  aria-label={`View photograph: ${poly.caption}`}
                >
                  <span className="polaroid">
                    <span className="polaroid__tape" aria-hidden="true" />
                    <span className="polaroid__photo">
                      <img
                        src={images[poly.image]}
                        alt=""
                        loading="lazy"
                        decoding="async"
                        draggable={false}
                      />
                    </span>
                    <span className="polaroid__caption">{poly.caption}</span>
                  </span>
                </motion.button>
              ))}
            </div>
          </div>
        );

      case 'portrait':
        return (
          <div className="card__media media-portrait">
            <motion.button
              type="button"
              className="photo-frame photo-tap"
              variants={rise(0.1)}
              initial="hidden"
              animate="show"
              onClick={openPhoto(images[card.image], card.imageAlt)}
              aria-label={`View photograph: ${card.imageAlt}`}
            >
              <img src={images[card.image]} alt={card.imageAlt} loading="lazy" decoding="async" draggable={false} />
              <span className="photo-tap__hint" aria-hidden="true">
                <ZoomIn size={13} />
              </span>
            </motion.button>
          </div>
        );

      case 'framed':
        return (
          <div className="card__media media-framed">
            <motion.button
              type="button"
              className="floral-frame photo-tap"
              variants={rise(0.1)}
              initial="hidden"
              animate="show"
              onClick={openPhoto(images[card.image], card.imageAlt)}
              aria-label={`View photograph: ${card.imageAlt}`}
            >
              <img src={images[card.image]} alt={card.imageAlt} loading="lazy" decoding="async" draggable={false} />
              {corners}
              <span className="photo-tap__hint" aria-hidden="true">
                <ZoomIn size={13} />
              </span>
            </motion.button>
            {stars}
          </div>
        );

      case 'cake':
        return (
          <div className="card__media media-cake">
            <motion.button
              type="button"
              className="photo-frame photo-tap cake-photo"
              variants={rise(0.1)}
              initial="hidden"
              animate="show"
              onClick={openPhoto(images[card.image], card.imageAlt)}
              aria-label={`View photograph: ${card.imageAlt}`}
            >
              <img src={images[card.image]} alt={card.imageAlt} loading="lazy" decoding="async" draggable={false} />
              <span className="photo-tap__hint" aria-hidden="true">
                <ZoomIn size={13} />
              </span>
            </motion.button>

            <motion.div className="cake-col" variants={rise(0.4)} initial="hidden" animate="show">
              <div className={`cake${allBlown ? ' cake--wished' : ''}`} aria-hidden="true">
                <span className="cake__candles">
                  {[0, 1, 2].map((i) => (
                    <button
                      key={i}
                      type="button"
                      className={`cake__candle cake__candle--${i + 1}${blown[i] ? ' is-out' : ''}`}
                      onClick={() => blowCandle(i)}
                      aria-label={blown[i] ? `Candle ${i + 1} blown out` : `Blow out candle ${i + 1}`}
                      tabIndex={-1}
                    >
                      <span className="cake__flame" />
                      <span className="cake__smoke" />
                    </button>
                  ))}
                </span>
                <span className="cake__tier cake__tier--top" />
                <span className="cake__tier cake__tier--bottom" />
                <span className="cake__plate" />
              </div>
            </motion.div>

            <div className="cake__status" aria-live="polite">
              {allBlown ? (
                <motion.p
                  className="cake__wish"
                  initial={{ opacity: 0, y: 8, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={{ duration: 0.55, delay: 0.25 }}
                >
                  May all your wishes come true, Neetu! ❤️
                </motion.p>
              ) : (
                <p className="cake__hint">Tap the candles to blow them out 🌬️</p>
              )}
            </div>
          </div>
        );

      case 'finale':
        return (
          <div className="card__media media-finale">
            <motion.button
              type="button"
              className="floral-frame photo-tap"
              variants={rise(0.1)}
              initial="hidden"
              animate="show"
              onClick={openPhoto(images[card.image], card.imageAlt)}
              aria-label={`View photograph: ${card.imageAlt}`}
            >
              <img src={images[card.image]} alt={card.imageAlt} loading="lazy" decoding="async" draggable={false} />
              {corners}
              <span className="photo-tap__hint" aria-hidden="true">
                <ZoomIn size={13} />
              </span>
            </motion.button>
            {floatingPetals}
          </div>
        );
    }
  };

  const renderBody = () => (
    <div className={`card__body${card.layout === 'portrait' ? ' card__body--panel' : ''}`}>
      {card.layout === 'portrait' && (
        <button
          type="button"
          className="hidden-star"
          onClick={onOpenSurprise}
          aria-label="A little hidden surprise — tap the star"
        >
          <Star size={17} fill="currentColor" strokeWidth={1.2} aria-hidden="true" />
        </button>
      )}
      {body(card.layout === 'collage' ? 0.55 : 0.26)}
    </div>
  );

  return (
    <article className={`card card--${card.layout}`} style={themeStyle}>
      <span className="card__watermark" aria-hidden="true">
        {card.number}
      </span>
      <div className="card__inner">
        {label}
        {card.layout === 'hero' ? headingGold : heading}
        {renderMedia()}
        {renderBody()}
      </div>
    </article>
  );
}
