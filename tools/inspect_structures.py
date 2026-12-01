# pyrefly: ignore[missing-import]
import bpy

bpy.ops.wm.open_mainfile(filepath="3D Models/farmverse scene.blend")

for obj in bpy.data.objects:
    name_l = obj.name.lower()
    if any(k in name_l for k in ['shed', 'barn', 'garage', 'hangar', 'pavilion', 'roof', 'building', 'pillar']):
        loc = obj.matrix_world.translation
        print(f"Structure: {obj.name} at ({loc.x:.2f}, {loc.y:.2f}, {loc.z:.2f}) dim={tuple(round(d, 2) for d in obj.dimensions)}")
