# Credits: batch A, 2026-10-18

## Summary

| Asset           | References used    | Included outside files |
| --------------- | ------------------ | ---------------------- |
| cottage-mara    | R5, R6             | none                   |
| cottage-tom     | R7, R16, R17, R18  | none                   |
| cottage-elda    | R8, R9, R10        | none                   |
| house-farmhouse | R1, R2, R3, R4, R7 | none                   |
| house-smithy    | R5, R13, R14, R15  | none                   |
| hut-herbalist   | R11, R12           | none                   |
| cottage-pip     | R19                | none                   |
| cottage-cass    | R7, R8, R9         | none                   |
| market-stall    | R20                | none                   |

Every mesh and every texture in this batch is made by our own scripts (`kit.py` and the `build_*.py` files). No
model, texture, HDRI or other file from outside is inside any shipped file.

## A note on how the research was done

The sandbox this batch was made in could resolve only the web-search service. Every direct page fetch (YouTube,
Wikipedia, BlenderNation and all others) failed with a DNS error, so **no page below was opened directly**. What we
read for each source is the excerpt and summary of that page returned by the search engine. Where a search summary
drew on several pages at once, the split of facts between those pages below is our best reading of the summary. The
author may want to open these pages and check the facts before relying on them.

Only real-world construction facts (sizes, proportions, how things are put together) were taken. They were then
re-built in our own code, exaggerated for the stylised look.

## Named in the brief, but not opened

The three target tutorials named in README.md are YouTube videos. YouTube could not be reached from the sandbox,
and web searches did not return their descriptions or chapter lists, so **nothing was taken from them**. The look
was matched to the brief's description of them (chunky tiles, plank wood, plaster, stone, warm light,
half-timbering on a stone base, mossy tiles) and to the reference screenshots.

- Polygon Runway, "Full Blender Tutorial – Textured Medieval House": https://www.youtube.com/watch?v=r99qAsXs4nI
- CG Geek, "New to Blender? Start by Building a House!": https://www.youtube.com/watch?v=Bik3Xz88yW4
- Deadman's Games, "Blender Modeling Medieval House" series: https://www.youtube.com/watch?v=3QLGQV88i5w&list=PLewapQRzI9tPTvheSdysPg0oH0kXFTdBC

## References (techniques and ideas only; nothing copied)

### R1: Types of thatching

- Author / site: Looking at Buildings (Pevsner Architectural Guides)
- Link: https://www.lookingatbuildings.org.uk/construction/materials/thatch/types-of-thatching.html
- Kind: article (read through a search summary only)
- Used for: house-farmhouse
- What we took: combed wheat reed and long straw give a softer, rounded finish with the butt ends showing (water
  reed is more angular); that is why our thatch is built from rounded swept "rolls" with straw streaks running down
  the slope rather than a flat, crisp surface.
- How: re-built in our own code (`kit.thatch_roof()`, the `thatch` texture in `kit.texture_data()`).

### R2: Thatched Roofs – An Introduction

- Author / site: Building Conservation (buildingconservation.com)
- Link: https://buildingconservation.com/articles/thatchrf/thatchrf.htm
- Kind: article (read through a search summary only)
- Used for: house-farmhouse
- What we took: the two ridge types (a flush ridge, and a raised "block" ridge whose lower edge is cut in an
  ornamental pattern), and that long straw is held with hazel spars and liggers. Our ridge is a raised block ridge
  with a pointed cut edge, with liggers running along it and crossed spars between them.
- How: `kit.thatch_roof()`; no files used.

### R3: 7 Thatch Design Points for Architects to Consider

- Author / site: Thatch Advice Centre
- Link: https://www.thatchadvicecentre.co.uk/articles/7-thatch-design-points-for-architects-to-consider
- Kind: article (read through a search summary only)
- Used for: house-farmhouse
- What we took: a thatch pitch of about 50° (45° minimum). The farmhouse roof is pitched at 50°.
- How: a number in `build_house-farmhouse.py`.

### R4: A Beginner's Guide (to thatching)

- Author / site: thatchinginfo.com
- Link: https://thatchinginfo.com/?p=154
- Kind: article (read through a search summary only)
- Used for: house-farmhouse
- What we took: overall coat thickness of roughly 225–375 mm. Ours is 0.45 m, exaggerated a little for the stylised,
  read-from-above look.
