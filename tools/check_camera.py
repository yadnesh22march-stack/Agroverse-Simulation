# pyrefly: ignore[missing-import]
import bpy

bpy.ops.wm.open_mainfile(filepath="3D Models/farmverse scene.blend")

for cam in bpy.data.cameras:
    print(f"Camera data: {cam.name}")
for obj in bpy.data.objects:
    if obj.type == 'CAMERA':
        loc = obj.matrix_world.translation
        rot = obj.matrix_world.to_euler()
        print(f"Camera object: {obj.name} loc={loc} rot={rot}")
        print(f"  Three.js approx: X={loc.x:.2f}, Y={loc.z:.2f}, Z={-loc.y:.2f}")
