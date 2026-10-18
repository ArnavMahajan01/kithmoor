# 220j — Import a Model

- **Spec:** [220j-import-model.md](../feature-specs/15b-map-editor/220j-import-model.md)
- **Status:** ✅ Done
- **Date:** 2026-10-18

## What was done

- **In the page (`ui/import.ts`):**
  - Drop files anywhere on the editor, or use **Import…**: `.glb`, `.gltf` with its `.bin` and textures, `.fbx`, `.obj` with its `.mtl`, or `.blend`.
  - The files go to `assets/third-party/.incoming/<id>/` (gitignored) through the file API, and a dialog opens.
  - **"1. Fix it":**
    - scale (× 1, 0.01 for centimetres, 0.1, 10, 100)
    - stand it up (for a model lying on its side)
    - turn 0 / 90 / 180 / 270° so its front faces south
    - origin at the middle of its base
    - each material kept or renamed to one of the art kit's shared names
  - **"Check":** shows a preview (drawn by the thumbnail renderer), its size, its triangles against the category's budget (red when over), and warnings for sizes that look like the wrong units (taller than 30 m, shorter than 5 cm).
  - **"2. Where it came from (required)":** key, name, category, author, source page, licence, licence text, pack folder, download date, walkable, notes.
  - **Import:** the model appears in the library with a thumbnail.
- **On the server**, `npm run import:model -- inspect|commit <id>` (`server/import-model.ts`). It runs as its own command through the file API's fixed list (`import:inspect`, `import:commit`), because it needs the project's path aliases and Babylon to measure, which the Vite config loader can't resolve.
  - **Converting:** headless Blender with `server/convert_model.py`: imports any of the formats, bakes the transforms, applies the fixes, renames materials, parents everything under an empty named after the key, exports a `.glb`, and prints a `KITHMOOR_INFO` line.
  - **Then** glTF Transform optimises it and `measureModel` measures it.
  - **`commit` first checks the form (Zod) and the licence** (`licenceProblem` in `server/import-rules.ts`):
    - the offered licences are CC0 1.0, CC BY 4.0, CC BY 3.0, our own work, and "the creator's own licence (allows a commercial game)", which needs its text pasted
    - any licence text saying non-commercial / personal use only, no derivatives (we convert every model), or editorial use is **refused**
    - a missing http(s) source page is refused (except our own work)
    - a key already in the catalog is refused
  - **Then, and only then, it writes**, following the `asset-licensing` skill:
    1. the original files unmodified in `assets/third-party/<pack>/`, with `SOURCE.md` (author, page, date, the licence as stated, the files kept, where it went) and `LICENSE.txt`
    2. the model in `assets/models/<category>/<key>.glb`
    3. a catalog entry: `source: import`, the licence, the credit name `<Name> (<Author>)`
    4. a row in a new "Imported models" table in `assets/CREDITS.md`

    The staging folder is removed afterwards.
- `ThumbnailRenderer.renderUrl`. The `asset-licensing` skill now points model imports here; `code-standards.md` lists `editor` and `import:model`.

## Verified

- `import-rules.test.ts`:
  - a CC0 form accepted
  - a bad key or an unoffered licence refused by the schema
  - non-commercial, no-derivatives and editorial texts refused
  - a too-short "own licence" text and a missing page refused; our own work needs no page
  - size warnings
  - `SOURCE.md` and the licence file
  - credits rows added in order under a table made when missing
- **From the terminal, with a test OBJ** made in Blender (a 2 × 1 × 0.5 m block saved in centimetres, off-centre, with a material "Crate_Wood_01"):
  - inspect reported 50 m tall with "probably centimetres (try scale 0.01)"
  - commit with a "personal use only, not for commercial projects" licence was **refused and wrote nothing**
  - as CC0 with scale 0.01 and the material renamed to `wood`, it wrote all four records: the model 2 × 1 m, 0.5 m tall, origin at its base; material `wood`; root node `test-block`
  - `art:check` passed with 65 models
- **The same through the page** in Chromium: choosing the OBJ and MTL opened the dialog and checked them (screenshot). Scale 0.01 → "2 × 1 m, 0.5 m tall, 12 triangles (prop budget 4,000)". Filling the author, page and key and pressing Import put "test block" in the library's Props with a thumbnail.
- **Both test imports were removed afterwards**: the catalog and credits restored, the files deleted; `art:check` is back to 64 models.
- Typecheck and lint clean.

## Notes

- Blender's own log prints lines starting "INFO ", so the conversion's report line uses a unique `KITHMOOR_INFO` marker; the first try parsed a Blender log line.
- No automatic recolouring to the Meadow palette (the spec's scope limit).
