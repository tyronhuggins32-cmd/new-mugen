# V47 — Arcade Spirit
This is a rendering and animation pass for Yusuke, retaining his reference-led navy/yellow costume and the original creator artwork. No changes to move data, combat balance, controls, hit windows, movement physics, or Thorfinn's separate system.

- New original 64-cel, eight-family arcade FX atlas: warm impact stars, stronger gold accents, cool guard glints, supernatural blue flashes, traveling spirit-light animation, fan-shaped spirit effects, low dust and charging sparkles. The game uses bounded, short-lived effect instances and crisp one-pass sprite rendering. Existing effect unlock policy remains intact.
- Restored the missing 20-cel Spirit Gun and 16-slot airborne animation files using the repository's existing creator art. The gun sequence is cropped to the character, with most baked glow removed so independent original effects can be displayed. Air sequences combine existing flight/preparation, posed and recovery frames. Some intentionally held cels repeat; these are not 36 individually new drawings.
- Revised visual-only Square and Spirit Gun animation rhythm; broadened the single-sprite recovery handoff to existing specials. Cosmetic charge glint uses measured image-space hand placement. No additional combat logic.
- Avoid loading absent optional creator-installed V46 sheets and a superseded walking sheet. V46 local PNG installation remains supported; installed local sprite packs still take priority.
- The arcade header shows V47. Existing fallback VFX remain available if the new atlas fails to load.

Reproduction: `python scripts/build-arcade-fx-v47.py`, then `node tests/arcade-v47.cjs`. Browser verification uses `tests/browser-arcade-v47.cjs` with a local HTTP server and Playwright. Actual gameplay was exercised by keyboard, and the game canvas was separately inspected for the new effect/pose families. Physical iPhone and DualSense tests remain unverified.
