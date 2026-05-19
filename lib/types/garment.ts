export interface PanelConfig {
  textureScale: undefined;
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

// Custom measurements for Quick Fit (basic measurements)
export interface QuickFitMeasurements {
  // Basic Info
  height?: number;
  preferredFit?: 'slim' | 'regular' | 'loose';

  // Upper Body (Quick Fit - simplified)
  bust?: number;
  waist?: number;

  // Lower Body (Quick Fit - simplified)
  hips?: number;

  // Additional
  sleeveLength?: number;
  dressLength?: number;

  // Units and notes
  unit?: 'cm' | 'in';
  notes?: string;
}

// Full Fit measurements (comprehensive)
export interface FullFitMeasurements {
  // Basic Info
  height?: number;
  preferredFit?: 'slim' | 'regular' | 'loose';

  // Upper Body Measurements
  shoulderWidth?: number;
  shoulderToBustPoint?: number;
  bustPointToBustPoint?: number;
  chest?: number; // Full bust
  underbust?: number;
  waist?: number;
  shoulderToWaistFront?: number;
  shoulderToWaistBack?: number;
  armhole?: number;
  sleeveLength?: number;
  bicepCircumference?: number;
  elbowCircumference?: number;
  wristCircumference?: number;
  neckCircumference?: number;

  // Lower Body Measurements
  waistToHip?: number;
  hipCircumference?: number;
  thighCircumference?: number;
  kneeCircumference?: number;
  calfCircumference?: number;
  waistToFloor?: number;
  dressLength?: number; // shoulder to hem

  // Units and custom preferences
  unit?: 'cm' | 'in';
  notes?: string;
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
  // Custom sizing type
  customSizingType?: 'quick-fit' | 'full-fit';
  // optional measurements (supporting both quick and full fit)
  measurements?: QuickFitMeasurements | FullFitMeasurements;
  // pocket option
  pocketOptionId?: string | null;
  pocketOptionName?: string | null;
  // pattern selection (from design_patterns table)
  patternId?: string | null;
  // Keep legacy support
  // legacy support
  addPocket?: boolean;
  // Additional instructions from Customize step
  additionalNotes?: string;
  // Custom file upload (without necessarily applying as texture)
  customFileUrl?: string | null;
  applyCustomFileToModel?: boolean;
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
