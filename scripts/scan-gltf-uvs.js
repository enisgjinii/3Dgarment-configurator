const fs = require('fs');
const path = require('path');

const modelsDir = path.join(__dirname, '..', 'public', 'models');
const files = fs.readdirSync(modelsDir).filter((f) => f.endsWith('.gltf'));

function looksLikeClothName(name) {
  if (!name) return false;
  const s = name.toLowerCase();
  return (
    s.includes('cloth') ||
    s.includes('fabric') ||
    s.includes('bottom') ||
    s.includes('skirt') ||
    s.includes('dress')
  );
}

console.log(
  'filename,clothFound,anyClothPrimitiveHasUV,allClothPrimitivesHaveUV,clothMaterialsHaveBaseColorTexture,suggestedAction',
);

for (const f of files) {
  try {
    const p = path.join(modelsDir, f);
    const raw = fs.readFileSync(p, 'utf8');
    const json = JSON.parse(raw);

    const meshes = json.meshes || [];
    const materials = json.materials || [];

    // find cloth-like meshes by name
    const clothMeshIndices = meshes
      .map((m, i) => ({ m, i }))
      .filter((x) => looksLikeClothName(x.m.name))
      .map((x) => x.i);

    let clothFound = clothMeshIndices.length > 0;

    // fallback: sometimes nodes reference mesh with "Cloth_mesh" in node name -> check nodes
    if (!clothFound && Array.isArray(json.nodes)) {
      for (let ni = 0; ni < json.nodes.length; ni++) {
        const node = json.nodes[ni];
        if (!node) continue;
        if (looksLikeClothName(node.name)) {
          if (typeof node.mesh === 'number') clothMeshIndices.push(node.mesh);
        }
      }
      clothFound = clothMeshIndices.length > 0;
    }

    // If still not found, heuristics: find materials with "FABRIC" or material names used by a mesh primitive whose name or indices look like cloth
    if (!clothFound) {
      // look for material names suggesting fabric and record their indices
      const fabricMaterialIndices = materials
        .map((mat, i) => ({ mat, i }))
        .filter((x) => x.mat && x.mat.name && /fabric|cloth|bottom|dress|skirt/i.test(x.mat.name))
        .map((x) => x.i);

      if (fabricMaterialIndices.length > 0 && Array.isArray(json.meshes)) {
        json.meshes.forEach((mesh, mi) => {
          mesh.primitives &&
            mesh.primitives.forEach((p) => {
              if (typeof p.material === 'number' && fabricMaterialIndices.includes(p.material)) {
                if (!clothMeshIndices.includes(mi)) clothMeshIndices.push(mi);
              }
            });
        });
        clothFound = clothMeshIndices.length > 0;
      }
    }

    let anyClothPrimitiveHasUV = false;
    let allClothPrimitivesHaveUV = true;
    const clothMaterialSet = new Set();

    for (const mi of clothMeshIndices) {
      const mesh = meshes[mi];
      if (!mesh || !mesh.primitives) continue;
      for (const prim of mesh.primitives) {
        const attrs = prim.attributes || {};
        const hasUV = Object.keys(attrs).some(
          (k) => k === 'TEXCOORD_0' || k.startsWith('TEXCOORD'),
        );
        if (hasUV) anyClothPrimitiveHasUV = true;
        else allClothPrimitivesHaveUV = false;

        if (typeof prim.material === 'number') clothMaterialSet.add(prim.material);
      }
    }

    // inspect materials for baseColorTexture
    let clothMaterialsHaveBaseColorTexture = true;
    if (clothMaterialSet.size === 0) clothMaterialsHaveBaseColorTexture = false;
    for (const idx of clothMaterialSet) {
      const mat = materials[idx];
      const has = mat && mat.pbrMetallicRoughness && mat.pbrMetallicRoughness.baseColorTexture;
      if (!has) {
        clothMaterialsHaveBaseColorTexture = false;
        break;
      }
    }

    // suggested action
    let suggested = 'ok';
    if (!clothFound) suggested = 'no-cloth-detected';
    else if (!anyClothPrimitiveHasUV) suggested = 're-uv-or-add-runtime-mapping';
    else if (!clothMaterialsHaveBaseColorTexture)
      suggested = 'wire-runtime-texture-or-export-baseColorTexture';

    console.log(
      [
        f,
        clothFound,
        anyClothPrimitiveHasUV,
        allClothPrimitivesHaveUV,
        clothMaterialsHaveBaseColorTexture,
        suggested,
      ].join(','),
    );
  } catch (err) {
    console.error('ERROR', f, err && err.message);
  }
}
