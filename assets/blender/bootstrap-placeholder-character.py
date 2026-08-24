"""
Bootstrap: cria um personagem placeholder Apex pra testar o pipeline ANTES
de baixar Y-Bot do Mixamo. Roda no Blender headless.

Output: assets/blender/apex-character.blend
Inclui: armature humanoide minimal + skin (cilindros pra corpo/membros) +
materiais Apex paleta (lime+dark) + simple idle animation (60 frames).

Uso:
  blender --background --python assets/blender/bootstrap-placeholder-character.py

Resultado: apex-character.blend funcional pra renderizar via render-template.py
até trocar pelo Y-Bot real customizado.
"""
import bpy
import os

OUTPUT_BLEND = os.path.abspath("assets/blender/apex-character.blend")

# --- Reset scene ---
bpy.ops.wm.read_factory_settings(use_empty=True)

# --- Materials Apex ---
def make_material(name, color, emission=0.0):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes["Principled BSDF"]
    bsdf.inputs["Base Color"].default_value = (*color, 1.0)
    bsdf.inputs["Roughness"].default_value = 0.6
    if emission > 0:
        bsdf.inputs["Emission Color"].default_value = (*color, 1.0)
        bsdf.inputs["Emission Strength"].default_value = emission
    return mat

mat_body = make_material("ApexBody", (0.165, 0.165, 0.188))  # #2a2a30
mat_accent = make_material("ApexAccent", (0.831, 0.961, 0.416), emission=0.3)  # #d4f56a lime

# --- Armature humanoide ---
# Skeleton mínimo: hips → spine → head + L/R legs + L/R arms
bpy.ops.object.armature_add(location=(0, 0, 1.0))
arm_obj = bpy.context.object
arm_obj.name = "ApexRig"
armature = arm_obj.data
armature.name = "ApexRig"

bpy.ops.object.mode_set(mode="EDIT")
ebones = armature.edit_bones

# Remove default bone
ebones.remove(ebones[0])

def add_bone(name, head, tail, parent=None):
    b = ebones.new(name)
    b.head = head
    b.tail = tail
    if parent:
        b.parent = parent
        b.use_connect = (b.head == parent.tail)
    return b

# Core
hips = add_bone("hips", (0, 0, 0.95), (0, 0, 1.10))
spine = add_bone("spine", (0, 0, 1.10), (0, 0, 1.40), parent=hips)
neck = add_bone("neck", (0, 0, 1.40), (0, 0, 1.55), parent=spine)
head = add_bone("head", (0, 0, 1.55), (0, 0, 1.75), parent=neck)

# Arms
l_shoulder = add_bone("l_shoulder", (0.10, 0, 1.42), (0.30, 0, 1.42), parent=spine)
l_upper_arm = add_bone("l_upper_arm", (0.30, 0, 1.42), (0.55, 0, 1.42), parent=l_shoulder)
l_forearm = add_bone("l_forearm", (0.55, 0, 1.42), (0.80, 0, 1.42), parent=l_upper_arm)

r_shoulder = add_bone("r_shoulder", (-0.10, 0, 1.42), (-0.30, 0, 1.42), parent=spine)
r_upper_arm = add_bone("r_upper_arm", (-0.30, 0, 1.42), (-0.55, 0, 1.42), parent=r_shoulder)
r_forearm = add_bone("r_forearm", (-0.55, 0, 1.42), (-0.80, 0, 1.42), parent=r_upper_arm)

# Legs
l_thigh = add_bone("l_thigh", (0.10, 0, 0.95), (0.10, 0, 0.50), parent=hips)
l_shin = add_bone("l_shin", (0.10, 0, 0.50), (0.10, 0, 0.05), parent=l_thigh)
r_thigh = add_bone("r_thigh", (-0.10, 0, 0.95), (-0.10, 0, 0.50), parent=hips)
r_shin = add_bone("r_shin", (-0.10, 0, 0.50), (-0.10, 0, 0.05), parent=r_thigh)

