#!/usr/bin/env python3
"""
End-to-end smoke test for Neetu's birthday site.

Covers the new single-screen experience:
  envelope (24 December) -> longer opening animation -> six full-screen cards ->
  photo lightbox -> swipe/arrows/dots/keys -> individually tappable cake candles ->
  hidden golden star surprise -> music with 25% volume + slider ->
  auto finale after card six -> Experience Again replay -> WhatsApp share,
  plus a viewport fit matrix (320x568 … 1440x900, no internal scrolling,
  no horizontal overflow) and a reduced-motion pass.

Usage:
    python3 tools/smoke_test.py [base_url]      # default http://localhost:4173/
    SHOTS=1 python3 tools/smoke_test.py         # also write screenshots

Writes tests/smoke-report.json. Exit code 0 = all checks passed.
"""
from __future__ import annotations

import asyncio
import json
import os
import sys
from urllib.parse import parse_qs, urlparse

from playwright.async_api import async_playwright

BASE = sys.argv[1] if len(sys.argv) > 1 else "http://localhost:4173/"
SHOTS = os.environ.get("SHOTS") == "1"
SHOT_DIR = os.path.join("tests", "screenshots")

MSG01 = "Aaj ka din thoda extra special hai"
WISH = "May all your wishes come true, Neetu! ❤️"
HIDDEN_SNIPPET = "you deserve every beautiful thing life has to offer"
HIDDEN_TAIL = "Keep smiling, Neetu! ❤️"

results: list[dict] = []


def check(name: str, ok: object, detail: str = "") -> bool:
    ok_b = bool(ok)
    results.append({"name": name, "ok": ok_b, "detail": str(detail)})
    print(f"[{'PASS' if ok_b else 'FAIL'}] {name}" + (f" — {detail}" if detail else ""))
    return ok_b


async def shot(pg, name: str) -> None:
    if SHOTS:
        os.makedirs(SHOT_DIR, exist_ok=True)
        await pg.screenshot(path=os.path.join(SHOT_DIR, f"{name}.png"))


def attach_error_collectors(page, sink: list[str]) -> None:
    page.on("console", lambda m: sink.append(f"console: {m.text}") if m.type == "error" else None)
    page.on("pageerror", lambda e: sink.append(f"pageerror: {e}"))
    page.on(
        "requestfailed",
        lambda r: sink.append(f"requestfailed: {r.url} ({r.failure})"),
    )


async def card_metrics(pg) -> dict:
    return await pg.evaluate(
        """() => {
          const rect = s => {
            const e = document.querySelector(s);
            if (!e) return null;
            const b = e.getBoundingClientRect();
            return {t: b.top, b: b.bottom, l: b.left, r: b.right, w: b.width, h: b.height};
          };
          const over = s => {
            const e = document.querySelector(s);
            return e ? e.scrollHeight - e.clientHeight : null;
          };
          const fn = document.querySelector('.card__footnote');
          return {
            card: rect('.card'),
            inner: rect('.card__inner'),
            body: rect('.card__body'),
            media: rect('.card__media'),
            label: rect('.card__label'),
            head: rect('.card__heading'),
            pBottoms: Array.from(document.querySelectorAll('.card__p')).map(p => p.getBoundingClientRect().bottom),
            fnBottom: (fn && fn.offsetParent !== null) ? fn.getBoundingClientRect().bottom : null,
            innerOver: over('.card__inner'),
            bodyOver: over('.card__body'),
            cardOver: over('.card'),
            docOver: document.documentElement.scrollWidth - document.documentElement.clientWidth,
            labelNum: (document.querySelector('.card__label-num') || {}).textContent || '',
            labelDate: (document.querySelector('.card__label-date') || {}).textContent || '',
            imgsLoaded: Array.from(document.querySelectorAll('.card img')).every(i => i.complete && i.naturalWidth > 0),
          };
        }"""
    )


def le(val, limit: float) -> bool:
    """None-safe `val <= limit` (0 must NOT fall through to a default)."""
    return val is not None and val <= limit


