"""
Retarget MediaPipe pose JSON onto Y-Bot armature + render GLB/WebM/PNG.

Run via:
  blender --background --python retarget-and-render.py -- \
    --character assets/blender/apex-character.blend \
    --pose tmp/mvp-poses/01-barbell-squat.json \
    --output-glb tmp/mvp-output/01-barbell-squat.glb \
    --output-webm tmp/mvp-output/01-barbell-squat.webm \
    --output-png tmp/mvp-output/01-barbell-squat.png \
    --resolution 640

Approach: IK constraints on arms (hand → IK target at wrist landmark)
and legs (foot → IK target at ankle landmark), plus Damped Track for
spine and head. Hip bone position is keyframed from MediaPipe hip
midpoint. Pole targets at elbows/knees fix the bend direction.
"""
import sys
import os
import json
import argparse
import math

try:
    import bpy
    from mathutils import Vector, Matrix
except ImportError:
    print("ERROR: must run inside Blender", file=sys.stderr)
    sys.exit(1)


# MediaPipe Pose landmark indices (33 total)
LM = {
    "nose": 0,
    "l_shoulder": 11, "r_shoulder": 12,
    "l_elbow": 13, "r_elbow": 14,
    "l_wrist": 15, "r_wrist": 16,
    "l_hip": 23, "r_hip": 24,
    "l_knee": 25, "r_knee": 26,
    "l_ankle": 27, "r_ankle": 28,
}

PREFIX = "mixamorig:"


def parse_args(argv):
    if "--" in argv:
        argv = argv[argv.index("--") + 1:]
    else:
        argv = []
    p = argparse.ArgumentParser()
    p.add_argument("--character", required=True)
    p.add_argument("--pose", required=True)
    p.add_argument("--output-glb", required=True)
    p.add_argument("--output-webm", required=True)
    p.add_argument("--output-png", required=True)
    p.add_argument("--resolution", type=int, default=640)
    p.add_argument("--max-duration", type=float, default=6.0, help="Cap output length (s)")
    return p.parse_args(argv)


def mp_to_blender(p):
    """MediaPipe world (X=right, Y=down, Z=body-forward, meters)
    → Blender (X=right, Y=forward, Z=up). Person facing +Y."""
    return Vector((p[0], p[2], -p[1]))