- How: `thick=0.45` in `build_house-farmhouse.py`.

### R5: Stone slate roofs – technical advice

- Author / site: Derbyshire County Council, conservation building-materials advice
- Link: https://www.derbyshire.gov.uk/site-elements/documents/pdf/environment/conservation/buildingmaterialsadvice/stone-slate-roofs-technical-advice.pdf
- Kind: technical advice note, PDF (read through a search summary only)
- Used for: cottage-mara (slate), house-smithy (stone slates)
- What we took: slates laid in diminishing courses, largest at the eaves and getting smaller towards the ridge, each
  course lapping the one two below; random widths in a course.
- How: the "slate" kind in `kit.roof_cover()` shrinks pieces towards the ridge and picks random widths.

### R6: Roof slates

- Author / site: Designing Buildings Wiki
- Link: https://www.designingbuildings.co.uk/wiki/Roof_slates
- Kind: wiki article (read through a search summary only)
- Used for: cottage-mara
- What we took: steeper roofs need less head lap (about 65 mm at 45° against 115 mm at 20°), so we used a steep
  47° slate roof with a short exposure per course.
- How: numbers in `kit.ROOF_KINDS["slate"]` and `build_cottage-mara.py`.

### R7: Shingle coverage and exposure tables

- Author / site: Cedar Shake & Shingle Bureau
- Link: https://www.cedarbureau.org/wp-content/uploads/2020/05/Page-024-Coverage-and-Exposure-Tables.pdf
- Kind: technical table, PDF (read through a search summary only)
- Used for: cottage-tom, house-farmhouse (lean-to), cottage-cass
- What we took: an 18-inch (about 0.46 m) shingle shows only a fraction of its length per course (single coursing
  up to about 8 in / 0.2 m). Our shingles are 0.48 m long with 0.19 m showing, in random widths.
- How: the "shingle" kind in `kit.ROOF_KINDS`.

### R8: Jettying

- Author / site: Wikipedia
- Link: https://en.wikipedia.org/wiki/Jettying
- Kind: encyclopedia article (read through a search summary only)
- Used for: cottage-elda, cottage-cass
- What we took: a jetty is an upper floor overhanging the one below, built by cantilevering the floor joists out
  past the wall below; the overhang is usually about 400 mm (up to about 1.2 m). Elda's jetty is 0.48 m on two
  sides with the joist ends showing; Cass's is 0.3 m on the front.
- How: joist ends, bressummers and a corner dragon beam in the build scripts.

### R9: Timber framing

- Author / site: Wikipedia
- Link: https://en.wikipedia.org/wiki/Timber_framing
- Kind: encyclopedia article (read through a search summary only)
- Used for: cottage-elda, cottage-cass
- What we took: a load-bearing timber frame whose panels between the timbers are filled with a non-structural infill
  (wattle and daub, plaster, brick), with diagonal braces against racking. Our walls are plaster panels behind
  framing with braces, "man" figures and crosses.
- How: `kit.frame_wall()` (extended from the reference script); no files used.

### R10: Jetty

- Author / site: Designing Buildings Wiki
- Link: https://designingbuildings.co.uk/wiki/Jetty
- Kind: wiki article (read through a search summary only)
- Used for: cottage-elda
- What we took: the jetty is formed by projecting the timber floor beams at first-floor level (confirms R8).
- How: as R8.

### R11: Sod roof

- Author / site: Wikipedia
- Link: https://www.wikipedia.org/wiki/Sod_roof
- Kind: encyclopedia article (read through a search summary only)
- Used for: hut-herbalist
- What we took: a turf roof is sod laid over several layers of birch bark on gently sloping roof boards; the bark is
  the waterproof layer and the sod holds it down. Our turf roof has a gentle 30° pitch, boards, a pale birch-bark lip
  at the eaves and a lumpy turf mat with grass and flowers.
- How: `kit.turf_roof()`.

### R12: Guidelines for turf roofs (Flagtekjur)

- Author / site: Faroese heritage guidance, ngs.fo
- Link: https://ngs.fo/s/Flagtekjur_en.pdf
- Kind: guidance, PDF (read through a search summary only)
- Used for: hut-herbalist
- What we took: the bark layers project about 8 cm past the eaves and curve down over the edge board. Our bark lip is
  a pale strip tilted down at the eave.
- How: `kit.turf_roof()`.

