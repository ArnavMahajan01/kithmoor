FAMILIES = {
    "build_fences.py": ["fence-wood", "fence-picket", "wall-stone-low"],
    "build_containers.py": ["barrel", "barrel-open", "crate", "crate-stack", "sack", "sack-pile"],
    "build_vehicles.py": ["cart", "wheelbarrow"],
    "build_furniture.py": ["bench", "table", "stool"],
    "build_lights_signs.py": ["lamp-post", "lantern-hanging", "signpost", "notice-board"],
    "build_yard.py": ["woodpile", "hay-bale", "washing-line", "ladder", "flower-pots"],
    "build_wells.py": ["bucket-well", "trough"],
}
# STYLE.md: props 4,000 triangles. A set of pieces is held to 4,000 per piece where a piece is a prop of its own
# (wall-stone-low: two wall pieces).
BUDGET = {a: 4000 for v in FAMILIES.values() for a in v}
BUDGET["wall-stone-low"] = 8000
