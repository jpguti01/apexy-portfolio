"""Quick debug: compare different ways to measure character height."""
import bpy
import sys

# Load
blend = sys.argv[sys.argv.index("--") + 1] if "--" in sys.argv else None
bpy.ops.wm.read_factory_settings(use_empty=True)
with bpy.data.libraries.load(blend, link=False) as (df, dt):
    dt.objects = list(df.objects)
    dt.armatures = list(df.armatures)
for o in dt.objects:
    if o is not None:
        bpy.context.collection.objects.link(o)

arm = next(o for o in bpy.context.scene.objects if o.type == "ARMATURE")
print(f"Armature: {arm.name}")
print(f"  matrix_world: {arm.matrix_world}")
print(f"  scale: {arm.scale}")

head_data = arm.data.bones.get("mixamorig:Head")
foot_data = arm.data.bones.get("mixamorig:LeftFoot")
hips_data = arm.data.bones.get("mixamorig:Hips")

print(f"\ndata.bones (rest, armature-local):")
print(f"  Head.head_local: {head_data.head_local}")
print(f"  Foot.head_local: {foot_data.head_local}")
print(f"  Hips.head_local: {hips_data.head_local}")
print(f"  head - foot height: {(head_data.head_local - foot_data.head_local).length}")

head_pose = arm.pose.bones.get("mixamorig:Head")
foot_pose = arm.pose.bones.get("mixamorig:LeftFoot")
hips_pose = arm.pose.bones.get("mixamorig:Hips")

print(f"\npose.bones (current pose):")
print(f"  Head.head: {head_pose.head}")
print(f"  Foot.head: {foot_pose.head}")
print(f"  Hips.head: {hips_pose.head}")
print(f"  head - foot height: {(head_pose.head - foot_pose.head).length}")

print(f"\nmatrix_world @ data.bones.head_local:")
print(f"  Head world: {arm.matrix_world @ head_data.head_local}")
print(f"  Foot world: {arm.matrix_world @ foot_data.head_local}")
print(f"  Hips world: {arm.matrix_world @ hips_data.head_local}")

print(f"\nmatrix_world @ pose.bones.head:")
print(f"  Head world: {arm.matrix_world @ head_pose.head}")
print(f"  Foot world: {arm.matrix_world @ foot_pose.head}")
