import * as THREE from 'three';

/**
 * Utility functions for fixing common 3D model rendering issues
 */

export interface ModelFixOptions {
    // Fix materials with incorrect transparency settings
    fixTransparency?: boolean;
    // Fix render order issues between body and garment parts
    fixRenderOrder?: boolean;
    // Fix normals for inside-out meshes
    fixNormals?: boolean;
    // Enable debug logging
    debug?: boolean;
}

/**
 * Automatically fix common rendering issues in 3D models
 */
export function fixModelRenderingIssues(
    model: THREE.Group,
    options: ModelFixOptions = {}
): void {
    const {
        fixTransparency = true,
        fixRenderOrder = true,
        fixNormals = true,
        debug = false,
    } = options;

    if (debug) {
        console.log('Fixing model rendering issues:', model.name || 'unnamed');
    }

    model.traverse((child) => {
        if (!(child instanceof THREE.Mesh)) return;

        const mesh = child as THREE.Mesh;
        const material = mesh.material as THREE.MeshStandardMaterial;

        if (!material) return;

    const childName = child.name?.toLowerCase() || '';
    const isBodyPart = isBodyMesh(childName);
    // Treat everything that is NOT body as garment by default. Some models use
    // generic names (e.g. Object_2, Mesh_0) for clothing meshes which won't
    // match our garment heuristics and would otherwise keep incorrect
    // transparency/depth defaults, causing the body to show through.
    const isGarmentPart = !isBodyPart || isGarmentMesh(childName);

        if (debug) {
            console.log(`Processing mesh: ${child.name}, isBody: ${isBodyPart}, isGarment: ${isGarmentPart}`);
        }

        // Fix transparency issues
        if (fixTransparency) {
            if (isGarmentPart) {
                // Garments should be opaque by default
                const usesAlpha = material.transparent || material.alphaTest > 0 || !!(material as any).alphaMap;
                // If the garment uses alpha, switch to cutout with an opacity mask (alphaTest)
                // so depth writes happen and the body won't bleed through.
                if (usesAlpha) {
                    material.transparent = false; // force opaque pipeline
                    material.alphaTest = Math.max(material.alphaTest ?? 0, 0.5);
                    // Provide a depth pre-pass equivalent via customDepthMaterial respecting the alpha mask
                    const depthMat = new THREE.MeshDepthMaterial({
                        depthPacking: THREE.RGBADepthPacking,
                        alphaTest: material.alphaTest,
                    });
                    (depthMat as any).map = (material as any).map ?? null;
                    (depthMat as any).alphaMap = (material as any).alphaMap ?? null;
                    mesh.customDepthMaterial = depthMat;
                } else {
                    material.transparent = false;
                    material.alphaTest = 0.0;
                }
                material.opacity = 1.0;
                material.depthTest = true;
                material.depthWrite = true;
            } else if (isBodyPart) {
                // Body parts can be transparent for hiding
                material.transparent = true;
                material.depthTest = true;
                // Don't write depth when transparent to avoid z-fighting
                material.depthWrite = material.opacity > 0.99;
            }
        }

        // Fix render order
        if (fixRenderOrder) {
            if (isBodyPart) {
                // Body parts render first (behind garments)
                mesh.renderOrder = -10;
            } else if (isGarmentPart) {
                // Garments render after body parts
                // Use a high renderOrder similar to a "3000+" queue so garments always draw after body
                mesh.renderOrder = 3000;
            }
        }

        // Fix normals for inside-out meshes
        if (fixNormals && mesh.geometry) {
            const geometry = mesh.geometry as THREE.BufferGeometry;

            // Check if normals exist and are valid
            if (!geometry.attributes.normal) {
                geometry.computeVertexNormals();
                if (debug) {
                    console.log(`Computed normals for mesh: ${child.name}`);
                }
            }

            // For garment meshes that might be inside-out, consider double-sided rendering
            if (isGarmentPart && material.side === THREE.FrontSide) {
                // Check if this mesh might need double-sided rendering
                const needsDoubleSided = checkIfNeedsDoubleSided(childName);
                if (needsDoubleSided) {
                    material.side = THREE.DoubleSide;
                    if (debug) {
                        console.log(`Set double-sided rendering for: ${child.name}`);
                    }
                }
            }
        }

        material.needsUpdate = true;
    });
}

