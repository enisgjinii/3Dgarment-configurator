'use client';

import { Button } from '@/components/ui/button';
import { Palette, Ruler, Shirt } from 'lucide-react';

interface MobileBottomNavProps {
    currentStep: number;
    onStepChange: (step: number) => void;
    onToggleSheet: () => void;
    isSheetOpen?: boolean;
}

export function MobileBottomNav({ currentStep, onStepChange, onToggleSheet, isSheetOpen = false }: MobileBottomNavProps) {
    const navItems = [
        { step: 1, label: 'Design', icon: Shirt },
        { step: 2, label: 'Customize', icon: Palette },
        { step: 3, label: 'Size', icon: Ruler },
    ];

    return (
        <div className="fixed bottom-0 left-0 right-0 bg-black/95 backdrop-blur-md border-t border-slate-800 z-50 md:hidden safe-area-inset-bottom">
            <div className="flex items-center justify-around p-2 pb-3">
                {navItems.map((item) => {
                    const Icon = item.icon;
                    const isActive = currentStep === item.step;

                    return (
                        <button
                            key={item.step}
                            onClick={() => {
                                if (isActive && isSheetOpen) {
                                    // If clicking active tab while sheet is open, close it
                                    onToggleSheet();
                                } else {
                                    // Otherwise, change step and ensure sheet is open
                                    onStepChange(item.step);
                                }
                            }}
                            className={`flex flex-col items-center gap-1.5 px-5 py-2.5 rounded-xl transition-all active:scale-95 ${isActive
                                ? 'bg-gradient-to-r from-purple-500 to-pink-500 text-white shadow-lg shadow-purple-500/30'
                                : 'text-slate-400 hover:text-white hover:bg-slate-800/50'
                                }`}
                        >
                            <Icon className={`w-5 h-5 ${isActive ? 'animate-pulse' : ''}`} />
                            <span className="text-[10px] font-semibold uppercase tracking-wide">{item.label}</span>
                            {isActive && (
                                <div className="absolute -top-1 left-1/2 -translate-x-1/2 w-1 h-1 bg-white rounded-full" />
                            )}
                        </button>
                    );
                })}
            </div>
        </div>
    );
}
