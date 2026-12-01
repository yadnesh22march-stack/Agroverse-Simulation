import json
import struct

with open('public/models/farm_environment.glb', 'rb') as f:
    f.read(12)
    chunk_len, _ = struct.unpack('<II', f.read(8))
    gltf = json.loads(f.read(chunk_len).decode('utf-8'))

# Find accessors min and max for Wheat_Plot_00 mesh
for m in gltf['meshes']:
    if 'Wheat_Plot_00' in m.get('name', ''):
        for p in m['primitives']:
            pos_acc_idx = p['attributes']['POSITION']
            acc = gltf['accessors'][pos_acc_idx]
            print(f"Mesh {m['name']} POSITION accessor min={acc.get('min')} max={acc.get('max')}")
