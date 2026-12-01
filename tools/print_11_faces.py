# pyrefly: ignore[missing-import]
import bpy

obj = bpy.data.objects.get('Car_Body_LOD0_Mat_Tractor_0')
mesh = obj.data
uv_layer = mesh.uv_layers.active
for i, poly in enumerate(mesh.polygons):
    for loop_idx in poly.loop_indices:
        uv = uv_layer.data[loop_idx].uv
        if 0.85 <= uv.x <= 0.95 and 0.75 <= uv.y <= 0.85:
            c = poly.center
            print(f"Face {i}: center=({c.x:.2f}, {c.y:.2f}, {c.z:.2f}), normal=({poly.normal.x:.2f}, {poly.normal.y:.2f}, {poly.normal.z:.2f}), area={poly.area:.2f}")
            break
