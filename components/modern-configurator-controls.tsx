'use client';

import { useState, useEffect, useMemo, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Tooltip, TooltipContent, TooltipTrigger, TooltipProvider } from '@/components/ui/tooltip';
import { ArrowLeft, ArrowRight, Info, Paperclip, Save, ShoppingCart, X } from 'lucide-react';
import type { GarmentConfig } from '@/lib/types/garment';
import { SizeChart } from '@/components/size-chart';
import { useAdminColors } from '@/lib/hooks/use-admin-colors';
import { generateModelProgression, type ModelProgression } from '@/lib/garment-models';
import { SaveDesignModal } from '@/components/save-design-modal';
import { useAvailableModels } from '@/lib/hooks/use-available-models';
import { toFilename, toDisplayName } from '@/lib/utils/model-name-mapping';
import type { DesignPattern } from '@/lib/types/database';
import toast from 'react-hot-toast';

interface ParsedModelSelection {
  neck: string | null;
  sleeve: string | null;
  skirt: string | null;
}

interface ModernConfiguratorControlsProps {
  config: GarmentConfig;
  onChange: (config: GarmentConfig) => void;
  garmentType?: 'dress' | 'co-ord' | null;
  coordBottom?: 'skirt' | 'pants' | null;
  onBack?: () => void;
  currentStep?: number;
  onStepChange?: (step: number) => void;
  isMobileSheet?: boolean;
  onModelChange?: (model: string) => void;
  selectedPocketId?: string | null;
  selectedSizeId?: string | null;
  selectedPatternId?: string | null;
  selectedColorId?: string | null;
  onPocketChange?: (id: string | null) => void;
  onSizeChange?: (id: string | null) => void;
  onPatternChange?: (id: string | null) => void;
  onColorChange?: (id: string | null) => void;
  onPriceChange?: (price: number | null) => void;
  onAddToCart?: () => void;
  selectedModel?: string;
  onSelectionCommitted?: () => void;
}

const STANDARD_SIZES = ['XS', 'S', 'M', 'L', 'XL', 'XXL'];

const DEFAULT_COLOR_OPTIONS = [
  '#FFFFFF',
  '#111827',
  '#DC2626',
  '#B91C1C',
  '#F97316',
  '#FACC15',
  '#16A34A',
  '#0F766E',
  '#2563EB',
  '#7C3AED',
  '#DB2777',
  '#A16207',
];

const FALLBACK_PATTERN_OPTIONS: DesignPattern[] = [
  {
    id: 'fallback-polka-small',
    name: 'Small Polka Dots',
    category: 'pattern',
    texture_url:
      'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNTAiIGhlaWdodD0iNTAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+PGNpcmNsZSBjeD0iMjUiIGN5PSIyNSIgcj0iOCIgZmlsbD0iIzAwMDAwMCIvPjwvc3ZnPg==',
    thumbnail_url:
      'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNTAiIGhlaWdodD0iNTAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+PGNpcmNsZSBjeD0iMjUiIGN5PSIyNSIgcj0iOCIgZmlsbD0iIzAwMDAwMCIvPjwvc3ZnPg==',
    is_active: true,
    price: 0,
    scale: 8,
    created_at: '',
    updated_at: '',
  },
  {
    id: 'fallback-stripes-vertical',
    name: 'Vertical Stripes',
    category: 'pattern',
    texture_url:
      'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAiIGhlaWdodD0iNDAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+PHJlY3QgeD0iMCIgeT0iMCIgd2lkdGg9IjIwIiBoZWlnaHQ9IjQwIiBmaWxsPSIjMDAwMDAwIi8+PC9zdmc+',
    thumbnail_url:
      'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAiIGhlaWdodD0iNDAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+PHJlY3QgeD0iMCIgeT0iMCIgd2lkdGg9IjIwIiBoZWlnaHQ9IjQwIiBmaWxsPSIjMDAwMDAwIi8+PC9zdmc+',
    is_active: true,
    price: 0,
    scale: 6,
    created_at: '',
    updated_at: '',
  },
  {
    id: 'fallback-stripes-horizontal',
    name: 'Horizontal Stripes',
    category: 'pattern',
    texture_url:
      'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAiIGhlaWdodD0iNDAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+PHJlY3QgeD0iMCIgeT0iMCIgd2lkdGg9IjQwIiBoZWlnaHQ9IjIwIiBmaWxsPSIjMDAwMDAwIi8+PC9zdmc+',
    thumbnail_url:
      'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAiIGhlaWdodD0iNDAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+PHJlY3QgeD0iMCIgeT0iMCIgd2lkdGg9IjQwIiBoZWlnaHQ9IjIwIiBmaWxsPSIjMDAwMDAwIi8+PC9zdmc+',
    is_active: true,
    price: 0,
    scale: 6,
    created_at: '',
    updated_at: '',
  },
];

const SIZE_CHART = {
  XS: { bust: '32-33"', waist: '24-25"', hips: '34-35"' },
  S: { bust: '34-35"', waist: '26-27"', hips: '36-37"' },
  M: { bust: '36-37"', waist: '28-29"', hips: '38-39"' },
  L: { bust: '38-40"', waist: '30-32"', hips: '40-42"' },
  XL: { bust: '42-44"', waist: '34-36"', hips: '44-46"' },
  XXL: { bust: '46-48"', waist: '38-40"', hips: '48-50"' },
};

function getEffectivePatternScale(pattern: DesignPattern): number {
  if (Number.isFinite(pattern.scale) && pattern.scale > 1) {
    return pattern.scale;
  }

  const searchablePatternText = `${pattern.name} ${pattern.category} ${pattern.texture_url}`.toLowerCase();

  if (searchablePatternText.includes('polka') || searchablePatternText.includes('dot')) {
    return 8;
  }

  if (
    searchablePatternText.includes('stripe') ||
    searchablePatternText.includes('check') ||
    searchablePatternText.includes('pattern')
  ) {
    return 6;
  }

  return 3;
}

// COLORS constant removed as it was unused (using adminColors)

const parseModelSelection = (modelFilename?: string): ParsedModelSelection => {
  if (!modelFilename) {
    return { neck: null, sleeve: null, skirt: null };
  }

  const normalized = modelFilename.replace(/\.gltf$/i, '').replace(/_only$/i, '');
  const neckMatch = normalized.match(/(?:^|_)neck-([^_]+)/i);
  const sleeveMatch = normalized.match(/(?:^|_)sleeve-([^_]+)/i);
  const skirtMatch = normalized.match(/(?:^|_)skirt-([^_]+)/i);

  return {
    neck: neckMatch?.[1] ?? null,
    sleeve: sleeveMatch?.[1] ?? null,
    skirt: skirtMatch?.[1] ?? null,
  };
};

