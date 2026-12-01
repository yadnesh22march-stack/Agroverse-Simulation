# pyrefly: ignore[missing-import]
import bpy

obj = bpy.data.objects.get('Car_Body_LOD0_Mat_Emergency_Mask_0')
print('Object:', obj)
if obj and obj.type == 'MESH':
    mesh = obj.data
    print(f'Vertices: {len(mesh.vertices)}, Polygons: {len(mesh.polygons)}')
    for i, poly in enumerate(mesh.polygons):
        verts = [mesh.vertices[v_idx].co for v_idx in poly.vertices]
        center = poly.center
        normal = poly.normal
        print(f'Poly {i}: center=({center.x:.2f}, {center.y:.2f}, {center.z:.2f}), normal=({normal.x:.2f}, {normal.y:.2f}, {normal.z:.2f}), area={poly.area:.4f}')
