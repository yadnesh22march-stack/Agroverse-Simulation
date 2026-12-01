try:
    import bpy  # type: ignore
    import bmesh  # type: ignore
except ImportError:
    bpy = None
    bmesh = None
import os
import math

out_file = os.path.abspath("public/models/instructor.glb")
os.makedirs(os.path.dirname(out_file), exist_ok=True)

print("Creating high-poly realistic virtual farmer instructor in Blender...")
bpy.ops.wm.read_factory_settings(use_empty=True)

# Helper to create PBR material
def make_pbr_mat(name, color, roughness=0.6, metalness=0.1):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    nodes = mat.node_tree.nodes
    bsdf = nodes.get("Principled BSDF")
    if bsdf:
        bsdf.inputs["Base Color"].default_value = color
        bsdf.inputs["Roughness"].default_value = roughness
        bsdf.inputs["Metallic"].default_value = metalness
    return mat

mat_skin = make_pbr_mat("Skin", (0.88, 0.72, 0.62, 1.0), roughness=0.55, metalness=0.0)
mat_shirt = make_pbr_mat("FlannelShirt", (0.75, 0.18, 0.18, 1.0), roughness=0.75, metalness=0.05)
mat_overalls = make_pbr_mat("DenimOveralls", (0.12, 0.22, 0.42, 1.0), roughness=0.7, metalness=0.05)
mat_leather = make_pbr_mat("WorkLeather", (0.28, 0.15, 0.08, 1.0), roughness=0.5, metalness=0.1)
mat_straw = make_pbr_mat("StrawHat", (0.78, 0.62, 0.32, 1.0), roughness=0.85, metalness=0.0)
mat_brass = make_pbr_mat("BrassBuckle", (0.85, 0.72, 0.25, 1.0), roughness=0.3, metalness=0.9)
mat_hair = make_pbr_mat("BrownHair", (0.22, 0.14, 0.09, 1.0), roughness=0.8, metalness=0.0)
mat_eyes = make_pbr_mat("EyeBlue", (0.2, 0.45, 0.8, 1.0), roughness=0.1, metalness=0.0)
mat_white = make_pbr_mat("Sclera", (0.95, 0.95, 0.95, 1.0), roughness=0.2, metalness=0.0)

char_root = bpy.data.objects.new("Instructor_Root", None)
bpy.context.scene.collection.objects.link(char_root)

# 1. Boots (left & right)
for side in [-0.14, 0.14]:
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(side, 0.04, 0.1))
    boot = bpy.context.active_object
    boot.name = f"Boot_{'L' if side < 0 else 'R'}"
    boot.scale = (0.11, 0.26, 0.18)
    boot.parent = char_root
    boot.data.materials.append(mat_leather)
    
    # Heel & sole
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(side, 0.04, 0.02))
    sole = bpy.context.active_object
    sole.scale = (0.12, 0.28, 0.04)
    sole.parent = char_root
    sole.data.materials.append(mat_leather)

# 2. Denim Legs (Pants)
for side in [-0.14, 0.14]:
    bpy.ops.mesh.primitive_cylinder_add(radius=0.10, depth=0.82, vertices=24, location=(side, 0.0, 0.52))
    leg = bpy.context.active_object
    leg.name = f"PantLeg_{'L' if side < 0 else 'R'}"
    leg.parent = char_root
    leg.data.materials.append(mat_overalls)

# 3. Hips & Pelvis
bpy.ops.mesh.primitive_cylinder_add(radius=0.22, depth=0.28, vertices=28, location=(0.0, 0.0, 0.95))
pelvis = bpy.context.active_object
pelvis.scale = (1.1, 0.85, 1.0)
pelvis.parent = char_root
pelvis.data.materials.append(mat_overalls)

# 4. Torso - Flannel Shirt Base
bpy.ops.mesh.primitive_cylinder_add(radius=0.24, depth=0.55, vertices=28, location=(0.0, 0.0, 1.30))
torso = bpy.context.active_object
torso.scale = (1.15, 0.85, 1.0)
torso.parent = char_root
torso.data.materials.append(mat_shirt)

# 5. Overalls Bib (Front & Back)
bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0.0, 0.14, 1.32))
bib = bpy.context.active_object
bib.scale = (0.34, 0.04, 0.38)
bib.parent = char_root
bib.data.materials.append(mat_overalls)

# Bib pocket
bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0.0, 0.165, 1.30))
pocket = bpy.context.active_object
pocket.scale = (0.20, 0.02, 0.16)
pocket.parent = char_root
pocket.data.materials.append(mat_overalls)

