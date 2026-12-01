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

print("--- WHEAT & CROPS & HOUSE BOUNDS ---")
for obj in bpy.data.objects:
    nl = obj.name.lower()
    if any(k in nl for k in ['wheat', 'crop', 'corn', 'house', 'farm', 'pavilion', 'shed', 'field']):
        b = get_full_bounds(obj)
        if b:
            cx, cy, cz = (b[0]+b[1])/2, (b[4]+b[5])/2, -(b[2]+b[3])/2
            print(f"{obj.name} (parent={obj.parent.name if obj.parent else 'None'}):")
            print(f"  Blender: X:[{b[0]:.1f}, {b[1]:.1f}] Y:[{b[2]:.1f}, {b[3]:.1f}] Z:[{b[4]:.1f}, {b[5]:.1f}]")
            print(f"  Three.js Center: X={cx:.2f}, Y={cy:.2f}, Z={cz:.2f} dims: dx={b[1]-b[0]:.1f}, dy={b[5]-b[4]:.1f}, dz={b[3]-b[2]:.1f}")