bpy.ops.object.mode_set(mode="OBJECT")

# --- Mesh corpo (primitives parented to bones) ---
def add_cylinder(name, location, scale, parent_bone, material):
    bpy.ops.mesh.primitive_cylinder_add(radius=0.5, depth=1.0, location=location)
    obj = bpy.context.object
    obj.name = name
    obj.scale = scale
    obj.data.materials.append(material)
    # Parent to armature, type "BONE" to attach to specific bone
    obj.parent = arm_obj
    obj.parent_type = "BONE"
    obj.parent_bone = parent_bone
    return obj

# Torso
torso = add_cylinder("torso", (0, 0, 1.25), (0.18, 0.10, 0.30), "spine", mat_body)
# Hips block (smaller)
hips_mesh = add_cylinder("hips_mesh", (0, 0, 1.0), (0.16, 0.10, 0.10), "hips", mat_body)
# Head sphere
bpy.ops.mesh.primitive_uv_sphere_add(radius=0.13, location=(0, 0, 1.65))
head_mesh = bpy.context.object
head_mesh.name = "head_mesh"
head_mesh.data.materials.append(mat_accent)
head_mesh.parent = arm_obj
head_mesh.parent_type = "BONE"
head_mesh.parent_bone = "head"

# Arms (4 cylinders)
add_cylinder("l_arm_upper", (0.42, 0, 1.42), (0.04, 0.04, 0.14), "l_upper_arm", mat_body)
add_cylinder("l_arm_lower", (0.67, 0, 1.42), (0.04, 0.04, 0.14), "l_forearm", mat_accent)
add_cylinder("r_arm_upper", (-0.42, 0, 1.42), (0.04, 0.04, 0.14), "r_upper_arm", mat_body)
add_cylinder("r_arm_lower", (-0.67, 0, 1.42), (0.04, 0.04, 0.14), "r_forearm", mat_accent)

# Legs (4 cylinders)
add_cylinder("l_leg_upper", (0.10, 0, 0.72), (0.05, 0.05, 0.22), "l_thigh", mat_body)
add_cylinder("l_leg_lower", (0.10, 0, 0.27), (0.05, 0.05, 0.22), "l_shin", mat_accent)
add_cylinder("r_leg_upper", (-0.10, 0, 0.72), (0.05, 0.05, 0.22), "r_thigh", mat_body)
add_cylinder("r_leg_lower", (-0.10, 0, 0.27), (0.05, 0.05, 0.22), "r_shin", mat_accent)

# --- Simple idle animation (subtle breathing) ---
scene = bpy.context.scene
scene.frame_start = 1
scene.frame_end = 60
scene.render.fps = 24

bpy.context.view_layer.objects.active = arm_obj
bpy.ops.object.mode_set(mode="POSE")

pbones = arm_obj.pose.bones

# Spine sutil up/down
for frame, scale_z in [(1, 1.0), (30, 1.05), (60, 1.0)]:
    scene.frame_set(frame)
    pbones["spine"].scale.z = scale_z
    pbones["spine"].keyframe_insert(data_path="scale", index=2)

# Brazo direito subindo levemente (gestura idle)
for frame, rot in [(1, 0.0), (15, -0.2), (45, 0.0), (60, 0.0)]:
    scene.frame_set(frame)
    pbones["r_upper_arm"].rotation_mode = "XYZ"
    pbones["r_upper_arm"].rotation_euler.y = rot
    pbones["r_upper_arm"].keyframe_insert(data_path="rotation_euler", index=1)

bpy.ops.object.mode_set(mode="OBJECT")
scene.frame_set(1)

# --- Save ---
os.makedirs(os.path.dirname(OUTPUT_BLEND), exist_ok=True)
bpy.ops.wm.save_as_mainfile(filepath=OUTPUT_BLEND)
print(f"[bootstrap] Saved placeholder Apex character → {OUTPUT_BLEND}")
print(f"[bootstrap] Bones: {len(armature.bones)}, frames: {scene.frame_end}")
