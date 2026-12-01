# pyrefly: ignore[missing-import]
import bpy
import math

bpy.ops.wm.open_mainfile(filepath="3D Models/farmverse scene.blend")

for name in ['Sketchfab_model.002', 'Combine_Harvester', 'Field_Cultivator', 'Green_Tractor_Trolley']:
    if name in bpy.data.objects:
        obj = bpy.data.objects[name]
        loc = obj.matrix_world.translation
        rot = obj.matrix_world.to_euler()
        print(f"OBJECT: {name}")
        print(f"  World Location: ({loc.x:.4f}, {loc.y:.4f}, {loc.z:.4f})")
        print(f"  World Rotation (deg): ({math.degrees(rot.x):.2f}, {math.degrees(rot.y):.2f}, {math.degrees(rot.z):.2f})")
        # In Blender, Z is up, Y is forward/depth, X is side.
        # In Three.js with glTF export_yup=True:
        # X_three = X_blender
        # Y_three = Z_blender
        # Z_three = -Y_blender
        print(f"  Three.js equivalent approx: X={loc.x:.4f}, Y={loc.z:.4f}, Z={-loc.y:.4f}")
    else:
        print(f"OBJECT: {name} NOT FOUND")
        for o in bpy.data.objects:
            if any(k in o.name.lower() for k in ['tractor', 'harvester', 'cultivator', 'combine', 'plow', 'shed']):
                print(f"  Candidate: {o.name} (type: {o.type})")
