# pyrefly: ignore[missing-import]
import bpy

bpy.ops.wm.open_mainfile(filepath="3D Models/farmverse scene.blend")

wp = bpy.data.objects.get('Wheat_Plot_00')
if wp:
    print(f"Wheat_Plot_00 children: {len(wp.children)}")
    for c in wp.children:
        print(f"  Child: {c.name} type={c.type} loc={c.location}")
