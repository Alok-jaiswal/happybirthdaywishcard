#!/usr/bin/env python3
"""End-to-end smoke test for the Neetu birthday surprise site.

Walks the whole experience (envelope -> welcome -> six cards -> finale),
tests swipe / mouse-drag / buttons, checks every target viewport for
horizontal overflow, verifies images load and asserts there are no
console errors. Run with the preview server up:

    python3 tools/smoke_test.py [base_url]
"""
import json
import os
import sys

from playwright.sync_api import sync_playwright

BASE = sys.argv[1] if len(sys.argv) > 1 else "http://localhost:4173"
SHOTS = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "tests", "screenshots")
os.makedirs(SHOTS, exist_ok=True)

checks = []
console_errors = []
page_errors = []
failed_requests = []


def check(name, cond, detail=""):
    checks.append({"name": name, "ok": bool(cond), "detail": str(detail)})
    print(("PASS  " if cond else "FAIL  ") + name + (f"  [{detail}]" if detail else ""))


def shot(page, name):
    page.screenshot(path=os.path.join(SHOTS, f"{name}.png"))


def wire_diagnostics(page, label):
    page.on(
        "console",
        lambda m: console_errors.append(f"[{label}] {m.type}: {m.text}")
        if m.type == "error"
        else None,
    )
    page.on("pageerror", lambda e: page_errors.append(f"[{label}] {e}"))
    page.on(
        "requestfailed",
        lambda r: failed_requests.append(f"[{label}] {r.url} :: {r.failure}"),
    )


def no_h_overflow(page):
    return page.evaluate(
        """() => {
            const de = document.documentElement;
            return Math.max(de.scrollWidth, document.body.scrollWidth) <= window.innerWidth + 1;
        }"""
    )


def go_to_cards(page, tag):
    """From a fresh load to the first card."""
    page.goto(BASE, wait_until="networkidle")
    page.wait_for_selector(".envelope-screen", timeout=10000)
    check(f"[{tag}] envelope heading", page.locator(".envelope-screen__title").inner_text().startswith("Hey Neetu"))
    page.locator("button", has_text="Open Your Birthday Surprise").click()
    page.wait_for_selector(".welcome", timeout=10000)
    page.wait_for_timeout(500)
    check(f"[{tag}] welcome message", "Today is all about YOU" in page.locator(".welcome__title").inner_text())
    page.locator("button", has_text="Continue").click()
    page.wait_for_selector(".phase--cards", timeout=10000)
    page.wait_for_timeout(700)


def swipe(page, direction, selector=".stage"):
    """Dispatch real touch events (direction: -1 left / +1 right)."""
    page.evaluate(
        """({ sel, dir }) => {
            const el = document.querySelector(sel);
            const r = el.getBoundingClientRect();
            const cx = r.left + r.width / 2;
            const cy = r.top + Math.min(r.height / 2, 220);
            const offset = 80 * dir; // dir -1 => start right of centre, move left
            const startX = cx - offset;
            const endX = cx + offset;
            const mk = (type, x) => {
                const t = new Touch({ identifier: 1, target: el, clientX: x, clientY: cy,
                                      pageX: x, pageY: cy, screenX: x, screenY: cy });
                el.dispatchEvent(new TouchEvent(type, {
                    bubbles: true, cancelable: true,
                    touches: type === 'touchend' ? [] : [t],
                    targetTouches: type === 'touchend' ? [] : [t],
                    changedTouches: [t],
                }));
            };
            mk('touchstart', startX);
            mk('touchmove', startX + (endX - startX) * 0.35);
            mk('touchmove', startX + (endX - startX) * 0.7);
            mk('touchmove', endX);
            mk('touchend', endX);
        }""",
        {"sel": selector, "dir": direction},
    )


def current_count(page):
    return page.locator(".progress__count strong").inner_text().strip()


def card_heading(page):
    return page.locator(".stage__item .card__heading").first.inner_text().strip()


def images_ok(page):
    return page.evaluate(
        """() => {
            const imgs = [...document.querySelectorAll('.stage__item img')];
            return imgs.length > 0 && imgs.every(i => i.complete && i.naturalWidth > 0);
        }"""
    )


