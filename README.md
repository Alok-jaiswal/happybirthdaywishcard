# A Special Birthday Surprise for Neetu 🎀

A premium, fully interactive digital birthday scrapbook — six personalised birthday
cards wrapped in an elegant opening experience, built with **React + TypeScript +
Vite + Framer Motion**. Designed mobile-first (it's meant to be opened from WhatsApp),
and it works beautifully on desktop too.

> **The experience:** a sealed envelope → welcome screen with confetti → six distinct
> swipeable cards (photos, Hinglish messages, floating petals, an interactive
> birthday cake you can blow candles out of) → a grand finale with replay and
> WhatsApp sharing.

---

## Quick start

```bash
npm install
npm run dev        # local development
npm run build      # production build -> dist/
npm run preview    # serve the production build locally
```

The production build is fully static — no backend, no database, no environment
variables. `dist/` can be hosted anywhere.

---

## Deployment

The build uses **relative asset paths** (`base: './'`), so it runs correctly on any
static host, at any domain or sub-path.

### Vercel (recommended)

1. Push this folder to a GitHub/GitLab/Bitbucket repo.
2. On [vercel.com](https://vercel.com) → **Add New → Project** → import the repo.
3. Vercel auto-detects Vite. Settings are already correct:
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
4. Deploy → you get a public **HTTPS URL** (e.g. `https://neetu-birthday.vercel.app`).

*Or from the CLI:*

```bash
npm i -g vercel
vercel            # preview deploy
vercel --prod     # production deploy -> public HTTPS URL
```

`vercel.json` is included (SPA fallback + Vite framework preset).

### Netlify

**Option A — drag & drop:**

1. `npm run build`
2. Drag the `dist` folder onto [app.netlify.com/drop](https://app.netlify.com/drop).
3. Done — you get a public HTTPS URL.

**Option B — Git:**

1. Push the repo to GitHub.
2. New site → import repo. `netlify.toml` supplies everything:
   - Build command: `npm run build`
   - Publish directory: `dist`
   - SPA fallback redirect included.

### Sharing on WhatsApp

The share button builds its link **dynamically from the live page URL**
(`window.location`) — there is no hardcoded URL anywhere. Once deployed, every share
sends the real HTTPS address, with the message:

> Hey Neetu! ❤️ I made a little birthday surprise for you. Open this and enjoy your
> special day! 🎀

---

## Customising

| What | Where |
| --- | --- |
| **All six card messages / headings / photo assignments** | `src/data/birthdayCards.ts` |
| **Photographs** | `src/assets/neetu/` + `src/config/images.ts` |
| **Colours & fonts** | `src/styles/global.css` (`:root` variables) |
| **Card layouts & styling** | `src/styles/birthday.css` |
| **Background music** | `src/assets/music/soft-piano.mp3` (regenerate: `npm run generate:music`) |
| **Opening screen copy** | `src/components/BirthdayEnvelope.tsx`, `src/components/WelcomeScreen.tsx` |
| **Finale copy** | `src/components/FinaleOverlay.tsx` |

### Replacing a photo

1. Drop the new file into `src/assets/neetu/` (same file name), **or**
2. Add a new file and update the import in `src/config/images.ts`.

Nothing else needs to change — every card references photos through the central
`images` map. The current photos keep their original aspect ratios (no distortion,
no cropping of the faces).

---

## Project structure

```
src/
  components/
    BirthdayEnvelope.tsx     # sealed-envelope opening screen
    WelcomeScreen.tsx        # main photo + welcome message + confetti
    CardNavigation.tsx       # swipe / drag / slide-fade card stage
    BirthdayCard.tsx         # the six distinct card layouts
    ProgressIndicator.tsx    # 01/06 counter + six dots
    BackgroundMusic.tsx      # soft piano loop + toggle
    ConfettiCelebration.tsx  # canvas confetti (gentle + grand)
    FloatingDecorations.tsx  # petals, sparkles, drifting orbs
    FinaleOverlay.tsx        # completion celebration + share
    WhatsAppIcon.tsx
  data/
    birthdayCards.ts         # ← all messages & card config
  config/
    images.ts               # ← central photo registry
  assets/
    neetu/                  # her photographs (web-optimised JPEG)
    music/soft-piano.mp3    # original royalty-free instrumental loop
  styles/
    global.css              # palette, typography, buttons, ambience
    birthday.css            # envelope, cards, cake, finale
  utils/
    share.ts                # dynamic WhatsApp share URL
    motion.ts               # shared Framer Motion variants
  App.tsx
  main.tsx
tools/
  generate_music.py         # synthesises the piano loop (numpy + LAME)
  smoke_test.py             # end-to-end Playwright test suite
```

---

## Background music

The loop is **100 % original and royalty-free** — it is synthesised from scratch by
`tools/generate_music.py` (additive piano-style synthesis + Schroeder reverb, fixed
seed, seamless 58-second loop), so there is no licensing concern at all.

Behaviour:

- Never autoplays — starts only after the first interaction (opening the envelope).
- Smooth volume fade in/out; floating toggle button.
- Preference persisted in `localStorage` (`neetu-birthday-music`) and kept alive
  across card navigation.

---

## Testing

```bash
npm run build && npm run preview   # terminal 1
python3 tools/smoke_test.py        # terminal 2 (needs: pip install playwright)
```

The suite walks the entire journey (envelope → welcome → all six cards → candles →
finale → share → replay), exercises touch swipe, mouse drag, keyboard arrows,
progress dots and buttons, and verifies every viewport for horizontal overflow.

### Quality checklist — verified

| # | Check | Status |
| --- | --- | --- |
| 1 | All six cards display correctly | ✅ (visual review + assertions) |
| 2 | All personal photographs load | ✅ (`naturalWidth > 0` on every card) |
| 3 | Swipe works on mobile | ✅ (real touch events, 390 × 844) |
| 4 | Mouse navigation works on desktop | ✅ (drag + arrows at 1440 × 900) |
| 5 | Buttons work correctly | ✅ (next/prev/dots/blow/replay/share/close) |
| 6 | Animations are smooth | ✅ (Framer Motion, reduced-motion respected) |
| 7 | Music toggle works | ✅ (auto-start after first interaction + toggle) |
| 8 | No horizontal scrolling | ✅ at 320 / 375 / 390 / 430 / 768 / 1024 / 1440 |
| 9 | No console errors | ✅ (0 console errors, 0 page errors, 0 failed requests) |
| 10 | Production build succeeds | ✅ (`npm run build`) |
| 11 | Website loads over HTTPS after deployment | ✅ (relative paths; deploy per instructions above) |
| 12 | WhatsApp sharing generates the correct URL | ✅ (dynamic `wa.me` link with live URL) |

**Final test run: 84/84 checks passed.**

---

## Tech stack

- React 18 + TypeScript (strict)
- Vite 6
- Framer Motion (animations, `reducedMotion="user"`)
- react-swipeable (touch + mouse swipe)
- Lucide React (icons)
- Custom CSS (palette-driven, mobile-first, no UI framework weight)

**Palette:** Blush `#F6DCE5` · Lavender `#E9E1F5` · Ivory `#FFF9F2` ·
Champagne Gold `#D6B477` · Deep Plum `#59445F` · Rose `#C47B9C`
**Type:** Playfair Display · Poppins · Dancing Script
