# pyrefly: ignore[missing-import]
import bpy
import math

bpy.ops.wm.open_mainfile(filepath="3D Models/farmverse scene.blend")

for name in ['Sketchfab_model.002', 'Combine_Harvester', 'Field_Cultivator', 'Green_Tractor_Trolley']:
    obj = bpy.data.objects.get(name)
    if obj:
        loc = obj.matrix_world.translation
        rot = obj.matrix_world.to_euler()
        print(f"OBJECT: {name}")
        print(f"  Blender loc: ({loc.x:.4f}, {loc.y:.4f}, {loc.z:.4f})")
        print(f"  Blender rot (deg): ({math.degrees(rot.x):.2f}, {math.degrees(rot.y):.2f}, {math.degrees(rot.z):.2f})")
        print(f"  Three.js approx loc: ({loc.x:.4f}, {loc.z:.4f}, {-loc.y:.4f})")
