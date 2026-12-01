# pyrefly: ignore[missing-import]
import bpy
# pyrefly: ignore[missing-import]
import mathutils

bpy.ops.wm.open_mainfile(filepath="3D Models/farmverse scene.blend")
obj = bpy.data.objects['Field_Cultivator']

print("Field_Cultivator hierarchy:")
for c in [obj] + list(obj.children_recursive):
    bb = [c.matrix_world @ mathutils.Vector(corner) for corner in c.bound_box] if c.type == 'MESH' and c.data else []
    if bb:
        min_y = min(p.y for p in bb)
        max_y = max(p.y for p in bb)
        print(f"  {c.name}: Y range [{min_y:.2f}, {max_y:.2f}] (diff={max_y - min_y:.2f})")