async def wait_animations_settled(pg) -> None:
    """Wait until card entrance transforms are done — mid-flight translateY
    temporarily inflates scrollHeight and would fake an internal overflow."""
    try:
        await pg.wait_for_function(
            """() => {
              const els = document.querySelectorAll('.card__body > *');
              if (!els.length) return true;
              return Array.from(els).every(e => {
                const t = getComputedStyle(e).transform;
                return !t || t === 'none' || t === 'matrix(1, 0, 0, 1, 0, 0)';
              });
            }""",
            timeout=2500,
        )
    except Exception:
        pass  # best effort — subsequent checks still apply


async def assert_card_fit(pg, tag: str, vw: int, vh: int) -> None:
    await wait_animations_settled(pg)
    m = await card_metrics(pg)
    card = m["card"] or {}
    check(f"{tag}: card fits viewport height", card.get("t", 9e9) >= -1 and card.get("b", -9e9) <= vh + 1,
          f"top={card.get('t')} bottom={card.get('b')} vh={vh}")
    check(f"{tag}: no horizontal overflow", le(m["docOver"], 1), f"overflow={m['docOver']}px")
    check(f"{tag}: no internal scrolling (inner/body/card)",
          le(m["innerOver"], 3) and le(m["bodyOver"], 3) and le(m["cardOver"], 3),
          f"inner={m['innerOver']} body={m['bodyOver']} card={m['cardOver']}")
    check(f"{tag}: message fully visible (no clipped paragraphs)",
          all(pb <= card.get("b", -9e9) + 1 for pb in m["pBottoms"]),
          f"paragraph bottoms vs card bottom {card.get('b')}")
    check(f"{tag}: media inside card",
          m["media"] and m["media"]["t"] >= card.get("t", 9e9) - 1 and m["media"]["b"] <= card.get("b", -9e9) + 1,
          f"media={m['media']}")
    check(f"{tag}: label + heading visible",
          m["label"] and m["head"] and m["label"]["t"] >= card.get("t", 9e9) - 1 and m["head"]["b"] <= card.get("b", -9e9) + 1,
          "")
    if m["fnBottom"] is not None:
        check(f"{tag}: footnote visible & inside card", m["fnBottom"] <= card.get("b", -9e9) + 1, "")
    check(f"{tag}: photos loaded", m["imgsLoaded"], "")
    check(f"{tag}: label shows card number + 24 December",
          "Card 0" in m["labelNum"] and "24 December" in m["labelDate"],
          f"'{m['labelNum']}' / '{m['labelDate']}'")


async def envelope_fit(pg, tag: str, vh: int) -> None:
    m = await pg.evaluate(
        """() => {
          const cta = document.querySelector('.envelope-screen__cta');
          const env = document.querySelector('.env');
          const badge = document.querySelector('.birthday-date__value');
          const label = document.querySelector('.birthday-date__label');
          return {
            ctaBottom: cta ? cta.getBoundingClientRect().bottom : null,
            envBottom: env ? env.getBoundingClientRect().bottom : null,
            badge: badge ? badge.textContent : '',
            label: label ? label.textContent : '',
            docOver: document.documentElement.scrollWidth - document.documentElement.clientWidth,
          };
        }"""
    )
    check(f"{tag}: CTA inside viewport", (m["ctaBottom"] or 9e9) <= vh - 2, f"ctaBottom={m['ctaBottom']} vh={vh}")
    check(f"{tag}: envelope inside viewport", (m["envBottom"] or 9e9) <= vh, f"envBottom={m['envBottom']}")
    check(f"{tag}: no horizontal overflow", le(m["docOver"], 1), f"overflow={m['docOver']}px")
    if tag.endswith("390x844"):
        check("envelope: badge shows 24 December", "24 DECEMBER" in (m["badge"] or "").upper(),
              repr(m["badge"]))
        check("envelope: label 'Made Special for 24 December'",
              "MADE SPECIAL FOR 24 DECEMBER" in (m["label"] or "").upper(), repr(m["label"]))


async def drag_swipe(pg, element_selector: str | None, heading_y: float | None) -> None:
    """Horizontal mouse drag starting on an element (or a y coordinate)."""
    stage = await pg.locator(".stage").bounding_box()
    cx = stage["x"] + stage["width"] / 2
    if element_selector:
        box = await pg.locator(element_selector).bounding_box()
        y = box["y"] + box["height"] / 2
        x0 = box["x"] + box["width"] * 0.75
    else:
        y = heading_y or (stage["y"] + 30)
        x0 = cx + 80
    await pg.mouse.move(x0, y)
    await pg.mouse.down()
    for i in range(8):
        await pg.mouse.move(x0 - (i + 1) * 20, y)
        await pg.wait_for_timeout(15)
    await pg.mouse.up()
    await pg.wait_for_timeout(750)


