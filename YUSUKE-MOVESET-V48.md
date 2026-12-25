# Yusuke — V48 Spirit Light

This checkpoint prioritizes the user's supplied Dark Tournament character reference and four anime energy-effect references. The reference image itself is not shipped. Source sprites already in this repository are reused in the new transparent sheets; the 20 Spirit Gun slots include a held supporting-wrist pose and the 12 Shotgun slots include held release/recovery poses. They are not 32 wholly new drawings. Higher-quality navy trousers, sash, face and hair from the existing idle artwork remain the foundation, with a detailed supporting-wrist pointing pose from the original premium atlas. New separate 48-cel illumination atlas uses white-cyan spheres, thin electric marks, luminous backdrop, ink-like travel accents and distinct fan/impact shapes. No new external art, voices or music.

Controls: Circle tap uses the standard Spirit Gun; hold Circle extends the visible charge until release (with a bounded auto-release) and gives a larger luminous orb and impact. R2+Triangle invokes the existing Spirit Shotgun, independently from ordinary Triangle Heavy and R2+Square Spirit Punch. The keyboard equivalents are L and U+K. Existing 5,000 HP, damage values, energy costs, hit-stop, hit geometry, all other mappings and the established combo meter remain unchanged. Charged Spirit Gun is a presentation variant, not a new damage tier. Existing local V46 imported sprite overrides retain priority.

The 20-family rendered audit spotted an oversized air finisher, first-use Spirit Punch fallback, and pale contour remnants. This build retains one stable air sprite scale, preloads the authored Spirit Punch/launcher sheets before play, and cleans selected contour edges without changing the artwork or gameplay physics.

## Checklist
| Move family | Current status |
| --- | --- |
| Light combo | Existing authored Square atlas, prior browser verification |
| Heavy combo | Existing authored Triangle atlas |
| Rising uppercut | Existing fourth-Triangle launcher |
| Sweeping kick | Proposed; dedicated control/quality not verified |
| Running punch | Proposed; dedicated control/quality not verified |
| Running kick | Proposed; dedicated control/quality not verified |
| Perfect-dodge counter | Proposed; dedicated control/quality not verified |
| Spirit Punch | Existing R2+Square art and mechanics, not rebuilt here |
| Spirit Gun | V48 reference-led body/hand presentation |
| Charged Spirit Gun | V48 hold/release, larger presentation only |
| Spirit Shotgun | V48 dedicated art, existing spell mapped to R2+Triangle |
| Aerial punch | V47 curated existing art |
| Aerial combo | V47 curated existing art |
| Aerial heavy kick | Existing aerial finisher art; dedicated Triangle input proposed |
| Aerial slam | Proposed |
| Aerial Spirit Gun | Proposed; dedicated airborne input/pose not yet verified |
| Aerial pursuit | Proposed; dedicated control not yet verified |
| Maximum Spirit Gun | Existing cinematic implementation, not rebuilt here |
| Mazoku transformation | Proposed |
| Demon Spirit Gun | Proposed |

Verification: `node tests/spirit-energy-v48.cjs` checks new asset sizes, hold/release state and effect lifecycle. The Chromium fixture `tests/browser-spirit-energy-v48.cjs` verifies actual inputs in the game and renders a 20-family sprite audit. A controlled rival fixture keeps the camera clear for visual verification and prevents random CPU interrupts; it does not change the released game. Physical iPhone/PS5 checks remain unverified.
