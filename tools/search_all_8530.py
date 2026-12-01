# pyrefly: ignore[missing-import]
import bpy

for obj in bpy.data.objects:
    if obj.type == 'MESH':
        # Check if any face uses Mat_Tractor or Mat_Emergency_Mask
        mats = [slot.material.name for slot in obj.material_slots if slot.material]
        if any('Tractor' in m or 'Emergency' in m for m in mats):
            mesh = obj.data
            uv_layer = mesh.uv_layers.active
            if uv_layer:
                uv_matches = 0
                for poly in mesh.polygons:
                    for loop_idx in poly.loop_indices:
                        uv = uv_layer.data[loop_idx].uv
                        # check UV near (0.88, 0.80) which has "8530 R"
                        if 0.85 <= uv.x <= 0.95 and 0.75 <= uv.y <= 0.85:
                            uv_matches += 1
                            break
                if uv_matches > 0:
                    print(f"Object '{obj.name}': {uv_matches} faces match 8530 R UV! Parent: {obj.parent.name if obj.parent else None}")