async def touch_swipe(pg) -> None:
    stage = await pg.locator(".stage").bounding_box()
    cx, cy = stage["x"] + stage["width"] / 2, stage["y"] + stage["height"] / 2
    await pg.evaluate(
        """async ([x, y]) => {
          const el = document.querySelector('.stage');
          const mk = (cx, cy) => new Touch({identifier: 1, target: el, clientX: cx, clientY: cy,
            pageX: cx + window.scrollX, pageY: cy + window.scrollY, screenX: cx, screenY: cy});
          const send = (type, cx, cy) => {
            const t = mk(cx, cy);
            el.dispatchEvent(new TouchEvent(type, {bubbles: true, cancelable: true,
              touches: type === 'touchend' ? [] : [t],
              targetTouches: type === 'touchend' ? [] : [t],
              changedTouches: [t]}));
          };
          send('touchstart', x + 80, y);
          await new Promise(r => setTimeout(r, 50));
          send('touchmove', x + 25, y);
          await new Promise(r => setTimeout(r, 40));
          send('touchmove', x - 75, y);
          await new Promise(r => setTimeout(r, 40));
          send('touchend', x - 75, y);
        }""",
        [cx, cy],
    )
    await pg.wait_for_timeout(750)


async def label_num(pg) -> str:
    # text_content, not inner_text: the label is uppercased by CSS
    return ((await pg.locator(".card__label-num").text_content()) or "").strip()


async def goto_card(pg, i: int) -> None:
    await pg.click(f".progress__dot >> nth={i}")
    await pg.wait_for_timeout(700)


