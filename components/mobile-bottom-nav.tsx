'use client';

import { Button } from '@/components/ui/button';
import { Palette, Ruler, Shirt } from 'lucide-react';

interface MobileBottomNavProps {
    currentStep: number;
    onStepChange: (step: number) => void;
    onToggleSheet: () => void;
}

export function MobileBottomNav({ currentStep, onStepChange, onToggleSheet }: MobileBottomNavProps) {
    const navItems = [
        { step: 1, label: 'Design', icon: Shirt },
        { step: 2, label: 'Customize', icon: Palette },
        { step: 3, label: 'Size', icon: Ruler },
    ];

    return (
        <div className="fixed bottom-0 left-0 right-0 bg-black border-t border-slate-800 z-50 md:hidden">
            <div className="flex items-center justify-around p-3">
                {navItems.map((item) => {
                    const Icon = item.icon;
                    const isActive = currentStep === item.step;

                    return (
                        <button
                            key={item.step}
                            onClick={() => {
                                onStepChange(item.step);
                                onToggleSheet();
                            }}
                            className={`flex flex-col items-center gap-1 px-4 py-2 rounded-lg transition-all ${isActive
                                    ? 'bg-gradient-to-r from-purple-500 to-pink-500 text-white'
                                    : 'text-slate-400 hover:text-white'
                                }`}
                        >
                            <Icon className="w-5 h-5" />
                            <span className="text-xs font-medium">{item.label}</span>
                        </button>
                    );
                })}
            </div>
        </div>
    );
}
