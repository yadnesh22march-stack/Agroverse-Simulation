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

for obj in bpy.data.objects:
    if obj.parent is None:
        b = get_full_bounds(obj)
        if b:
            cx, cy, cz = (b[0]+b[1])/2, (b[4]+b[5])/2, -(b[2]+b[3])/2
            print(f"ROOT: {obj.name}: center Three.js: X={cx:.2f}, Y={cy:.2f}, Z={cz:.2f} dims: dx={b[1]-b[0]:.1f}, dy={b[5]-b[4]:.1f}, dz={b[3]-b[2]:.1f}")
