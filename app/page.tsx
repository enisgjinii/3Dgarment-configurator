'use client';

import { useEffect, useState } from 'react';
import { LandingPage } from '@/components/landing-page';
import { GarmentConfigurator } from '@/components/garment-configurator';
import { checkWebGLSupport } from '@/lib/asset-preloader';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { AlertCircle } from 'lucide-react';

export default function Home() {
  const [webglSupported, setWebglSupported] = useState(true);
  const [showConfigurator, setShowConfigurator] = useState(false);

  useEffect(() => {
    const { supported } = checkWebGLSupport();
    setWebglSupported(supported);
  }, []);

  if (!webglSupported) {
    return (
      <main className="w-full h-screen flex items-center justify-center p-4">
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

  if (!showConfigurator) {
    return (
      <main className="w-full h-screen">
        <LandingPage onGetStarted={() => setShowConfigurator(true)} />
      </main>
    );
  }

  return (
    <main className="w-full h-screen">
      <GarmentConfigurator />
    </main>
  );
}
