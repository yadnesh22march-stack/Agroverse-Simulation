try:
    import bpy  # type: ignore
except ImportError:
    bpy = None
import os
import time

if bpy is None:
    print("Notice: This tool is designed to run inside Blender.")
    print('Run: & "C:\\Program Files\\Blender Foundation\\Blender 5.2\\blender.exe" -b -P tools/export_farmverse.py')
    raise SystemExit(0)

blend_path = os.path.abspath("3D Models/farmverse scene.blend")
out_path = os.path.abspath("public/models/Untitled.glb")

print(f"Loading {blend_path}...")
t0 = time.time()
bpy.ops.wm.open_mainfile(filepath=blend_path)
print(f"Loaded in {time.time() - t0:.2f}s")

# Check scene
print(f"Scene objects: {len(bpy.data.objects)}")

# Optimize geometry for WebXR / standalone Meta Quest 3S
print("Applying smart optimization for WebXR...")
posts_decimated = 0
highpoly_decimated = 0

for obj in bpy.data.objects:
    if obj.type == 'MESH' and obj.data:
        poly_count = len(obj.data.polygons)
        
        # Don't touch tractor wheels or moving mechanical pivots
        is_vehicle = any(v in obj.name.lower() for v in ['wheel', 'steering', 'auger', 'reel', 'shank'])
        
        if 'Post' in obj.name and poly_count > 4000:
            mod = obj.modifiers.new(name='DecimatePost', type='DECIMATE')
            mod.ratio = 0.04  # ~500 polys per post instead of 13,800
            posts_decimated += 1
        elif poly_count > 30000 and not is_vehicle:
            mod = obj.modifiers.new(name='DecimateHighPoly', type='DECIMATE')
            mod.ratio = 0.20  # 80% reduction for massive static meshes (like gate leaves)
            highpoly_decimated += 1

print(f"Optimized {posts_decimated} fence posts and {highpoly_decimated} massive static meshes.")

# Ensure output directory exists
os.makedirs(os.path.dirname(out_path), exist_ok=True)

print(f"Exporting to {out_path}...")
t1 = time.time()

# Export GLTF / GLB
bpy.ops.export_scene.gltf(
    filepath=out_path,
    export_format='GLB',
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
print(f"Successfully exported Untitled.glb ({file_size_mb:.2f} MB) in {elapsed:.2f}s!")
