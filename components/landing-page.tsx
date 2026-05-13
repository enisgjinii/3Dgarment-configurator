'use client';

import { Button } from '@/components/ui/button';
import { ThemeToggle } from '@/components/theme-toggle';

interface LandingPageProps {
  onGetStarted: () => void;
}

export function LandingPage({ onGetStarted }: LandingPageProps) {
  return (
    <div className="relative w-full min-h-[100svh] md:min-h-[100dvh] bg-gradient-to-br from-purple-50 via-pink-50 to-purple-100 dark:from-slate-900 dark:via-slate-800 dark:to-slate-900 overflow-hidden">
      {/* Theme Toggle - Top Right Corner */}
      <div className="absolute top-4 right-4 z-20">
        <ThemeToggle />
      </div>

      {/* Animated background dots */}
      <div className="absolute top-20 left-10 w-3 h-3 bg-purple-400 rounded-full animate-pulse" />
      <div
        className="absolute top-36 right-24 w-2 h-2 bg-foreground/80 rounded-full animate-pulse animate-delay-1000"
      />
      <div
        className="absolute bottom-48 left-20 w-3 h-3 bg-purple-400 rounded-full animate-pulse animate-delay-2000"
      />

      {/* Main content */}
      <div className="relative z-10 min-h-[100svh] md:min-h-[100dvh] flex flex-col items-center justify-center px-4 sm:px-6 py-20 sm:py-24 text-center">
        <h1 className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-bold text-slate-900 dark:text-white mb-5 sm:mb-6 max-w-5xl leading-[1.05] tracking-tight">
          Design Your Perfect Garment
        </h1>

        <p className="text-base sm:text-lg md:text-xl text-slate-700 dark:text-gray-300 mb-8 sm:mb-10 max-w-2xl leading-relaxed">
          Create custom clothing with our advanced 3D configurator. Choose from hundreds of design
          combinations and see your creation come to life.
        </p>

        <Button
          onClick={onGetStarted}
          size="lg"
          className="bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white font-semibold px-7 sm:px-8 py-5 sm:py-6 text-base sm:text-lg rounded-full shadow-lg hover:shadow-xl transition-all duration-300 transform hover:scale-105"
        >
          Let's Begin
        </Button>
      </div>

      {/* Subtle gradient overlay */}
      <div className="absolute inset-0 bg-gradient-to-t from-slate-900/50 to-transparent pointer-events-none" />
    </div>
  );
}
