# pyrefly: ignore[missing-import]
import bpy

obj = bpy.data.objects.get('Car_Body_LOD0_Mat_Emergency_Mask_0')
if obj:
    mesh = obj.data
    print(f"Emergency Mask Mesh: {len(mesh.vertices)} verts, {len(mesh.polygons)} polygons")
    # Bounds
    min_co = [min(v.co[i] for v in mesh.vertices) for i in range(3)]
    max_co = [max(v.co[i] for v in mesh.vertices) for i in range(3)]
    print(f"  Local Bounds X: [{min_co[0]:.1f}, {max_co[0]:.1f}]")
    print(f"  Local Bounds Y: [{min_co[1]:.1f}, {max_co[1]:.1f}]")
    print(f"  Local Bounds Z: [{min_co[2]:.1f}, {max_co[2]:.1f}]")
    
    # Check polygons facing different directions
    fwd = sum(1 for p in mesh.polygons if p.normal.y > 0.5)
    back = sum(1 for p in mesh.polygons if p.normal.y < -0.5)
    left = sum(1 for p in mesh.polygons if p.normal.x < -0.5)
    right = sum(1 for p in mesh.polygons if p.normal.x > 0.5)
    print(f"  Faces: forward={fwd}, back={back}, left={left}, right={right}")

mat = bpy.data.materials.get('Mat_Emergency_Mask')
if mat and mat.node_tree:
    for n in mat.node_tree.nodes:
        if n.type == 'BSDF_PRINCIPLED':
            print("  Material Principled BSDF:")
            print("    Base Color:", n.inputs['Base Color'].default_value[:])
            print("    Roughness:", n.inputs['Roughness'].default_value)
            print("    Alpha:", n.inputs['Alpha'].default_value)
            if 'Transmission Weight' in n.inputs:
                print("    Transmission Weight:", n.inputs['Transmission Weight'].default_value)
