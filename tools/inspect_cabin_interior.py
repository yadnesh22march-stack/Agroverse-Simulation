# pyrefly: ignore[missing-import]
import bpy

obj = bpy.data.objects.get('Car_Body_LOD0_Mat_Tractor_0')
mesh = obj.data

print("Checking faces near driver cabin:")
# In Blender space:
# Z is up (Three.js Y): Y=3.4 to 3.6 -> Z=240 to 260
# Y is depth (Three.js -Z): Z=0.1 to 0.4 -> Y=-40 to -10
# X is width (Three.js X): X=-0.2 to 0.2 -> X=-20 to 20

found = []
for p in mesh.polygons:
    c = p.center
    if abs(c.x) < 25 and -45 < c.y < -5 and 230 < c.z < 265:
        found.append((p.index, c, p.normal, p.area))

print(f"Found {len(found)} polygons:")
for idx, c, n, a in found[:20]:
    print(f"  Face {idx}: center=({c.x:.1f}, {c.y:.1f}, {c.z:.1f}), normal=({n.x:.2f}, {n.y:.2f}, {n.z:.2f}), area={a:.2f}")