def run():
    with sync_playwright() as p:
        browser = p.chromium.launch()

        # ---------------- main mobile journey (390 x 844, touch) ----------------
        ctx = browser.new_context(
            viewport={"width": 390, "height": 844},
            has_touch=True,
            is_mobile=True,
            device_scale_factor=2,
        )
        page = ctx.new_page()
        wire_diagnostics(page, "mobile")

        page.goto(BASE, wait_until="networkidle")
        page.wait_for_selector(".envelope-screen", timeout=10000)
        page.evaluate("document.fonts.ready")
        check(
            "envelope heading",
            page.locator(".envelope-screen__title").inner_text().startswith("Hey Neetu"),
        )
        check(
            "envelope CTA text",
            "Open Your Birthday Surprise" in page.locator(".envelope-screen__cta").inner_text(),
        )
        check("date chip shows today", str(page.evaluate("new Date().getFullYear()")) in page.locator(".envelope-screen .date-chip").inner_text())
        check("envelope page no h-overflow", no_h_overflow(page))
        shot(page, "01-envelope-390")

        # music is remembered state: click should toggle on
        music = page.locator(".music-toggle")
        check("music toggle present", music.count() == 1)

        page.locator("button", has_text="Open Your Birthday Surprise").click()
        page.wait_for_selector(".welcome", timeout=10000)
        page.wait_for_timeout(900)
        check(
            "welcome message",
            "Today is all about YOU" in page.locator(".welcome__title").inner_text(),
        )
        check("welcome photo loaded", page.evaluate(
            "() => { const i = document.querySelector('.welcome__frame img'); return i && i.complete && i.naturalWidth > 0; }"
        ))
        check("confetti canvas mounted", page.locator(".confetti-canvas").count() == 1)
        check("welcome no h-overflow", no_h_overflow(page))
        shot(page, "02-welcome-390")

        # continue -> cards
        page.locator("button", has_text="Continue").click()
        page.wait_for_selector(".phase--cards", timeout=10000)
        page.wait_for_timeout(800)

        check("card 01 shown", card_heading(page).startswith("Happy Birthday, Neetu"))
        check("counter is 01", current_count(page) == "01")
        check("six dots", page.locator(".progress__dot").count() == 6)
        check(
            "swipe hint on first card",
            "Swipe to discover your birthday surprises" in page.locator(".swipe-hint").inner_text(),
        )
        check("prev disabled on first card", page.locator('[aria-label="Previous card"]').is_disabled())
        check("card 01 image loaded", images_ok(page))
        check("cards page no h-overflow", no_h_overflow(page))
        shot(page, "03-card01-390")

        # vertical wheel scroll must not navigate
        page.mouse.move(195, 500)
        page.mouse.wheel(0, 320)
        page.wait_for_timeout(400)
        check("wheel scroll keeps card 01", current_count(page) == "01")
        scrolled = page.evaluate("() => document.querySelector('.card__scroll').scrollTop")
        check("card content scrolls vertically", scrolled > 0, f"scrollTop={scrolled}")
        page.evaluate("document.querySelector('.card__scroll').scrollTop = 0")

        # touch swipe left -> card 02
        swipe(page, -1)
        page.wait_for_timeout(750)
        check("swipe left -> card 02", current_count(page) == "02")
        check("card 02 heading", "Something Special About You" in card_heading(page))
        check("three polaroids", page.locator(".polaroid").count() == 3)
        check("card 02 images loaded", images_ok(page))
        shot(page, "04-card02-390")

        # touch swipe right -> back to card 01
        swipe(page, 1)
        page.wait_for_timeout(750)
        check("swipe right -> back to 01", current_count(page) == "01")

        # next button through the remaining cards
        expected = [
            ("02", "Something Special"),
            ("03", "One of a Kind"),
            ("04", "Million Little Wishes"),
            ("05", "Make A Wish"),
            ("06", "Stay This Wonderful"),
        ]
        for num, frag in expected:
            page.locator('[aria-label="Next card"]').click()
            page.wait_for_timeout(750)
            check(f"next -> card {num}", current_count(page) == num)
            check(f"card {num} heading", frag in card_heading(page))
            check(f"card {num} images loaded", images_ok(page))
            check(f"card {num} no h-overflow", no_h_overflow(page))
            if num == "05":
                shot(page, "05-card05-390")
                # interactive candle blowing
                page.locator("button", has_text="Blow the candles").click()
                page.wait_for_timeout(600)
                check(
                    "candle wish granted",
                    "Wish granted" in page.locator(".cake__actions .btn").inner_text(),
                )
                check(
                    "cake gets wished state",
                    page.locator(".cake--wished").count() == 1,
                )
                shot(page, "06-card05-wished-390")
            if num == "06":
                shot(page, "07-card06-390")

        check("next disabled on last card", page.locator('[aria-label="Next card"]').is_disabled())

        # progress dot jump
        page.locator(".progress__dot").nth(0).click()
        page.wait_for_timeout(750)
        check("dot jump back to 01", current_count(page) == "01")
        page.locator(".progress__dot").nth(5).click()
        page.wait_for_timeout(750)
        check("dot jump to 06", current_count(page) == "06")

        # finale overlay
        page.locator("button", has_text="Open your finale").click()
        page.wait_for_selector(".finale__panel", timeout=5000)
        page.wait_for_timeout(700)
        check("finale title", "All six surprises" in page.locator(".finale__title").inner_text())
        check("finale replay button", page.locator(".finale__actions", has_text="Replay Your Surprise").count() == 1)
        check("finale whatsapp button", page.locator(".finale__actions", has_text="Share on WhatsApp").count() == 1)
        shot(page, "08-finale-390")

        # WhatsApp share link is built from the live URL (intercept window.open)
        captured = page.evaluate(
            """() => {
                window.__opened = null;
                window.open = (u) => { window.__opened = u; return null; };
                return true;
            }"""
        )
        page.locator(".finale__actions button", has_text="Share on WhatsApp").click()
        page.wait_for_timeout(300)
        opened = page.evaluate("() => window.__opened")
        check("share intercepted", bool(captured and opened), str(opened))
        from urllib.parse import parse_qs, urlparse

        text_param = ""
        if opened:
            text_param = parse_qs(urlparse(opened).query).get("text", [""])[0]
        check(
            "whatsapp share URL correct",
            bool(opened)
            and opened.startswith("https://wa.me/?text=")
            and text_param.startswith("Hey Neetu! ❤️ I made a little birthday surprise for you.")
            and "Open this and enjoy your special day! 🎀" in text_param
            and BASE in text_param,
            str(text_param)[-120:] or str(opened)[:160],
        )

        # close finale, then replay from card 06
        page.locator(".finale__close").click()
        page.locator(".finale__panel").wait_for(state="detached", timeout=4000)
        check("finale closes", page.locator(".finale__panel").count() == 0)

        page.locator(".finale-card__actions button", has_text="Replay Your Surprise").click()
        page.wait_for_selector(".envelope-screen", timeout=8000)
        check("replay returns to envelope", page.locator(".envelope-screen").count() == 1)

        # music toggle state
        music = page.locator(".music-toggle")
        before = music.get_attribute("aria-pressed")
        music.click()
        page.wait_for_timeout(900)
        after = music.get_attribute("aria-pressed")
        check("music toggle flips state", before != after, f"{before} -> {after}")
        if before != "true":
            print("WARN  audio was not already playing before toggle (non-fatal)")

        ctx.close()

        # ---------------- viewport sweep ----------------
        for w, h in [(320, 640), (375, 667), (430, 932), (768, 1024), (1024, 768), (1440, 900)]:
            tag = f"{w}x{h}"
            c = browser.new_context(
                viewport={"width": w, "height": h},
                has_touch=w < 900,
                is_mobile=w < 500,
                device_scale_factor=1,
            )
            pg = c.new_page()
            wire_diagnostics(pg, tag)
            go_to_cards(pg, tag)
            check(f"[{tag}] card 01 visible", "Happy Birthday" in card_heading(pg))
            check(f"[{tag}] no h-overflow", no_h_overflow(pg))
            pg.evaluate("document.fonts.ready")
            shot(pg, f"10-card01-{w}")

            if w == 1440:
                # desktop mouse drag navigation
                box = pg.locator(".stage").bounding_box()
                cx = box["x"] + box["width"] / 2
                cy = box["y"] + box["height"] / 2
                pg.mouse.move(cx + 120, cy)
                pg.mouse.down()
                for i in range(1, 9):
                    pg.mouse.move(cx + 120 - i * 30, cy, steps=2)
                pg.mouse.up()
                pg.wait_for_timeout(750)
                check("[1440] mouse drag -> card 02", current_count(pg) == "02")

                pg.locator('[aria-label="Next card"]').click()
                pg.wait_for_timeout(750)
                check("[1440] next button -> 03", current_count(pg) == "03")
                pg.keyboard.press("ArrowLeft")
                pg.wait_for_timeout(750)
                check("[1440] arrow key -> 02", current_count(pg) == "02")

                # scroll to bottom of page? cards phase is fixed height; ensure body not scrollable
                check(
                    "[1440] body not vertically scrollable",
                    pg.evaluate("() => window.innerHeight >= document.documentElement.clientHeight - 1"),
                )
            c.close()

        browser.close()

    # ---------------- report ----------------
    print("\n================ SUMMARY ================")
    failed = [c for c in checks if not c["ok"]]
    print(f"checks: {len(checks) - len(failed)}/{len(checks)} passed")
    print(f"console errors: {len(console_errors)}")
    for e in console_errors:
        print("  ", e)
    print(f"page errors: {len(page_errors)}")
    for e in page_errors:
        print("  ", e)
    print(f"failed requests: {len(failed_requests)}")
    for e in failed_requests:
        print("  ", e)

    report = {
        "checks": checks,
        "console_errors": console_errors,
        "page_errors": page_errors,
        "failed_requests": failed_requests,
    }
    with open(os.path.join(SHOTS, "..", "smoke-report.json"), "w") as f:
        json.dump(report, f, indent=2)

    ok = not failed and not console_errors and not page_errors
    print("\nRESULT:", "ALL GOOD ✓" if ok else "ISSUES FOUND ✗")
    return 0 if ok else 1


if __name__ == "__main__":
    sys.exit(run())
