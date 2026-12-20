/** Small deterministic pseudo-random so decorations never re-shuffle on render. */
function rand(seed: number): number {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

const PETALS = Array.from({ length: 12 }, (_, i) => ({
  left: 3 + rand(i + 1) * 94,
  delay: -rand(i + 21) * 20,
  dur: 16 + rand(i + 41) * 14,
  scale: 0.55 + rand(i + 61) * 0.85,
  variant: i % 3,
}));

const SPARKLES = Array.from({ length: 7 }, (_, i) => ({
  left: 6 + rand(i + 81) * 88,
  top: 4 + rand(i + 101) * 78,
  delay: rand(i + 121) * 5,
  dur: 2.6 + rand(i + 141) * 3.2,
  size: 9 + Math.round(rand(i + 161) * 5),
}));

/**
 * Ambient background layer: drifting gradient orbs, floating flower petals
 * and subtle twinkling sparkles. Purely decorative, never interactive.
 */
export default function FloatingDecorations() {
  return (
    <div className="decor" aria-hidden="true">
      <span className="decor__orb decor__orb--a" />
      <span className="decor__orb decor__orb--b" />

      {PETALS.map((p, i) => (
        <span
          key={`petal-${i}`}
          className={`petal petal--${p.variant}`}
          style={{
            left: `${p.left}%`,
            animationDelay: `${p.delay}s`,
            animationDuration: `${p.dur}s`,
            ['--s' as string]: String(p.scale),
          }}
        />
      ))}

      {SPARKLES.map((s, i) => (
        <span
          key={`sparkle-${i}`}
          className="sparkle"
          style={{
            left: `${s.left}%`,
            top: `${s.top}%`,
            fontSize: `${s.size}px`,
            animationDelay: `${s.delay}s`,
            animationDuration: `${s.dur}s`,
          }}
        >
          ✦
        </span>
      ))}
    </div>
  );
}
