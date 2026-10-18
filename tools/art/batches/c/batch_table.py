FAMILIES = {
    "build_trees.py": ["tree-oak-1", "tree-oak-2", "tree-birch", "tree-pine-1", "tree-pine-2", "tree-fruit"],
    "build_wood.py": ["tree-stump", "log-fallen"],
    "build_bushes.py": ["bush-1", "bush-2", "bush-3"],
    "build_rocks.py": ["rock-1", "rock-2", "rock-3", "rock-4", "rock-5"],
    "build_grass.py": ["grass-clump-1", "grass-clump-2", "grass-clump-3", "grass-clump-4"],
    "build_flowers.py": ["flowers-1", "flowers-2", "flowers-3", "flowers-4", "flowers-5"],
    "build_plants.py": ["reeds", "cattails", "lily-pads", "ferns", "mushrooms"],
}
B = {}
for a in FAMILIES["build_trees.py"]:
    B[a] = 15000
for a in ["tree-stump", "log-fallen", "reeds", "cattails", "lily-pads", "ferns", "mushrooms"]:
    B[a] = 4000  # not listed in STYLE.md: held to the prop budget
for a in FAMILIES["build_bushes.py"] + FAMILIES["build_rocks.py"]:
    B[a] = 3000
for a in FAMILIES["build_grass.py"]:
    B[a] = 250
for a in FAMILIES["build_flowers.py"]:
    B[a] = 600
BUDGET = B