/**
 * Check if a mesh name indicates it's a body part
 */
function isBodyMesh(name: string): boolean {
    const bodyPatterns = [
        'body', 'torso', 'skin', 'head', 'face', 'eye', 'eyelash', 'brow',
        'neck', 'chest', 'arm', 'hand', 'finger', 'leg', 'foot', 'toe',
        'shoulder', 'hip', 'thigh', 'calf', 'ankle', 'wrist', 'elbow', 'knee',
        'spine', 'pelvis', 'ribcage', 'skull', 'jaw', 'chin', 'forehead',
        'cheek', 'nose', 'mouth', 'lip', 'ear', 'hair', 'scalp'
    ];

    return bodyPatterns.some(pattern => name.includes(pattern));
}

/**
 * Check if a mesh name indicates it's a garment part
 */
function isGarmentMesh(name: string): boolean {
    const garmentPatterns = [
        'sleeve', 'collar', 'trim', 'hood', 'pocket', 'button', 'zipper',
        'fabric', 'cloth', 'dress', 'shirt', 'pant', 'skirt', 'jacket',
        'coat', 'vest', 'blouse', 'top', 'bottom', 'garment'
    ];

    return garmentPatterns.some(pattern => name.includes(pattern));
}

/**
 * Check if a mesh might need double-sided rendering based on its name
 */
function checkIfNeedsDoubleSided(name: string): boolean {
    const doubleSidedPatterns = [
        'ruffle', 'flounce', 'cape', 'cowl', 'drape', 'flow', 'loose',
        'sheer', 'transparent', 'thin', 'delicate'
    ];

    return doubleSidedPatterns.some(pattern => name.includes(pattern));
}

/**
 * Get diagnostic information about a model's meshes
 */
export function getModelDiagnostics(model: THREE.Group): {
    totalMeshes: number;
    bodyMeshes: string[];
    garmentMeshes: string[];
    unknownMeshes: string[];
    materialIssues: string[];
} {
    const bodyMeshes: string[] = [];
    const garmentMeshes: string[] = [];
    const unknownMeshes: string[] = [];
    const materialIssues: string[] = [];
    let totalMeshes = 0;

    model.traverse((child) => {
        if (!(child instanceof THREE.Mesh)) return;

        totalMeshes++;
        const name = child.name || `unnamed_${totalMeshes}`;
        const lowerName = name.toLowerCase();

        const isBody = isBodyMesh(lowerName);
        const isGarment = !isBody && isGarmentMesh(lowerName);

        if (isBody) {
            bodyMeshes.push(name);
        } else if (isGarment) {
            garmentMeshes.push(name);
        } else {
            unknownMeshes.push(name);
        }

        // Check for material issues
        const material = child.material as THREE.MeshStandardMaterial;
        if (material) {
            const keepVisibleForDepth = material.userData?._keepVisibleForDepth === true;

            // Only flag fully opaque transparent materials for non-body meshes where it will cause
            // render order problems. Body meshes intentionally stay transparent to support the
            // hide animation and depth-only rendering path.
            if (!isBody && material.transparent && material.opacity >= 0.99 && !keepVisibleForDepth) {
                materialIssues.push(`${name}: transparent flag set but opacity is 1.0`);
            }
            if (!material.depthTest) {
                materialIssues.push(`${name}: depth testing disabled`);
            }
        }
    });

    return {
        totalMeshes,
        bodyMeshes,
        garmentMeshes,
        unknownMeshes,
        materialIssues,
    };
}