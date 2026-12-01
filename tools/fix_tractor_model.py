# pyrefly: ignore[missing-import]
import bpy
# pyrefly: ignore[missing-import]
import bmesh
import os

blend_path = os.path.abspath("3D Models/farmverse scene.blend")
print(f"Opening {blend_path}...")
bpy.ops.wm.open_mainfile(filepath=blend_path)

# Clean decal faces on Car_Body_LOD0_Mat_Tractor_0 and Car_Body_LOD1
for name in ['Car_Body_LOD0_Mat_Tractor_0', 'Car_Body_LOD1_Mat_Tractor_0']:
    obj = bpy.data.objects.get(name)
    if obj:
        bm = bmesh.new()
        bm.from_mesh(obj.data)
        bm.faces.ensure_lookup_table()
        to_delete = []
        for f in bm.faces:
            c = f.calc_center_median()
            if 9.5 < c.y < 12.0 and 155.0 < c.z < 240.0 and abs(c.x) < 40.0:
                to_delete.append(f)
        if to_delete:
            print(f"{name}: removing {len(to_delete)} decal faces")
            bmesh.ops.delete(bm, geom=to_delete, context='FACES')
            bm.to_mesh(obj.data)
        bm.free()
        obj.data.update()

# Update Mat_Emergency_Mask: ZERO TRANSMISSION, PURE ALPHA BLEND!
mat = bpy.data.materials.get('Mat_Emergency_Mask')
if mat and mat.node_tree:
    principled = None
    for n in mat.node_tree.nodes:
        if n.type == 'BSDF_PRINCIPLED':
            principled = n
            break
    if principled:
        # Disconnect Base Color
        for link in list(principled.inputs['Base Color'].links):
            mat.node_tree.links.remove(link)
        principled.inputs['Base Color'].default_value = (0.85, 0.93, 0.98, 1.0)
        principled.inputs['Roughness'].default_value = 0.05
        # Set Transmission to 0 so Three.js does NOT use black transmission buffer
        if 'Transmission Weight' in principled.inputs:
            principled.inputs['Transmission Weight'].default_value = 0.0
        elif 'Transmission' in principled.inputs:
            principled.inputs['Transmission'].default_value = 0.0
        if 'Alpha' in principled.inputs:
            principled.inputs['Alpha'].default_value = 0.15

# Save blend file
bpy.ops.wm.save_mainfile(filepath=blend_path)
print("Saved blend file successfully!")

# Export tractor.glb
out_dir = os.path.abspath("public/models")
target_file = os.path.join(out_dir, "tractor.glb")

bpy.ops.object.select_all(action='DESELECT')
root = bpy.data.objects.get('Sketchfab_model.002')
if root:
    root.select_set(True)
    for child in root.children_recursive:
        child.select_set(True)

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
print(f"Exported clean tractor.glb: {os.path.getsize(target_file)} bytes")
