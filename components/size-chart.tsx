'use client';

import { useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { RulerIcon } from 'lucide-react';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';

interface SizeChartProps {
  trigger?: React.ReactNode;
}

export function SizeChart({ trigger }: SizeChartProps) {
  const [open, setOpen] = useState(false);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger || (
          <Tooltip>
            <TooltipTrigger asChild>
              <Button variant="outline" size="sm" className="gap-2">
                <RulerIcon className="h-4 w-4" />
                Size Chart
              </Button>
            </TooltipTrigger>
            <TooltipContent side="top" className="max-w-xs">
              <p className="font-medium">Size Chart</p>
              <p className="text-xs text-muted-foreground mt-1">
                View detailed size measurements to find your perfect fit
              </p>
            </TooltipContent>
          </Tooltip>
        )}
      </DialogTrigger>
      <DialogContent className="max-w-[95vw] sm:max-w-[90vw] md:max-w-6xl lg:max-w-7xl max-h-[95vh] w-full">
        <DialogHeader>
          <DialogTitle className="text-xl sm:text-2xl">Women&apos;s Size Chart</DialogTitle>
          <DialogDescription className="text-base">
            Reference this chart to find your perfect fit
          </DialogDescription>
        </DialogHeader>
        <ScrollArea className="h-full max-h-[80vh] w-full rounded-md">
          <div className="relative w-full p-2 bg-white">
            {/* The size chart image will be displayed here */}
            <img
              src="/size-chart.png"
              alt="Women's Size Chart"
              className="w-full h-auto rounded-lg shadow-sm"
              style={{ imageRendering: 'crisp-edges' }}
              loading="eager"
              decoding="sync"
              onError={(e) => {
                // Fallback if image doesn't load
                const target = e.target as HTMLImageElement;
                target.style.display = 'none';
                const fallback = target.nextElementSibling;
                if (fallback) {
                  (fallback as HTMLElement).style.display = 'block';
                }
              }}
            />
            {/* Fallback content if image fails to load */}
            <div className="hidden p-4 text-center text-muted-foreground">
              <p>Size chart image not available.</p>
              <p className="text-sm mt-2">Please contact support for sizing information.</p>
            </div>
          </div>
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
}
