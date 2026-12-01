# pyrefly: ignore[missing-import]
import bpy
import math

bpy.ops.wm.open_mainfile(filepath="3D Models/farmverse scene.blend")

for name in ['Sketchfab_model.002', 'Combine_Harvester', 'Field_Cultivator', 'Green_Tractor_Trolley']:
    if name in bpy.data.objects:
        obj = bpy.data.objects[name]
        # In blender, check which direction is vehicle front
        # Let's check front wheel positions vs rear wheel positions
        print(f"\n{name} MATRIX_WORLD:")
        print(obj.matrix_world)
        # Check wheels or subobjects
        for c in obj.children_recursive:
            if any(k in c.name.lower() for k in ['wheel', 'header', 'shank']):
                loc = c.matrix_world.translation
                print(f"   {c.name}: global=({loc.x:.2f}, {loc.y:.2f}, {loc.z:.2f})")
