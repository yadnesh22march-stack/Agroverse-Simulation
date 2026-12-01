# pyrefly: ignore[missing-import]
import bpy

root = bpy.data.objects.get('Sketchfab_model.002')
print('Root found:', root)
if root:
    for c in root.children_recursive:
        if c.type == 'MESH':
            print(f'Mesh object: {c.name}')
            for slot in c.material_slots:
                mat = slot.material
                print(f'   Material: {mat.name if mat else None}')
                if mat and mat.use_nodes:
                    for n in mat.node_tree.nodes:
                        if n.type == 'BSDF_PRINCIPLED':
                            alpha = n.inputs['Alpha'].default_value if 'Alpha' in n.inputs else None
                            trans = n.inputs['Transmission Weight'].default_value if 'Transmission Weight' in n.inputs else None
                            print(f'      Principled: alpha={alpha}, trans={trans}')
