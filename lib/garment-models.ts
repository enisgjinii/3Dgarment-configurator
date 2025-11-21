import type { GarmentModel } from './types/garment';
import modelFiles from './model-files.json';

export const GARMENT_MODELS: Record<string, GarmentModel> = {
  default: {
    // Use an existing model file in public/models as the default
    url: '/models/neck-highneck_only.gltf',
    panels: {
      body: ['Body_Mesh', 'Body_Front', 'Body_Back'],
      sleeves: ['Sleeve_Left', 'Sleeve_Right', 'Sleeves_Mesh'],
      neckTrim: ['Neck_Trim', 'Collar_Mesh', 'Hood_Mesh'],
    },
    materialIds: {
      Body_Mesh: 'material_body',
      Body_Front: 'material_body',
      Body_Back: 'material_body',
      Sleeve_Left: 'material_sleeves',
      Sleeve_Right: 'material_sleeves',
      Sleeves_Mesh: 'material_sleeves',
      Neck_Trim: 'material_trim',
      Collar_Mesh: 'material_trim',
      Hood_Mesh: 'material_trim',
    },
    // Per-model explicit hide list (mesh name substrings or exact names)
    hideMeshes: ['eye_l', 'eye_r', 'eyelash_l', 'eyelash_r', 'joint'],
  },
  hoodie: {
    url: '/models/neck-highneck_only.gltf',
    panels: {
      body: ['Hoodie_Body_Front', 'Hoodie_Body_Back'],
      sleeves: ['Hoodie_Sleeve_Left', 'Hoodie_Sleeve_Right'],
      neckTrim: ['Hoodie_Hood_Inner', 'Hoodie_Hood_Outer', 'Hoodie_Drawstring'],
    },
    materialIds: {
      Hoodie_Body_Front: 'material_body',
      Hoodie_Body_Back: 'material_body',
      Hoodie_Sleeve_Left: 'material_sleeves',
      Hoodie_Sleeve_Right: 'material_sleeves',
      Hoodie_Hood_Inner: 'material_trim',
      Hoodie_Hood_Outer: 'material_trim',
      Hoodie_Drawstring: 'material_trim',
    },
    hideMeshes: ['eye_l', 'eye_r', 'eyelash_l', 'eyelash_r', 'joint'],
  },
  tshirt: {
    url: '/models/neck-tube_only.gltf',
    panels: {
      body: ['Tshirt_Body_Front', 'Tshirt_Body_Back'],
      sleeves: ['Tshirt_Sleeve_Left', 'Tshirt_Sleeve_Right'],
      neckTrim: ['Tshirt_Collar'],
    },
    materialIds: {
      Tshirt_Body_Front: 'material_body',
      Tshirt_Body_Back: 'material_body',
      Tshirt_Sleeve_Left: 'material_sleeves',
      Tshirt_Sleeve_Right: 'material_sleeves',
      Tshirt_Collar: 'material_trim',
    },
    hideMeshes: ['eye_l', 'eye_r', 'eyelash_l', 'eyelash_r', 'joint'],
  },
};

// All available model files (dynamically generated from filenames)
export const ALL_MODEL_FILES = [
  // This would be generated from the directory, but for now listing some
  'neck-vneck_sleeve-flounce_skirt-maxifullcircle.gltf',
  'neck-jewel_sleeve-sleeveless_skirt-draped.gltf',
  // ... add more or generate dynamically
];

// For simplicity, let's define categories based on parsing
export interface CategorizedModel {
  filename: string;
  neck: string;
  sleeve: string;
  skirt?: string;
  isTopOnly: boolean;
}

export function parseModelFilename(filename: string): CategorizedModel | null {
  const parts = filename.replace('.gltf', '').replace('.gltf', '').split('_');
  if (parts.length < 2) return null;

  const neck = parts.find((p) => p.startsWith('neck-'))?.replace('neck-', '') || '';
  const sleeve = parts.find((p) => p.startsWith('sleeve-'))?.replace('sleeve-', '') || '';
  const skirt = parts.find((p) => p.startsWith('skirt-'))?.replace('skirt-', '');

  return {
    filename,
    neck,
    sleeve,
    skirt,
    isTopOnly: !skirt || skirt === 'only',
  };
}

export function getCategorizedModels(): Record<string, CategorizedModel[]> {
  const categories: Record<string, CategorizedModel[]> = {
    All: [],
    Necks: [],
    Sleeves: [],
    Skirts: [],
  };

  modelFiles.forEach((file: string) => {
    const parsed = parseModelFilename(file);
    if (parsed) {
      categories['All'].push(parsed);
      if (parsed.neck) categories['Necks'].push(parsed);
      if (parsed.sleeve) categories['Sleeves'].push(parsed);
      if (parsed.skirt && !parsed.isTopOnly) categories['Skirts'].push(parsed);
    }
  });

  return categories;
}

// Helper to get available model variants
export function getAvailableModels(): string[] {
  return Object.keys(GARMENT_MODELS);
}

// Helper to validate if a model exists
export function isValidModel(key: string): boolean {
  return key in GARMENT_MODELS;
}

// Dynamic model progression for step-by-step building
export interface ModelProgression {
  step: number;
  description: string;
  modelFilename: string;
}

// Generate progressive models based on user selections
export function generateModelProgression(
  neck: string,
  sleeve: string,
  skirt: string,
): ModelProgression[] {
  const neckPart = toFilename(neck);
  const sleevePart = toFilename(sleeve);
  const skirtPart = toFilename(skirt);

  const progression: ModelProgression[] = [
    {
      step: 1,
      description: 'Avatar/Base',
      modelFilename: `neck-${neckPart}_only.gltf`,
    },
    {
      step: 2,
      description: 'Top Only',
      modelFilename: `neck-${neckPart}_sleeve-sleeveless_only.gltf`,
    },
    {
      step: 3,
      description: 'Top with Sleeves',
      modelFilename: `neck-${neckPart}_sleeve-${sleevePart}_only.gltf`,
    },
    {
      step: 4,
      description: 'Complete Garment',
      modelFilename: `neck-${neckPart}_sleeve-${sleevePart}_skirt-${skirtPart}.gltf`,
    },
  ];

  return progression;
}

// Helper function to convert display names to filename format
function toFilename(name: string): string {
  return name.toLowerCase().replace(/[^a-z0-9]/g, '-');
}
