import { useEffect, useRef, useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import musicUrl from '../assets/music/soft-piano.mp3';

const STORAGE_KEY = 'neetu-birthday-music';
const TARGET_VOLUME = 0.5;

type Pref = 'on' | 'off';

function readPref(): Pref {
  try {
    return window.localStorage.getItem(STORAGE_KEY) === 'off' ? 'off' : 'on';
  } catch {
    return 'on';
  }
}

/**
 * Soft instrumental piano loop with a floating toggle button.
 * - never autoplays: only starts after the first user interaction
 * - volume fades in / out smoothly
 * - playback preference persists across card navigation and reloads
 */
export default function BackgroundMusic({ armed }: { armed: boolean }) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const [pref, setPref] = useState<Pref>('on');
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    setPref(readPref());
  }, []);

  const stopRamp = () => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  };

  const rampVolumeTo = (target: number, ms: number) => {
    const audio = audioRef.current;
    if (!audio) return;
    stopRamp();
    const from = audio.volume;
    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / ms);
      audio.volume = Math.max(0, Math.min(1, from + (target - from) * t));
      if (t < 1) rafRef.current = requestAnimationFrame(tick);
      else rafRef.current = null;
    };
    rafRef.current = requestAnimationFrame(tick);
  };

  const play = async () => {
    const audio = audioRef.current;
    if (!audio) return;
    try {
      audio.volume = 0;
      await audio.play();
      setPlaying(true);
      rampVolumeTo(TARGET_VOLUME, 1600);
    } catch {
      // autoplay blocked or codec issue — the toggle remains available
      setPlaying(false);
    }
  };

  const pause = () => {
    const audio = audioRef.current;
    if (!audio) return;
    rampVolumeTo(0, 350);
    window.setTimeout(() => {
      audio.pause();
      setPlaying(false);
    }, 360);
  };

  // Auto-start only after her first interaction, and only if not muted before.
  useEffect(() => {
    if (armed && pref === 'on' && !playing) void play();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [armed]);

  useEffect(
    () => () => {
      stopRamp();
      audioRef.current?.pause();
    },
    [],
  );

  const toggle = () => {
    if (playing) {
      pause();
      setPref('off');
      try {
        window.localStorage.setItem(STORAGE_KEY, 'off');
      } catch {
        /* ignore */
      }
    } else {
      setPref('on');
      try {
        window.localStorage.setItem(STORAGE_KEY, 'on');
      } catch {
        /* ignore */
      }
      void play();
    }
  };

  return (
    <>
      {/* eslint-disable-next-line jsx-a11y/media-has-caption */}
      <audio ref={audioRef} src={musicUrl} loop preload="auto" className="sr-only" />
      <button
        type="button"
        className="music-toggle"
        onClick={toggle}
        aria-label={playing ? 'Pause background music' : 'Play background music'}
        aria-pressed={playing}
        title={playing ? 'Pause music' : 'Play music'}
      >
        {playing ? <Volume2 size={19} aria-hidden="true" /> : <VolumeX size={19} aria-hidden="true" />}
        <span className={`music-toggle__pulse${playing ? ' is-playing' : ''}`} aria-hidden="true" />
      </button>
    </>
  );
}
