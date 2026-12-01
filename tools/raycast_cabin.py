# pyrefly: ignore[missing-import]
import bpy
# pyrefly: ignore[missing-import]
from mathutils import Vector

# Driver eye in Blender coordinates:
# Let's find driver seat position in Car_Body_LOD0_Mat_Tractor_0
root = bpy.data.objects.get('Sketchfab_model.002')
body = bpy.data.objects.get('Car_Body_LOD0_Mat_Tractor_0')
glass = bpy.data.objects.get('Car_Body_LOD0_Mat_Emergency_Mask_0')

# In Blender coordinates:
# Driver seat center was around (0, -60, 200) in object space
# Let's cast rays from eye position: (0, -50, 240) looking forward (+Y direction: (0, 1, 0))
# Let's check all intersections along the ray from Y = -50 to Y = +300

eye = Vector((0.0, -50.0, 240.0))
direction = Vector((0.0, 1.0, 0.0))

print(f"Casting ray from eye {eye} in direction {direction}...")

depsgraph = bpy.context.evaluated_depsgraph_get()
for obj in [body, glass]:
    if obj:
        # Transform eye and direction to object local space
        inv_mat = obj.matrix_world.inverted()
        local_eye = inv_mat @ (root.matrix_world @ (eye * 0.01 if 'fbx' not in obj.name else eye))
        # Direct check on mesh polygons
        mesh = obj.data
        hits = []
        for p in mesh.polygons:
            # Check if polygon intersects ray from eye (0, -50, 240) looking +Y
            # A face with normal pointing -Y or +Y near X=0, Z=240, Y > -50
            c = p.center
            if abs(c.x) < 40 and c.y > -50 and 160 < c.z < 310:
                hits.append((p.index, c, p.normal, p.area))
        print(f"Object {obj.name}: {len(hits)} polygons in forward cone (Y > -50, Z between 160 and 310, |X| < 40)")
        for h in hits[:15]:
            print(f"   Face {h[0]}: center=({h[1].x:.1f}, {h[1].y:.1f}, {h[1].z:.1f}), normal=({h[2].x:.2f}, {h[2].y:.2f}, {h[2].z:.2f}), area={h[3]:.1f}")
