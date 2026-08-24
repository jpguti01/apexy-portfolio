# Apex Blender Pipeline

Render pipeline pra produzir WebM + GLB + PNG por exercício.

## Pré-requisitos

- Blender 4.x instalado (https://www.blender.org/download/)
- Acesso ao Mixamo Y-Bot rigado (https://www.mixamo.com/)
- ImageMagick ou ffmpeg pra validações ad-hoc (opcional)

## Setup inicial (1×)

### 1. Criar `apex-character.blend`

1. Baixar Mixamo Y-Bot no formato FBX em T-pose (com skin).
2. Abrir Blender, File > Import > FBX, importar o Y-Bot baixado.
3. Selecionar o mesh do personagem. Material > New, nome `ApexBody`.
4. Configurar como Principled BSDF:
   - Base Color: `#2a2a30` (RGB 0.165, 0.165, 0.188)
   - Roughness: 0.6
   - Metallic: 0.0
5. Criar 2º material `ApexAccent` pra elementos lime:
   - Base Color: `#d4f56a` (RGB 0.831, 0.961, 0.416)
   - Emission Color: `#d4f56a`, Emission Strength: 0.2
6. (Opcional) Atribuir slots de material em partes do corpo: peito/braço/perna usando edit mode + face selection.
7. File > Save As > `apex-character.blend` (neste diretório).
8. Commit o arquivo: `git add assets/blender/apex-character.blend`.

### 2. Estruturar pasta de animações Mixamo

Criar `c:\Antigravity\apexy\assets\mixamo\`. Cada animação fica em `<id>.fbx`.
Sugestão de mapeamento (alinhar com `mixamo_animation_id` do CSV):

```
assets/mixamo/
  barbell_bench_press_male.fbx
  barbell_squat.fbx
  barbell_deadlift.fbx
  barbell_hip_thrust.fbx
  dumbbell_curl.fbx
  ...
```

Como obter:
1. https://www.mixamo.com/ → buscar "bench press", "squat", "deadlift", "hip thrust", "biceps curl".
2. Aplicar a animação no Y-Bot (mesmo modelo do personagem).
3. Download > Format `FBX Binary` > Skin: `Without Skin` > Frame: `60`.

⚠ Cuidado de licenciamento: assets do Mixamo são de uso livre comercial pra projetos próprios mas NÃO podem ser redistribuídos. O `.fbx` fica gitignored.

## Rodar render individual (smoke)

```bash
blender --background --python assets/blender/render-template.py -- \
  --character assets/blender/apex-character.blend \
  --animation assets/mixamo/barbell_squat.fbx \
  --output-webm tmp/agachamento-livre/preview.webm \
  --output-glb tmp/agachamento-livre/model.glb \
  --output-png tmp/agachamento-livre/thumb.png
```

Output esperado: 3 arquivos em `tmp/agachamento-livre/`. WebM ~500KB-1MB, GLB ~1-1.5MB, PNG ~30-100KB.

## Rodar batch via orchestrator Node

```bash
node scripts/exercises/render-assets.mjs --all
```

Lê o CSV, renderiza todos os exercícios com `mixamo_animation_id` setado. Idempotente — pula slugs com `preview_url` já no DB.

## Troubleshooting

- **"bpy not available"**: invocar via `blender --background --python ...`, não `python ...`.
- **Asset > 1MB**: ajustar `--resolution 480` ou `--duration 3` no orchestrator.
- **GLB > 1.5MB**: simplificar mesh do Y-Bot via Decimate Modifier (ratio 0.5) no `.blend`.
- **Animação não aplica**: verificar que o FBX e o personagem têm mesma estrutura de rig (Mixamo Y-Bot bone naming).
