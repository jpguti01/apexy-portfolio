"""
Apex Exercise Asset Render Template — Blender 4.x

CLI usage (via Blender):

  blender --background --python render-template.py -- \
    --character assets/blender/apex-character.blend \
    --animation assets/mixamo/<id>.fbx \
    --output-webm tmp/<slug>/preview.webm \
    --output-glb tmp/<slug>/model.glb \
    --output-png tmp/<slug>/thumb.png \
    --duration 4 \
    --resolution 640

Outputs WebM (VP9, transparent), GLB (interactive), PNG (first-frame thumbnail).

Args after `--` separator are parsed by this script (not Blender).
"""
import sys
import os
import argparse

try:
    import bpy
except ImportError:
    print("ERROR: bpy not available. Run via 'blender --background --python ...'.", file=sys.stderr)
    sys.exit(1)


def parse_args(argv):
    # Blender passes its own args before "--"; ours come after.
    if "--" in argv:
        argv = argv[argv.index("--") + 1:]
    else:
        argv = []
    p = argparse.ArgumentParser()
    p.add_argument("--character", required=True)
    p.add_argument("--animation", required=False, default=None,
                   help="FBX file com animação. Se omitido, renderiza character estático (T-pose).")
    p.add_argument("--output-webm", required=True)
    p.add_argument("--output-glb", required=True)
    p.add_argument("--output-png", required=True)
    p.add_argument("--duration", type=float, default=4.0)
    p.add_argument("--resolution", type=int, default=640)
    p.add_argument("--fps", type=int, default=24)
    return p.parse_args(argv)


def reset_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def load_character(blend_path):
    if not os.path.exists(blend_path):
        raise FileNotFoundError(f"Character blend not found: {blend_path}")
    with bpy.data.libraries.load(blend_path, link=False) as (data_from, data_to):
        data_to.objects = data_from.objects
        data_to.materials = data_from.materials
        data_to.armatures = data_from.armatures
    for obj in data_to.objects:
        if obj is not None:
            bpy.context.collection.objects.link(obj)


def load_animation_fbx(fbx_path):
    if not os.path.exists(fbx_path):
        raise FileNotFoundError(f"Animation FBX not found: {fbx_path}")
    bpy.ops.import_scene.fbx(filepath=fbx_path, use_anim=True, anim_offset=0)


def setup_camera_three_quarter(distance=3.5, height=1.4):
    bpy.ops.object.camera_add(location=(distance * 0.7, -distance * 0.7, height), rotation=(1.3, 0, 0.785))
    cam = bpy.context.active_object
    bpy.context.scene.camera = cam


def setup_lighting():
    bpy.ops.object.light_add(type="SUN", location=(2, -2, 4))
    sun = bpy.context.active_object
    sun.data.energy = 3.0
    bpy.ops.object.light_add(type="AREA", location=(-2, 2, 3))
    fill = bpy.context.active_object
    fill.data.energy = 80.0
    fill.data.size = 3.0


def render_webm(out_path, duration, resolution, fps):
    scene = bpy.context.scene
    # Blender 4.2+ renamed EEVEE → EEVEE_NEXT. Fallback se nome antigo (3.x).
    try:
        scene.render.engine = "BLENDER_EEVEE_NEXT"
    except TypeError:
        scene.render.engine = "BLENDER_EEVEE"
    scene.render.resolution_x = resolution
    scene.render.resolution_y = resolution
    scene.render.fps = fps
    scene.frame_start = 1
    scene.frame_end = int(duration * fps)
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
    # Export with Draco mesh compression — reduz GLB ~50-80% sem perda visual.
    bpy.ops.export_scene.gltf(
        filepath=out_path,
        export_format="GLB",
        export_animations=True,
        export_optimize_animation_size=True,
        export_yup=True,
        export_draco_mesh_compression_enable=True,
        export_draco_mesh_compression_level=6,
        export_draco_position_quantization=14,
        export_draco_normal_quantization=10,
        export_draco_texcoord_quantization=12,
    )


def main():
    args = parse_args(sys.argv)
    os.makedirs(os.path.dirname(args.output_webm), exist_ok=True)
    os.makedirs(os.path.dirname(args.output_glb), exist_ok=True)
    os.makedirs(os.path.dirname(args.output_png), exist_ok=True)

    reset_scene()
    load_character(args.character)
    if args.animation:
        load_animation_fbx(args.animation)
    setup_camera_three_quarter()
    setup_lighting()

    render_webm(args.output_webm, args.duration, args.resolution, args.fps)
    render_thumbnail(args.output_png, args.resolution)
    export_glb(args.output_glb)

    print(f"OK | webm={args.output_webm} glb={args.output_glb} png={args.output_png}")


if __name__ == "__main__":
    main()
