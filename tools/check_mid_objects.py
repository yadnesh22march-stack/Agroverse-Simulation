# pyrefly: ignore[missing-import]
import bpy
# pyrefly: ignore[missing-import]
import mathutils

bpy.ops.wm.open_mainfile(filepath="3D Models/farmverse scene.blend")

print("--- OBJECTS WITH Z (in Three.js) between -15 and +25 ---")
for obj in bpy.data.objects:
    if obj.type == 'MESH':
        points = [obj.matrix_world @ mathutils.Vector(c) for c in obj.bound_box]
        min_x = min(p.x for p in points)
        max_x = max(p.x for p in points)
        # Three.js Z = -Y_blender
        min_z = -max(p.y for p in points)
        max_z = -min(p.y for p in points)
        
        # Check if in range
        if max_z >= -15 and min_z <= 25 and min_x <= 10 and max_x >= -45:
            print(f"Mesh: {obj.name} (parent={obj.parent.name if obj.parent else None})")
            print(f"  Three.js X: [{min_x:.1f}, {max_x:.1f}], Z: [{min_z:.1f}, {max_z:.1f}]")
