"""Spec383 original Meadow porch bed. Preserves all existing object exports."""
import importlib.util
from pathlib import Path
spec=importlib.util.spec_from_file_location('props',Path(__file__).with_name('build-objects.py'))
p=importlib.util.module_from_spec(spec);spec.loader.exec_module(p)
def bed():
    p.box((0,0,.28),(.78,1.5,.12),'wood')
    for x in [-.32,.32]:
        for y in [-.65,.65]:
            p.box((x,y,.16),(.1,.1,.32),'wood_dark')
    p.box((0,.72,.5),(.8,.07,.55),'wood_light')
    p.box((0,0,.4),(.7,1.38,.18),'cream')
    p.box((0,.47,.52),(.56,.35,.14),'paper',bevel=.045)
    p.box((0,-.22,.51),(.72,.9,.05),'blue',bevel=.015)
p.MODELS['inn-bed']=bed;p.DISPLAY_SCALE['inn-bed']=1;p.build('inn-bed')
