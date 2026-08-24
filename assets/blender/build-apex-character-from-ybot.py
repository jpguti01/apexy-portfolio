"""
Importa Y-Bot.fbx (Mixamo) e aplica paleta Apex (lime + dark) nos materiais.
Salva como apex-character.blend (sobrescreve placeholder).

Uso:
  blender --background --python assets/blender/build-apex-character-from-ybot.py
"""
import bpy
import os

YBOT_FBX = os.path.abspath("assets/blender/ybot.fbx")
OUTPUT_BLEND = os.path.abspath("assets/blender/apex-character.blend")

# Reset scene
bpy.ops.wm.read_factory_settings(use_empty=True)

# Import Y-Bot
bpy.ops.import_scene.fbx(filepath=YBOT_FBX)
print(f"[build] Imported Y-Bot from {YBOT_FBX}")

# Apply Apex palette to all materials
APEX_DARK = (0.165, 0.165, 0.188, 1.0)   # #2a2a30
APEX_LIME = (0.831, 0.961, 0.416, 1.0)   # #d4f56a

for mat in bpy.data.materials:
    if not mat.use_nodes:
        mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    if not bsdf:
        continue

    name_lower = mat.name.lower()
    # Mixamo Y-Bot has materials like "Alpha_Body_MAT", "Alpha_Joints_MAT".
    # Body = dark, joints (hands, feet) = lime accent
    if "joint" in name_lower or "alpha_joint" in name_lower:
        bsdf.inputs["Base Color"].default_value = APEX_LIME
        if "Emission Color" in bsdf.inputs:
            bsdf.inputs["Emission Color"].default_value = APEX_LIME
            bsdf.inputs["Emission Strength"].default_value = 0.3
    else:
        bsdf.inputs["Base Color"].default_value = APEX_DARK

    bsdf.inputs["Roughness"].default_value = 0.6
    bsdf.inputs["Metallic"].default_value = 0.0
    print(f"[build] Recolored material: {mat.name}")

# Listar todos os objetos
for obj in bpy.data.objects:
    print(f"[build] Object: {obj.name} ({obj.type})")

# Save
bpy.ops.wm.save_as_mainfile(filepath=OUTPUT_BLEND)
print(f"[build] Saved real Apex character (from Y-Bot) → {OUTPUT_BLEND}")
print(f"[build] Materials: {len(bpy.data.materials)}, objects: {len(bpy.data.objects)}")
