# pyrefly: ignore[missing-import]
import bpy
# pyrefly: ignore[missing-import]
import mathutils

bpy.ops.wm.open_mainfile(filepath="3D Models/farmverse scene.blend")

def get_full_bounds(obj):
    points = []
    for c in [obj] + list(obj.children_recursive):
        if c.type == 'MESH' and c.data:
            for corner in c.bound_box:
                points.append(c.matrix_world @ mathutils.Vector(corner))
    if not points:
        return None
    return (
        min(p.x for p in points), max(p.x for p in points),
        min(p.y for p in points), max(p.y for p in points),
        min(p.z for p in points), max(p.z for p in points)
    )

for name in ['Sketchfab_model.002', 'Combine_Harvester', 'Field_Cultivator', 'Green_Tractor_Trolley', 'pavilion [08-24-19].3ds', 'pavilion [08-24-19].3ds.001']:
    if name in bpy.data.objects:
        obj = bpy.data.objects[name]
        b = get_full_bounds(obj)
        print(f"FULL BOUNDS {name}:")
        if b:
            print(f"  X: [{b[0]:.2f}, {b[1]:.2f}] center={(b[0]+b[1])/2:.2f}")
            print(f"  Y: [{b[2]:.2f}, {b[3]:.2f}] center={(b[2]+b[3])/2:.2f}")
            print(f"  Z: [{b[4]:.2f}, {b[5]:.2f}] center={(b[4]+b[5])/2:.2f}")
            # In Three.js coords (glTF export with export_yup=True):
            # X_three = X_blender
            # Y_three = Z_blender
            # Z_three = -Y_blender
            cx, cy, cz = (b[0]+b[1])/2, (b[4]+b[5])/2, -(b[2]+b[3])/2
            print(f"  Three.js Center: X={cx:.2f}, Y={cy:.2f}, Z={cz:.2f}")