### R13: Historical Metallurgy Society datasheet 303 (the smithy hearth)

- Author / site: Historical Metallurgy Society
- Link: https://historicalmetallurgy.org/media/mxiorxzr/hmsdatasheet303.pdf
- Kind: datasheet, PDF (read through a search summary only)
- Used for: house-smithy
- What we took: the hearth is a block of brick or stone built at a convenient working height, holding a deep fuel
  bed with the air blast fed low; early medieval smiths used paired bellows. Ours: a coursed stone hearth 0.8 m
  high with a coal bed, and a pair of leather bellows on a lever.
- How: built in `build_house-smithy.py`.

### R14: Forge styles

- Author / site: beautifuliron.com
- Link: https://www.beautifuliron.com/forge_stylesof.htm
- Kind: article (read through a search summary only)
- Used for: house-smithy
- What we took: medieval forges are often shown enclosed by walls on three sides with a hood to keep smoke out of the
  shop; a hearth about 0.9 m square with the chimney rising from it. Our hearth stands against the workshop wall
  under a tapering hood and chimney.
- How: built in `build_house-smithy.py`.

### R15: Blacksmith's forge bellows

- Author / site: beautifuliron.com
- Link: https://beautifuliron.com/forge_bellows.htm
- Kind: article (read through a search summary only)
- Used for: house-smithy
- What we took: two single bellows side by side worked by one lever (we show one stylised pair: two teardrop boards,
  leather between, a rocking lever and a pull).
- How: built in `build_house-smithy.py`.

### R16: Small craft (12 ft clinker rowing boat and similar listings)

- Author / site: Wooden Ships (woodenships.co.uk)
- Link: https://woodenships.co.uk/small-craft/12-clinker-rowing-boat/
- Kind: boat-broker listings (read through a search summary only)
- Used for: cottage-tom
- What we took: small clinker rowing boats are about 8–13 ft long and 4–5.5 ft in beam (length about 2.2–2.5 times
  the beam), with overlapping planks (strakes), a keel and a transom. Our boat is 3.2 m by 1.3 m, clinker-built with
  a transom, keel and thwarts.
- How: `kit.rowing_boat()`.

### R17: Stockfish

- Author / site: Wikipedia
- Link: https://www.wikipedia.org/wiki/Stockfish
- Kind: encyclopedia article (read through a search summary only)
- Used for: cottage-tom
- What we took: fish dried on tall wooden racks ("hjell") in the open wind. Tom's rack is a pair of A-frames with a
  ridge pole and two rails, with fish hung in tied pairs.
- How: built in `build_cottage-tom.py`.

### R18: Traditional stockfish production in Arctic Norway

- Author / site: stockfish-norway.com
- Link: https://www.stockfish-norway.com/post/traditional-stockfish-production-in-arctic-norway-the-craft-of-drying-cod-at-havnnes
- Kind: blog post (read through a search summary only)
- Used for: cottage-tom
- What we took: fish hang in pairs over the rails for weeks in the open air (confirms R17).
- How: as R17.

### R19: Blender tutorial builds a Ghibli-style camphor tree

- Author / site: Digital Production (about a Lightning Boy Studio tutorial)
- Link: https://www.digitalproduction.com/2020/09/04/ghibli-style-in-3d-blender/
- Kind: article about a video tutorial (read through a search summary only; the video itself was not watched)
- Used for: cottage-pip (the swing tree)
- What we took: build a stylised crown from rounded leaf clusters and control the cluster size. Our tree puts
  rounded leaf clumps on the ends of real branches, lit darker underneath.
- How: `kit.tree()`.

### R20: Medieval market stall shop set with striped cloth (art concept)

- Author / site: BlenderNation
- Link: https://www.blendernation.com/2021/03/07/medieval-market-stall-shop-set-with-blue-green-red-stripped-cloth-art-concept/
- Kind: artwork post (read through a search summary only)
- Used for: market-stall
- What we took: only the general idea of a wooden stall with a striped cloth awning, which the brief already asks
  for. No shapes, colours or files.
- How: built in `build_market-stall.py`.

## Included files

None. All textures in `textures/` are generated by `kit.texture_data()` from numpy noise each time a build script
runs.

## Tools

- Blender 5.2.2 LTS, used as the `bpy` Python module from PyPI (GPL; the files we make with it are ours)
- numpy (BSD)
- Python 3.13