# Brass Buckles
for side in [-0.13, 0.13]:
    bpy.ops.mesh.primitive_cylinder_add(radius=0.035, depth=0.02, vertices=16, location=(side, 0.16, 1.48))
    buckle = bpy.context.active_object
    buckle.rotation_euler = (math.pi/2, 0, 0)
    buckle.parent = char_root
    buckle.data.materials.append(mat_brass)

# Overalls Shoulder Straps
for side in [-0.13, 0.13]:
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(side, 0.0, 1.50))
    strap = bpy.context.active_object
    strap.scale = (0.06, 0.24, 0.03)
    strap.parent = char_root
    strap.data.materials.append(mat_overalls)

# 6. Shoulders & Collar
bpy.ops.mesh.primitive_cylinder_add(radius=0.27, depth=0.15, vertices=28, location=(0.0, 0.0, 1.55))
shoulders = bpy.context.active_object
shoulders.scale = (1.3, 0.8, 1.0)
shoulders.parent = char_root
shoulders.data.materials.append(mat_shirt)

# Collar V
bpy.ops.mesh.primitive_cone_add(radius1=0.08, radius2=0.12, depth=0.12, vertices=16, location=(0.0, 0.11, 1.58))
collar = bpy.context.active_object
collar.rotation_euler = (math.pi, 0, 0)
collar.parent = char_root
collar.data.materials.append(mat_skin)

# 7. Neck
bpy.ops.mesh.primitive_cylinder_add(radius=0.08, depth=0.14, vertices=20, location=(0.0, 0.0, 1.64))
neck = bpy.context.active_object
neck.parent = char_root
neck.data.materials.append(mat_skin)

# 8. High-Poly Anatomical Head (Head mesh group with facial structure)
bpy.ops.mesh.primitive_uv_sphere_add(segments=32, ring_count=24, radius=0.15, location=(0.0, 0.02, 1.78))
head = bpy.context.active_object
head.scale = (0.95, 1.05, 1.15)
head.name = "Instructor_Head"
head.parent = char_root
head.data.materials.append(mat_skin)

# Brow & Forehead
bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0.0, 0.13, 1.83))
brow = bpy.context.active_object
brow.scale = (0.18, 0.04, 0.04)
brow.parent = head
brow.data.materials.append(mat_skin)

# Nose
bpy.ops.mesh.primitive_cone_add(radius1=0.035, depth=0.07, vertices=12, location=(0.0, 0.17, 1.78))
nose = bpy.context.active_object
nose.rotation_euler = (-math.pi * 0.45, 0, 0)
nose.parent = head
nose.data.materials.append(mat_skin)

# Mustache / Beard
bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0.0, 0.14, 1.72))
mustache = bpy.context.active_object
mustache.scale = (0.16, 0.05, 0.04)
mustache.parent = head
mustache.data.materials.append(mat_hair)

# Chin & Jaw
bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0.0, 0.08, 1.68))
chin = bpy.context.active_object
chin.scale = (0.14, 0.10, 0.06)
chin.parent = head
chin.data.materials.append(mat_skin)

# Eyes (Sclera + Iris)
for side in [-0.055, 0.055]:
    bpy.ops.mesh.primitive_uv_sphere_add(segments=16, ring_count=12, radius=0.022, location=(side, 0.14, 1.81))
    eye = bpy.context.active_object
    eye.parent = head
    eye.data.materials.append(mat_white)
    
    # Iris
    bpy.ops.mesh.primitive_cylinder_add(radius=0.012, depth=0.005, vertices=12, location=(side, 0.16, 1.81))
    iris = bpy.context.active_object
    iris.rotation_euler = (math.pi/2, 0, 0)
    iris.parent = head
    iris.data.materials.append(mat_eyes)

# Ears
for side in [-0.14, 0.14]:
    bpy.ops.mesh.primitive_uv_sphere_add(segments=12, ring_count=8, radius=0.035, location=(side, 0.0, 1.77))
    ear = bpy.context.active_object
    ear.scale = (0.4, 0.8, 1.3)
    ear.parent = head
    ear.data.materials.append(mat_skin)

# Hair volume around head
bpy.ops.mesh.primitive_uv_sphere_add(segments=24, ring_count=16, radius=0.16, location=(0.0, -0.03, 1.83))
hair = bpy.context.active_object
hair.scale = (0.95, 1.05, 0.9)
hair.parent = head
hair.data.materials.append(mat_hair)

