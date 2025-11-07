'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { X } from 'lucide-react';

export interface RecordingSettings {
    format: 'webm' | 'mp4' | 'gif';
    duration: number;
    quality: 'low' | 'medium' | 'high' | 'ultra';
    fps: number;
    autoRotate: boolean;
    cameraAnimation: 'none' | 'orbit' | 'zoom' | 'spiral';
}

interface RecordingSettingsDialogProps {
    isOpen: boolean;
    onClose: () => void;
    onStart: (settings: RecordingSettings) => void;
}

export function RecordingSettingsDialog({ isOpen, onClose, onStart }: RecordingSettingsDialogProps) {
    const [settings, setSettings] = useState<RecordingSettings>({
        format: 'mp4',
        duration: 10,
        quality: 'high',
        fps: 30,
        autoRotate: true,
        cameraAnimation: 'orbit',
    });

    if (!isOpen) return null;

    const qualityBitrates = {
        low: '2 Mbps',
        medium: '5 Mbps',
        high: '8 Mbps',
        ultra: '15 Mbps',
    };

    return (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="bg-white dark:bg-slate-900 rounded-xl shadow-2xl max-w-md w-full border border-slate-200 dark:border-slate-700">
                {/* Header */}
                <div className="flex items-center justify-between p-6 border-b border-slate-200 dark:border-slate-700">
                    <h2 className="text-xl font-bold text-slate-900 dark:text-white">Recording Settings</h2>
                    <button
                        onClick={onClose}
                        className="text-slate-500 hover:text-slate-900 dark:hover:text-white transition-colors"
                    >
                        <X className="w-5 h-5" />
                    </button>
                </div>

                {/* Content */}
                <div className="p-6 space-y-6">
                    {/* Format Selection */}
                    <div>
                        <label className="block text-sm font-medium text-slate-900 dark:text-white mb-3">
                            Output Format
                        </label>
                        <div className="grid grid-cols-3 gap-2">
                            {(['webm', 'mp4', 'gif'] as const).map((format) => (
                                <button
                                    key={format}
                                    onClick={() => setSettings({ ...settings, format })}
                                    className={`py-2 px-3 rounded-lg text-sm font-medium transition-all ${settings.format === format
                                            ? 'bg-gradient-to-r from-purple-500 to-pink-500 text-white'
                                            : 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white hover:bg-slate-200 dark:hover:bg-slate-700'
                                        }`}
                                >
                                    {format.toUpperCase()}
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Duration */}
                    <div>
                        <label className="block text-sm font-medium text-slate-900 dark:text-white mb-3">
                            Duration: {settings.duration} seconds
                        </label>
                        <input
                            type="range"
                            min="5"
                            max="30"
                            step="5"
                            value={settings.duration}
                            onChange={(e) => setSettings({ ...settings, duration: parseInt(e.target.value) })}
                            className="w-full h-2 bg-slate-200 dark:bg-slate-700 rounded-lg appearance-none cursor-pointer accent-purple-500"
                        />
                        <div className="flex justify-between text-xs text-slate-500 dark:text-slate-400 mt-1">
                            <span>5s</span>
                            <span>30s</span>
                        </div>
                    </div>

                    {/* Quality */}
                    <div>
                        <label className="block text-sm font-medium text-slate-900 dark:text-white mb-3">
                            Quality: {settings.quality.charAt(0).toUpperCase() + settings.quality.slice(1)} ({qualityBitrates[settings.quality]})
                        </label>
                        <div className="grid grid-cols-4 gap-2">
                            {(['low', 'medium', 'high', 'ultra'] as const).map((quality) => (
                                <button
                                    key={quality}
                                    onClick={() => setSettings({ ...settings, quality })}
                                    className={`py-2 px-2 rounded-lg text-xs font-medium transition-all ${settings.quality === quality
                                            ? 'bg-gradient-to-r from-purple-500 to-pink-500 text-white'
                                            : 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white hover:bg-slate-200 dark:hover:bg-slate-700'
                                        }`}
                                >
                                    {quality.charAt(0).toUpperCase() + quality.slice(1)}
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* FPS */}
                    <div>
                        <label className="block text-sm font-medium text-slate-900 dark:text-white mb-3">
                            Frame Rate: {settings.fps} FPS
                        </label>
                        <div className="grid grid-cols-3 gap-2">
                            {[24, 30, 60].map((fps) => (
                                <button
                                    key={fps}
                                    onClick={() => setSettings({ ...settings, fps })}
                                    className={`py-2 px-3 rounded-lg text-sm font-medium transition-all ${settings.fps === fps
                                            ? 'bg-gradient-to-r from-purple-500 to-pink-500 text-white'
                                            : 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white hover:bg-slate-200 dark:hover:bg-slate-700'
                                        }`}
                                >
                                    {fps}
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Camera Animation */}
                    <div>
                        <label className="block text-sm font-medium text-slate-900 dark:text-white mb-3">
                            Camera Animation
                        </label>
                        <div className="grid grid-cols-2 gap-2">
                            {[
                                { value: 'none', label: 'Static' },
                                { value: 'orbit', label: 'Orbit' },
                                { value: 'zoom', label: 'Zoom In/Out' },
                                { value: 'spiral', label: 'Spiral' },
                            ].map(({ value, label }) => (
                                <button
                                    key={value}
                                    onClick={() => setSettings({ ...settings, cameraAnimation: value as any })}
                                    className={`py-2 px-3 rounded-lg text-sm font-medium transition-all ${settings.cameraAnimation === value
                                            ? 'bg-gradient-to-r from-purple-500 to-pink-500 text-white'
                                            : 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white hover:bg-slate-200 dark:hover:bg-slate-700'
                                        }`}
                                >
                                    {label}
                                </button>
                            ))}
                        </div>
                    </div>
                </div>

                {/* Footer */}
                <div className="flex gap-3 p-6 border-t border-slate-200 dark:border-slate-700">
                    <Button
                        variant="outline"
                        onClick={onClose}
                        className="flex-1"
                    >
                        Cancel
                    </Button>
                    <Button
                        onClick={() => {
                            onStart(settings);
                            onClose();
                        }}
                        className="flex-1 bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white"
                    >
                        Start Recording
                    </Button>
                </div>
            </div>
        </div>
    );
}
