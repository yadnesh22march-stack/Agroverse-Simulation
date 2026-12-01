# pyrefly: ignore[missing-import]
import bpy

obj = bpy.data.objects.get('Car_Body_LOD0_Mat_Tractor_0')
mesh = obj.data
for idx in [3090, 3091, 3092, 3145, 3162]:
    p = mesh.polygons[idx]
    verts = [mesh.vertices[v].co for v in p.vertices]
    print(f'Poly {idx}: center={p.center}, normal={p.normal}, num_verts={len(verts)}')
    for v in verts:
        print(f'   vert: {v}')
