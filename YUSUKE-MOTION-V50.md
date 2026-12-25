# V50 Fluid Motion

Yusuke's original art is preserved. Two new transparent PNG atlases provide **207 animation slots across 15 locomotion/transition clips**; 111 slots are newly generated alpha-aware in-betweens of the original creator drawings. These are not 207 independently painted sprites. Source art, construction script and clip metadata remain in the repository for further refinement.

| Clip | Slots |
|--|--:|
| Idle | 24 |
| Forward walk | 36 |
| Retreat | 18 |
| Sprint | 24 |
| Crouch entry | 9 |
| Crouch walk | 15 |
| Directional turn | 11 |
| Walking start / stop | 7 each |
| Running start / stop | 7 each |
| Jump takeoff/rise | 11 |
| Fall | 9 |
| Landing recovery | 7 |
| Backdash | 15 |

Forward dash retains its existing 18 original cels. Movement cycles advance from world travel rather than a free-running clock. A short acceleration ramp for Yusuke's normal ground locomotion replaces instantaneous velocity snapping, preserving maximum speed and existing jump/dash physics. Turns use the artist's actual rear and three-quarter cels before facing the new direction. Starts, stops and jump/landing transitions are interruptible; moves and hit reactions retain priority. Sprite floor anchors are generated per cel; source outlines are cleaned offline. The new atlases are preloaded and rendered directly, without per-frame interpolation or full-atlas pixel processing on mobile.

The camera now fits both Yusuke and the rival within the widened stage; the rooftop background extends to cover wide zoom. V49 attacks, controls, 5,000 HP and combo meter are retained. Thorfinn's movement is unchanged.

Verification: actual rendered Chromium keyboard travel, direction change, running, crouching, jumping and landing; 15-category pose inspection and a wide-camera check. Controller mapping tested by existing regression suite; physical iPhone/PS5 not tested.
