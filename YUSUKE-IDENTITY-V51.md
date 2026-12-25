# V51 — Reference Lock

V50 mixed animation sheets made at different times. The user's latest supplied Yusuke screenshot has a taller, narrower standing silhouette, distinct pompadour, yellow top, green bands, long navy pants with dark folds, and darker shoes. V51 uses the actual extracted character pixels (not the surrounding phone UI or pink background) for the neutral stance and selected ready/recovery cels.

The new visual library contains 478 source-frame mappings, with 366 unique corrected pose images packed in three transparent RGBA pages. All 207 V50 movement slots and 96 V49 move slots are mapped, along with active Spirit Gun/Shotgun, normal/heavy, guard, dash and damage-reaction artwork. The older coarse fallback art is replaced with corresponding newer poses. The most inconsistent older faces were retargeted to the actual reference cutout, and pose proportions and costume colors were corrected. Standing Spirit Gun and MAX retain the exact reference trousers, sash and shoes. Rear views, tilted reactions and expressions retain the relevant pose-specific features. No new externally generated images.

The corrected atlas supersedes the old rendered Yusuke art without changing damage, 5000 HP, combo mechanics, inputs, or movement physics. Independent V46 user-imported artwork is intentionally left alone. Thorfinn and the CPU character aren't redesigned.

The image generator was unavailable due to its usage quota. This is a substantial reference-led correction and a direct use of the provided image in the neutral stance, not a claim that all 478 frames have been independently redrawn or are pixel-for-pixel equivalent to the reference image. A full bespoke animation set remains a separate art-production task.

Verification: offline alpha/rect audit, in-game desktop move checks, mobile-sized locomotion and pose checks, actual rendered look inspection including sweep, kick, aerial, Spirit Gun and super. Identity lock counts record coverage and unexpected legacy fallback. Physical iPhone and PS5 remain unverified.
