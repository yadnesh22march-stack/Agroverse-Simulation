# pyrefly: ignore[missing-import]
import bpy
# pyrefly: ignore[missing-import]
import mathutils

bpy.ops.wm.open_mainfile(filepath="3D Models/farmverse scene.blend")
obj = bpy.data.objects['Field_Cultivator']

# In AssetManager.js createNormalizedContainer:
# rawBox is computed from rawScene.
# center is subtracted, minY is subtracted.
# Then inner is rotated by Math.PI around Y.
# Let's find the coordinate of the front tip of the hitch tongue after this exact transform!
points = []
for c in [obj] + list(obj.children_recursive):
    if c.type == 'MESH' and c.data:
        for corner in c.bound_box:
            points.append(c.matrix_world @ mathutils.Vector(corner))

min_x, max_x = min(p.x for p in points), max(p.x for p in points)
min_y, max_y = min(p.y for p in points), max(p.y for p in points)
min_z, max_z = min(p.z for p in points), max(p.z for p in points)

center_x = (min_x + max_x) / 2
center_y = (min_y + max_y) / 2
center_z = (min_z + max_z) / 2

# Hitch tongue tip in blender was at min_y (around 8.25)
# In Three.js coords (glTF export_yup=True):
# X_three = X_blender
# Y_three = Z_blender
# Z_three = -Y_blender
print(f"Blender raw center: ({center_x:.3f}, {center_y:.3f}, {center_z:.3f})")
print(f"Blender Y range: [{min_y:.3f}, {max_y:.3f}] -> length = {max_y - min_y:.3f}")
# After gltf export and normalization:
# center is at (0, 0, 0)
# min_y (8.25) becomes Z_three = -8.25 relative to center_y (11.41) => -8.25 - (-11.41) = +3.16m
# When rotated by Math.PI around Y (180 deg):
# (x, y, z) -> (-x, y, -z)
# So +3.16m becomes -3.16m!
print("Hitch tongue tip is at local Z = -3.16m in normalized cultivator space!")
