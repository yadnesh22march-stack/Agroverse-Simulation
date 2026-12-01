"""
Export Farm Environment GLB with WebXR-optimized decimation.
Reduces wooden fences and high-poly static geometry by 85%+ while preserving
all visual fidelity, materials, hierarchy, and naming for Three.js.

Run:
& "C:\\Program Files\\Blender Foundation\\Blender 5.2\\blender.exe" -b -P tools/export_farm_environment.py
"""

try:
    import bpy  # type: ignore
except ImportError:
    bpy = None
import os
import time

if bpy is None:
    print("Notice: This tool is designed to run inside Blender.")
    print('Run: & "C:\\Program Files\\Blender Foundation\\Blender 5.2\\blender.exe" -b -P tools/export_farm_environment.py')
    raise SystemExit(0)

blend_path = os.path.abspath("3D Models/farmverse scene.blend")
out_path = os.path.abspath("public/models/farm_environment.glb")

print(f"Loading {blend_path} for environment export...")
t0 = time.time()
bpy.ops.wm.open_mainfile(filepath=blend_path)
print(f"Loaded in {time.time() - t0:.2f}s")

# Objects to exclude (vehicles + market + camera + light)
exclude_roots = {
    'Sketchfab_model.002',   # Tractor (exported as tractor.glb)
    'Combine_Harvester',     # Harvester (exported as combine_harvester.glb)
    'Field_Cultivator',      # Cultivator (exported as cultivator.glb)
    'Green_Tractor_Trolley', # Trolley (exported as trolley.glb)
    'Sketchfab_model',       # Market (exported as market.glb)
    'Camera',
    'Light'
}

excluded_objs = set()
for root_name in exclude_roots:
    if root_name in bpy.data.objects:
        root = bpy.data.objects[root_name]
        excluded_objs.add(root)
        for child in root.children_recursive:
            excluded_objs.add(child)

print(f"Total objects to exclude: {len(excluded_objs)}")

# Apply Decimate modifier to high-poly objects
decimated_count = 0
total_poly_before = 0
total_poly_after = 0

for obj in bpy.data.objects:
    if obj in excluded_objs:
        continue
    if obj.type == 'MESH' and obj.data:
        poly_count = len(obj.data.polygons)
        total_poly_before += poly_count
        name = obj.name

        ratio = 1.0
        if 'Bay' in name:
            if 'Fasteners' in name:
                ratio = 0.04  # ~120 polys instead of 2976
            else:
                ratio = 0.01  # ~120 polys per rail/diagonal instead of 12288
        elif 'Post' in name:
            ratio = 0.02  # ~140 polys per post/cap instead of 6912
        elif 'Gate' in name:
            ratio = 0.04  # ~4% of highpoly gate
        elif 'Bolt' in name or 'Rivet' in name:
            ratio = 0.05
        elif name.startswith('Wheat_Plot'):
            ratio = 0.45  # 55% reduction on wheat field meshes
        elif poly_count > 25000:
            ratio = 0.15  # 85% reduction for massive static terrain / ground meshes

        if ratio < 1.0:
            mod = obj.modifiers.new(name='DecimateVR', type='DECIMATE')
            mod.ratio = ratio
            decimated_count += 1
            total_poly_after += int(poly_count * ratio)
        else:
            total_poly_after += poly_count

print(f"Applied decimation to {decimated_count} meshes.")
print(f"Estimated polygon count: {total_poly_before:,} -> {total_poly_after:,}")

# Select all objects except excluded
bpy.ops.object.select_all(action='DESELECT')
export_count = 0
for obj in bpy.data.objects:
    if obj not in excluded_objs:
        obj.select_set(True)
        export_count += 1

print(f"Exporting {export_count} objects to {out_path}...")
t1 = time.time()

bpy.ops.export_scene.gltf(
    filepath=out_path,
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

elapsed = time.time() - t1
file_size_mb = os.path.getsize(out_path) / (1024 * 1024)
print(f"Successfully exported {out_path} ({file_size_mb:.2f} MB) in {elapsed:.2f}s!")
