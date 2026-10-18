# 220j — Import a Model

Drop a model from anywhere into the editor, and its source and licence are recorded on the way in.

## Implementation

1. Drop a file on the editor (or use Import): `.glb`, `.gltf` with its files, `.fbx`, `.obj` or `.blend`. Anything that isn't glTF is converted by Blender headless through the file API. Then glTF Transform optimises it.

2. Fixes offered before saving:
   - **scale:** warns if taller than 30 m or shorter than 5 cm, with one-click metre / centimetre fixes
   - **orientation:** up axis and front facing south
   - **origin:** moved to the centre of the base
   - **materials:** matched to the shared material names, or kept
   - **budgets:** triangle and texture sizes checked against the category budget

3. A required form: key, category, author, source URL, licence, date downloaded, notes. The licence is one the `asset-licensing` skill allows. Non-commercial, editorial-only or unknown licences are refused, and the file is not saved.

4. On save, following the `asset-licensing` skill:
   - the original goes unmodified to `assets/third-party/<pack>/`, with `SOURCE.md` and the licence text
   - the optimised copy goes to `assets/models/`
   - a line goes into `assets/CREDITS.md`
   - an entry goes into the catalog, with a thumbnail

   Our own Blender files can be imported the same way, as "own work".

## Scope Limits

- no automatic recolouring to the Meadow palette (a later idea)

## Check When Done

- importing a CC0 test model creates all four records and it appears in the asset browser
- importing without a licence, or with a non-commercial one, is refused (tests)
- `npm run typecheck`, `npm run lint`, and `npm test` pass.
