'use client';

import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { Shirt, Palette, Image, Upload } from 'lucide-react';

interface BottomNavigationProps {
  activeSection: string;
  onSectionChange: (section: string) => void;
}

const sections = [
  { id: 'model', label: 'Model', icon: Shirt },
  { id: 'colors', label: 'Colors', icon: Palette },
  { id: 'textures', label: 'Textures', icon: Image },
  { id: 'logo', label: 'Logo', icon: Upload },
];

export function BottomNavigation({ activeSection, onSectionChange }: BottomNavigationProps) {
  return (
    <div className="fixed bottom-0 left-0 right-0 bg-background border-t border-border md:hidden z-50">
      <div className="flex items-center justify-around py-2 px-4">
        {sections.map(({ id, label, icon: Icon }) => (
          <Button
            key={id}
            variant={activeSection === id ? 'default' : 'ghost'}
            size="sm"
            className={cn(
              'flex flex-col items-center gap-1 h-auto py-2 px-3',
              activeSection === id && 'bg-primary text-primary-foreground',
            )}
            onClick={() => onSectionChange(id)}
          >
            <Icon className="h-5 w-5" />
            <span className="text-xs">{label}</span>
          </Button>
        ))}
      </div>
    </div>
  );
}
