export interface PanelConfig {
  // If color is null/undefined, the model's authored material/color will be used
  color?: string | null;
  texture: string | null;
}

export interface LogoConfig {
  url: string;
  position: { x: number; y: number; z: number };
  scale: number;
  rotation: number;
}

export interface GarmentConfig {
  body: PanelConfig;
  sleeves: PanelConfig;
  neckTrim: PanelConfig;
  logo: LogoConfig | null;
  variant: string;
  // optional podium color for scene presentation
  podiumColor?: string;
  // size selection
  size?: string;
  // optional measurements
  measurements?: {
    // common body measurements (all optional)
    bust?: number;
    chest?: number;
    waist?: number;
    hips?: number;
    neck?: number;
    sleeveLength?: number;
    length?: number; // full length
    shoulderWidth?: number;
    // units for measurements (defaults to cm if omitted)
    unit?: 'cm' | 'in';
    // free-form notes (e.g., "extra room in hips")
    notes?: string;
  };
}

export interface GarmentModel {
  url: string;
  panels: {
    body: string[]; // Mesh names for body panel
    sleeves: string[]; // Mesh names for sleeves panel
    neckTrim: string[]; // Mesh names for neck trim panel
  };
  materialIds: {
    [key: string]: string; // Map mesh names to material IDs
  };
  // Optional per-model list of mesh names (or substrings) to hide when showBody=false
  hideMeshes?: string[];
}
