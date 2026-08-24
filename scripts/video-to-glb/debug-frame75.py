"""Apply constraints, set frame 75, dump bone world positions WITHOUT baking."""
import sys
import json
import os
import math

import bpy
from mathutils import Vector

# Inline the key functions from retarget script
PREFIX = "mixamorig:"
LM = {
    "nose": 0, "l_shoulder": 11, "r_shoulder": 12,
    "l_elbow": 13, "r_elbow": 14, "l_wrist": 15, "r_wrist": 16,
    "l_hip": 23, "r_hip": 24, "l_knee": 25, "r_knee": 26,
    "l_ankle": 27, "r_ankle": 28,
}


def mp_to_blender(p):
    return Vector((p[0], p[2], -p[1]))


def parse():
    a = sys.argv[sys.argv.index("--") + 1:]
    return {"character": a[0], "pose": a[1], "out_png": a[2]}


args = parse()

bpy.ops.wm.read_factory_settings(use_empty=True)
with bpy.data.libraries.load(args["character"], link=False) as (df, dt):
    dt.objects = list(df.objects)
    dt.materials = list(df.materials)
    dt.armatures = list(df.armatures)
for o in dt.objects:
    if o is not None:
        bpy.context.collection.objects.link(o)

arm = next(o for o in bpy.context.scene.objects if o.type == "ARMATURE")
bpy.context.view_layer.update()

# Calculate scale
head_w = arm.matrix_world @ arm.data.bones.get(f"{PREFIX}Head").head_local
foot_w = arm.matrix_world @ arm.data.bones.get(f"{PREFIX}LeftFoot").head_local
char_h = (head_w - foot_w).length

pose_data = json.load(open(args["pose"]))
sample = pose_data["landmarks"][0]["world"]
nose_y = sample[LM["nose"]][1]
ankle_y = sample[LM["l_ankle"]][1]
mp_h = abs(nose_y - ankle_y)
scale = char_h / mp_h
hip_rest = arm.matrix_world @ arm.data.bones[f"{PREFIX}Hips"].head_local

print(f"char_h={char_h:.3f} mp_h={mp_h:.3f} scale={scale:.3f} hip_rest={hip_rest}")

# Compute frame 75 targets
frame_idx = min(75, len(pose_data["landmarks"]) - 1)
lms = pose_data["landmarks"][frame_idx]["world"]

def lm_world(idx):
    return mp_to_blender(lms[idx]) * scale + hip_rest

print(f"\nFrame {frame_idx} target world positions:")
for name in ["l_shoulder", "l_elbow", "l_wrist", "l_hip", "l_knee", "l_ankle", "nose"]:
    p = lm_world(LM[name])
    print(f"  {name:12s}: {p}")

# Compute hip midpoint and shoulder midpoint targets
hip_mid = [(lms[LM["l_hip"]][k] + lms[LM["r_hip"]][k]) / 2 for k in range(4)]
sh_mid = [(lms[LM["l_shoulder"]][k] + lms[LM["r_shoulder"]][k]) / 2 for k in range(4)]
hip_mid_w = mp_to_blender(hip_mid) * scale + hip_rest
sh_mid_w = mp_to_blender(sh_mid) * scale + hip_rest
print(f"  hip_mid     : {hip_mid_w}")
print(f"  sh_mid      : {sh_mid_w}")

# Bone rest positions for reference
print(f"\nBone REST world positions:")
for bone in ["Hips", "Spine", "Spine2", "LeftShoulder", "LeftArm", "LeftForeArm", "LeftHand",
             "LeftUpLeg", "LeftLeg", "LeftFoot"]:
    b = arm.data.bones.get(f"{PREFIX}{bone}")
    if b:
        print(f"  {bone:14s} head={arm.matrix_world @ b.head_local} tail={arm.matrix_world @ b.tail_local}")
