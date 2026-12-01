import json
import struct

with open('public/models/farm_environment.glb', 'rb') as f:
    f.read(12)
    chunk_len, _ = struct.unpack('<II', f.read(8))
    gltf = json.loads(f.read(chunk_len).decode('utf-8'))

nodes = gltf['nodes']
for i, n in enumerate(nodes):
    name = n.get('name', '')
    if name.startswith('Wheat_Plot'):
        mesh_idx = n.get('mesh')
        mesh = gltf['meshes'][mesh_idx] if mesh_idx is not None else None
        print(f"Node {i}: {name} mesh={mesh.get('name') if mesh else None} trans={n.get('translation')} rot={n.get('rotation')}")