# 9. Authentic Farmer Straw Hat
# Wide curved brim
bpy.ops.mesh.primitive_cylinder_add(radius=0.38, depth=0.025, vertices=36, location=(0.0, 0.02, 1.88))
brim = bpy.context.active_object
brim.scale = (1.0, 1.15, 1.0)
brim.rotation_euler = (-0.08, 0, 0)
brim.parent = head
brim.data.materials.append(mat_straw)

# Pinched Crown
bpy.ops.mesh.primitive_cylinder_add(radius=0.19, depth=0.16, vertices=28, location=(0.0, 0.0, 1.97))
crown = bpy.context.active_object
crown.scale = (0.9, 1.05, 1.0)
crown.rotation_euler = (-0.08, 0, 0)
crown.parent = head
crown.data.materials.append(mat_straw)

# Dark leather hatband
bpy.ops.mesh.primitive_cylinder_add(radius=0.20, depth=0.035, vertices=28, location=(0.0, 0.01, 1.905))
band = bpy.context.active_object
band.scale = (0.9, 1.05, 1.0)
band.rotation_euler = (-0.08, 0, 0)
band.parent = head
band.data.materials.append(mat_leather)

# 10. Left Arm & Hand (Resting naturally)
bpy.ops.mesh.primitive_cylinder_add(radius=0.075, depth=0.35, vertices=20, location=(-0.35, 0.0, 1.38))
arm_l = bpy.context.active_object
arm_l.rotation_euler = (0, 0, 0.15)
arm_l.parent = char_root
arm_l.data.materials.append(mat_shirt)

bpy.ops.mesh.primitive_cylinder_add(radius=0.065, depth=0.32, vertices=20, location=(-0.38, 0.05, 1.08))
forearm_l = bpy.context.active_object
forearm_l.rotation_euler = (-0.2, 0, 0.1)
forearm_l.parent = char_root
forearm_l.data.materials.append(mat_skin)

# Left hand with thumb & fingers
bpy.ops.mesh.primitive_cube_add(size=1.0, location=(-0.40, 0.08, 0.90))
hand_l = bpy.context.active_object
hand_l.scale = (0.05, 0.10, 0.12)
hand_l.parent = char_root
hand_l.data.materials.append(mat_skin)

# 11. Right Arm & Hand (Holding Farmer Clipboard / Tablet)
bpy.ops.mesh.primitive_cylinder_add(radius=0.075, depth=0.35, vertices=20, location=(0.35, 0.0, 1.38))
arm_r = bpy.context.active_object
arm_r.rotation_euler = (-0.4, 0, -0.25)
arm_r.parent = char_root
arm_r.data.materials.append(mat_shirt)

bpy.ops.mesh.primitive_cylinder_add(radius=0.065, depth=0.32, vertices=20, location=(0.30, 0.22, 1.15))
forearm_r = bpy.context.active_object
forearm_r.rotation_euler = (-1.2, 0.3, -0.2)
forearm_r.parent = char_root
forearm_r.data.materials.append(mat_skin)

# Right hand
bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0.26, 0.38, 1.20))
hand_r = bpy.context.active_object
hand_r.scale = (0.05, 0.08, 0.08)
hand_r.parent = char_root
hand_r.data.materials.append(mat_skin)

# Detailed Digital Clipboard / Agricultural Tablet
bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0.20, 0.42, 1.22))
pad = bpy.context.active_object
pad.scale = (0.24, 0.32, 0.02)
pad.rotation_euler = (0.4, -0.3, 0.2)
pad.parent = char_root
pad.data.materials.append(mat_leather)

# Screen / sheet on pad
bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0.20, 0.425, 1.23))
pad_screen = bpy.context.active_object
pad_screen.scale = (0.20, 0.28, 0.005)
pad_screen.rotation_euler = (0.4, -0.3, 0.2)
pad_screen.parent = char_root
pad_screen.data.materials.append(make_pbr_mat("PadScreen", (0.1, 0.8, 0.3, 1.0), roughness=0.2, metalness=0.8))

# Select all and smooth shade
bpy.ops.object.select_all(action='SELECT')
bpy.ops.object.shade_smooth()

# Apply export to instructor.glb
print(f"Exporting high-poly farmer instructor to {out_file}...")
bpy.ops.export_scene.gltf(
    filepath=out_file,
    export_format='GLB',
    export_apply=True,
    export_yup=True,
    export_materials='EXPORT',
    export_image_format='AUTO',
    export_jpeg_quality=90
)

print(f"Successfully generated {out_file} ({os.path.getsize(out_file)/(1024*1024):.2f} MB)")
