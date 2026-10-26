"""Scale the existing Kenney-derived Elda model under a parent, retaining geometry, skins and clips.
The source derivative and original licensed pack remain unchanged. No outside inputs.
"""
import json
import struct
from pathlib import Path
source = Path('assets/art/characters/villager-elda.glb').read_bytes()
length = struct.unpack_from('<I', source, 12)[0]
doc = json.loads(source[20:20+length])
for scene in doc['scenes']:
    wrapper = len(doc['nodes'])
    doc['nodes'].append({'name': 'child-stature', 'scale': [.78, .78, .78], 'children': scene['nodes']})
    scene['nodes'] = [wrapper]
encoded = json.dumps(doc, separators=(',', ':')).encode()
encoded += b' ' * (-len(encoded) % 4)
rest = source[20+length:]
out = struct.pack('<III', 0x46546c67, 2, 20+len(encoded)+len(rest)) + struct.pack('<II', len(encoded), 0x4e4f534a) + encoded + rest
Path('assets/art/characters/villager-pip.glb').write_bytes(out)
