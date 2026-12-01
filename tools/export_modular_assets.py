try:
    import bpy  # type: ignore
except ImportError:
    bpy = None
import os
import time

if bpy is None:
    print("Notice: This tool is designed to run inside Blender.")
    print('Run: & "C:\\Program Files\\Blender Foundation\\Blender 5.2\\blender.exe" -b -P tools/export_modular_assets.py')
    raise SystemExit(0)

blend_path = os.path.abspath("3D Models/farmverse scene.blend")
out_dir = os.path.abspath("public/models")
os.makedirs(out_dir, exist_ok=True)

print(f"Loading {blend_path} for modular extraction...")
bpy.ops.wm.open_mainfile(filepath=blend_path)

modular_targets = {
    'tractor.glb': ['Sketchfab_model.002'],
    'combine_harvester.glb': ['Combine_Harvester'],
    'cultivator.glb': ['Field_Cultivator'],
    'trolley.glb': ['Green_Tractor_Trolley'],
    'market.glb': ['Sketchfab_model'],
    'pavilions.glb': ['Sketchfab_model.001', 'Sketchfab_model.003']
}

for filename, root_names in modular_targets.items():
    print(f"\nProcessing {filename}...")
    bpy.ops.object.select_all(action='DESELECT')
    
    selected_count = 0
    for root_name in root_names:
        if root_name in bpy.data.objects:
            root = bpy.data.objects[root_name]
            root.select_set(True)
            selected_count += 1
            for child in root.children_recursive:
                child.select_set(True)
                selected_count += 1
    
    if selected_count > 0:
        target_file = os.path.join(out_dir, filename)
        t0 = time.time()
        bpy.ops.export_scene.gltf(
            filepath=target_file,
            export_format='GLB',
            use_selection=True,
            export_apply=True,
            export_yup=True,
            export_materials='EXPORT',
            export_image_format='AUTO',
            export_jpeg_quality=85,
            export_extras=True,
            export_lights=False,
            export_cameras=False
        )
        size_mb = os.path.getsize(target_file) / (1024 * 1024)
        print(f"Exported {filename} ({size_mb:.2f} MB, {selected_count} objects) in {time.time()-t0:.2f}s")
    else:
        print(f"Warning: roots {root_names} not found!")

print("\nModular extraction complete!")
