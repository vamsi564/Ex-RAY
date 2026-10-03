# Milestone 1 evidence (2026-10-03)

Headless captures through the servicenow-explainer-film harness (Chrome + Motion Canvas editor), 1920x1080, 30 fps, 12 s scene = 360 frames.

## Determinism: variant A, two independent server+browser runs

| frame | md5 run 1 | md5 run 2 | result |
|---|---|---|---|
| f00000 | 0b63a3d52a509a86d6cb07c1642f06e3 | 0b63a3d52a509a86d6cb07c1642f06e3 | IDENTICAL |
| f00030 | fcbaf4c90ed1f4e7c10d4e88597f3ade | fcbaf4c90ed1f4e7c10d4e88597f3ade | IDENTICAL |
| f00060 | ba1c96aeb3e479a77d7d45a152b9c9ad | ba1c96aeb3e479a77d7d45a152b9c9ad | IDENTICAL |
| f00090 | 442f228072a6d86fb4e92ca72a2e1728 | 442f228072a6d86fb4e92ca72a2e1728 | IDENTICAL |
| f00120 | 8d2d76832ee8129e5032169e347fa85e | 8d2d76832ee8129e5032169e347fa85e | IDENTICAL |
| f00150 | 00fa776792818475e622fda2eb46064d | 00fa776792818475e622fda2eb46064d | IDENTICAL |
| f00180 | 00fa776792818475e622fda2eb46064d | 00fa776792818475e622fda2eb46064d | IDENTICAL |
| f00210 | 00fa776792818475e622fda2eb46064d | 00fa776792818475e622fda2eb46064d | IDENTICAL |
| f00240 | 00fa776792818475e622fda2eb46064d | 00fa776792818475e622fda2eb46064d | IDENTICAL |
| f00270 | 00fa776792818475e622fda2eb46064d | 00fa776792818475e622fda2eb46064d | IDENTICAL |
| f00300 | 00fa776792818475e622fda2eb46064d | 00fa776792818475e622fda2eb46064d | IDENTICAL |
| f00330 | 00fa776792818475e622fda2eb46064d | 00fa776792818475e622fda2eb46064d | IDENTICAL |
| f00355 | 67b465779e2c8d6afda9f28d2de63b53 | 67b465779e2c8d6afda9f28d2de63b53 | IDENTICAL |

Pixel diff run 1 vs run 2 at frame 150: 0 pixels.

## Controlled variation: variant A vs variant B (only RenderSpec.variant differs)

| frame | result |
|---|---|
| f00000 | IDENTICAL (nothing visible yet) |
| f00030 | DIFFERENT |
| f00060 | DIFFERENT |
| f00090 | DIFFERENT |
| f00120 | DIFFERENT |
| f00150 | DIFFERENT |
| f00180 | DIFFERENT |
| f00210 | DIFFERENT |
| f00240 | DIFFERENT |
| f00270 | DIFFERENT |
| f00300 | DIFFERENT |
| f00330 | DIFFERENT |
| f00355 | DIFFERENT |

Pixel diff A vs B at frame 150: 113212 pixels, bounding box x 229-1695, y 462-684 (the node row only).
Pixel diff A vs B at frame 355: 59321 pixels, max channel delta 19 (exit fade).

Seeds: A = 3860733384 (0xe61e1dc8), B = 3911066241 (0xe91e2281). Plan fingerprints: A 30b5b2ca, B 67e703b4.

Stills: variant-A-f0060-structure.png, variant-A-f0150-change.png, variant-B-f0150-change.png, diff-A-vs-B-f0150.png (red = differing pixels).
