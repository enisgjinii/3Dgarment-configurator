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

interface SizeChartProps {
  trigger?: React.ReactNode;
}

export function SizeChart({ trigger }: SizeChartProps) {
  const [open, setOpen] = useState(false);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger || (
          <Button variant="outline" size="sm" className="gap-2">
            <RulerIcon className="h-4 w-4" />
            Size Chart
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="max-w-[90vw] sm:max-w-[80vw] md:max-w-4xl lg:max-w-5xl max-h-[90vh] w-full flex flex-col">
        <DialogHeader>
          <DialogTitle className="text-lg sm:text-xl">Women&apos;s Size Chart</DialogTitle>
          <DialogDescription className="text-sm">
            Reference this chart to find your perfect fit
          </DialogDescription>
        </DialogHeader>
        <ScrollArea className="flex-1 w-full rounded-md border">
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
        <div className="flex justify-end pt-2">
          <Button variant="outline" onClick={() => setOpen(false)}>
            Close
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
