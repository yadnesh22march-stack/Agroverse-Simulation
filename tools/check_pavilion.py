# pyrefly: ignore[missing-import]
import bpy

bpy.ops.wm.open_mainfile(filepath="3D Models/farmverse scene.blend")

for name in ['pavilion [08-24-19].3ds', 'pavilion [08-24-19].3ds.001']:
    obj = bpy.data.objects[name]
    print(f"\nPavilion {name} children:")
    for c in obj.children_recursive:
        if c.type == 'MESH':
            print(f"  {c.name}: loc={c.matrix_world.translation} dim={c.dimensions}")
