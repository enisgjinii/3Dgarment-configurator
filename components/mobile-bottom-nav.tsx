'use client';

import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { Shirt, Palette, Image } from 'lucide-react';
import { ThemeToggle } from '@/components/theme-toggle';

interface MobileBottomNavProps {
  currentStep: number;
  onStepChange: (step: number) => void;
  onToggleSheet: () => void;
  isSheetOpen: boolean;
}

const steps = [
  { n: 1, label: 'Design', icon: Shirt },
  { n: 2, label: 'Colors', icon: Palette },
  { n: 3, label: 'Size', icon: Image },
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
        {steps.map(({ n, label, icon: Icon }) => (
          <Button
            key={n}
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
        ))}

        {/* Theme Toggle Button */}
        <div className="flex flex-col items-center gap-1 h-auto py-2 px-3">
          <ThemeToggle />
          <span className="text-xs">Theme</span>
        </div>
      </div>
    </div>
  );
}
