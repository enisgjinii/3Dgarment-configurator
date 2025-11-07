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
        <div className="relative w-full h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950 overflow-hidden">
            {/* Animated background dots */}
            <div className="absolute top-20 left-10 w-3 h-3 bg-purple-400 rounded-full animate-pulse" />
            <div className="absolute top-36 right-24 w-2 h-2 bg-foreground/80 rounded-full animate-pulse" style={{ animationDelay: '1s' }} />
            <div className="absolute bottom-48 left-20 w-3 h-3 bg-purple-400 rounded-full animate-pulse" style={{ animationDelay: '2s' }} />

            {/* Back button */}
            <div className="absolute top-8 left-8 z-20">
                <Button
                    variant="ghost"
                    onClick={onBack}
                    className="text-white dark:text-foreground hover:text-purple-400 hover:bg-slate-800/50 dark:hover:bg-muted"
                >
                    <ArrowLeft className="w-4 h-4 mr-2" />
                    Back
                </Button>
            </div>

            {/* Theme Toggle - Top Right Corner */}
            <div className="absolute top-8 right-8 z-20">
                <ThemeToggle />
            </div>

            {/* Main content */}
            <div className="relative z-10 flex flex-col items-center justify-center h-full px-4">
                <h1 className="text-4xl md:text-6xl font-bold text-white dark:text-foreground mb-4 text-center">
                    Choose your Co-ord bottom
                </h1>

                <p className="text-lg md:text-xl text-gray-300 dark:text-muted-foreground mb-12 text-center max-w-2xl">
                    Select the bottom piece for your coordinated set
                </p>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 w-full max-w-4xl px-4">
                    {/* Co-ord with Skirt Card */}
                    <Card
                        onClick={() => onSelectBottom('skirt')}
                        className="group relative bg-slate-800/50 dark:bg-card/50 backdrop-blur-sm border-slate-700 dark:border-border hover:border-purple-500 transition-all duration-300 cursor-pointer overflow-hidden p-8 hover:scale-105 hover:shadow-2xl hover:shadow-purple-500/20"
                    >
                        <div className="flex flex-col items-center text-center space-y-4">
                            <div className="w-20 h-20 rounded-full bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center group-hover:scale-110 transition-transform duration-300">
                                <Shirt className="w-10 h-10 text-white" />
                            </div>

                            <h2 className="text-2xl font-bold text-white dark:text-foreground">Co-ord with Skirt</h2>

                            <p className="text-gray-400 dark:text-muted-foreground leading-relaxed">
                                Design a coordinated set with a custom skirt
                            </p>
                        </div>

                        {/* Hover effect overlay */}
                        <div className="absolute inset-0 bg-gradient-to-br from-purple-500/10 to-pink-500/10 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none" />
                    </Card>

                    {/* Co-ord with Pants Card */}
                    <Card
                        onClick={() => onSelectBottom('pants')}
                        className="group relative bg-slate-800/50 dark:bg-card/50 backdrop-blur-sm border-slate-700 dark:border-border hover:border-purple-500 transition-all duration-300 cursor-pointer overflow-hidden p-8 hover:scale-105 hover:shadow-2xl hover:shadow-purple-500/20"
                    >
                        <div className="flex flex-col items-center text-center space-y-4">
                            <div className="w-20 h-20 rounded-full bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center group-hover:scale-110 transition-transform duration-300">
                                <Shirt className="w-10 h-10 text-white" />
                            </div>

                            <h2 className="text-2xl font-bold text-white dark:text-foreground">Co-ord with Pants</h2>

                            <p className="text-gray-400 dark:text-muted-foreground leading-relaxed">
                                Design a coordinated set with custom pants
                            </p>
                        </div>

                        {/* Hover effect overlay */}
                        <div className="absolute inset-0 bg-gradient-to-br from-purple-500/10 to-pink-500/10 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none" />
                    </Card>
                </div>
            </div>

            {/* Subtle gradient overlay */}
            <div className="absolute inset-0 bg-gradient-to-t from-slate-900/50 to-transparent pointer-events-none" />
        </div>
    );
}
