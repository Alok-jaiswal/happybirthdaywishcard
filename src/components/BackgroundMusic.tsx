import { useCallback, useEffect, useRef, useState } from 'react';
import { Volume1, Volume2, VolumeX } from 'lucide-react';
import musicUrl from '../assets/music/happy-birthday-piano.mp3';

const PREF_KEY = 'neetu-birthday-music';
const VOLUME_KEY = 'neetu-birthday-volume';
const DEFAULT_VOLUME = 0.25; // soft & comfortable

type Pref = 'on' | 'off';

function readPref(): Pref {
  try {
    return window.localStorage.getItem(PREF_KEY) === 'off' ? 'off' : 'on';
  } catch {
    return 'on';
  }
}

function readVolume(): number {
  try {
    const raw = window.localStorage.getItem(VOLUME_KEY);
    if (raw !== null && raw !== '') {
      const n = Number(raw);
      if (Number.isFinite(n) && n >= 0 && n <= 1) return n;
    }
  } catch {
    /* ignore */
  }
  return DEFAULT_VOLUME;
}

/**
 * Soft instrumental piano loop with a floating toggle + volume slider.
 * - starts only after the first user interaction (opening the envelope)
 * - one persistent <audio> element: the track never restarts between cards
 * - smooth volume ramping, default volume 25%, preference + volume persisted
 * - graceful fallback: if the file fails to load, the control flips to an
 *   "unavailable" state instead of throwing or spamming errors
 */
export default function BackgroundMusic({ armed }: { armed: boolean }) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const hideSliderRef = useRef<number | null>(null);

  const [pref, setPref] = useState<Pref>('on');
  const [volume, setVolume] = useState<number>(DEFAULT_VOLUME);
  const [playing, setPlaying] = useState(false);
  const [unavailable, setUnavailable] = useState(false);
  const [sliderOpen, setSliderOpen] = useState(false);

  useEffect(() => {
    setPref(readPref());
    setVolume(readVolume());
  }, []);

  const stopRamp = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  }, []);

  const rampVolumeTo = useCallback(
    (target: number, ms: number) => {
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
    },
    [stopRamp],
  );

  const play = useCallback(async () => {
    const audio = audioRef.current;
    if (!audio || unavailable) return;
    try {
      audio.volume = 0;
      await audio.play();
      setPlaying(true);
      rampVolumeTo(volume, 1600);
    } catch (err) {
      const name = err instanceof DOMException ? err.name : '';
      if (name === 'NotSupportedError' || name === 'AbortError') {
        setUnavailable(true); // file missing / codec problem -> graceful fallback
      } else {
        setPlaying(false); // autoplay blocked — user can tap the button
      }
    }
  }, [unavailable, rampVolumeTo, volume]);

  const pause = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;
    rampVolumeTo(0, 350);
    window.setTimeout(() => {
      audio.pause();
      setPlaying(false);
    }, 360);
  }, [rampVolumeTo]);

  // Auto-start only after her first interaction, only if not muted before.
  useEffect(() => {
    if (armed && pref === 'on' && !playing && !unavailable) void play();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [armed]);

  useEffect(
    () => () => {
      stopRamp();
      audioRef.current?.pause();
      if (hideSliderRef.current) window.clearTimeout(hideSliderRef.current);
    },
    [stopRamp],
  );

  const showSlider = useCallback(() => {
    setSliderOpen(true);
    if (hideSliderRef.current) window.clearTimeout(hideSliderRef.current);
    hideSliderRef.current = window.setTimeout(() => setSliderOpen(false), 4000);
  }, []);

  const toggle = () => {
    if (unavailable) return;
    if (playing) {
      pause();
      setPref('off');
      try {
        window.localStorage.setItem(PREF_KEY, 'off');
      } catch {
        /* ignore */
      }
    } else {
      setPref('on');
      try {
        window.localStorage.setItem(PREF_KEY, 'on');
      } catch {
        /* ignore */
      }
      void play();
    }
    showSlider();
  };

  const changeVolume = (value: number) => {
    const v = Math.max(0, Math.min(1, value));
    setVolume(v);
    try {
      window.localStorage.setItem(VOLUME_KEY, String(v));
    } catch {
      /* ignore */
    }
    const audio = audioRef.current;
    if (audio && playing) {
      stopRamp();
      audio.volume = v; // instant while dragging…
    }
    showSlider();
  };

  // …but glide to the new level when the finger lifts.
  const commitVolume = () => {
    const audio = audioRef.current;
    if (audio && playing) rampVolumeTo(volume, 250);
  };

  const handleAudioError = () => {
    setUnavailable(true);
    setPlaying(false);
  };

  const VolumeIcon = unavailable ? VolumeX : playing ? Volume2 : Volume1;

  return (
    <>
      {/* eslint-disable-next-line jsx-a11y/media-has-caption */}
      <audio
        ref={audioRef}
        src={musicUrl}
        loop
        preload="auto"
        className="sr-only"
        onError={handleAudioError}
      />

      <div
        className={`music-cluster${sliderOpen ? ' is-open' : ''}${
          unavailable ? ' is-unavailable' : ''
        }`}
      >
        <button
          type="button"
          className="music-toggle"
          onClick={toggle}
          disabled={unavailable}
          aria-label={
            unavailable
              ? 'Background music unavailable'
              : playing
                ? 'Pause background music'
                : 'Play background music'
          }
          aria-pressed={playing}
          title={unavailable ? 'Music unavailable' : playing ? 'Pause music' : 'Play music'}
        >
          <VolumeIcon size={19} aria-hidden="true" />
          <span className="music-toggle__pulse" data-playing={playing} aria-hidden="true" />
          <span className={`music-eq${playing ? ' is-playing' : ''}`} aria-hidden="true">
            <i />
            <i />
            <i />
          </span>
        </button>

        <div className="music-volume" role="group" aria-label="Music volume">
          <Volume1 size={14} aria-hidden="true" />
          <input
            type="range"
            min={0}
            max={100}
            step={5}
            value={Math.round(volume * 100)}
            onChange={(e) => changeVolume(Number(e.target.value) / 100)}
            onPointerUp={commitVolume}
            onKeyUp={commitVolume}
            onMouseUp={commitVolume}
            aria-label="Volume"
          />
          <span className="music-volume__val">{Math.round(volume * 100)}%</span>
        </div>
      </div>
    </>
  );
}
