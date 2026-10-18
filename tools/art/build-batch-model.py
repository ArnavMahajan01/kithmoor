"""Build one catalog model from its preserved batch source, optionally extracting one piece.

Called by category wrappers through the existing art:build pipeline. Source kits stay isolated per batch so
batch A's original kit is not overwritten. Time/space are those of the source model's geometry.
"""
import importlib
import json
import os
import runpy
import sys
from pathlib import Path


def build(key):
    root = Path(__file__).resolve().parent
    model = next(m for m in json.loads((root / "batch-models.json").read_text()) if m["key"] == key)
    args = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    output = str(Path(args[0]).resolve()) if args and not args[0].startswith("--") else str(root / "../../assets/models/.build" / key)
    batch = root / "batches" / model["batch"]
    sys.path.insert(0, str(batch))
    sys.modules.pop("kit", None)
    kit = importlib.import_module("kit")
    original = kit.Asset.finish

    def finish(asset, *a, **kw):
        if model["piece"]:
            selected = next(builders for name, _, builders in asset.pieces if name == model["piece"])
            asset.B = selected
            asset.pieces = []
            asset.empties = []
        if model["category"] not in ("plant", "land"):
            asset.B.pop("grass", None)
        asset.name = key
        asset.out_dir = output
        return original(asset, *a, **kw)

    kit.Asset.finish = finish
    sys.argv = [sys.argv[0], "--", output, "--no-render", "--only", model["parent"]]
    runpy.run_path(os.path.join(batch, model["source"]), run_name="__main__")
