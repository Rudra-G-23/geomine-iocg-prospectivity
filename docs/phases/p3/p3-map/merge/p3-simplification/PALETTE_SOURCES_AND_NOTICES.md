# Palette sources and notices

Recorded 4 December 2026 for the V2 presentation-only palette definitions in `frontend/src/map/scales.ts`. Historical Phase 3 notices are preserved unchanged; this is an additional notice for the three new local display palettes.

## Definitions and provenance

| Palette | Nine stored low-positive-to-maximum sRGB stops |
| --- | --- |
| Blues | `#f7fbff` → `#deebf7` → `#c6dbef` → `#9ecae1` → `#6baed6` → `#4292c6` → `#2171b5` → `#08519c` → `#08306b` |
| Cividis | `#00224e` → `#1a386f` → `#434e6c` → `#61656f` → `#7d7c78` → `#9b9476` → `#bcae6c` → `#dec958` → `#fee838` |
| Viridis | `#440154` → `#472d7b` → `#3b528b` → `#2c728e` → `#21918c` → `#28ae80` → `#5ec962` → `#addc30` → `#fde725` |

**Blues** is the nine-color sequential scheme from the official [ColorBrewer JSON export](https://colorbrewer2.org/export/colorbrewer.json), with the decimal RGB components represented as hexadecimal. The colors were checked against that export. The [scheme-type guidance](https://colorbrewer2.org/learnmore/schemes_full.html) was consulted for the choice of a sequential encoding.

**Cividis and Viridis** are nine samples from the installed Matplotlib **3.10.8** color definitions. The local source module is `matplotlib/_cm_listed.py`, SHA-256 `ddad3698f5129ceb1792a445371286c08bc9080298e657b3054aea19c9659ef9`. The corresponding [pinned upstream source](https://github.com/matplotlib/matplotlib/blob/v3.10.8/lib/matplotlib/_cm_listed.py) identifies the source version. Official [Matplotlib colormap guidance](https://matplotlib.org/stable/users/explain/colors/colormaps.html) was also consulted. The stable documentation is guidance; the recorded samples use the pinned installed version.

Sampling was reproduced with the existing analysis environment, without adding any application dependency:

```python
from matplotlib import colormaps, colors

for name in ("cividis", "viridis"):
    print([colors.to_hex(colormaps[name](i / 8)) for i in range(9)])
```

All eighteen resulting hex values match `scales.ts` exactly. The module retains only these small local definitions. It does not load Matplotlib, a chart library or a remote palette service in the browser.

## Adaptation for GeoMine

GeoMine uses the nine equally spaced stops to create 256 display bins by piecewise linear sRGB interpolation. The Canvas layer and CSS legend consume the same color lookup and bin boundaries with fixed opacity one. This sampling/interpolation is a documented adaptation; it is not presented as an independent validation of perfect perceptual uniformity or color-vision accessibility.

Exact zero uses the separate GeoMine neutral `#e2e6eb`; missing/invalid display data uses the separate GeoMine color `#d0a3bc`. Those two colors are not copied palette stops. Score and component domains, stored numerical values, geometry and candidate ordering do not change with palette selection.

## Attribution and redistribution notices

### ColorBrewer

This product includes color specifications and designs developed by Cynthia Brewer (http://colorbrewer.org/).

Copyright (c) 2002 Cynthia Brewer, Mark Harrower, and The Pennsylvania State University.

The full [official ColorBrewer notice](https://colorbrewer2.org/export/LICENSE.txt) is retained locally as [COLORBREWER-LICENSE.txt](palette-licenses/COLORBREWER-LICENSE.txt), including its attribution and naming conditions. Its referenced Apache License, Version 2.0 is retained as [APACHE-2.0.txt](palette-licenses/APACHE-2.0.txt), downloaded from the [Apache Software Foundation](https://www.apache.org/licenses/LICENSE-2.0.txt). No endorsement by the palette authors is claimed.

### Matplotlib

Copyright (c) 2012- Matplotlib Development Team; All Rights Reserved.

The complete license agreement applicable to Matplotlib versions 1.3.0 and later is retained in [MATPLOTLIB-LICENSE-1.3PLUS.txt](palette-licenses/MATPLOTLIB-LICENSE-1.3PLUS.txt), copied from the installed Matplotlib 3.10.8 distribution. See the official [license page](https://matplotlib.org/stable/project/license.html). The changes for this use are the nine-point sampling, hexadecimal representation and local interpolation described above. Matplotlib application code, fonts and plotting machinery are not included as new frontend dependencies.

### Local notice identities

| Retained notice | Bytes | SHA-256 |
| --- | ---: | --- |
| [APACHE-2.0.txt](palette-licenses/APACHE-2.0.txt) | 11,358 | `cfc7749b96f63bd31c3c42b5c471bf756814053e847c10f3eb003417bc523d30` |
| [COLORBREWER-LICENSE.txt](palette-licenses/COLORBREWER-LICENSE.txt) | 1,710 | `aba881933999be3549b2171832a11a9dfad574243019df95c067ccf3d47b9649` |
| [MATPLOTLIB-LICENSE-1.3PLUS.txt](palette-licenses/MATPLOTLIB-LICENSE-1.3PLUS.txt) | 2,429 | `76a52917ca11202ad6f26d68f40b11134aead8884865092ac0164a38fd6e2d36` |

These documents supplement the preserved notices at `docs/phases/p3/THIRD_PARTY_NOTICES.md` and the local Natural Earth notice. They do not replace Geoscience Australia attribution or alter the licenses of project data or the application.
