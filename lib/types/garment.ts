export interface PanelConfig {
  color: string;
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
