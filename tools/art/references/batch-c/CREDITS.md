# Credits: batch C, 2026-10-18

## Summary

| Asset | References used | Included outside files |
|---|---|---|
| tree-oak-1, tree-oak-2 | R1, R2, R7, R11 | none |
| tree-birch | R1, R6, R11 | none |
| tree-pine-1, tree-pine-2 | R1 | none |
| tree-fruit | R11 | none |
| tree-stump, log-fallen | R1 | none |
| bush-1, bush-2, bush-3 | R1, R2 | none |
| rock-1 … rock-5 | R4, R5 | none |
| grass-clump-1 … grass-clump-4 | R3 | none |
| flowers-1 … flowers-5 | none (STYLE.md palette only) | none |
| reeds | none (general knowledge) | none |
| cattails | R9 | none |
| lily-pads | R10 | none |
| ferns | R8 | none |
| mushrooms | none (general knowledge) | none |

Every mesh and texture is made by our scripts (`kit.py`, the `build_*.py` files). Nothing from outside is inside
any shipped file.

## How the research was done

As in batch A, the sandbox could reach only the web-search service: every direct page fetch failed with a DNS error.
**No page below was opened directly**; what we read is the search engine's excerpt and summary of each page. Some
results were paid asset listings (marketplaces): nothing was bought or downloaded, and from those only a stated
technique was noted where it is listed below. The author may want to open the pages and check.

## References (techniques and ideas only; nothing copied)

### R1: Polycount forum threads on stylised tree and foliage modelling
- Author / site: polycount.com (forum posts by several artists)
- Link: https://polycount.com/discussion/comment/1327756 (and neighbouring posts in the same threads)
- Kind: forum discussion (read through a search summary only)
- Used for: all trees, the stump and log, the bushes
- What we took: bend the vertex normals of foliage for soft shading; flare the trunk base and hint at roots;
  never make trees perfectly straight; dead branches make trees look more natural. Our trunks twist and lean, have
  root flares, and leaf clumps get normals pointing away from the crown's centre.
- How: `kit.broadleaf_tree()`, `kit.leaf_clump()`, `kit.conifer_tier()`.

### R2: Stylised foliage breakdown
- Author / site: cremuss (ArtStation)
- Link: https://cremuss.artstation.com/projects/Vyz12R
- Kind: artist breakdown (read through a search summary only)
- Used for: oaks, birch, bushes
- What we took: project foliage normals from a simple sphere for a smoother, rounder shading shape.
- How: the `centre` / `normal_soft` normals in `kit.blob()` as used by `kit.leaf_clump()`.

### R3: Godot Stylized Vegetation Wind Shader (store listing)
- Author / site: emace-art, Godot Asset Store
- Link: https://store.godotengine.org/asset/emace-art/godot-stylized-vegetation-wind-shader/
- Kind: asset listing (read through a search summary only; nothing downloaded)
- Used for: grass clumps
- What we took: a grass clump with colour layers in green, dry and dead variants, the blade anchored at the root
  and bending towards the tip. Our clumps come in green, tall, dry and seed-head variants, root dark to tip light.
- How: `kit.curved_blade()`, `build_grass.py`.

### R4: Rock Forge documentation
- Author / site: Superhive (Blender Market) product docs
- Link: https://superhivemarket.com/products/rock-forge---procedural-rock-generator-for-blender/docs
- Kind: tool documentation (read through a search summary only; the tool was not bought or used)
- Used for: rocks
- What we took: stylised rocks read as large flat plates meeting at creases ("flat faces" merging near-coplanar
  faces). Our rocks are spheres sliced by random planes, with normals auto-smoothed within each facet.
- How: `kit.rock_shape()`, `kit.autosmooth()`.

### R5: How I make stylized assets (devlog)
- Author / site: crcherry, itch.io devlog for Searchlight Hotel
- Link: https://crcherry.itch.io/searchlight-hotel/devlog/548271/how-i-make-stylized-assets
- Kind: devlog (read through a search summary only)
- Used for: rocks
- What we took: work along the edges to create hard, flattened planes, with some rougher worn edges.
- How: as R4.

### R6: Silver birch
- Author / site: SAPS (Science and Plants for Schools); Fingal County Council tree sheet
- Links: https://saps.org.uk/trees/birchs.htm ; https://www.fingal.ie/sites/default/files/2023-05/Tree%20Silver%20Birch.pdf
- Kind: tree identification pages (read through search summaries only)
- Used for: tree-birch
- What we took: white papery bark with dark horizontal lenticel marks, black rough patches near the base, a light
  open canopy with drooping branches.
- How: `birch_bark()` in `build_trees.py`, the birch's gravity and sparse crown.

### R7: A winter woodland challenge: how to identify trees
- Author / site: Forestry Commission blog (GOV.UK)
- Link: https://forestrycommission.blog.gov.uk/2026/01/13/a-winter-woodland-challenge-how-to-identify-trees-on-your-next-winter-woodland-walk/
- Kind: blog post (read through a search summary only)
- Used for: tree-oak-1, tree-oak-2
- What we took: a mature oak has a broad, spreading crown. Our oaks split low into wide limbs.
- How: oak parameters in `build_trees.py`.

### R8: Fern frond structure
- Author / site: University of Auckland, NZ Plants
- Link: https://www.nzplants.auckland.ac.nz/en/about/ferns/structure/frond.html
- Kind: botany page (read through a search summary only)
- Used for: ferns
- What we took: a frond is a central rachis with leaflets (pinnae) on each side.
- How: `frond()` in `build_plants.py`.

### R9: Typha latifolia (broadleaf cattail)
- Author / site: University of Arizona Extension, Yavapai plants
- Link: https://yavapaiplants.extension.arizona.edu/typha-latifolia
- Kind: plant page (read through a search summary only)
- Used for: cattails
- What we took: about 5–9 ft tall with long, flat, narrow leaves. Ours are 1.5–1.9 m (slightly smaller, so the
  clump stays small).
- How: `build_cattails()`.

### R10: Water lily
- Author / site: Maine Department of Agriculture, Conservation and Forestry (parks nature exploration sheet)
- Link: https://www.maine.gov/DACF/parks/discover_history_explore_nature/nature_exploration/docs/water-lily.pdf
- Kind: nature sheet (read through a search summary only)
- Used for: lily-pads
- What we took: the pad has a narrow V-shaped notch from the edge to the centre, like a pie with a slice removed,
  and floats on the surface.
- How: `pad()` in `build_plants.py`.

### R11: Blender tutorial builds a Ghibli-style camphor tree
- Author / site: Digital Production (about a Lightning Boy Studio tutorial)
- Link: https://www.digitalproduction.com/2020/09/04/ghibli-style-in-3d-blender/
- Kind: article about a video tutorial (read through a search summary only)
- Used for: oaks, birch, apple tree
- What we took: a stylised crown built from rounded leaf clusters of controlled size.
- How: `kit.broadleaf_tree()` clump sizes.

## Included files

None. All textures in `textures/` are generated by `kit.texture_data()` from numpy noise.

## Tools

- Blender 5.2.2 LTS as the `bpy` Python module from PyPI (GPL; the files we make with it are ours)
- numpy (BSD)
- Python 3.13
