import struct
import json

def inspect_glb(path):
    with open(path, 'rb') as f:
        magic, version, length = struct.unpack('<4sII', f.read(12))
        chunk_len, chunk_type = struct.unpack('<II', f.read(8))
        json_data = json.loads(f.read(chunk_len).decode('utf-8'))
        
        nodes = json_data.get('nodes', [])
        print(f"{path}: {len(nodes)} nodes")
        for i, node in enumerate(nodes):
            name = node.get('name', f'node_{i}')
            if any(k in name.lower() for k in ['pavilion', 'shed', 'sketchfab', 'tractor', 'harvester', 'house', 'wheat', 'plot', 'market']):
                print(f"  Node {i}: {name} (trans={node.get('translation')}, rot={node.get('rotation')}, scale={node.get('scale')})")

inspect_glb('public/models/farm_environment.glb')