def midpoint(a, b):
    return Vector(((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2))


def reset_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def load_character(blend_path):
    with bpy.data.libraries.load(blend_path, link=False) as (data_from, data_to):
        data_to.objects = list(data_from.objects)
        data_to.materials = list(data_from.materials)
        data_to.armatures = list(data_from.armatures)
    for obj in data_to.objects:
        if obj is not None:
            bpy.context.collection.objects.link(obj)

    armature = None
    for obj in bpy.context.scene.objects:
        if obj.type == "ARMATURE":
            armature = obj
            break
    if armature is None:
        raise RuntimeError("No armature found in character blend")
    return armature


def create_empty(name, location=(0, 0, 0)):
    bpy.ops.object.empty_add(type="SPHERE", radius=0.05, location=location)
    e = bpy.context.active_object
    e.name = name
    return e


def add_ik_constraint(armature, bone_name, target, pole_target=None, chain_count=2, pole_angle=math.radians(-90)):
    pbone = armature.pose.bones.get(bone_name)
    if pbone is None:
        print(f"  WARN: bone not found: {bone_name}")
        return None
    ik = pbone.constraints.new("IK")
    ik.target = target
    ik.chain_count = chain_count
    if pole_target is not None:
        ik.pole_target = pole_target
        ik.pole_angle = pole_angle
    ik.use_tail = True
    return ik


def add_damped_track(armature, bone_name, target, track_axis="TRACK_Y"):
    pbone = armature.pose.bones.get(bone_name)
    if pbone is None:
        print(f"  WARN: bone not found: {bone_name}")
        return None
    c = pbone.constraints.new("DAMPED_TRACK")
    c.target = target
    c.track_axis = track_axis
    return c


def setup_targets_and_constraints(armature):
    """Create empties and add Damped Track constraints to each bone segment.
    Each parent bone aims its Y-axis at the corresponding child landmark empty."""
    targets = {}
    # Map: empty name → drives bone's track direction
    keys = [
        "hips_pos", "spine_target", "head_target",
        # Arms — each bone tracks its DISTAL landmark
        "l_elbow", "l_wrist",
        "r_elbow", "r_wrist",
        # Legs
        "l_knee", "l_ankle",
        "r_knee", "r_ankle",
    ]
    for key in keys:
        targets[key] = create_empty(f"tgt_{key}")

    # Hip bone — Copy Location from hips_pos empty
    pbone = armature.pose.bones.get(f"{PREFIX}Hips")
    if pbone is not None:
        c = pbone.constraints.new("COPY_LOCATION")
        c.target = targets["hips_pos"]
        c.target_space = "WORLD"
        c.owner_space = "WORLD"

    # Spine chain → track shoulder midpoint
    add_damped_track(armature, f"{PREFIX}Spine", targets["spine_target"], "TRACK_Y")
    add_damped_track(armature, f"{PREFIX}Spine1", targets["spine_target"], "TRACK_Y")
    add_damped_track(armature, f"{PREFIX}Spine2", targets["spine_target"], "TRACK_Y")
    # Neck/Head → track nose
    add_damped_track(armature, f"{PREFIX}Neck", targets["head_target"], "TRACK_Y")
    add_damped_track(armature, f"{PREFIX}Head", targets["head_target"], "TRACK_Y")

    # Arms — each bone tracks the NEXT joint landmark
    add_damped_track(armature, f"{PREFIX}LeftArm", targets["l_elbow"], "TRACK_Y")
    add_damped_track(armature, f"{PREFIX}LeftForeArm", targets["l_wrist"], "TRACK_Y")
    add_damped_track(armature, f"{PREFIX}RightArm", targets["r_elbow"], "TRACK_Y")
    add_damped_track(armature, f"{PREFIX}RightForeArm", targets["r_wrist"], "TRACK_Y")

    # Legs — same logic
    add_damped_track(armature, f"{PREFIX}LeftUpLeg", targets["l_knee"], "TRACK_Y")
    add_damped_track(armature, f"{PREFIX}LeftLeg", targets["l_ankle"], "TRACK_Y")
    add_damped_track(armature, f"{PREFIX}RightUpLeg", targets["r_knee"], "TRACK_Y")
    add_damped_track(armature, f"{PREFIX}RightLeg", targets["r_ankle"], "TRACK_Y")

    return targets


def get_character_scale(armature, sample_landmarks):
    """Scale factor: armature WORLD height / mediapipe pose height."""
    bpy.context.view_layer.update()
    head = armature.data.bones.get(f"{PREFIX}Head")
    foot = armature.data.bones.get(f"{PREFIX}LeftFoot")
    if head is None or foot is None:
        return 1.0
    head_w = armature.matrix_world @ head.head_local
    foot_w = armature.matrix_world @ foot.head_local
    char_h = (head_w - foot_w).length

    if not sample_landmarks:
        return char_h / 1.5
    nose = sample_landmarks[LM["nose"]]
    ankle = sample_landmarks[LM["l_ankle"]]
    mp_h = abs(nose[1] - ankle[1])
    if mp_h < 0.1:
        return char_h / 1.5
    return char_h / mp_h


def drive_targets_per_frame(armature, targets, pose_data, scale, fps, max_duration):
    """Keyframe target empties from MediaPipe landmarks. Everything in WORLD space."""
    frames = pose_data["landmarks"]
    max_frames = int(min(len(frames), max_duration * fps))

    # hip_rest in WORLD space
    bpy.context.view_layer.update()
    hip_rest_local = armature.data.bones[f"{PREFIX}Hips"].head_local.copy()
    hip_rest = armature.matrix_world @ hip_rest_local

    print(f"  driving {max_frames} frames at scale={scale:.3f} hip_rest_world={hip_rest}")

    pole_offset_arms = 0.3  # meters, push pole outward for IK
    pole_offset_legs = 0.3

    for i in range(max_frames):
        f = frames[i]
        lms = f["world"]
        bpy.context.scene.frame_set(i + 1)

        def lm_to_world(idx):
            p = lms[idx]
            return mp_to_blender(p) * scale + hip_rest

        # Hip position
        hip_mid = [(lms[LM["l_hip"]][k] + lms[LM["r_hip"]][k]) / 2 for k in range(4)]
        targets["hips_pos"].location = mp_to_blender(hip_mid) * scale + hip_rest
        targets["hips_pos"].keyframe_insert("location", frame=i + 1)

        # Spine target = shoulder midpoint
        sh_mid = [(lms[LM["l_shoulder"]][k] + lms[LM["r_shoulder"]][k]) / 2 for k in range(4)]
        targets["spine_target"].location = mp_to_blender(sh_mid) * scale + hip_rest
        targets["spine_target"].keyframe_insert("location", frame=i + 1)

        targets["head_target"].location = lm_to_world(LM["nose"])
        targets["head_target"].keyframe_insert("location", frame=i + 1)

        for key, mp_idx in [
            ("l_elbow", "l_elbow"), ("l_wrist", "l_wrist"),
            ("r_elbow", "r_elbow"), ("r_wrist", "r_wrist"),
            ("l_knee", "l_knee"), ("l_ankle", "l_ankle"),
            ("r_knee", "r_knee"), ("r_ankle", "r_ankle"),
        ]:
            targets[key].location = lm_to_world(LM[mp_idx])
            targets[key].keyframe_insert("location", frame=i + 1)

    return max_frames


def bake_armature_animation(armature, frame_start, frame_end):
    """Bake the constraint-driven pose to bone keyframes, then remove constraints."""
    bpy.context.view_layer.objects.active = armature
    armature.select_set(True)
    bpy.ops.object.mode_set(mode="POSE")
    bpy.ops.pose.select_all(action="SELECT")
    bpy.ops.nla.bake(
        frame_start=frame_start,
        frame_end=frame_end,
        only_selected=False,
        visual_keying=True,
        clear_constraints=True,
        clear_parents=False,
        use_current_action=True,
        bake_types={"POSE"},
    )
    bpy.ops.object.mode_set(mode="OBJECT")


def remove_target_empties(targets):
    bpy.ops.object.select_all(action="DESELECT")
    for e in targets.values():
        e.select_set(True)
    bpy.ops.object.delete()


def setup_camera(armature, distance_factor=3.0):
    """Side-on camera (90° to character's facing direction +Y) — full body visible."""
    head_bone = armature.data.bones.get(f"{PREFIX}Head")
    foot_bone = armature.data.bones.get(f"{PREFIX}LeftFoot")

    head_w = armature.matrix_world @ head_bone.head_local
    foot_w = armature.matrix_world @ foot_bone.head_local
    char_h = (head_w - foot_w).length
    if char_h < 0.01:
        char_h = 1.7

    target = (head_w + foot_w) * 0.5
    distance = char_h * distance_factor

    # Side view: camera on +X axis looking at -X direction. Slight elevation.
    bpy.ops.object.camera_add(
        location=(target.x + distance, target.y, target.z + char_h * 0.05),
    )
    cam = bpy.context.active_object
    direction = target - cam.location
    cam.rotation_mode = "QUATERNION"
    cam.rotation_quaternion = direction.to_track_quat("-Z", "Y")
    cam.data.clip_end = max(10000, distance * 10)
    cam.data.lens = 50
    bpy.context.scene.camera = cam
    print(f"  camera (side) dist={distance:.1f} char_h={char_h:.1f}")


def setup_lighting(armature):
    hips = armature.data.bones.get(f"{PREFIX}Hips")
    head = armature.data.bones.get(f"{PREFIX}Head")
    char_h = (armature.matrix_world @ head.head_local - armature.matrix_world @ hips.head_local).length * 2
    if char_h < 0.01:
        char_h = 170
    sun_dist = char_h * 2
    bpy.ops.object.light_add(type="SUN", location=(sun_dist, -sun_dist, sun_dist * 2))
    sun = bpy.context.active_object
    sun.data.energy = 3.0
    bpy.ops.object.light_add(type="AREA", location=(-sun_dist, sun_dist, sun_dist * 1.5))
    fill = bpy.context.active_object
    fill.data.energy = 80.0
    fill.data.size = char_h * 1.5


def render_webm(out_path, fps, frame_end, resolution):
    scene = bpy.context.scene
    try:
        scene.render.engine = "BLENDER_EEVEE_NEXT"
    except TypeError:
        scene.render.engine = "BLENDER_EEVEE"
    scene.render.resolution_x = resolution
    scene.render.resolution_y = resolution
    scene.render.fps = int(fps)
    scene.frame_start = 1
    scene.frame_end = frame_end
    scene.render.image_settings.file_format = "FFMPEG"
    scene.render.ffmpeg.format = "WEBM"
    scene.render.ffmpeg.codec = "WEBM"
    scene.render.ffmpeg.constant_rate_factor = "MEDIUM"
    scene.render.film_transparent = True
    scene.render.image_settings.color_mode = "RGBA"
    scene.render.filepath = out_path
    bpy.ops.render.render(animation=True)


def render_thumbnail(out_path, resolution):
    scene = bpy.context.scene
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGBA"
    scene.render.resolution_x = resolution
    scene.render.resolution_y = resolution
    scene.frame_set(scene.frame_start + (scene.frame_end - scene.frame_start) // 2)
    scene.render.filepath = out_path
    bpy.ops.render.render(write_still=True)


def export_glb(out_path):
    bpy.ops.export_scene.gltf(
        filepath=out_path,
        export_format="GLB",
        export_animations=True,
        export_optimize_animation_size=True,
        export_yup=True,
        export_draco_mesh_compression_enable=True,
        export_draco_mesh_compression_level=6,
    )


def main():
    args = parse_args(sys.argv)

    with open(args.pose, "r") as f:
        pose_data = json.load(f)
    print(f"[load] {args.pose} — {pose_data['frame_count']} frames @ {pose_data['fps']:.1f} fps")

    for p in [args.output_glb, args.output_webm, args.output_png]:
        os.makedirs(os.path.dirname(p), exist_ok=True)

    reset_scene()
    armature = load_character(args.character)
    print(f"[char] armature: {armature.name} ({len(armature.pose.bones)} bones)")

    sample = pose_data["landmarks"][0]["world"] if pose_data["landmarks"] else []
    scale = get_character_scale(armature, sample)

    targets = setup_targets_and_constraints(armature)
    n_frames = drive_targets_per_frame(
        armature, targets, pose_data, scale,
        fps=pose_data["fps"], max_duration=args.max_duration,
    )

    print(f"[bake] {n_frames} frames")
    bake_armature_animation(armature, 1, n_frames)

    remove_target_empties(targets)

    setup_camera(armature)
    setup_lighting(armature)

    print(f"[render] webm → {args.output_webm}")
    render_webm(args.output_webm, pose_data["fps"], n_frames, args.resolution)

    print(f"[render] png → {args.output_png}")
    render_thumbnail(args.output_png, args.resolution)

    print(f"[export] glb → {args.output_glb}")
    export_glb(args.output_glb)

    print("[done]")


if __name__ == "__main__":
    main()
