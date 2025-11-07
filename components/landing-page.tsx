'use client';

import { Button } from '@/components/ui/button';
import { ThemeToggle } from '@/components/theme-toggle';

interface LandingPageProps {
    onGetStarted: () => void;
}

export function LandingPage({ onGetStarted }: LandingPageProps) {
    return (
        <div className="relative w-full h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950 overflow-hidden">
            {/* Theme Toggle - Top Right Corner */}
            <div className="absolute top-4 right-4 z-20">
                <ThemeToggle />
            </div>

            {/* Animated background dots */}
            <div className="absolute top-20 left-10 w-3 h-3 bg-purple-400 rounded-full animate-pulse" />
            <div className="absolute top-36 right-24 w-2 h-2 bg-foreground/80 rounded-full animate-pulse" style={{ animationDelay: '1s' }} />
            <div className="absolute bottom-48 left-20 w-3 h-3 bg-purple-400 rounded-full animate-pulse" style={{ animationDelay: '2s' }} />

            {/* Main content */}
            <div className="relative z-10 flex flex-col items-center justify-center h-full px-4 text-center">
                <h1 className="text-5xl md:text-7xl font-bold text-white dark:text-foreground mb-6 max-w-5xl leading-tight">
                    Design Your Perfect Garment
                </h1>

                <p className="text-lg md:text-xl text-gray-300 dark:text-muted-foreground mb-8 max-w-2xl leading-relaxed">
                    Create custom clothing with our advanced 3D configurator.
                    <br />
                    Choose from hundreds of design combinations and see your
                    <br />
                    creation come to life.
                </p>

                <Button
                    onClick={onGetStarted}
                    size="lg"
                    className="bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white font-semibold px-8 py-6 text-lg rounded-full shadow-lg hover:shadow-xl transition-all duration-300 transform hover:scale-105"
                >
                    Let's Begin
                </Button>
            </div>

            {/* Subtle gradient overlay */}
            <div className="absolute inset-0 bg-gradient-to-t from-slate-900/50 to-transparent pointer-events-none" />
        </div>
    );
}