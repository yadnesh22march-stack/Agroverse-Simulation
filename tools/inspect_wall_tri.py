# pyrefly: ignore[missing-import]
import bpy

obj = bpy.data.objects.get('Car_Body_LOD0_Mat_Tractor_0')
mesh = obj.data

print("Inspecting polygons near Z=-93.7cm in pivot space:")
# In Blender space:
# In pivot space:
# z_pivot = -x_raw -> x_raw = 93.7 cm = 0.937
# y_pivot = 2.15 -> y_raw = 2.15 + rawMinY = 1.137m = 113.7 cm
# x_pivot = [-0.21, 0.44] -> z_raw = [-44, 21] cm
# In Blender coordinates:
# Let's search polygons with vertices near X ~ 93.7 cm (or -93.7)

for p in mesh.polygons:
    verts = [mesh.vertices[v].co for v in p.vertices]
    avg_x = sum(v.x for v in verts) / len(verts)
    avg_y = sum(v.y for v in verts) / len(verts)
    avg_z = sum(v.z for v in verts) / len(verts)
    if abs(abs(avg_x) - 93.7) < 5.0 and abs(avg_y - 0.0) < 50.0 and abs(avg_z - 113.7) < 30.0:
        print(f"Face {p.index}: center=({avg_x:.1f}, {avg_y:.1f}, {avg_z:.1f}), normal={p.normal}, area={p.area:.1f}")
        for v in verts:
            print(f"   vert: {v}")
