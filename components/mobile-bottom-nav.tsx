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
    <div className="fixed bottom-0 left-0 right-0 bg-background border-t border-border md:hidden z-50">
      <div className="flex items-center justify-around py-2 px-4">
        {steps.map(({ n, label, icon: Icon, description }) => (
          <Tooltip key={n}>
            <TooltipTrigger asChild>
              <Button
                variant={currentStep === n ? 'default' : 'ghost'}
                size="sm"
                className={cn(
                  'flex flex-col items-center gap-1 h-auto py-2 px-3',
                  currentStep === n && 'bg-primary text-primary-foreground',
                )}
                onClick={() => onStepChange(n)}
              >
                <Icon className="h-5 w-5" />
                <span className="text-xs">{label}</span>
              </Button>
            </TooltipTrigger>
            <TooltipContent side="top" className="max-w-xs">
              <p className="font-medium">{label}</p>
              <p className="text-xs text-muted-foreground mt-1">{description}</p>
            </TooltipContent>
          </Tooltip>
        ))}

        {/* Theme Toggle Button */}
        <Tooltip>
          <TooltipTrigger asChild>
            <div className="flex flex-col items-center gap-1 h-auto py-2 px-3">
              <ThemeToggle />
              <span className="text-xs">Theme</span>
            </div>
          </TooltipTrigger>
          <TooltipContent side="top" className="max-w-xs">
            <p className="font-medium">Theme Toggle</p>
            <p className="text-xs text-muted-foreground mt-1">Switch between light and dark mode</p>
          </TooltipContent>
        </Tooltip>
      </div>
    </div>
  );
}
