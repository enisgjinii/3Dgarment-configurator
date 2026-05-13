'use client';

import { useEffect, useState } from 'react';
import { LandingPage } from '@/components/landing-page';
import { GarmentTypeSelector } from '@/components/garment-type-selector';
import { CoordBottomSelector } from '@/components/coord-bottom-selector';
import { GarmentConfigurator } from '@/components/garment-configurator';
import { checkWebGLSupport } from '@/lib/asset-preloader';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { AlertCircle } from 'lucide-react';

export default function Home() {
  const [webglSupported, setWebglSupported] = useState(true);
  const [currentStep, setCurrentStep] = useState<
    'landing' | 'type-selection' | 'coord-bottom' | 'configurator'
  >('landing');
  const [garmentType, setGarmentType] = useState<'dress' | 'co-ord' | null>(null);
  const [coordBottom, setCoordBottom] = useState<'skirt' | 'pants' | null>(null);

  useEffect(() => {
    const { supported } = checkWebGLSupport();
    setWebglSupported(supported);
  }, []);

  if (!webglSupported) {
    return (
      <main className="w-full min-h-[100svh] md:min-h-[100dvh] flex items-center justify-center p-4">
        <Alert variant="destructive" className="max-w-md">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>WebGL Not Supported</AlertTitle>
          <AlertDescription>
            Your browser does not support WebGL, which is required for the 3D configurator. Please
            try using a modern browser like Chrome, Firefox, or Safari.
          </AlertDescription>
        </Alert>
      </main>
    );
  }

  if (currentStep === 'landing') {
    return (
      <main className="w-full min-h-[100svh] md:min-h-[100dvh]">
        <LandingPage onGetStarted={() => setCurrentStep('type-selection')} />
      </main>
    );
  }

  if (currentStep === 'type-selection') {
    return (
      <main className="w-full min-h-[100svh] md:min-h-[100dvh]">
        <GarmentTypeSelector
          onSelectType={(type) => {
            setGarmentType(type);
            if (type === 'co-ord') {
              setCurrentStep('coord-bottom');
            } else {
              setCurrentStep('configurator');
            }
          }}
        />
      </main>
    );
  }

  if (currentStep === 'coord-bottom') {
    return (
      <main className="w-full min-h-[100svh] md:min-h-[100dvh]">
        <CoordBottomSelector
          onSelectBottom={(bottom) => {
            setCoordBottom(bottom);
            setCurrentStep('configurator');
          }}
          onBack={() => setCurrentStep('type-selection')}
        />
      </main>
    );
  }

  return (
    <main className="w-full min-h-[100svh] md:min-h-[100dvh]">
      <GarmentConfigurator garmentType={garmentType} coordBottom={coordBottom} />
    </main>
  );
}
