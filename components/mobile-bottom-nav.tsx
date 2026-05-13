'use client';

import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { Shirt, Palette, Ruler } from 'lucide-react';
import { ThemeToggle } from '@/components/theme-toggle';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { motion } from 'framer-motion';

interface MobileBottomNavProps {
  currentStep: number;
  onStepChange: (step: number) => void;
  onToggleSheet: () => void;
  isSheetOpen: boolean;
}

const steps = [
  { n: 1, label: 'Design', icon: Shirt, description: 'Choose your garment style' },
  { n: 2, label: 'Colors', icon: Palette, description: 'Customize colors and options' },
  { n: 3, label: 'Size', icon: Ruler, description: 'Select size or measurements' },
];

export function MobileBottomNav({
  currentStep,
  onStepChange,
  onToggleSheet,
  isSheetOpen,
}: MobileBottomNavProps) {
  return (
    <motion.div 
      initial={{ y: 100, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ delay: 0.3, type: 'spring', damping: 20, stiffness: 300 }}
      className="fixed bottom-[calc(env(safe-area-inset-bottom)+0.5rem)] sm:bottom-[calc(env(safe-area-inset-bottom)+0.75rem)] left-1/2 -translate-x-1/2 z-50 md:hidden"
    >
      <div className="bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border border-slate-200 dark:border-slate-800 rounded-full shadow-2xl px-2 sm:px-3 py-2 flex items-center gap-1 sm:gap-2">
        {steps.map(({ n, label, icon: Icon, description }) => (
          <Tooltip key={n}>
            <TooltipTrigger asChild>
              <motion.div
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
              >
                <Button
                  variant={currentStep === n ? 'default' : 'ghost'}
                  size="icon"
                  className={cn(
                    'rounded-full h-10 w-10 sm:h-11 sm:w-11 transition-all duration-300',
                    currentStep === n
                      ? 'bg-gradient-to-r from-purple-500 to-pink-500 text-white shadow-lg shadow-purple-500/30 ring-2 ring-purple-300/40 dark:ring-purple-400/30'
                      : 'text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800',
                  )}
                  onClick={() => {
                    if (currentStep === n && isSheetOpen) {
                      onToggleSheet();
                    } else {
                      onStepChange(n);
                    }
                  }}
                >
                  <Icon className="h-5 w-5" />
                </Button>
              </motion.div>
            </TooltipTrigger>
            <TooltipContent side="top" className="max-w-xs">
              <p className="font-medium">{label}</p>
              <p className="text-xs text-muted-foreground mt-1">{description}</p>
            </TooltipContent>
          </Tooltip>
        ))}

        <div className="w-px h-6 bg-slate-200 dark:bg-slate-700 mx-1" />

        {/* Theme Toggle Button */}
        <motion.div 
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          className="rounded-full h-10 w-10 flex items-center justify-center"
        >
          <ThemeToggle />
        </motion.div>
      </div>
    </motion.div>
  );
}
