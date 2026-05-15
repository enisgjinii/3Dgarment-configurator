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

export function RecordingSettingsDialog({
  isOpen,
  onClose,
  onStart,
}: RecordingSettingsDialogProps) {
  const [settings, setSettings] = useState<RecordingSettings>({
    format: 'webm',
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
      <div className="bg-white dark:bg-slate-900 rounded-xl shadow-2xl max-w-sm w-full border border-slate-200 dark:border-slate-700 max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-slate-200 dark:border-slate-700 sticky top-0 bg-white dark:bg-slate-900 z-10">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">Recording Settings</h2>
          <button
            onClick={onClose}
            className="text-slate-500 hover:text-slate-900 dark:hover:text-white transition-colors"
            title="Close recording settings"
            aria-label="Close recording settings"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-4 space-y-5">
          {/* Format Selection */}
          <div>
            <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">
              Format
            </label>
            <div className="grid grid-cols-3 gap-2">
              {(['webm', 'mp4', 'gif'] as const).map((format) => (
                <button
                  key={format}
                  onClick={() => setSettings({ ...settings, format })}
                  className={`py-1.5 px-2 rounded-lg text-xs font-medium transition-all border ${
                    settings.format === format
                      ? 'bg-purple-500 border-purple-500 text-white shadow-sm'
                      : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white hover:border-purple-300 dark:hover:border-purple-700'
                  }`}
                >
                  {format.toUpperCase()}
                </button>
              ))}
            </div>
            <p className="text-[10px] text-slate-400 text-center mt-1">
              WebM is the most stable in-browser export. MP4 depends on native browser support.
            </p>
          </div>

          {/* Duration */}
          <div>
            <div className="flex justify-between items-center mb-2">
              <label className="text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                Duration
              </label>
              <span className="text-xs font-bold text-slate-900 dark:text-white bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded">
                {settings.duration}s
              </span>
            </div>
            <input
              type="range"
              min="5"
              max="30"
              step="5"
              value={settings.duration}
              onChange={(e) => setSettings({ ...settings, duration: parseInt(e.target.value) })}
              className="w-full h-1.5 bg-slate-200 dark:bg-slate-700 rounded-lg appearance-none cursor-pointer accent-purple-500"
              title="Recording duration"
              aria-label="Recording duration"
            />
            <div className="flex justify-between text-[10px] text-slate-400 mt-1">
              <span>5s</span>
              <span>15s</span>
              <span>30s</span>
            </div>
          </div>

          {/* Quality */}
          <div>
            <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">
              Quality
            </label>
            <div className="grid grid-cols-4 gap-1.5">
              {(['low', 'medium', 'high', 'ultra'] as const).map((quality) => (
                <button
                  key={quality}
                  onClick={() => setSettings({ ...settings, quality })}
                  className={`py-1.5 px-1 rounded-lg text-[10px] font-medium transition-all border ${
                    settings.quality === quality
                      ? 'bg-purple-500 border-purple-500 text-white shadow-sm'
                      : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white hover:border-purple-300 dark:hover:border-purple-700'
                  }`}
                >
                  {quality.charAt(0).toUpperCase() + quality.slice(1)}
                </button>
              ))}
            </div>
            <p className="text-[10px] text-slate-400 text-center mt-1">
              {qualityBitrates[settings.quality]} bitrate
            </p>
          </div>

          {/* FPS */}
          <div>
            <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">
              Frame Rate (FPS)
            </label>
            <div className="grid grid-cols-3 gap-2">
              {[24, 30, 60].map((fps) => (
                <button
                  key={fps}
                  onClick={() => setSettings({ ...settings, fps })}
                  className={`py-1.5 px-2 rounded-lg text-xs font-medium transition-all border ${
                    settings.fps === fps
                      ? 'bg-purple-500 border-purple-500 text-white shadow-sm'
                      : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white hover:border-purple-300 dark:hover:border-purple-700'
                  }`}
                >
                  {fps} FPS
                </button>
              ))}
            </div>
          </div>

          {/* Camera Animation */}
          <div>
            <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">
              Animation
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
                  className={`py-2 px-3 rounded-lg text-xs font-medium transition-all border ${
                    settings.cameraAnimation === value
                      ? 'bg-purple-500 border-purple-500 text-white shadow-sm'
                      : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white hover:border-purple-300 dark:hover:border-purple-700'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex gap-3 p-4 border-t border-slate-200 dark:border-slate-700 sticky bottom-0 bg-white dark:bg-slate-900 z-10">
          <Button variant="outline" onClick={onClose} size="sm" className="flex-1 h-10">
            Cancel
          </Button>
          <Button
            onClick={() => {
              onStart(settings);
              onClose();
            }}
            size="sm"
            className="flex-1 bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white h-10 shadow-md"
          >
            Start Recording
          </Button>
        </div>
      </div>
    </div>
  );
}
