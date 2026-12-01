# pyrefly: ignore[missing-import]
import bpy
# pyrefly: ignore[missing-import]
import mathutils

bpy.ops.wm.open_mainfile(filepath="3D Models/farmverse scene.blend")

for name in ['Sketchfab_model.002', 'Combine_Harvester', 'Field_Cultivator', 'Green_Tractor_Trolley', 'pavilion [08-24-19].3ds', 'pavilion [08-24-19].3ds.001']:
    if name in bpy.data.objects:
        obj = bpy.data.objects[name]
        bb = [obj.matrix_world @ mathutils.Vector(corner) for corner in obj.bound_box] if hasattr(obj, 'bound_box') else []
        # get global bounding box
        min_x = min(v.x for v in bb) if bb else obj.location.x
        max_x = max(v.x for v in bb) if bb else obj.location.x
        min_y = min(v.y for v in bb) if bb else obj.location.y
        max_y = max(v.y for v in bb) if bb else obj.location.y
        min_z = min(v.z for v in bb) if bb else obj.location.z
        max_z = max(v.z for v in bb) if bb else obj.location.z
        print(f"{name}: loc=({obj.location.x:.2f}, {obj.location.y:.2f}, {obj.location.z:.2f})")
        print(f"   X: [{min_x:.2f}, {max_x:.2f}], Y: [{min_y:.2f}, {max_y:.2f}], Z: [{min_z:.2f}, {max_z:.2f}]")
        print(f"   rot_euler=({obj.rotation_euler.x:.2f}, {obj.rotation_euler.y:.2f}, {obj.rotation_euler.z:.2f})")
