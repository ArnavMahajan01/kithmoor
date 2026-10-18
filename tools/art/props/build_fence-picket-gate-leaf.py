# Rebuild this catalog asset from the preserved batch source. See tools/art/build-batch-model.py.
import os
import runpy
helpers = runpy.run_path(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "build-batch-model.py"))
helpers["build"]('fence-picket-gate-leaf')
