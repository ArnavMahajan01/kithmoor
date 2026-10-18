FAMILIES = {
    "build_tavern.py": ["tavern"],
    "build_chapel.py": ["chapel"],
    "build_well.py": ["well"],
    "build_square.py": ["square-pieces"],
    "build_farm.py": ["farm-pieces"],
    "build_river.py": ["river-pieces"],
}
# STYLE.md budgets: hero buildings 120k; small structures 20k. A piece set is held to the sum of its pieces'
# budgets: farm-pieces = barn (house, 70k) + hay stack, fields, scarecrow, coop (20k).
BUDGET = {"tavern": 120000, "chapel": 120000, "well": 20000, "square-pieces": 20000, "farm-pieces": 90000,
          "river-pieces": 20000}
# Lowest point allowed below the ground (STYLE.md: a stone base may go to -0.3). The river pieces stand in a river:
# abutments, jetty posts and stepping stones reach down to the river bed.
ZMIN = {"river-pieces": -1.7}
