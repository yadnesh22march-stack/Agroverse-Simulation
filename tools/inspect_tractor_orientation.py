# pyrefly: ignore[missing-import]
import bpy
import math

obj = bpy.data.objects.get('Sketchfab_model.002')
print("Sketchfab_model.002 rotation euler:", [math.degrees(a) for a in obj.rotation_euler])
print("Sketchfab_model.002 scale:", obj.scale)

for c in obj.children_recursive:
    if 'LOD0' in c.name:
        loc = c.matrix_world.translation
        rot = [math.degrees(a) for a in c.matrix_world.to_euler()]
        print(f"Child {c.name}: world loc=({loc.x:.2f}, {loc.y:.2f}, {loc.z:.2f}), rot={rot}")

EOF = True
