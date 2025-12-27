'use client';

import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { Shirt, Palette, Image } from 'lucide-react';
import { ThemeToggle } from '@/components/theme-toggle';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';

interface MobileBottomNavProps {
  currentStep: number;
  onStepChange: (step: number) => void;
  onToggleSheet: () => void;
  isSheetOpen: boolean;
}

const steps = [
  { n: 1, label: 'Design', icon: Shirt, description: 'Choose your garment style' },
  { n: 2, label: 'Colors', icon: Palette, description: 'Customize colors and options' },
  { n: 3, label: 'Size', icon: Image, description: 'Select size or measurements' },
];

export function MobileBottomNav({
  currentStep,
  onStepChange,
  onToggleSheet,
  isSheetOpen,
}: MobileBottomNavProps) {
  return (
    <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50 md:hidden">
      <div className="bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border border-slate-200 dark:border-slate-800 rounded-full shadow-xl px-2 py-2 flex items-center gap-1">
        {steps.map(({ n, label, icon: Icon, description }) => (
          <Tooltip key={n}>
            <TooltipTrigger asChild>
              <Button
                variant={currentStep === n ? 'default' : 'ghost'}
                size="icon"
                className={cn(
                  'rounded-full h-10 w-10 transition-all',
                  currentStep === n
                    ? 'bg-gradient-to-r from-purple-500 to-pink-500 text-white shadow-md scale-105'
                    : 'text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800',
                )}
                onClick={() => onStepChange(n)}
              >
                <Icon className="h-5 w-5" />
              </Button>
            </TooltipTrigger>
            <TooltipContent side="top" className="max-w-xs">
              <p className="font-medium">{label}</p>
            </TooltipContent>
          </Tooltip>
        ))}

        <div className="w-px h-6 bg-slate-200 dark:bg-slate-800 mx-1" />

        {/* Theme Toggle Button */}
        <div className="rounded-full h-10 w-10 flex items-center justify-center">
          <ThemeToggle />
        </div>
      </div>
    </div>
  );
}