export function ModernConfiguratorControls({
  config,
  onChange,
  garmentType,
  coordBottom,
  onBack,
  currentStep: externalStep,
  onStepChange: externalStepChange,
  isMobileSheet = false,
  onModelChange,
  selectedPocketId,
  selectedSizeId,
  selectedPatternId,
  selectedColorId,
  onPocketChange,
  onSizeChange,
  onPatternChange,
  // onColorChange, // unused
  onPriceChange,
  onAddToCart,
  selectedModel,
  onSelectionCommitted,
}: ModernConfiguratorControlsProps) {
  type CustomMeasurementsState = {
    bust: string;
    waist: string;
    hips: string;
    shoulderWidth: string;
    sleeveLength: string;
    dressLength: string;
    unit: 'cm' | 'in';
  };

  const toNumberOrUndefined = (value: string) => {
    if (value === '') return undefined;
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : undefined;
  };

  const { loading, getAllNecks, getAllSleeves, getAllSkirts } = useAvailableModels();
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  const [internalStep, setInternalStep] = useState(1);
  const currentStep = externalStep ?? internalStep;
  const setCurrentStep = externalStepChange ?? setInternalStep;
  
  // Scroll to top when step changes
  useEffect(() => {
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [currentStep]);

  const [selectedNeck, setSelectedNeck] = useState<string | null>(null);
  const [selectedSleeve, setSelectedSleeve] = useState<string | null>(null);
  const [selectedSkirt, setSelectedSkirt] = useState<string | null>(null);
  const [selectedColor, setSelectedColor] = useState('#FFFFFF');
  const [showSaveModal, setShowSaveModal] = useState(false);
  const [sizeMode, setSizeMode] = useState<'standard' | 'custom'>('standard');
  const [selectedSize, setSelectedSize] = useState<string>('');
  const [customMeasurements, setCustomMeasurements] = useState<CustomMeasurementsState>({
    bust: '',
    waist: '',
    hips: '',
    shoulderWidth: '',
    sleeveLength: '',
    dressLength: '',
    unit: 'cm',
  });
  const [currentProgressionStep, setCurrentProgressionStep] = useState(4);
  const [modelProgression, setModelProgression] = useState<ModelProgression[]>([]);
  const [additionalNotes, setAdditionalNotes] = useState('');
  const [referenceFileUrl, setReferenceFileUrl] = useState<string | null>(
    config.customFileUrl ?? null,
  );
  const [isUploadingReference, setIsUploadingReference] = useState(false);
  const [pocketOptions, setPocketOptions] = useState<any[]>([]);
  const [loadingPockets, setLoadingPockets] = useState(true);
  const [sizeOptionsDb, setSizeOptionsDb] = useState<any[]>([]);
  const [loadingSizes, setLoadingSizes] = useState(true);
  const [patternOptions, setPatternOptions] = useState<DesignPattern[]>([]);
  const [loadingPatterns, setLoadingPatterns] = useState(true);

  const title = garmentType === 'co-ord' ? `Design Your Co-ord Set` : 'Design Your Dress';

  // All part options (enabled + disabled) with stats from Supabase
  const allNecks = useMemo(() => {
    if (loading) return [];
    return getAllNecks().map((o) => ({ ...o, display: toDisplayName(o.name) }));
  }, [loading, getAllNecks]);
  const allSleeves = useMemo(() => {
    if (loading || !selectedNeck) return [];
    return getAllSleeves(selectedNeck).map((o) => ({ ...o, display: toDisplayName(o.name) }));
  }, [loading, selectedNeck, getAllSleeves]);
  const allSkirts = useMemo(() => {
    if (loading || !selectedNeck || !selectedSleeve) return [];
    return getAllSkirts(selectedNeck, selectedSleeve).map((o) => ({
      ...o,
      display: toDisplayName(o.name),
    }));
  }, [loading, selectedNeck, selectedSleeve, getAllSkirts]);

  const adminColors = useAdminColors();

  useEffect(() => {
    const parsedSelection = parseModelSelection(selectedModel);

    if (parsedSelection.neck) {
      const matchingNeck = allNecks.find((option) => toFilename(option.name) === parsedSelection.neck);
      if (matchingNeck && matchingNeck.name !== selectedNeck) {
        setSelectedNeck(matchingNeck.name);
      }
    }

    if (parsedSelection.sleeve) {
      const matchingSleeve = allSleeves.find(
        (option) => toFilename(option.name) === parsedSelection.sleeve,
      );
      if (matchingSleeve && matchingSleeve.name !== selectedSleeve) {
        setSelectedSleeve(matchingSleeve.name);
      }
    } else if (selectedSleeve) {
      setSelectedSleeve(null);
    }

    if (parsedSelection.skirt) {
      const matchingSkirt = allSkirts.find((option) => toFilename(option.name) === parsedSelection.skirt);
      if (matchingSkirt && matchingSkirt.name !== selectedSkirt) {
        setSelectedSkirt(matchingSkirt.name);
      }
    } else if (selectedSkirt) {
      setSelectedSkirt(null);
    }
  }, [allNecks, allSleeves, allSkirts, selectedModel, selectedNeck, selectedSleeve, selectedSkirt]);

  useEffect(() => {
    const configColor = config.body?.color ?? '#FFFFFF';
    if (configColor !== selectedColor) {
      setSelectedColor(configColor);
    }
  }, [config.body?.color, selectedColor]);

  useEffect(() => {
    const notes = config.additionalNotes ?? '';
    if (notes !== additionalNotes) {
      setAdditionalNotes(notes);
    }
  }, [config.additionalNotes, additionalNotes]);

  useEffect(() => {
    const nextReferenceUrl = config.customFileUrl ?? null;
    if (nextReferenceUrl !== referenceFileUrl) {
      setReferenceFileUrl(nextReferenceUrl);
    }
  }, [config.customFileUrl, referenceFileUrl]);

  useEffect(() => {
    const configSize = config.size ?? '';
    if (configSize !== selectedSize) {
      setSelectedSize(configSize);
    }
  }, [config.size, selectedSize]);

  useEffect(() => {
    const measurements = config.measurements as Record<string, unknown> | undefined;
    if (!measurements) {
      return;
    }

    setCustomMeasurements((prev) => ({
      ...prev,
      bust: measurements.bust != null ? String(measurements.bust) : '',
      waist: measurements.waist != null ? String(measurements.waist) : '',
      hips: measurements.hips != null ? String(measurements.hips) : '',
      shoulderWidth: measurements.shoulderWidth != null ? String(measurements.shoulderWidth) : '',
      sleeveLength: measurements.sleeveLength != null ? String(measurements.sleeveLength) : '',
      dressLength: measurements.dressLength != null ? String(measurements.dressLength) : '',
      unit: measurements.unit === 'in' ? 'in' : 'cm',
    }));
  }, [config.measurements]);

  // Only auto-set sizeMode to custom if measurements exist AND user hasn't manually clicked the button
  const [userSelectedSizeMode, setUserSelectedSizeMode] = useState(false);

  const handleSizeModeChange = (mode: 'standard' | 'custom') => {
    setSizeMode(mode);
    setUserSelectedSizeMode(true);

    if (mode === 'custom') {
      if (onSizeChange) {
        onSizeChange(null);
      }
      onChange({
        ...config,
        size: undefined,
        measurements: {
          ...config.measurements,
          bust: toNumberOrUndefined(customMeasurements.bust),
          waist: toNumberOrUndefined(customMeasurements.waist),
          hips: toNumberOrUndefined(customMeasurements.hips),
          shoulderWidth: toNumberOrUndefined(customMeasurements.shoulderWidth),
          sleeveLength: toNumberOrUndefined(customMeasurements.sleeveLength),
          dressLength: toNumberOrUndefined(customMeasurements.dressLength),
          unit: customMeasurements.unit,
        },
      });
    }
  };

  useEffect(() => {
    if (userSelectedSizeMode) return; // Don't override manual selection
    
    const hasMeasurements = Boolean(config.measurements && Object.keys(config.measurements).length > 0);
    const nextSizeMode = hasMeasurements ? 'custom' : 'standard';
    if (nextSizeMode !== sizeMode) {
      setSizeMode(nextSizeMode);
    }
  }, [config.measurements, sizeMode, userSelectedSizeMode]);

  // Fetch pocket options from database
  useEffect(() => {
    const fetchPockets = async () => {
      try {
        setLoadingPockets(true);
        const res = await fetch('/api/admin/pockets?active=true');
        if (res.ok) {
          const data = await res.json();
          setPocketOptions(data.data || []);
        }
      } catch (error) {
        console.error('Error fetching pocket options:', error);
      } finally {
        setLoadingPockets(false);
      }
    };

    fetchPockets();
  }, []);

  // Fetch size options from database
  useEffect(() => {
    const fetchSizes = async () => {
      try {
        setLoadingSizes(true);
        const res = await fetch('/api/admin/sizes?active=true');
        if (res.ok) {
          const data = await res.json();
          setSizeOptionsDb(data.data || []);
        }
      } catch (error) {
        console.error('Error fetching size options:', error);
      } finally {
        setLoadingSizes(false);
      }
    };

    fetchSizes();
  }, []);

  // Fetch pattern options from database
  useEffect(() => {
    const fetchPatterns = async () => {
      try {
        setLoadingPatterns(true);
        const activeResponse = await fetch('/api/patterns?active=true');
        let activePatterns: DesignPattern[] = [];

        if (activeResponse.ok) {
          const activeData = await activeResponse.json();
          activePatterns = activeData.data || [];
        }

        if (activePatterns.length > 0) {
          setPatternOptions(activePatterns);
          return;
        }

        // Fallback 1: include inactive rows if admin disabled them accidentally.
        const allResponse = await fetch('/api/patterns');
        if (allResponse.ok) {
          const allData = await allResponse.json();
          const allPatterns: DesignPattern[] = allData.data || [];
          if (allPatterns.length > 0) {
            setPatternOptions(allPatterns);
            return;
          }
        }

        // Fallback 2: classic built-in patterns so users always see options.
        setPatternOptions(FALLBACK_PATTERN_OPTIONS);
      } catch (error) {
        console.error('Error fetching pattern options:', error);
        setPatternOptions(FALLBACK_PATTERN_OPTIONS);
      } finally {
        setLoadingPatterns(false);
      }
    };

    fetchPatterns();
  }, []);

  // Update model progression when selections change
  useEffect(() => {
    if (selectedNeck && selectedSleeve && selectedSkirt) {
      const progression = generateModelProgression(selectedNeck, selectedSleeve, selectedSkirt);
      setModelProgression(progression);

      // Auto-select the most complete model (step 4) by default
      if (currentProgressionStep === 4 && onModelChange) {
        onModelChange(progression[3].modelFilename);
      }
    }
  }, [selectedNeck, selectedSleeve, selectedSkirt, onModelChange, currentProgressionStep]);

  // Build model filename from selections and update 3D model progressively
  // Supports partial selections so the user sees immediate feedback (neck -> sleeve -> skirt)
  const updateModel = (neck: string | null, sleeve: string | null, skirt: string | null) => {
    if (!onModelChange || !neck) return;

    const neckPart = toFilename(neck);

    // Neck only selected
    if (!sleeve) {
      const modelFilename = `neck-${neckPart}_only.gltf`;
      onModelChange(modelFilename);
      return;
    }

    const sleevePart = toFilename(sleeve);

    // Neck + sleeve selected (no skirt yet)
    if (!skirt) {
      const modelFilename = `neck-${neckPart}_sleeve-${sleevePart}_only.gltf`;
      onModelChange(modelFilename);
      return;
    }

    const skirtPart = toFilename(skirt);
    const modelFilename = `neck-${neckPart}_sleeve-${sleevePart}_skirt-${skirtPart}.gltf`;
    onModelChange(modelFilename);
  };

  const steps = [
    { n: 1, label: 'Design', active: currentStep === 1 },
    { n: 2, label: 'Customize', active: currentStep === 2 },
    { n: 3, label: 'Size', active: currentStep === 3 },
  ];

  const validateStep = (step: number) => {
    if (step === 1) {
      if (!selectedNeck || !selectedSleeve || (garmentType === 'dress' && !selectedSkirt)) {
        toast.error('Please choose neck, sleeve, and skirt (if applicable) before continuing.');
        return false;
      }
    }

    if (step === 2) {
      if (!selectedColor) {
        toast.error('Please choose a color before continuing.');
        return false;
      }
    }

    if (step === 3) {
      if (sizeMode === 'standard') {
        if (!selectedSize) {
          toast.error('Please select a standard size before completing.');
          return false;
        }
      } else {
        const requiredFields = ['bust', 'waist', 'hips'];
        const missing = requiredFields.filter(
          (f) => !customMeasurements[f as keyof typeof customMeasurements],
        );
        if (missing.length > 0) {
          toast.error('Please complete bust, waist, and hips measurements before continuing.');
          return false;
        }
      }
    }

    return true;
  };

  const handleNext = () => {
    if (currentStep < 3) {
      if (!validateStep(currentStep)) return;
      setCurrentStep(currentStep + 1);
    }
  };

  const handlePrevious = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
    }
  };

  const handleReferenceUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';

    if (!file) return;

    if (file.size > 20 * 1024 * 1024) {
      toast.error('File size exceeds 20MB. Please upload a smaller file.');
      return;
    }

    setIsUploadingReference(true);
    try {
      const { createClient } = await import('@/lib/supabase/client');
      const supabase = createClient();

      const fileExt = file.name.split('.').pop() ?? 'bin';
      const fileName = `${Math.random().toString(36).slice(2)}_${Date.now()}.${fileExt}`;
      const filePath = `references/${fileName}`;

      const { error: uploadError } = await supabase.storage.from('patterns').upload(filePath, file, {
        cacheControl: '3600',
        upsert: false,
      });

      if (uploadError) {
        throw uploadError;
      }

      const { data: publicUrlData } = supabase.storage.from('patterns').getPublicUrl(filePath);
      const publicUrl = publicUrlData.publicUrl;

      const isImageUpload = file.type.startsWith('image/');

      const nextConfig: GarmentConfig = {
        ...config,
        customFileUrl: publicUrl,
      };

      // Treat uploaded image files as custom fabrics and apply instantly.
      if (isImageUpload) {
        nextConfig.patternId = null;
        nextConfig.body = { ...config.body, texture: publicUrl, textureScale: 8 };
        nextConfig.sleeves = { ...config.sleeves, texture: publicUrl, textureScale: 8 };
        nextConfig.neckTrim = { ...config.neckTrim, texture: publicUrl, textureScale: 8 };
      }

      setReferenceFileUrl(publicUrl);
      onChange(nextConfig);
      if (isImageUpload) {
        toast.success('Image uploaded and applied to the garment.');
      } else {
        toast.success('Reference file uploaded successfully.');
      }
    } catch (error) {
      console.error('Reference file upload failed:', error);
      toast.error(error instanceof Error ? error.message : 'Failed to upload reference file');
    } finally {
      setIsUploadingReference(false);
    }
  };

  const handleRemoveReferenceFile = () => {
    setReferenceFileUrl(null);
    onChange({
      ...config,
      customFileUrl: null,
    });
  };

  const applyGarmentColor = (color: string) => {
    setSelectedColor(color);
    onChange({
      ...config,
      body: { ...config.body, color },
      sleeves: { ...config.sleeves, color },
      neckTrim: { ...config.neckTrim, color },
    });
  };

  const renderStepIndicator = () => {
    const stepDescriptions = {
      1: 'Choose your garment style - neck, sleeve, and skirt designs',
      2: 'Customize colors and add special requirements',
      3: 'Select standard size or enter custom measurements',
    };

    return (
      <div className="flex flex-col items-center gap-2">
        {/* Circles and Lines Row */}
        <div className="flex items-center justify-center gap-0">
          {steps.map((step, idx) => (
            <div key={step.n} className="flex items-center">
              {/* Step Circle */}
              <Tooltip>
                <TooltipTrigger asChild>
                  <div
                    className={`w-10 h-10 md:w-12 md:h-12 rounded-full flex items-center justify-center text-base md:text-lg font-semibold transition-colors cursor-pointer ${
                      step.active
                        ? 'bg-gradient-to-r from-purple-500 to-pink-500 text-white'
                        : currentStep > step.n
                          ? 'bg-purple-500/30 text-purple-300'
                          : 'bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    {step.n}
                  </div>
                </TooltipTrigger>
                <TooltipContent side="top" className="max-w-xs">
                  <p className="font-medium">{step.label}</p>
                  <p className="text-xs text-muted-foreground mt-1">
                    {stepDescriptions[step.n as keyof typeof stepDescriptions]}
                  </p>
                </TooltipContent>
              </Tooltip>

              {/* Connector Line */}
              {idx < steps.length - 1 && (
                <div className="w-8 md:w-12 h-0.5 bg-slate-200 dark:bg-slate-700" />
              )}
            </div>
          ))}
        </div>

        {/* Labels Row */}
        <div className="flex items-center justify-center gap-0">
          {steps.map((step, idx) => (
            <div key={step.n} className="flex items-center">
              {/* Step Label */}
              <Tooltip>
                <TooltipTrigger asChild>
                  <span
                    className={`w-10 md:w-12 text-center text-xs md:text-sm font-medium whitespace-nowrap cursor-pointer ${
                      step.active
                        ? 'text-slate-900 dark:text-white'
                        : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {step.label}
                  </span>
                </TooltipTrigger>
                <TooltipContent side="bottom" className="max-w-xs">
                  <p className="font-medium">{step.label}</p>
                  <p className="text-xs text-muted-foreground mt-1">
                    {stepDescriptions[step.n as keyof typeof stepDescriptions]}
                  </p>
                </TooltipContent>
              </Tooltip>

              {/* Spacer for line */}
              {idx < steps.length - 1 && <div className="w-8 md:w-12" />}
            </div>
          ))}
        </div>
      </div>
    );
  };

  const renderStep1Design = () => (
    <div className="space-y-3 md:space-y-6">
      {/* Neck Design (Top/Avatar) */}
      <Card className="bg-slate-50 dark:bg-slate-800/50 border-slate-200 dark:border-slate-700 p-3 md:p-6">
        <div className="flex items-center justify-between mb-3 md:mb-4">
          <Tooltip>
            <TooltipTrigger asChild>
              <h3 className="text-base md:text-lg font-semibold text-slate-900 dark:text-white cursor-help">
                Neck Design
              </h3>
            </TooltipTrigger>
            <TooltipContent side="top" className="max-w-xs">
              <p className="font-medium">Choose Your Neck Style</p>
              <p className="text-xs text-muted-foreground mt-1">
                Select from various neck designs including round neck, V-neck, polo neck, and more
              </p>
            </TooltipContent>
          </Tooltip>
          {selectedNeck && (
            <span className="px-2 md:px-3 py-1 bg-gradient-to-r from-purple-500 to-pink-500 text-white text-xs md:text-sm rounded-full">
              {selectedNeck}
            </span>
          )}
        </div>
        {loading ? (
          <div className="text-center py-8 text-slate-500 dark:text-slate-400">
            <p>Loading available designs...</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-2 md:gap-3">
            {allNecks.map(({ name, isEnabled, display }) => (
              <Tooltip key={name}>
                <TooltipTrigger asChild>
                  <button
                    onClick={() => {
                      if (!isEnabled) return; // disabled design not selectable
                      setSelectedNeck(name);
                      // Reset subsequent selections
                      setSelectedSleeve(null);
                      setSelectedSkirt(null);
                      // Update model to show neck-only immediately
                      updateModel(name, null, null);
                      onSelectionCommitted?.();
                    }}
                    className={`p-2 md:p-3 rounded-lg border transition-all text-xs md:text-sm ${
                      selectedNeck === name
                        ? 'bg-gradient-to-r from-purple-500 to-pink-500 border-purple-500 text-white'
                        : isEnabled
                          ? 'bg-white dark:bg-slate-700/50 border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-300 hover:border-purple-500'
                          : 'bg-slate-100 dark:bg-slate-800/40 border-slate-200 dark:border-slate-700 text-slate-400 dark:text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    {display}
                  </button>
                </TooltipTrigger>
                <TooltipContent side="top" className="max-w-xs">
                  <p className="font-medium">{display}</p>
                  <p className="text-xs text-muted-foreground mt-1">
                    {isEnabled
                      ? 'Click to select this neck design for your garment'
                      : 'Disabled design (admin turned off)'}
                  </p>
                </TooltipContent>
              </Tooltip>
            ))}
          </div>
        )}
      </Card>

      {/* Sleeve Design */}
      <Card className="bg-slate-50 dark:bg-slate-800/50 border-slate-200 dark:border-slate-700 p-3 md:p-6">
        <Tooltip>
          <TooltipTrigger asChild>
            <h3 className="text-base md:text-lg font-semibold text-slate-900 dark:text-white mb-3 md:mb-4 cursor-help">
              Sleeve Design
            </h3>
          </TooltipTrigger>
          <TooltipContent side="top" className="max-w-xs">
            <p className="font-medium">Choose Your Sleeve Style</p>
            <p className="text-xs text-muted-foreground mt-1">
              Select from various sleeve designs including short sleeves, long sleeves, sleeveless,
              and more
            </p>
          </TooltipContent>
        </Tooltip>
        {!selectedNeck ? (
          <div className="text-center py-6 md:py-8 text-slate-500 dark:text-slate-400">
            <p className="mb-2 text-sm md:text-base">Please select a neck design first</p>
          </div>
        ) : allSleeves.length === 0 ? (
          <div className="text-center py-6 md:py-8 text-slate-500 dark:text-slate-400">
            <p className="mb-2 text-sm md:text-base">Loading available sleeves...</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-2 md:gap-3">
            {allSleeves.map(({ name, isEnabled, display }) => (
              <Tooltip key={name}>
                <TooltipTrigger asChild>
                  <button
                    onClick={() => {
                      if (!isEnabled) return;
                      setSelectedSleeve(name);
                      // Reset skirt selection
                      setSelectedSkirt(null);
                      // Update model with neck + sleeve (no skirt yet)
                      updateModel(selectedNeck, name, null);
                      onSelectionCommitted?.();
                    }}
                    className={`p-2 md:p-3 rounded-lg border transition-all text-xs md:text-sm ${
                      selectedSleeve === name
                        ? 'bg-gradient-to-r from-purple-500 to-pink-500 border-purple-500 text-white'
                        : isEnabled
                          ? 'bg-white dark:bg-slate-700/50 border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-300 hover:border-purple-500'
                          : 'bg-slate-100 dark:bg-slate-800/40 border-slate-200 dark:border-slate-700 text-slate-400 dark:text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    {display}
                  </button>
                </TooltipTrigger>
                <TooltipContent side="top" className="max-w-xs">
                  <p className="font-medium">{display}</p>
                  <p className="text-xs text-muted-foreground mt-1">
                    {isEnabled
                      ? 'Click to select this sleeve design for your garment'
                      : 'Disabled design (admin turned off)'}
                  </p>
                </TooltipContent>
              </Tooltip>
            ))}
          </div>
        )}
      </Card>

      {/* Skirt Design (only for dress or co-ord with skirt) */}
      {(garmentType === 'dress' || coordBottom === 'skirt') && (
        <Card className="bg-slate-50 dark:bg-slate-800/50 border-slate-200 dark:border-slate-700 p-3 md:p-6">
          <Tooltip>
            <TooltipTrigger asChild>
              <h3 className="text-base md:text-lg font-semibold text-slate-900 dark:text-white mb-3 md:mb-4 cursor-help">
                Skirt Design
              </h3>
            </TooltipTrigger>
            <TooltipContent side="top" className="max-w-xs">
              <p className="font-medium">Choose Your Skirt Style</p>
              <p className="text-xs text-muted-foreground mt-1">
                Select from various skirt designs including A-line, pencil, flared, and more
              </p>
            </TooltipContent>
          </Tooltip>
          {!selectedNeck || !selectedSleeve ? (
            <div className="text-center py-6 md:py-8 text-slate-500 dark:text-slate-400">
              <p className="mb-2 text-sm md:text-base">
                Please select neck and sleeve designs first
              </p>
            </div>
          ) : allSkirts.length === 0 ? (
            <div className="text-center py-6 md:py-8 text-slate-500 dark:text-slate-400">
              <p className="mb-2 text-sm md:text-base">Loading available skirts...</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2 md:gap-3">
              {allSkirts.map(({ name, isEnabled, display }) => (
                <Tooltip key={name}>
                  <TooltipTrigger asChild>
                    <button
                      onClick={() => {
                        if (!isEnabled) return;
                        setSelectedSkirt(name);
                        updateModel(selectedNeck, selectedSleeve, name);
                        onSelectionCommitted?.();
                      }}
                      className={`p-2 md:p-3 rounded-lg border transition-all text-xs md:text-sm ${
                        selectedSkirt === name
                          ? 'bg-gradient-to-r from-purple-500 to-pink-500 border-purple-500 text-white'
                          : isEnabled
                            ? 'bg-white dark:bg-slate-700/50 border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-300 hover:border-purple-500'
                            : 'bg-slate-100 dark:bg-slate-800/40 border-slate-200 dark:border-slate-700 text-slate-400 dark:text-slate-500 cursor-not-allowed'
                      }`}
                    >
                      {display}
                    </button>
                  </TooltipTrigger>
                  <TooltipContent side="top" className="max-w-xs">
                    <p className="font-medium">{display}</p>
                    <p className="text-xs text-muted-foreground mt-1">
                      {isEnabled
                        ? 'Click to select this skirt design for your garment'
                        : 'Disabled design (admin turned off)'}
                    </p>
                  </TooltipContent>
                </Tooltip>
              ))}
            </div>
          )}
        </Card>
      )}

      {/* Model Progression Viewer */}
      {modelProgression.length > 0 && (
        <Card className="bg-slate-50 dark:bg-slate-800/50 border-slate-200 dark:border-slate-700 p-3 md:p-6">
          <div className="mb-3 md:mb-4">
            <h3 className="text-base md:text-lg font-semibold text-slate-900 dark:text-white mb-2">
              Model Progression
            </h3>
            <p className="text-xs md:text-sm text-slate-600 dark:text-slate-400">
              View your garment being built step by step
            </p>
          </div>

          <div className="space-y-2">
            {modelProgression.map((progression) => (
              <div
                key={progression.step}
                className={`flex items-center justify-between p-2 md:p-3 rounded-lg border cursor-pointer transition-all ${
                  currentProgressionStep === progression.step
                    ? 'bg-gradient-to-r from-purple-500 to-pink-500 text-white border-purple-500'
                    : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 hover:border-purple-300 dark:hover:border-purple-600'
                }`}
                onClick={() => {
                  setCurrentProgressionStep(progression.step);
                  if (onModelChange) {
                    onModelChange(progression.modelFilename);
                  }
                }}
              >
                <div className="flex items-center gap-2 md:gap-3">
                  <div
                    className={`w-6 h-6 md:w-8 md:h-8 rounded-full flex items-center justify-center text-xs md:text-sm font-bold ${
                      currentProgressionStep === progression.step
                        ? 'bg-white text-purple-600'
                        : 'bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {progression.step}
                  </div>
                  <div>
                    <div
                      className={`text-xs md:text-sm font-medium ${
                        currentProgressionStep === progression.step
                          ? 'text-white'
                          : 'text-slate-900 dark:text-white'
                      }`}
                    >
                      {progression.description}
                    </div>
                    <div
                      className={`text-xs opacity-75 ${
                        currentProgressionStep === progression.step
                          ? 'text-white'
                          : 'text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      {progression.modelFilename.replace('.gltf', '').replace(/_/g, ' → ')}
                    </div>
                  </div>
                </div>
                {currentProgressionStep === progression.step && (
                  <div className="w-2 h-2 bg-white rounded-full animate-pulse"></div>
                )}
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );

  const renderStep2Customize = () => (
    <div className="space-y-3 md:space-y-6">
      {/* Color Selection */}
      <Card className="bg-slate-50 dark:bg-slate-800/50 border-slate-200 dark:border-slate-700 p-3 md:p-6">
        <Tooltip>
          <TooltipTrigger asChild>
            <h3 className="text-base md:text-lg font-semibold text-slate-900 dark:text-white mb-3 md:mb-4 cursor-help">
              Color
            </h3>
          </TooltipTrigger>
          <TooltipContent side="top" className="max-w-xs">
            <p className="font-medium">Choose Your Color</p>
            <p className="text-xs text-muted-foreground mt-1">
              Select from available colors to customize your garment
            </p>
          </TooltipContent>
        </Tooltip>
        <div className="grid grid-cols-6 gap-1.5 md:gap-2 mb-3 md:mb-4">
          {((adminColors ?? []).length > 0 ? adminColors : DEFAULT_COLOR_OPTIONS).map((color, index) => (
              <Tooltip key={`${color}-${index}`}>
                <TooltipTrigger asChild>
                  <button
                    type="button"
                    onClick={() => {
                      applyGarmentColor(color);
                      onSelectionCommitted?.();
                    }}
                    className={`relative w-full aspect-square rounded-lg border-2 transition-all ${
                      selectedColor === color
                        ? 'border-white scale-110'
                        : 'border-slate-600 hover:scale-105'
                    }`}
                  >
                    <svg
                      className="w-full h-full rounded-md"
                      viewBox="0 0 100 100"
                      aria-hidden="true"
                    >
                      <rect x="0" y="0" width="100" height="100" fill={color} />
                    </svg>
                    {selectedColor === color && (
                      <div className="absolute inset-0 flex items-center justify-center">
                        <svg
                          className="w-6 h-6 text-white drop-shadow-lg"
                          fill="currentColor"
                          viewBox="0 0 20 20"
                        >
                          <path
                            fillRule="evenodd"
                            d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                            clipRule="evenodd"
                          />
                        </svg>
                      </div>
                    )}
                  </button>
                </TooltipTrigger>
                <TooltipContent side="top" className="max-w-xs">
                  <p className="font-medium">{color}</p>
                  <p className="text-xs text-muted-foreground mt-1">
                    Click to apply this color to your garment
                  </p>
                </TooltipContent>
              </Tooltip>
            ))}
        </div>
        <div className="grid grid-cols-[auto_1fr] items-center gap-2 mb-3 md:mb-4">
          <label className="text-xs md:text-sm font-medium text-slate-700 dark:text-slate-300" htmlFor="custom-color-input">
            Color Picker
          </label>
          <input
            id="custom-color-input"
            type="color"
            value={selectedColor}
            onChange={(e) => {
              applyGarmentColor(e.target.value);
            }}
            onBlur={() => {
              onSelectionCommitted?.();
            }}
            className="h-10 w-full rounded border border-slate-300 dark:border-slate-600 bg-transparent cursor-pointer"
            title="Choose any color"
          />
        </div>
        <div className="flex items-center gap-2 text-xs md:text-sm text-slate-700 dark:text-slate-300">
          <div className="w-5 h-5 md:w-6 md:h-6 rounded border border-slate-300 dark:border-slate-600 overflow-hidden">
            <svg className="w-full h-full" viewBox="0 0 24 24" aria-hidden="true">
              <rect x="0" y="0" width="24" height="24" fill={selectedColor} />
            </svg>
          </div>
          <span>Selected: {selectedColor}</span>
        </div>
      </Card>

      {/* Pattern Selection */}
      <Card className="bg-slate-50 dark:bg-slate-800/50 border-slate-200 dark:border-slate-700 p-3 md:p-6">
        <Tooltip>
          <TooltipTrigger asChild>
            <h3 className="text-base md:text-lg font-semibold text-slate-900 dark:text-white mb-3 md:mb-4 cursor-help">
              Fabric Pattern
            </h3>
          </TooltipTrigger>
          <TooltipContent side="top" className="max-w-xs">
            <p className="font-medium">Choose Pattern</p>
            <p className="text-xs text-muted-foreground mt-1">
              Select a pattern like polka dots or stripes, or keep a solid color finish.
            </p>
          </TooltipContent>
        </Tooltip>

        {loadingPatterns ? (
          <div className="text-center py-6 md:py-8 text-slate-500 dark:text-slate-400">
            <p className="text-sm md:text-base">Loading patterns...</p>
          </div>
        ) : (
          <div className="space-y-2 md:space-y-3">
            <button
              type="button"
              onClick={() => {
                if (onPatternChange) {
                  onPatternChange(null);
                }
                onChange({
                  ...config,
                  patternId: null,
                  body: { ...config.body, texture: null, textureScale: undefined },
                  sleeves: { ...config.sleeves, texture: null, textureScale: undefined },
                  neckTrim: { ...config.neckTrim, texture: null, textureScale: undefined },
                });
                onSelectionCommitted?.();
              }}
              className={`w-full rounded-lg border p-3 text-left transition-all ${
                !selectedPatternId
                  ? 'bg-gradient-to-r from-purple-500 to-pink-500 border-purple-500 text-white'
                  : 'bg-white dark:bg-slate-700/50 border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-300 hover:border-purple-500'
              }`}
            >
              <p className="text-sm md:text-base font-medium">No Pattern (Solid Color)</p>
            </button>

            {patternOptions.length === 0 ? (
              <div className="text-center py-4 text-xs md:text-sm text-slate-500 dark:text-slate-400">
                No patterns available. Add patterns from admin dashboard.
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2 md:gap-3">
                {patternOptions.map((pattern) => {
                  const preview = pattern.thumbnail_url || pattern.texture_url;
                  const isSelected = selectedPatternId === pattern.id;

                  return (
                    <button
                      key={pattern.id}
                      type="button"
                      onClick={() => {
                        const shouldClear = isSelected;
                        const nextPatternId = shouldClear ? null : pattern.id;

                        if (onPatternChange) {
                          onPatternChange(nextPatternId);
                        }

                        const textureScale = shouldClear ? undefined : getEffectivePatternScale(pattern);

                        onChange({
                          ...config,
                          patternId: nextPatternId,
                          body: {
                            ...config.body,
                            texture: shouldClear ? null : pattern.texture_url,
                            textureScale,
                          },
                          sleeves: {
                            ...config.sleeves,
                            texture: shouldClear ? null : pattern.texture_url,
                            textureScale,
                          },
                          neckTrim: {
                            ...config.neckTrim,
                            texture: shouldClear ? null : pattern.texture_url,
                            textureScale,
                          },
                        });
                        onSelectionCommitted?.();
                      }}
                      className={`rounded-lg border p-2 transition-all text-left ${
                        isSelected
                          ? 'bg-gradient-to-r from-purple-500 to-pink-500 border-purple-500 text-white'
                          : 'bg-white dark:bg-slate-700/50 border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-300 hover:border-purple-500'
                      }`}
                    >
                      {preview ? (
                        <img
                          src={preview}
                          alt={pattern.name}
                          className="w-full h-20 md:h-24 rounded-md object-cover mb-2"
                        />
                      ) : (
                        <div className="w-full h-20 md:h-24 rounded-md mb-2 bg-slate-200 dark:bg-slate-600" />
                      )}
                      <p className="text-xs md:text-sm font-medium truncate">{pattern.name}</p>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </Card>

      {/* Add Pockets Option */}
      <Card className="bg-slate-50 dark:bg-slate-800/50 border-slate-200 dark:border-slate-700 p-3 md:p-6">
        <Tooltip>
          <TooltipTrigger asChild>
            <h3 className="text-base md:text-lg font-semibold text-slate-900 dark:text-white mb-3 md:mb-4 cursor-help">
              Pocket Options
            </h3>
          </TooltipTrigger>
          <TooltipContent side="top" className="max-w-xs">
            <p className="font-medium">Add Pockets</p>
            <p className="text-xs text-muted-foreground mt-1">
              Choose from various pocket styles to add functionality to your garment
            </p>
          </TooltipContent>
        </Tooltip>

        {loadingPockets ? (
          <div className="text-center py-6 md:py-8 text-slate-500 dark:text-slate-400">
            <p className="text-sm md:text-base">Loading pocket options...</p>
          </div>
        ) : pocketOptions.length === 0 ? (
          <div className="text-center py-6 md:py-8 text-slate-500 dark:text-slate-400">
            <p className="text-sm md:text-base">No pocket options available</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-2 md:gap-3">
            {pocketOptions.map((pocket) => (
              <Tooltip key={pocket.id}>
                <TooltipTrigger asChild>
                  <button
                    onClick={() => {
                      const nextPocketId = selectedPocketId === pocket.id ? null : pocket.id;
                      if (onPocketChange) {
                        onPocketChange(nextPocketId);
                      }
                      onChange({
                        ...config,
                        pocketOptionId: nextPocketId,
                        pocketOptionName: nextPocketId ? pocket.name : null,
                        addPocket: Boolean(nextPocketId),
                      });
                      onSelectionCommitted?.();
                    }}
                    className={`w-full p-3 md:p-4 rounded-lg border transition-all text-left ${
                      selectedPocketId === pocket.id
                        ? 'bg-gradient-to-r from-purple-500 to-pink-500 border-purple-500 text-white'
                        : 'bg-white dark:bg-slate-700/50 border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-300 hover:border-purple-500'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex-1">
                        <p className="text-sm md:text-base font-medium">{pocket.name}</p>
                        {pocket.description && (
                          <p
                            className={`text-xs mt-1 ${
                              selectedPocketId === pocket.id
                                ? 'text-white/90'
                                : 'text-slate-500 dark:text-slate-400'
                            }`}
                          >
                            {pocket.description}
                          </p>
                        )}
                      </div>
                    </div>
                  </button>
                </TooltipTrigger>
                <TooltipContent side="top" className="max-w-xs">
                  <p className="font-medium">{pocket.name}</p>
                  <p className="text-xs text-muted-foreground mt-1">
                    {pocket.description || 'Click to add this pocket style to your garment'}
                  </p>
                </TooltipContent>
              </Tooltip>
            ))}
          </div>
        )}
      </Card>

      {/* Additional Requirements */}
      <Card className="bg-slate-50 dark:bg-slate-800/50 border-slate-200 dark:border-slate-700 p-3 md:p-6">
        <Tooltip>
          <TooltipTrigger asChild>
            <h3 className="text-base md:text-lg font-semibold text-slate-900 dark:text-white mb-3 md:mb-4 cursor-help">
              Additional Requirements
            </h3>
          </TooltipTrigger>
          <TooltipContent side="top" className="max-w-xs">
            <p className="font-medium">Special Instructions</p>
            <p className="text-xs text-muted-foreground mt-1">
              Add any special requirements, measurements, or notes for your custom garment
            </p>
          </TooltipContent>
        </Tooltip>
        <Textarea
          value={additionalNotes}
          onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => {
            const value = e.target.value;
            setAdditionalNotes(value);
            onChange({
              ...config,
              additionalNotes: value,
            });
          }}
          placeholder="Enter any special requirements or notes..."
          className="bg-white dark:bg-slate-700/50 border-slate-300 dark:border-slate-600 text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-400 min-h-[100px] md:min-h-[120px] text-sm"
        />

        <div className="mt-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs md:text-sm font-medium text-slate-700 dark:text-slate-300">
              Upload Reference Photo / Pattern
            </p>
            <input
              id="reference-upload"
              type="file"
              accept="image/*,.pdf,.ai,.psd"
              className="hidden"
              onChange={handleReferenceUpload}
              disabled={isUploadingReference}
            />
            <Button
              type="button"
              variant="outline"
              size="sm"
              asChild
              className="cursor-pointer"
              disabled={isUploadingReference}
            >
              <label htmlFor="reference-upload" className="cursor-pointer">
                <Paperclip className="w-4 h-4 mr-1" />
                {isUploadingReference ? 'Uploading...' : 'Upload'}
              </label>
            </Button>
          </div>

          <p className="text-xs text-slate-500 dark:text-slate-400">
            Upload an image to apply it as a custom fabric pattern. Non-image files are stored as
            references only.
          </p>

          {referenceFileUrl && (
            <div className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-700/40 p-2.5">
              <a
                href={referenceFileUrl}
                target="_blank"
                rel="noreferrer"
                className="text-xs md:text-sm text-purple-600 dark:text-purple-300 underline truncate"
                title={referenceFileUrl}
              >
                View attached reference file
              </a>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="h-7 w-7"
                onClick={handleRemoveReferenceFile}
                title="Remove attached file"
              >
                <X className="w-4 h-4" />
              </Button>
            </div>
          )}
        </div>
      </Card>
    </div>
  );

  const renderStep3Size = () => (
    <div className="space-y-3 md:space-y-6">
      <Card className="bg-slate-50 dark:bg-slate-800/50 border-slate-200 dark:border-slate-700 p-3 md:p-6">
        <Tooltip>
          <TooltipTrigger asChild>
            <h3 className="text-base md:text-lg font-semibold text-slate-900 dark:text-white mb-3 md:mb-4 cursor-help">
              Size Selection
            </h3>
          </TooltipTrigger>
          <TooltipContent side="top" className="max-w-xs">
            <p className="font-medium">Choose Your Size</p>
            <p className="text-xs text-muted-foreground mt-1">
              Select from standard sizes or provide custom measurements for the perfect fit
            </p>
          </TooltipContent>
        </Tooltip>

        <div className="flex gap-2 mb-4 md:mb-6">
          <button
            type="button"
            onClick={() => handleSizeModeChange('standard')}
            title="Choose from our standard size chart (XS, S, M, L, XL, XXL)"
            className={`flex-1 py-2 px-3 md:px-4 rounded-lg text-xs md:text-sm font-medium transition-all focus:outline-none cursor-pointer ${
              sizeMode === 'standard'
                ? 'bg-gradient-to-r from-purple-500 to-pink-500 text-white'
                : 'bg-slate-200 dark:bg-slate-700/50 text-slate-700 dark:text-slate-300 hover:bg-slate-300 dark:hover:bg-slate-700'
            }`}
          >
            Standard Sizes
          </button>
          <button
            type="button"
            onClick={() => handleSizeModeChange('custom')}
            title="Provide your exact measurements for a perfect fit"
            className={`flex-1 py-2 px-3 md:px-4 rounded-lg text-xs md:text-sm font-medium transition-all focus:outline-none cursor-pointer ${
              sizeMode === 'custom'
                ? 'bg-gradient-to-r from-purple-500 to-pink-500 text-white'
                : 'bg-slate-200 dark:bg-slate-700/50 text-slate-700 dark:text-slate-300 hover:bg-slate-300 dark:hover:bg-slate-700'
            }`}
          >
            Custom Measurements
          </button>
        </div>

        {sizeMode === 'standard' ? (
          <div>
            {loadingSizes ? (
              <div className="text-center py-6 md:py-8 text-slate-500 dark:text-slate-400">
                <p className="text-sm md:text-base">Loading size options...</p>
              </div>
            ) : sizeOptionsDb.length === 0 ? (
              <div className="grid grid-cols-2 gap-2 md:gap-3">
                <div className="col-span-2 flex justify-end mb-2">
                  <SizeChart />
                </div>
                {STANDARD_SIZES.map((size) => (
                  <Tooltip key={size}>
                    <TooltipTrigger asChild>
                      <button
                        onClick={() => {
                          setSelectedSize(size);
                          onChange({
                            ...config,
                            size: size,
                            measurements: undefined,
                          });
                        }}
                        className={`p-2 md:p-3 rounded-lg border transition-all ${
                          selectedSize === size
                            ? 'bg-gradient-to-r from-purple-500 to-pink-500 border-purple-500 text-white'
                            : 'bg-white dark:bg-slate-700/50 border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-300 hover:border-purple-500'
                        }`}
                      >
                        <div className="text-lg md:text-xl font-bold mb-1">{size}</div>
                        <div className="text-[9px] md:text-[10px] space-y-0.5">
                          <div>Bust: {SIZE_CHART[size as keyof typeof SIZE_CHART].bust}</div>
                          <div>Waist: {SIZE_CHART[size as keyof typeof SIZE_CHART].waist}</div>
                          <div>Hips: {SIZE_CHART[size as keyof typeof SIZE_CHART].hips}</div>
                        </div>
                      </button>
                    </TooltipTrigger>
                    <TooltipContent side="top" className="max-w-xs">
                      <p className="font-medium">Size {size}</p>
                      <p className="text-xs text-muted-foreground mt-1">
                        Click to select size {size} for your garment
                      </p>
                    </TooltipContent>
                  </Tooltip>
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2 md:gap-3">
                <div className="col-span-2 flex justify-end mb-2">
                  <SizeChart />
                </div>
                {sizeOptionsDb.map((size) => (
                  <Tooltip key={size.id}>
                    <TooltipTrigger asChild>
                      <button
                        onClick={() => {
                          setSelectedSize(size.name);
                          if (onSizeChange) {
                            onSizeChange(size.id);
                          }
                          onChange({
                            ...config,
                            size: size.name,
                            measurements: undefined,
                          });
                        }}
                        className={`p-2 md:p-3 rounded-lg border transition-all relative ${
                          selectedSizeId === size.id
                            ? 'bg-gradient-to-r from-purple-500 to-pink-500 border-purple-500 text-white'
                            : 'bg-white dark:bg-slate-700/50 border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-300 hover:border-purple-500'
                        }`}
                      >
                        <div className="text-lg md:text-xl font-bold mb-1">{size.name}</div>
                        {size.description && (
                          <div
                            className={`text-[9px] md:text-[10px] ${
                              selectedSizeId === size.id
                                ? 'text-white/90'
                                : 'text-slate-500 dark:text-slate-400'
                            }`}
                          >
                            {size.description}
                          </div>
                        )}
                      </button>
                    </TooltipTrigger>
                    <TooltipContent side="top" className="max-w-xs">
                      <p className="font-medium">Size {size.name}</p>
                      <p className="text-xs text-muted-foreground mt-1">
                        {size.description || `Click to select size ${size.name} for your garment`}
                      </p>
                    </TooltipContent>
                  </Tooltip>
                ))}
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-3 md:space-y-4">
            <div>
              <label className="flex items-center gap-1.5 md:gap-2 text-xs md:text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5 md:mb-2">
                Measurement Unit
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const next = { ...customMeasurements, unit: 'cm' as const };
                    setCustomMeasurements(next);
                    onChange({
                      ...config,
                      size: undefined,
                      measurements: {
                        ...config.measurements,
                        bust: toNumberOrUndefined(next.bust),
                        waist: toNumberOrUndefined(next.waist),
                        hips: toNumberOrUndefined(next.hips),
                        shoulderWidth: toNumberOrUndefined(next.shoulderWidth),
                        sleeveLength: toNumberOrUndefined(next.sleeveLength),
                        dressLength: toNumberOrUndefined(next.dressLength),
                        unit: next.unit,
                      },
                    });
                  }}
                  className={`rounded-lg border px-3 py-2 text-xs md:text-sm font-medium transition-all ${
                    customMeasurements.unit === 'cm'
                      ? 'bg-gradient-to-r from-purple-500 to-pink-500 border-purple-500 text-white'
                      : 'bg-white dark:bg-slate-700/50 border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-300 hover:border-purple-500'
                  }`}
                >
                  Centimeters (cm)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const next = { ...customMeasurements, unit: 'in' as const };
                    setCustomMeasurements(next);
                    onChange({
                      ...config,
                      size: undefined,
                      measurements: {
                        ...config.measurements,
                        bust: toNumberOrUndefined(next.bust),
                        waist: toNumberOrUndefined(next.waist),
                        hips: toNumberOrUndefined(next.hips),
                        shoulderWidth: toNumberOrUndefined(next.shoulderWidth),
                        sleeveLength: toNumberOrUndefined(next.sleeveLength),
                        dressLength: toNumberOrUndefined(next.dressLength),
                        unit: next.unit,
                      },
                    });
                  }}
                  className={`rounded-lg border px-3 py-2 text-xs md:text-sm font-medium transition-all ${
                    customMeasurements.unit === 'in'
                      ? 'bg-gradient-to-r from-purple-500 to-pink-500 border-purple-500 text-white'
                      : 'bg-white dark:bg-slate-700/50 border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-300 hover:border-purple-500'
                  }`}
                >
                  Inches (in)
                </button>
              </div>
            </div>

            {Object.entries({
              'Bust/Chest': {
                key: 'bust',
                tooltip: 'Measure around the fullest part of your chest',
              },
              Waist: { key: 'waist', tooltip: 'Measure around your natural waistline' },
              Hips: { key: 'hips', tooltip: 'Measure around the fullest part of your hips' },
              'Shoulder Width': {
                key: 'shoulderWidth',
                tooltip: 'Measure from shoulder point to shoulder point across the back',
              },
              'Arm Length': {
                key: 'sleeveLength',
                tooltip: 'Measure from shoulder to wrist with arm slightly bent',
              },
              'Garment Length': {
                key: 'dressLength',
                tooltip: 'Measure from shoulder to desired hem length',
              },
            } as const).map(([label, { key, tooltip }]) => (
              <div key={key}>
                <label className="flex items-center gap-1.5 md:gap-2 text-xs md:text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5 md:mb-2">
                  {label}
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Info className="w-3 h-3 md:w-4 md:h-4 text-slate-500 dark:text-slate-400 cursor-help hover:text-purple-400 transition-colors" />
                    </TooltipTrigger>
                    <TooltipContent side="top" className="max-w-xs">
                      <p>{tooltip}</p>
                    </TooltipContent>
                  </Tooltip>
                </label>
                <div className="flex gap-2">
                  <Input
                    type="number"
                    value={customMeasurements[key as keyof typeof customMeasurements]}
                    onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                      {
                        const next = {
                          ...customMeasurements,
                          [key]: e.target.value,
                        };
                        setCustomMeasurements(next);
                        onChange({
                          ...config,
                          size: undefined,
                          measurements: {
                            ...config.measurements,
                            bust: toNumberOrUndefined(next.bust),
                            waist: toNumberOrUndefined(next.waist),
                            hips: toNumberOrUndefined(next.hips),
                            shoulderWidth: toNumberOrUndefined(next.shoulderWidth),
                            sleeveLength: toNumberOrUndefined(next.sleeveLength),
                            dressLength: toNumberOrUndefined(next.dressLength),
                            unit: next.unit,
                          },
                        });
                      }
                    }
                    placeholder="0"
                    className="bg-white dark:bg-slate-700/50 border-slate-300 dark:border-slate-600 text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 text-sm h-9 md:h-10"
                  />
                  <span className="flex items-center text-slate-600 dark:text-slate-400 text-xs md:text-sm px-2 md:px-3">
                    {customMeasurements.unit === 'in' ? 'in' : 'cm'}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );

  const [_dynamicPrice, setDynamicPrice] = useState<number | null>(null);

  // Calculate dynamic price from API
  useEffect(() => {
    const calculatePrice = async () => {
      if (!selectedNeck || !selectedSleeve || !selectedSkirt) {
        setDynamicPrice(null);
        if (onPriceChange) onPriceChange(null);
        return;
      }

      const modelFilename = `neck-${toFilename(selectedNeck)}_sleeve-${toFilename(selectedSleeve)}_skirt-${toFilename(selectedSkirt)}.gltf`;

      try {
        const res = await fetch('/api/pricing/calculate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            modelId: modelFilename,
            sizeId: selectedSizeId,
            pocketId: selectedPocketId,
            patternId: selectedPatternId,
            colorId: selectedColorId,
          }),
        });

        if (res.ok) {
          const data = await res.json();
          setDynamicPrice(data.total);
          if (onPriceChange) onPriceChange(data.total);
        }
      } catch (error) {
        console.error('Error calculating price:', error);
      }
    };

    calculatePrice();
  }, [
    selectedNeck,
    selectedSleeve,
    selectedSkirt,
    selectedPocketId,
    selectedSizeId,
    selectedPatternId,
    selectedColorId,
    onPriceChange,
  ]);

  return (
    <TooltipProvider>
      <motion.div 
        initial={{ opacity: 0, x: -20 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.4, ease: 'easeOut' }}
        className="relative z-10 w-full md:w-[340px] lg:w-[380px] xl:w-[420px] h-full bg-white dark:bg-black flex flex-col flex-shrink-0 md:border-r border-slate-200 dark:border-slate-800"
      >
        {/* Header - Hidden on mobile sheet, visible on desktop */}
        {!isMobileSheet && (
          <motion.div 
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1, duration: 0.3 }}
            className="flex-shrink-0 p-3 md:p-4 lg:p-6 border-b border-slate-200 dark:border-slate-800"
          >
            {onBack && (
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="ghost"
                    onClick={onBack}
                    className="mb-2 md:mb-3 -ml-2 h-8 md:h-10"
                    size="sm"
                  >
                    <ArrowLeft className="w-3 h-3 md:w-4 md:h-4 mr-1 md:mr-2" />
                    <span className="text-xs md:text-sm">Back</span>
                  </Button>
                </TooltipTrigger>
                <TooltipContent side="right" className="max-w-xs">
                  <p className="font-medium">Go Back</p>
                  <p className="text-xs text-muted-foreground mt-1">Return to the previous page</p>
                </TooltipContent>
              </Tooltip>
            )}
            <h1 className="text-base md:text-xl lg:text-2xl font-bold text-slate-900 dark:text-white mb-2 md:mb-4">
              {title}
            </h1>
            {renderStepIndicator()}
            {currentStep === 3 && (
              <motion.div 
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.3 }}
                className="mt-4 flex justify-end"
              >
                <Button
                  onClick={onAddToCart}
                  className="w-full bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 text-white shadow-lg shadow-green-500/20 transition-transform hover:scale-[1.02] active:scale-[0.98]"
                >
                  <ShoppingCart className="w-4 h-4 mr-2" />
                  Add to Cart
                </Button>
              </motion.div>
            )}
          </motion.div>
        )}

        {/* Content - Scrollable area that takes remaining space */}
        <div ref={scrollContainerRef} className="flex-1 overflow-y-auto min-h-0 overscroll-contain">
          <div className="p-3 md:p-4 lg:p-6">
            <AnimatePresence mode="wait">
              <motion.div
                key={currentStep}
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                transition={{ duration: 0.3, ease: 'easeInOut' }}
              >
                {currentStep === 1 && renderStep1Design()}
                {currentStep === 2 && renderStep2Customize()}
                {currentStep === 3 && renderStep3Size()}
              </motion.div>
            </AnimatePresence>
          </div>
        </div>

        {/* Footer - Hidden on mobile sheet, visible on desktop */}
        {!isMobileSheet && (
          <div className="flex-shrink-0 p-3 md:p-6 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-black">
            <div className="flex items-center justify-between gap-2">
              <div className="flex gap-2">
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      onClick={handlePrevious}
                      disabled={currentStep === 1}
                      className="bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white flex-shrink-0 h-9 md:h-10 px-3 md:px-4"
                      size="sm"
                    >
                      <ArrowLeft className="w-3 h-3 md:w-4 md:h-4 mr-1 md:mr-2" />
                      <span className="text-xs md:text-sm">Back</span>
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent side="top" className="max-w-xs">
                    <p className="font-medium">Previous Step</p>
                    <p className="text-xs text-muted-foreground mt-1">
                      Go back to the previous configuration step
                    </p>
                  </TooltipContent>
                </Tooltip>

                {currentStep === 3 && (
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button
                        onClick={() => setShowSaveModal(true)}
                        className="bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white flex-shrink-0 h-9 md:h-10 px-3 md:px-4"
                        size="sm"
                      >
                        <Save className="h-4 w-4" />
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent side="top" className="max-w-xs">
                      <p className="font-medium">Save Design</p>
                      <p className="text-xs text-muted-foreground mt-1">
                        Save your current design configuration
                      </p>
                    </TooltipContent>
                  </Tooltip>
                )}
              </div>



              {currentStep === 3 ? (
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      onClick={onAddToCart}
                      className="bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 text-white flex-shrink-0 h-9 md:h-10 px-3 md:px-4 shadow-lg shadow-green-500/25"
                      size="sm"
                    >
                      <span className="text-xs md:text-sm">🛒 Add to Cart</span>
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent side="top" className="max-w-xs">
                    <p className="font-medium">Add to Cart</p>
                    <p className="text-xs text-muted-foreground mt-1">
                      Add your customized garment to the cart
                    </p>
                  </TooltipContent>
                </Tooltip>
              ) : (
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      onClick={handleNext}
                      className="bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white flex-shrink-0 h-9 md:h-10 px-3 md:px-4"
                      size="sm"
                    >
                      <span className="text-xs md:text-sm">Next</span>
                      <ArrowRight className="w-3 h-3 md:w-4 md:h-4 ml-1 md:ml-2" />
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent side="top" className="max-w-xs">
                    <p className="font-medium">Next Step</p>
                    <p className="text-xs text-muted-foreground mt-1">
                      Continue to the next configuration step
                    </p>
                  </TooltipContent>
                </Tooltip>
              )}
            </div>
          </div>
        )}

        {/* Save Design Modal */}
        <SaveDesignModal
          isOpen={showSaveModal}
          onClose={() => setShowSaveModal(false)}
          config={config}
          selectedModel={
            selectedNeck && selectedSleeve && selectedSkirt
              ? `neck-${toFilename(selectedNeck)}_sleeve-${toFilename(selectedSleeve)}_skirt-${toFilename(selectedSkirt)}.gltf`
              : null
          }
        />
      </motion.div>
    </TooltipProvider>
  );
}
