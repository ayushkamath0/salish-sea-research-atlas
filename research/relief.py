"""Render CC0 ETOPO elevation samples into offline shaded relief in the map projection."""
from pathlib import Path
import hashlib
import numpy as np
from PIL import Image

a = Path(__file__).resolve().parents[1]
tile = a.parent / "atlas-private/relief.tif"
if (
    hashlib.sha256(tile.read_bytes()).hexdigest()
    != "e0eec4056fac1c612cd35fb729f91f535b6e8f50f017d7b9337b976086a8ccb9"
):
    raise ValueError("Expected NOAA ETOPO v1 N60 W135 surface tile")
# Cell-centered, 240 samples per degree. Longitude -129 to -120, latitude 51 to 45.
h = np.asarray(Image.open(tile))[2160:3600, 1440:3600]
water = h < 0
dy, dx = np.gradient(h, 463, 308)
light = (dx + dy) / np.sqrt(1 + 3 * (dy * dy + dx * dx))
coast = np.hypot(*np.gradient(water.astype(float))) > 0
for dark in (False, True):
    colors = (
        [
            [124, 181, 194],
            [149, 199, 210],
            [190, 224, 222],
            [211, 233, 225],
            [222, 230, 210],
            [233, 237, 219],
            [217, 227, 210],
            [206, 221, 205],
            [244, 244, 229],
        ]
        if not dark
        else [
            [10, 39, 63],
            [10, 51, 77],
            [24, 72, 91],
            [42, 91, 102],
            [52, 85, 83],
            [44, 73, 76],
            [47, 70, 72],
            [51, 75, 76],
            [79, 100, 105],
        ]
    )
    breaks = [-800, -240, -60, -1, 0, 60, 400, 1000, 2500]
    rgb = np.stack([np.interp(h, breaks, c) for c in zip(*colors)], axis=-1)
    rgb += ((light * np.where(water, 17, 48)) - coast * (9 if dark else 18))[:, :, None]
    img = Image.fromarray(np.uint8(np.clip(rgb, 0, 255)))
    img.save(a / "public" / ("dusk.webp" if dark else "relief.webp"), quality=85)
