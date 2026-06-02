'use client';

import { useEffect, useState } from 'react';
import { LandingPage } from '@/components/landing-page';
import { GarmentTypeSelector } from '@/components/garment-type-selector';
import { CoordBottomSelector } from '@/components/coord-bottom-selector';
import { GarmentConfigurator } from '@/components/garment-configurator';
import { checkWebGLSupport } from '@/lib/asset-preloader';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { AlertCircle } from 'lucide-react';

type OnboardingStep = 'landing' | 'type-selection' | 'coord-bottom' | 'configurator';

const ONBOARDING_STATE_KEY = 'garment-configurator:onboarding-state';

interface StoredOnboardingState {
  currentStep: OnboardingStep;
  garmentType: 'dress' | 'co-ord' | null;
  coordBottom: 'skirt' | 'pants' | null;
}

export default function Home() {
  const [webglSupported, setWebglSupported] = useState(true);
  const [currentStep, setCurrentStep] = useState<OnboardingStep>('landing');
  const [garmentType, setGarmentType] = useState<'dress' | 'co-ord' | null>(null);
  const [coordBottom, setCoordBottom] = useState<'skirt' | 'pants' | null>(null);

  useEffect(() => {
    const { supported } = checkWebGLSupport();
    setWebglSupported(supported);
  }, []);

  useEffect(() => {
    try {
      const savedState = window.sessionStorage.getItem(ONBOARDING_STATE_KEY);
      if (!savedState) return;

      const parsedState = JSON.parse(savedState) as StoredOnboardingState;
      if (
        parsedState.currentStep !== 'landing' &&
        parsedState.currentStep !== 'type-selection' &&
        parsedState.currentStep !== 'coord-bottom' &&
        parsedState.currentStep !== 'configurator'
      ) {
        return;
      }

      // Co-ord entry is no longer shown in the first step. Normalize stale state.
      const nextType = parsedState.garmentType === 'co-ord' ? 'dress' : parsedState.garmentType;
      const nextStep = parsedState.currentStep === 'coord-bottom' ? 'type-selection' : parsedState.currentStep;

      setCurrentStep(nextStep);
      setGarmentType(nextType ?? null);
      setCoordBottom(parsedState.coordBottom ?? null);
    } catch (error) {
      console.warn('Unable to restore onboarding state:', error);
      window.sessionStorage.removeItem(ONBOARDING_STATE_KEY);
    }
  }, []);

  useEffect(() => {
    const onboardingState: StoredOnboardingState = {
      currentStep,
      garmentType,
      coordBottom,
    };

    window.sessionStorage.setItem(ONBOARDING_STATE_KEY, JSON.stringify(onboardingState));
  }, [currentStep, garmentType, coordBottom]);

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
