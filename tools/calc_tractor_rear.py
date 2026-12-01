# pyrefly: ignore[missing-import]
import bpy
# pyrefly: ignore[missing-import]
import mathutils

bpy.ops.wm.open_mainfile(filepath="3D Models/farmverse scene.blend")
obj = bpy.data.objects['Sketchfab_model.002']

points = []
for c in [obj] + list(obj.children_recursive):
    if c.type == 'MESH' and c.data:
        for corner in c.bound_box:
            points.append(c.matrix_world @ mathutils.Vector(corner))

min_x, max_x = min(p.x for p in points), max(p.x for p in points)
center_x = (min_x + max_x) / 2

# In tractor, rear wheels are LB/RB around X = -34.74. Rear hitch is around X = -33.5 to -34.0.
# Tractor is rotated by -Math.PI/2 in createNormalizedContainer
# Let's see: rear in blender was max_x (-33.23)
print(f"Tractor X range: [{min_x:.3f}, {max_x:.3f}] center={center_x:.3f}")
# In Three.js with rotation -Math.PI/2:
# (x - center_x) becomes Z!
# So max_x - center_x = -33.23 - (-35.94) = +2.71m!
print("Tractor rear edge / hitch is at local Z = +2.71m!")
