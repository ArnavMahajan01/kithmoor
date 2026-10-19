# Terrain material maps

Source: `assets/third-party/polyhaven-terrain/` (Poly Haven, CC0). Authors and original file hashes are recorded there and in `assets/CREDITS.md`.

`python3 tools/art/prepare-terrain.py` with Pillow creates 2048 and 4096 square WebP copies of the original 4K JPG maps. Diffuse quality 90, OpenGL normal quality 95, Lanczos resizing, RGB, no palette baked into the source. Normal maps are linear data; diffuse maps are decoded from sRGB by the terrain shader. No AI-generated images or texture painting were used.

Babylon generates mipmaps at runtime and uses 8× anisotropic filtering. Medium loads only the six 2K maps, High only the six 4K maps, Low neither. All twelve variants are bundled into a production build, but only the chosen tier is fetched. The shader projects in world metres, blends actual paint weights, preserves the Meadow grass hue and applies subtle broad-scale variation. Authored heightfield files and navigation blockers stay unchanged. Runtime river carving adds slight inward shoreline variation.

4K six-map RGBA textures with mipmaps require approximately 512 MiB on the GPU, 2K approximately 128 MiB, before other game assets. WebP reduces transfer/storage, not GPU allocation. High is an explicit desktop-quality option; Medium remains the default.
