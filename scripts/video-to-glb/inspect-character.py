"""
Inspect apex-character.blend — list armatures + bone names.
Run via: blender --background apex-character.blend --python inspect-character.py
"""
import bpy

for obj in bpy.data.objects:
    print(f"OBJ: {obj.name} ({obj.type})")
    if obj.type == "ARMATURE":
        armature = obj.data
        print(f"  Armature: {armature.name}")
        print(f"  Bones ({len(armature.bones)}):")
        for bone in armature.bones:
            parent = bone.parent.name if bone.parent else "—"
            print(f"    {bone.name:40s} (parent: {parent})")
