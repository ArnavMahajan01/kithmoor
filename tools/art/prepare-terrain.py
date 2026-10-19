"""Build local mipmapped-runtime-ready WebP maps from the retained Poly Haven originals.
Run with Python + Pillow: python3 tools/art/prepare-terrain.py
Originals and published checksums: assets/third-party/polyhaven-terrain/downloads.json.
No network access; original downloads stay unchanged.
"""
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
SOURCE = ROOT / 'assets/third-party/polyhaven-terrain'
OUTPUT = ROOT / 'assets/art/terrain'
OUTPUT.mkdir(parents=True, exist_ok=True)
for asset in ['leafy_grass', 'grass_path_3', 'grassy_cobblestone']:
    for kind in ['diff', 'nor_gl']:
        with Image.open(SOURCE / f'{asset}_{kind}_4k.jpg') as original:
            for size in [2048, 4096]:
                image = original.convert('RGB').resize((size, size), Image.Resampling.LANCZOS)
                image.save(OUTPUT / f'{asset}_{kind}_{size}.webp', 'WEBP',
                           quality=90 if kind == 'diff' else 95, method=6)