async def main() -> None:
    errors: list[str] = []
    async with async_playwright() as p:
        browser = await p.chromium.launch()

        # ---------------- main flow @ 390x844 ----------------
        ctx = await browser.new_context(viewport={"width": 390, "height": 844}, has_touch=True)
        pg = await ctx.new_page()
        attach_error_collectors(pg, errors)
        await pg.goto(BASE, wait_until="networkidle")

        # Phase A — envelope / opening screen
        check("title mentions Neetu", "Neetu" in await pg.title(), await pg.title())
        check("opening shows envelope", await pg.locator(".env").count() == 1)
        check("no legacy welcome screen", await pg.locator(".welcome").count() == 0)
        check("CTA present", "Open Your Birthday Surprise" in await pg.locator(".envelope-screen__cta").inner_text())
        check("music toggle present", await pg.locator(".music-cluster .music-toggle").count() == 1)
        await envelope_fit(pg, "envelope@390x844", 844)
        await shot(pg, "01-envelope-390")

        # Phase B — click -> longer viewing time -> cards
        t0 = asyncio.get_event_loop().time()
        await pg.click(".envelope-screen__cta")
        await pg.wait_for_selector(".card", state="visible", timeout=8000)
        elapsed = asyncio.get_event_loop().time() - t0
        check("opening animation gives viewing time (>= 2.5s)", elapsed >= 2.5, f"{elapsed:.2f}s")
        check("opening not stuck (<= 8s)", elapsed <= 8, f"{elapsed:.2f}s")
        await pg.wait_for_timeout(600)

        # Phase C — card 01
        check("card 01 label", await label_num(pg) == "Card 01", await label_num(pg))
        check("card 01 date everywhere",
              "24 december" in ((await pg.locator(".card__label-date").text_content()) or "").lower())
        await assert_card_fit(pg, "card01@390x844", 390, 844)
        hint = await pg.evaluate(
            """() => { const e = document.querySelector('.stage__hint'); if (!e) return null;
                 const b = e.getBoundingClientRect(); const s = document.querySelector('.stage').getBoundingClientRect();
                 return {h: b.height, w: b.width, stageW: s.width}; }"""
        )
        check("hint chip is one line & fits", hint and hint["h"] <= 48 and hint["w"] <= hint["stageW"],
              str(hint))
        check("progress shows 01 / 06",
              "01" in await pg.locator(".progress__count").inner_text()
              and "06" in await pg.locator(".progress__count").inner_text(),
              await pg.locator(".progress__count").inner_text())
        await shot(pg, "02-card01-390")

        # Phase D — music: default 25%, slider, pause/play
        await pg.wait_for_timeout(2000)  # initial ramp completes
        vol = await pg.evaluate("() => document.querySelector('audio').volume")
        check("music default volume ~25%", abs(vol - 0.25) < 0.03, f"volume={vol}")
        check("music started after CTA", not await pg.evaluate("() => document.querySelector('audio').paused"))
        await pg.click(".music-cluster .music-toggle")  # playing -> paused
        await pg.wait_for_timeout(800)
        slider_visible = await pg.locator(".music-volume").is_visible()
        slider_val = await pg.evaluate("() => document.querySelector('.music-volume input').value")
        check("music pauses", await pg.evaluate("() => document.querySelector('audio').paused"))
        check("volume slider opens", slider_visible)
        check("slider shows 25%", slider_val == "25", f"value={slider_val}")
        await shot(pg, "03-music-slider-390")
        await pg.click(".music-cluster .music-toggle")  # paused -> playing
        await pg.wait_for_timeout(2200)
        check("music resumes", not await pg.evaluate("() => document.querySelector('audio').paused"))
        vol2 = await pg.evaluate("() => document.querySelector('audio').volume")
        check("volume back to ~25% after resume", abs(vol2 - 0.25) < 0.03, f"volume={vol2}")

        # Phase E — navigation: arrows, dots, keys, mouse drag, touch swipe
        await pg.click(".nav-arrow >> nth=1")
        await pg.wait_for_timeout(700)
        check("next arrow -> card 02", await label_num(pg) == "Card 02", await label_num(pg))
        await pg.click(".nav-arrow >> nth=0")
        await pg.wait_for_timeout(700)
        check("prev arrow -> card 01", await label_num(pg) == "Card 01", await label_num(pg))
        await goto_card(pg, 2)
        check("dot -> card 03", await label_num(pg) == "Card 03", await label_num(pg))
        await pg.keyboard.press("ArrowRight")
        await pg.wait_for_timeout(700)
        check("ArrowRight -> card 04", await label_num(pg) == "Card 04", await label_num(pg))
        await pg.keyboard.press("ArrowLeft")
        await pg.wait_for_timeout(700)
        check("ArrowLeft -> card 03", await label_num(pg) == "Card 03", await label_num(pg))
        await goto_card(pg, 0)
        await drag_swipe(pg, None, heading_y=(await pg.locator(".stage").bounding_box())["y"] + 30)
        check("mouse swipe (from heading) -> card 02", await label_num(pg) == "Card 02", await label_num(pg))
        check("mouse swipe did not open lightbox", await pg.locator(".lightbox").count() == 0)
        await goto_card(pg, 0)
        await touch_swipe(pg)
        check("touch swipe -> card 02", await label_num(pg) == "Card 02", await label_num(pg))

        # Phase F — photo lightbox
        await goto_card(pg, 0)
        await pg.click(".media-hero .photo-tap")
        await pg.wait_for_timeout(600)
        check("tap photo opens lightbox", await pg.locator(".lightbox").count() == 1)
        check("lightbox photo loaded",
              await pg.evaluate("() => { const i = document.querySelector('.lightbox__frame img'); return !!i && i.complete && i.naturalWidth > 0; }"))
        check("lightbox blocks navigation (still card 01)", await label_num(pg) == "Card 01")
        await shot(pg, "04-lightbox-390")
        await pg.keyboard.press("Escape")
        await pg.wait_for_timeout(700)
        check("Escape closes lightbox", await pg.locator(".lightbox").count() == 0)
        await pg.click(".media-hero .photo-tap")
        await pg.wait_for_timeout(500)
        await pg.mouse.click(5, 420)  # backdrop
        await pg.wait_for_timeout(700)
        check("backdrop click closes lightbox", await pg.locator(".lightbox").count() == 0)
        # swipe starting on a photo must navigate, not zoom
        await drag_swipe(pg, ".media-hero .photo-tap", heading_y=None)
        check("swipe from photo -> next card (no zoom)", await label_num(pg) == "Card 02"
              and await pg.locator(".lightbox").count() == 0, await label_num(pg))
        await goto_card(pg, 1)
        await pg.click(".polaroid-wrap >> nth=1")
        await pg.wait_for_timeout(600)
        check("tap polaroid opens lightbox", await pg.locator(".lightbox").count() == 1)
        await pg.click(".lightbox__close")
        await pg.wait_for_timeout(700)
        check("close button closes lightbox", await pg.locator(".lightbox").count() == 0)

        # Phase G — hidden golden star (card 03)
        await goto_card(pg, 2)
        check("hidden star present on card 03", await pg.locator(".hidden-star").count() == 1)
        await pg.click(".hidden-star")
        await pg.wait_for_timeout(700)
        check("star opens surprise", await pg.locator(".surprise").count() == 1)
        msg = await pg.locator(".surprise__msg").inner_text()
        check("hidden message verbatim", HIDDEN_SNIPPET in msg and HIDDEN_TAIL in msg, msg[:80])
        await shot(pg, "05-surprise-390")
        await pg.click(".surprise__close")
        await pg.wait_for_timeout(700)
        check("surprise closes (X)", await pg.locator(".surprise").count() == 0)
        await pg.click(".hidden-star")
        await pg.wait_for_timeout(500)
        await pg.keyboard.press("Escape")
        await pg.wait_for_timeout(700)
        check("surprise closes (Escape)", await pg.locator(".surprise").count() == 0)

        # Phase H — cake candles (card 05)
        await goto_card(pg, 4)
        check("card 05 label", await label_num(pg) == "Card 05", await label_num(pg))
        check("three candles", await pg.locator(".cake__candle").count() == 3)
        check("no candle blown yet", await pg.locator(".cake__candle.is-out").count() == 0)
        check("candle hint shown", "blow them out" in await pg.locator(".cake__hint").inner_text())
        await shot(pg, "06-card05-390")
        for i in range(3):
            await pg.click(f".cake__candle >> nth={i}")
            await pg.wait_for_timeout(350)
        await pg.wait_for_timeout(600)
        check("all candles blown individually", await pg.locator(".cake__candle.is-out").count() == 3)
        check("wish revealed", WISH in await pg.locator(".cake__wish").inner_text())
        check("cake wished state", await pg.locator(".cake--wished").count() == 1)
        await shot(pg, "07-wish-390")

        # Phase I — finale after card 06
        await goto_card(pg, 5)
        check("card 06 label", await label_num(pg) == "Card 06", await label_num(pg))
        await shot(pg, "08-card06-390")
        await pg.wait_for_selector(".finale__panel", state="visible", timeout=9500)
        check("finale arrives automatically after card 06", True)
        await pg.wait_for_timeout(600)
        check("finale photo loaded",
              await pg.evaluate("() => { const i = document.querySelector('.finale__photo img'); return !!i && i.complete && i.naturalWidth > 0; }"))
        check("Experience Again button", "Experience Again" in await pg.locator(".finale__actions .btn").first.inner_text())
        check("finale WhatsApp share", await pg.locator(".finale__actions .btn--whatsapp").count() == 1)
        await shot(pg, "09-finale-390")
        await pg.click(".finale__close")
        await pg.wait_for_selector(".finale", state="detached", timeout=4000)
        check("finale closes", True)
        # swipe past the end re-opens it
        await drag_swipe(pg, None, heading_y=(await pg.locator(".stage").bounding_box())["y"] + 30)
        await pg.wait_for_selector(".finale__panel", state="visible", timeout=5000)
        check("swipe past card 06 opens finale", True)

        # replay
        t_before = await pg.evaluate("() => document.querySelector('audio').currentTime")
        await pg.click("text=Experience Again")
        await pg.wait_for_selector(".envelope-screen", state="visible", timeout=5000)
        await pg.wait_for_selector(".finale", state="detached", timeout=4000)
        check("Experience Again returns to envelope", True)
        await pg.wait_for_timeout(1200)
        t_after = await pg.evaluate("() => document.querySelector('audio').currentTime")
        still = not await pg.evaluate("() => document.querySelector('audio').paused")
        check("music never restarted across replay", still and t_after > t_before,
              f"paused={not still} t {t_before:.1f} -> {t_after:.1f}")

        # Phase J — WhatsApp share (dynamic link)
        await pg.click(".envelope-screen__cta")
        await pg.wait_for_selector(".card", state="visible", timeout=8000)
        await pg.wait_for_timeout(500)
        await pg.evaluate(
            "() => { window.__shareUrl = null; window.open = (u) => { window.__shareUrl = String(u); return null; }; }"
        )
        await pg.click(".topbar .icon-btn")
        await pg.wait_for_timeout(400)
        share_url = await pg.evaluate("() => window.__shareUrl")
        ok_share = bool(share_url) and share_url.startswith("https://wa.me/?text=")
        check("WhatsApp share opens wa.me", ok_share, share_url)
        if ok_share:
            text = parse_qs(urlparse(share_url).query).get("text", [""])[0]
            origin = await pg.evaluate("() => window.location.origin")
            check("share text carries greeting + live site URL",
                  "birthday surprise" in text.lower() and origin in text, text[:110])
            check("share URL is dynamic (built from origin)", origin in text, origin)

        # ---------------- envelope fit matrix ----------------
        # replay -> envelope, then resize through small screens
        await pg.evaluate(
            "() => { window.dispatchEvent(new KeyboardEvent('keydown', {key: 'Escape'})); }"
        )
        # navigate to envelope via replay button if finale open (it is not) -> use dots? simplest: reload
        await pg.goto(BASE, wait_until="networkidle")
        for vw, vh in [(320, 568), (375, 667), (390, 844), (430, 932)]:
            await pg.set_viewport_size({"width": vw, "height": vh})
            await pg.wait_for_timeout(350)
            await envelope_fit(pg, f"envelope@{vw}x{vh}", vh)

        # ---------------- cards fit matrix ----------------
        await pg.set_viewport_size({"width": 390, "height": 844})
        await pg.wait_for_timeout(300)
        await pg.click(".envelope-screen__cta")
        await pg.wait_for_selector(".card", state="visible", timeout=8000)
        await pg.wait_for_timeout(600)

        sizes = [(320, 568), (375, 667), (390, 844), (430, 932), (768, 1024), (1024, 768), (1440, 900)]
        for vw, vh in sizes:
            await pg.set_viewport_size({"width": vw, "height": vh})
            await pg.wait_for_timeout(400)
            for i in range(6):
                await goto_card(pg, i)
                await assert_card_fit(pg, f"card{i + 1}@{vw}x{vh}", vw, vh)
                if i == 0 and (vw, vh) in [(320, 568), (430, 932)]:
                    await shot(pg, f"10-card01-{vw}x{vh}")
            if vw >= 900:
                two_col = await pg.evaluate(
                    """() => {
                      const m = document.querySelector('.card__media').getBoundingClientRect();
                      const b = document.querySelector('.card__body').getBoundingClientRect();
                      return m.x > b.x + 40;
                    }"""
                )
                check(f"desktop two-column layout @{vw}", two_col)
                if vw == 1440:
                    await shot(pg, "11-card03-1440")
            if vw == 320:
                await goto_card(pg, 4)
                await shot(pg, "12-card05-320x568")

        # ---------------- reduced motion ----------------
        rm_ctx = await browser.new_context(viewport={"width": 390, "height": 844}, reduced_motion="reduce")
        rm_pg = await rm_ctx.new_page()
        attach_error_collectors(rm_pg, errors)
        await rm_pg.goto(BASE, wait_until="networkidle")
        t0 = asyncio.get_event_loop().time()
        await rm_pg.click(".envelope-screen__cta")
        await rm_pg.wait_for_selector(".card", state="visible", timeout=5000)
        rm_elapsed = asyncio.get_event_loop().time() - t0
        check("reduced-motion: opens promptly (< 2s)", rm_elapsed < 2, f"{rm_elapsed:.2f}s")
        await rm_ctx.close()
        await ctx.close()
        await browser.close()

    # ---------------- report ----------------
    check("zero console/page/request errors", len(errors) == 0,
          "; ".join(errors[:5]) if errors else "")
    total = len(results)
    passed = sum(1 for r in results if r["ok"])
    report = {"total": total, "passed": passed, "failed": total - passed, "results": results}
    os.makedirs("tests", exist_ok=True)
    with open("tests/smoke-report.json", "w") as f:
        json.dump(report, f, indent=2)
    print(f"\n{passed}/{total} checks passed" + ("" if passed == total else f", {total - passed} FAILED"))
    if errors:
        print("errors:", errors[:10])
    sys.exit(0 if passed == total else 1)


if __name__ == "__main__":
    asyncio.run(main())
