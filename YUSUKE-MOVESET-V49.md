# V49 — Spirit Legacy

This release continues V48's 20-move checklist. The player now has the complete set of **move families** exposed through the existing arcade controls. The new 12-row/96-slot transparent animation atlas uses existing creator-owned poses, reference-palette corrections and an assembled aerial Spirit Gun pose. Held cels are intentional; 96 slots are not 96 newly drawn images. The current sprite art is a reference-led revision, not an exact new hand-drawn reproduction of the screenshot.

| Family | Controller |
|---|---|
| Light combo | Square ×4 (jab, cross, kick, finishing punch) |
| Heavy combo | Triangle ×3 |
| Rising uppercut | Fourth Triangle |
| Sweep | Down + Square |
| Running punch | Dash/run + Square |
| Running kick | Dash/run + Triangle |
| Counter | Square following a successful in-game perfect dodge |
| Spirit Punch | R2 + Square |
| Spirit Gun | Circle |
| Charged Spirit Gun | Hold Circle; existing spell gains 25% damage on full visual charge |
| Spirit Shotgun | R2 + Triangle |
| Aerial punch | Air + Square |
| Aerial combo | Air + Square repeatedly |
| Aerial heavy | Air + Triangle |
| Aerial slam | Air + Down + Triangle |
| Aerial Spirit Gun | Air + Circle |
| Aerial pursuit | Jump buffered after a successful Triangle launcher |
| Maximum Spirit Gun | R2 alone with full spirit meter |
| Mazoku awakening | R2 + L2 with full spirit meter; 24 seconds, purple aura, silver-violet hair highlights |
| Demon Spirit Gun | R2 while awakened and full meter; consumes awakened form |

Normal attacks retain their existing base damage, 5000 HP and established combo meter. New moves reuse the original game's arcade collision and reaction pipeline. Mazoku gains 15% output during the timed state; base-form normal moves remain unchanged. No new music or external assets. Thorfinn unchanged.

The browser test exercises actual keyboard equivalents with a stationary CPU for a repeatable visual check. Dodge and pursuit tests seed the preceding state to isolate transitions; the test doesn't claim a complete competitive match. Physical PS5 and iPhone testing remains pending. Existing V48 regression tests cover tap/hold Spirit Gun and Shotgun. Older static tests may still assume earlier version-specific menu labels.
