# pyrefly: ignore[missing-import]
import bpy

bpy.ops.wm.open_mainfile(filepath="3D Models/farmverse scene.blend")

for name in ['Wheat_Plot_00', 'Wheat_Plot_01']:
    obj = bpy.data.objects.get(name)
    if obj:
        print(f"OBJ {name}:")
        print(f"  matrix_world translation: {obj.matrix_world.translation}")
        print(f"  matrix_local translation: {obj.matrix_local.translation}")
        print(f"  rotation_euler: {obj.rotation_euler}")
        print(f"  scale: {obj.scale}")
        print(f"  parent: {obj.parent.name if obj.parent else None}")
