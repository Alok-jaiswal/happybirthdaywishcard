import { useEffect, useRef } from 'react';

type Mode = 'gentle' | 'grand';

interface Props {
  /** Increment to fire a new burst. 0 = never fired. */
  trigger: number;
  mode?: Mode;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  vr: number;
  w: number;
  h: number;
  color: string;
  shape: 'rect' | 'circle';
  life: number;
  age: number;
  phase: number;
}

const COLORS = [
  '#F6DCE5',
  '#E9E1F5',
  '#D6B477',
  '#C47B9C',
  '#FFF9F2',
  '#EFC9D9',
  '#B98BA8',
  '#E8CF9F',
];

function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function rand(min: number, max: number): number {
  return min + Math.random() * (max - min);
}

/** Lightweight canvas confetti — no dependencies, respects reduced motion. */
export default function ConfettiCelebration({ trigger, mode = 'gentle' }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const particlesRef = useRef<Particle[]>([]);
  const rafRef = useRef<number | null>(null);
  const lastTriggerRef = useRef(0);

  useEffect(() => {
    if (trigger === 0 || trigger === lastTriggerRef.current) return;
    lastTriggerRef.current = trigger;
    if (prefersReducedMotion()) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = window.innerWidth;
    const h = window.innerHeight;
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const ps = particlesRef.current;
    const makeRect = (x: number, y: number, vx: number, vy: number, life: number): Particle => ({
      x,
      y,
      vx,
      vy,
      rot: rand(0, Math.PI * 2),
      vr: rand(-0.14, 0.14),
      w: rand(6, 11),
      h: rand(9, 16),
      color: COLORS[Math.floor(Math.random() * COLORS.length)],
      shape: Math.random() > 0.32 ? 'rect' : 'circle',
      life,
      age: 0,
      phase: rand(0, Math.PI * 2),
    });

    // soft rain from the top
    const rainCount = mode === 'grand' ? 95 : 65;
    for (let i = 0; i < rainCount; i++) {
      ps.push(makeRect(rand(-20, w + 20), rand(-60, -10), rand(-1.1, 1.1), rand(1.4, 3.4), rand(150, 250)));
    }

    // celebratory fountain from the bottom centre (grand finale only)
    if (mode === 'grand') {
      for (let i = 0; i < 85; i++) {
        const angle = rand(-2.15, -0.99); // upward arc
        const speed = rand(9, 15.5);
        ps.push(
          makeRect(w / 2 + rand(-26, 26), h + 8, Math.cos(angle) * speed, Math.sin(angle) * speed, rand(190, 310)),
        );
      }
    }

    const step = () => {
      ctx.clearRect(0, 0, w, h);
      for (let i = ps.length - 1; i >= 0; i--) {
        const p = ps[i];
        p.age += 1;
        p.vy += 0.072;
        p.vx *= 0.992;
        p.vy *= 0.994;
        p.x += p.vx + Math.sin((p.age + p.phase) / 17) * 0.45;
        p.y += p.vy;
        p.rot += p.vr;

        const t = p.age / p.life;
        if (t >= 1 || p.y > h + 50) {
          ps.splice(i, 1);
          continue;
        }
        const alpha = t > 0.78 ? Math.max(0, (1 - t) / 0.22) : 1;
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        if (p.shape === 'rect') {
          ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        } else {
          ctx.beginPath();
          ctx.arc(0, 0, p.w / 2, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      if (ps.length > 0) {
        rafRef.current = requestAnimationFrame(step);
      } else {
        rafRef.current = null;
        ctx.clearRect(0, 0, w, h);
      }
    };

    if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    rafRef.current = requestAnimationFrame(step);

    return () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [trigger, mode]);

  useEffect(
    () => () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      particlesRef.current = [];
    },
    [],
  );

  return <canvas ref={canvasRef} className="confetti-canvas" aria-hidden="true" />;
}
