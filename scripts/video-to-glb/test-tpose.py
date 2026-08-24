"""Render T-pose only, no animation, to validate camera framing."""
import bpy
import sys
import os
import math

blend = None
output_png = None
for i, a in enumerate(sys.argv):
    if a == "--character":
        blend = sys.argv[i+1]
    elif a == "--output":
        output_png = sys.argv[i+1]

bpy.ops.wm.read_factory_settings(use_empty=True)
with bpy.data.libraries.load(blend, link=False) as (df, dt):
    dt.objects = list(df.objects)
    dt.materials = list(df.materials)
    dt.armatures = list(df.armatures)
for o in dt.objects:
    if o is not None:
        bpy.context.collection.objects.link(o)

arm = next(o for o in bpy.context.scene.objects if o.type == "ARMATURE")
bpy.context.view_layer.update()

# Use REST positions (data.bones.head_local + matrix_world)
head = arm.data.bones.get("mixamorig:Head")
foot = arm.data.bones.get("mixamorig:LeftFoot")
head_w = arm.matrix_world @ head.head_local
foot_w = arm.matrix_world @ foot.head_local
char_h = (head_w - foot_w).length
target = (head_w + foot_w) * 0.5
print(f"head_w={head_w} foot_w={foot_w} char_h={char_h} target={target}")

# Camera fitted
dist = char_h * 2.8
bpy.ops.object.camera_add(
    location=(target.x + dist * 0.55, target.y - dist * 0.55, target.z + char_h * 0.1),
)
cam = bpy.context.active_object
direction = target - cam.location
cam.rotation_mode = "QUATERNION"
cam.rotation_quaternion = direction.to_track_quat("-Z", "Y")
cam.data.clip_end = 10000
cam.data.lens = 50
bpy.context.scene.camera = cam

# Lights
bpy.ops.object.light_add(type="SUN", location=(2, -2, 4))
bpy.context.active_object.data.energy = 3.0

scene = bpy.context.scene
try:
    scene.render.engine = "BLENDER_EEVEE_NEXT"
except TypeError:
    scene.render.engine = "BLENDER_EEVEE"
scene.render.resolution_x = 640
scene.render.resolution_y = 640
scene.render.image_settings.file_format = "PNG"
scene.render.film_transparent = True
scene.render.filepath = output_png
bpy.ops.render.render(write_still=True)
print(f"Saved: {output_png}")
