import json
import struct

with open('public/models/farm_environment.glb', 'rb') as f:
    f.read(12)
    chunk_len, _ = struct.unpack('<II', f.read(8))
    gltf = json.loads(f.read(chunk_len).decode('utf-8'))

nodes = gltf['nodes']
meshes = gltf['meshes']
accessors = gltf['accessors']

for i, n in enumerate(nodes):
    m_idx = n.get('mesh')
    if m_idx is not None:
        m = meshes[m_idx]
        name = m.get('name', n.get('name', ''))
        if any(k in name.lower() for k in ['crop', 'wheat', 'corn', 'plant', 'row']):
            # get pos accessor
            for p in m['primitives']:
                p_idx = p['attributes'].get('POSITION')
                if p_idx is not None:
                    acc = accessors[p_idx]
                    t = n.get('translation', [0, 0, 0])
                    min_v = [acc['min'][j] + t[j] for j in range(3)]
                    max_v = [acc['max'][j] + t[j] for j in range(3)]
                    print(f"Node {i} '{n.get('name')}': mesh '{name}'")
                    print(f"   X: [{min_v[0]:.2f}, {max_v[0]:.2f}]")
                    print(f"   Y: [{min_v[1]:.2f}, {max_v[1]:.2f}]")
                    print(f"   Z: [{min_v[2]:.2f}, {max_v[2]:.2f}]")
