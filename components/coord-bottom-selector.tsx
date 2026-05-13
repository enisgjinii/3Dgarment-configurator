'use client';

import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Shirt } from 'lucide-react';
import { ThemeToggle } from '@/components/theme-toggle';

interface CoordBottomSelectorProps {
  onSelectBottom: (bottom: 'skirt' | 'pants') => void;
  onBack: () => void;
}

export function CoordBottomSelector({ onSelectBottom, onBack }: CoordBottomSelectorProps) {
  return (
    <div className="relative w-full min-h-[100svh] md:min-h-[100dvh] bg-gradient-to-br from-purple-50 via-pink-50 to-purple-100 dark:from-slate-900 dark:via-slate-800 dark:to-slate-900 overflow-hidden">
      {/* Animated background dots */}
      <div className="absolute top-20 left-10 w-3 h-3 bg-purple-400 rounded-full animate-pulse" />
      <div
        className="absolute top-36 right-24 w-2 h-2 bg-foreground/80 rounded-full animate-pulse animate-delay-1000"
      />
      <div
        className="absolute bottom-48 left-20 w-3 h-3 bg-purple-400 rounded-full animate-pulse animate-delay-2000"
      />

      {/* Back button */}
      <div className="absolute top-4 left-4 sm:top-6 sm:left-6 md:top-8 md:left-8 z-20">
        <Button
          variant="ghost"
          onClick={onBack}
          className="h-9 sm:h-10 px-2.5 sm:px-3 text-slate-900 dark:text-white hover:text-purple-600 dark:hover:text-purple-400 hover:bg-white/50 dark:hover:bg-slate-800/50"
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back
        </Button>
      </div>

      {/* Theme Toggle - Top Right Corner */}
      <div className="absolute top-4 right-4 sm:top-6 sm:right-6 md:top-8 md:right-8 z-20">
        <ThemeToggle />
      </div>

      {/* Main content */}
      <div className="relative z-10 min-h-[100svh] md:min-h-[100dvh] flex flex-col items-center justify-center px-4 sm:px-6 py-20 sm:py-24">
        <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-bold text-slate-900 dark:text-white mb-4 text-center leading-tight tracking-tight">
          Choose your Co-ord bottom
        </h1>

        <p className="text-base sm:text-lg md:text-xl text-slate-700 dark:text-gray-300 mb-8 sm:mb-12 text-center max-w-2xl leading-relaxed">
          Select the bottom piece for your coordinated set
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6 w-full max-w-5xl px-1 sm:px-4">
          {/* Co-ord with Skirt Card */}
          <Card
            onClick={() => onSelectBottom('skirt')}
            className="group relative bg-white/80 dark:bg-slate-800/50 backdrop-blur-sm border-slate-200 dark:border-slate-700 hover:border-purple-500 transition-all duration-300 cursor-pointer overflow-hidden p-5 sm:p-7 md:p-8 hover:scale-[1.02] sm:hover:scale-105 hover:shadow-2xl hover:shadow-purple-500/20"
          >
            <div className="flex flex-col items-center text-center space-y-4">
              <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center group-hover:scale-110 transition-transform duration-300">
                <Shirt className="w-8 h-8 sm:w-10 sm:h-10 text-white" />
              </div>

              <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
                Co-ord with Skirt
              </h2>

              <p className="text-slate-600 dark:text-gray-400 leading-relaxed">
                Design a coordinated set with a custom skirt
              </p>
            </div>

            {/* Hover effect overlay */}
            <div className="absolute inset-0 bg-gradient-to-br from-purple-500/10 to-pink-500/10 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none" />
          </Card>

          {/* Co-ord with Pants Card - DISABLED */}
          <Card className="group relative bg-white/40 dark:bg-slate-800/30 backdrop-blur-sm border-slate-200 dark:border-slate-700 overflow-hidden p-5 sm:p-7 md:p-8 opacity-50 cursor-not-allowed">
            <div className="flex flex-col items-center text-center space-y-4">
              <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-gradient-to-br from-gray-400 to-gray-500 flex items-center justify-center">
                <Shirt className="w-8 h-8 sm:w-10 sm:h-10 text-white" />
              </div>

              <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
                Co-ord with Pants
              </h2>

              <p className="text-slate-600 dark:text-gray-400 leading-relaxed">Coming Soon</p>
            </div>

            {/* Disabled overlay */}
            <div className="absolute inset-0 bg-slate-200/50 dark:bg-slate-800/50 pointer-events-none" />
          </Card>
        </div>
      </div>

      {/* Subtle gradient overlay */}
      <div className="absolute inset-0 bg-gradient-to-t from-slate-900/50 to-transparent pointer-events-none" />
    </div>
  );
}
