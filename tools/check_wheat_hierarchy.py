import json
import struct

with open('public/models/farm_environment.glb', 'rb') as f:
    f.read(12)
    chunk_len, _ = struct.unpack('<II', f.read(8))
    gltf = json.loads(f.read(chunk_len).decode('utf-8'))

nodes = gltf['nodes']
# Find parents
parent_map = {}
for idx, n in enumerate(nodes):
    for ch in n.get('children', []):
        parent_map[ch] = idx

for idx, n in enumerate(nodes):
    name = n.get('name', '')
    if 'Wheat_Plot' in name or 'Western' in name:
        chain = []
        curr = idx
        while curr is not None:
            chain.append(f"{nodes[curr].get('name')} (trans={nodes[curr].get('translation')}, rot={nodes[curr].get('rotation')})")
            curr = parent_map.get(curr)
        print(f"Node {idx} {name} hierarchy:")
        for step in reversed(chain):
            print(f"  -> {step}")
        break
