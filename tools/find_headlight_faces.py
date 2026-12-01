# pyrefly: ignore[missing-import]
import bpy

obj = bpy.data.objects.get('Car_Body_LOD0_Mat_Tractor_0')
mesh = obj.data

# Search for faces that map to the texture with the headlights and 8530 R:
# UV in [0.80, 0.95] x [0.70, 0.90]
found = []
for i, p in enumerate(mesh.polygons):
    for loop_idx in p.loop_indices:
        uv = mesh.uv_layers.active.data[loop_idx].uv
        if 0.80 <= uv.x <= 0.95 and 0.70 <= uv.y <= 0.90:
            found.append(i)
            break

print(f"Total faces with that UV: {len(found)}")
for idx in found[:20]:
    p = mesh.polygons[idx]
    c = p.center
    n = p.normal
    print(f"Face {idx}: center=({c.x:.2f}, {c.y:.2f}, {c.z:.2f}), normal=({n.x:.2f}, {n.y:.2f}, {n.z:.2f}), area={p.area:.2f}")
