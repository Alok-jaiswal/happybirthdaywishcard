# A Special Birthday Surprise for Neetu 🎀

A premium, fully interactive digital birthday scrapbook — six personalised birthday
cards wrapped in an elegant opening experience, built with **React + TypeScript +
Vite + Framer Motion**. Designed mobile-first (it's meant to be opened from WhatsApp),
and it works beautifully on desktop too.

> **The experience:** a sealed envelope badged **24 December** → a leisurely opening
> animation (flap, seal, rising letter) → six **full-screen** swipeable cards that
> each fit one mobile viewport with no scrolling (photos, Hinglish messages,
> floating petals) → tap any photo to zoom it → individually tappable cake candles →
> a hidden golden star surprise → a grand finale with her photo, replay and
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
| **Background music** | `src/assets/music/happy-birthday-piano.mp3` (see *Background music* below; fallback generator: `npm run generate:music`) |
| **Opening screen copy / 24 December badge** | `src/components/BirthdayEnvelope.tsx` |
| **Hidden star message** | `src/components/HiddenSurprise.tsx` |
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
    BirthdayEnvelope.tsx     # sealed-envelope opening + 24 December badge
    CardNavigation.tsx       # swipe / drag / slide-fade card stage
    BirthdayCard.tsx         # the six single-screen card layouts
    PhotoLightbox.tsx        # tap-to-zoom photo overlay
    HiddenSurprise.tsx       # hidden golden star message
    ProgressIndicator.tsx    # 01/06 counter + six dots
    BackgroundMusic.tsx      # soft piano loop + toggle + volume slider
    ConfettiCelebration.tsx  # canvas confetti (gentle + grand)
    FloatingDecorations.tsx  # petals, sparkles, drifting orbs
    FinaleOverlay.tsx        # finale photo + replay + share
    WhatsAppIcon.tsx
  data/
    birthdayCards.ts         # ← all messages & card config
  config/
    images.ts               # ← central photo registry
  assets/
    neetu/                  # her photographs (optimised WebP)
    music/happy-birthday-piano.mp3  # "Happy Birthday To You" — pianocafe_Kumi (Pixabay)
  styles/
    global.css              # palette, typography, buttons, ambience
    birthday.css            # envelope, cards, cake, overlays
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

The track is **"Happy Birthday To You" by pianocafe_Kumi** — a gentle solo-piano
birthday piece downloaded from [Pixabay](https://pixabay.com/music/modern-classical-happy-birthday-to-you-370804/),
free to use under the [Pixabay Content License](https://pixabay.com/service/license-summary/)
(commercial use allowed, no attribution required). It lives at
`src/assets/music/happy-birthday-piano.mp3` (256 kbps, ~800 KB).

`tools/generate_music.py` (and `npm run generate:music`) remains available as an
optional fallback: it synthesises a completely original royalty-free piano loop
(`soft-piano-fallback.mp3`) from scratch with numpy + LAME, in case the bundled
track ever needs replacing.

Behaviour:

- Never autoplays — starts only after **Open Your Birthday Surprise** is clicked.
- Default volume **25 %**, with a smooth volume slider on the floating toggle and
  a subtle equaliser visualiser while playing.
- One persistent audio element — the same track keeps playing across all six cards
  and the finale, never restarting; preference + volume persisted in `localStorage`.
- If the MP3 ever fails to load, the control flips to a graceful "unavailable"
  state instead of breaking.

---

## Testing

```bash
npm run build && npm run preview   # terminal 1
python3 tools/smoke_test.py        # terminal 2 (needs: pip install playwright)
```

The suite walks the entire journey (envelope with the 24 December badge → longer
opening animation → all six full-screen cards → photo lightbox → swipe/arrows/dots/
keys → individually tappable candles → hidden star surprise → auto finale → share →
Experience Again replay), asserts **every card fits one viewport without internal
scrolling** at 320 × 568, 375 × 667, 390 × 844, 430 × 932, 768 × 1024, 1024 × 768
and 1440 × 900, checks music volume/slider/fallback, and finishes with a
reduced-motion pass.

### Quality checklist — verified

| # | Check | Status |
| --- | --- | --- |
| 1 | Date shows **24** December everywhere (badge, label, topbar, every card) | ✅ |
| 2 | All six messages unchanged (frozen copy) | ✅ (verbatim assertions on the hidden message + wish) |
| 3 | Every card fits ONE screen — no internal scrolling | ✅ (scrollHeight assertions on all 6 cards × 7 viewports) |
| 4 | No horizontal overflow | ✅ at 320 / 375 / 390 / 430 / 768 / 1024 / 1440 |
| 5 | Photos visible, loaded, correctly positioned | ✅ (`naturalWidth > 0` + in-card rect checks) |
| 6 | Text readable on small screens (clamped fonts) | ✅ (visual review + label/heading/footnote rects) |
| 7 | Envelope CTA → longer opening animation → card 1 | ✅ (≥ 2.5 s viewing time asserted) |
| 8 | Tap photo → zoom overlay with visible close, no nav while open | ✅ (X, backdrop, Escape all tested) |
| 9 | Swipe + arrows + dots + keyboard navigation | ✅ (touch, mouse drag, keys, dots) |
| 10 | Candles blow out individually → confetti + wish reveal | ✅ |
| 11 | Hidden golden star → exact surprise message | ✅ (verbatim) |
| 12 | Music: 25 % default, slider, pause/resume, never restarts, no errors | ✅ |
| 13 | Final confetti + finale photo + Experience Again replay | ✅ (auto-arrives after card 6; swipe-past also opens it) |
| 14 | WhatsApp share builds the live URL dynamically | ✅ (decoded `wa.me` text checked) |
| 15 | No console/page/request errors | ✅ (0 / 0 / 0) |
| 16 | Production build succeeds, reduced-motion respected | ✅ |

**Final test run: 456/456 checks passed.**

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
