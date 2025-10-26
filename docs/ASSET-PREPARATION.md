# GLB Asset Preparation Guide

## Requirements for Garment Models

### 1. Model Structure
Your GLB files must follow this structure:

\`\`\`
garment.glb
├── Body_Mesh (or multiple meshes)
├── Sleeves_Left_Mesh
├── Sleeves_Right_Mesh
├── NeckTrim_Mesh
└── Logo_Placeholder (optional)
\`\`\`

**Naming Convention:**
- Use clear, descriptive names for each mesh
- Group related meshes with prefixes (e.g., `Body_Front`, `Body_Back`)
- Avoid special characters and spaces

### 2. UV Mapping
- Each panel must have clean, non-overlapping UVs
- UV islands should be properly packed (0-1 space)
- Maintain consistent texel density across panels
- Use UV layout for easy texture application

### 3. Material Setup
- Use PBR materials (Metallic-Roughness workflow)
- Each panel should have a unique material slot
- Material names should match mesh names for easy identification
- Base color should be neutral (white or light gray)

### 4. Optimization Requirements

**Polygon Count:**
- Target: 10,000-30,000 triangles per garment
- Maximum: 50,000 triangles
- Use LOD (Level of Detail) if exceeding limits

**Texture Resolution:**
- Base Color: 2048x2048 (max 4096x4096)
- Normal/Roughness: 1024x1024
- Use texture atlases when possible

**File Size:**
- Target: < 5MB per GLB (uncompressed)
- Use Draco compression (reduces to ~500KB-1MB)

## Compression Guide

### Using Blender (Free)

1. **Install glTF-Blender-IO addon** (included in Blender 2.8+)

2. **Export Settings:**
   \`\`\`
   Format: glTF Binary (.glb)
   ✓ Remember Export Settings
   ✓ Apply Modifiers
   ✓ UVs
   ✓ Normals
   ✓ Draco mesh compression
     - Compression level: 10
     - Position quantization: 14
     - Normal quantization: 10
     - Texcoord quantization: 12
   \`\`\`

3. **Before Export:**
   - Apply all transforms (Ctrl+A)
   - Remove unused materials
   - Delete hidden objects
   - Merge duplicate vertices

### Using gltf-pipeline (Command Line)

\`\`\`bash
# Install
npm install -g gltf-pipeline

# Compress GLB
gltf-pipeline -i input.glb -o output.glb -d

# With custom Draco settings
gltf-pipeline -i input.glb -o output.glb -d \
  --draco.compressionLevel=10 \
  --draco.quantizePositionBits=14
\`\`\`

### Using Online Tools

**glTF Viewer + Exporter:**
- https://gltf-viewer.donmccurdy.com/
- Upload GLB → Export with Draco compression

**Gestaltor:**
- https://gestaltor.io/
- Drag & drop GLB → Optimize → Download

## Texture Optimization

### Compression Tools

**Basis Universal (Recommended):**
\`\`\`bash
# Install
npm install -g basisu

# Compress texture
basisu -mipmap -y_flip input.png -output_file output.basis

# For web use
basisu -ktx2 input.png -output_file output.ktx2
\`\`\`

**ImageMagick (Quick resize):**
\`\`\`bash
# Resize to 2048x2048
magick input.png -resize 2048x2048 output.png

# Compress JPEG
magick input.png -quality 85 output.jpg
\`\`\`

### Texture Atlas Creation

Combine multiple textures into one atlas to reduce draw calls:

\`\`\`
[Body] [Sleeves]
[Trim] [Logo  ]
\`\`\`

Update UVs accordingly in your 3D software.

## Validation Checklist

Before uploading GLB files:

- [ ] Model displays correctly in glTF Viewer
- [ ] All materials are PBR-compliant
- [ ] UVs are within 0-1 range
- [ ] No missing textures
- [ ] File size < 5MB (uncompressed) or < 1MB (compressed)
- [ ] Mesh names follow naming convention
- [ ] No unnecessary animations or cameras
- [ ] Proper scale (1 unit = 1 meter recommended)
- [ ] Origin point at model center/base

## Example Panel Configuration

Once you provide your GLB files, update this configuration:

\`\`\`typescript
// lib/garment-models.ts
export const GARMENT_MODELS = {
  hoodie: {
    url: '/models/hoodie.glb',
    panels: {
      body: ['Body_Front', 'Body_Back'],
      sleeves: ['Sleeve_Left', 'Sleeve_Right'],
      neckTrim: ['Hood_Inner', 'Hood_Outer'],
    },
    materialIds: {
      'Body_Front': 'material_body',
      'Body_Back': 'material_body',
      'Sleeve_Left': 'material_sleeves',
      'Sleeve_Right': 'material_sleeves',
      'Hood_Inner': 'material_trim',
      'Hood_Outer': 'material_trim',
    }
  }
}
\`\`\`

## Next Steps

1. **Prepare your GLB files** following this guide
2. **Compress using Draco** (reduces size by 70-90%)
3. **Upload to Google Drive** and share the link
4. **Provide mesh naming documentation** if different from examples
5. We'll integrate the models and configure panel mappings

## Tools Reference

- **Blender**: https://www.blender.org/ (Free 3D software)
- **gltf-pipeline**: https://github.com/CesiumGS/gltf-pipeline
- **Basis Universal**: https://github.com/BinomialLLC/basis_universal
- **glTF Viewer**: https://gltf-viewer.donmccurdy.com/
- **Draco Compression**: https://google.github.io/draco/
