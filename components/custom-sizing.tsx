'use client';

import { useState } from 'react';
import { Info } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import type { QuickFitMeasurements, FullFitMeasurements } from '@/lib/types/garment';
import {
  QUICK_FIT_MEASUREMENTS,
  FULL_FIT_MEASUREMENTS,
  MEASUREMENT_SECTIONS,
  type MeasurementField,
} from '@/lib/measurement-info';

interface CustomSizingProps {
  measurements?: QuickFitMeasurements | FullFitMeasurements;
  customSizingType?: 'quick-fit' | 'full-fit';
  onMeasurementsChange: (measurements: QuickFitMeasurements | FullFitMeasurements, type: 'quick-fit' | 'full-fit') => void;
}

export function CustomSizing({ measurements = {}, customSizingType = 'quick-fit', onMeasurementsChange }: CustomSizingProps) {
  const [fitType, setFitType] = useState<'quick-fit' | 'full-fit'>(customSizingType);

  const currentMeasurements = fitType === 'quick-fit' ? QUICK_FIT_MEASUREMENTS : FULL_FIT_MEASUREMENTS;
  const sections = fitType === 'quick-fit' ? MEASUREMENT_SECTIONS.quickFit : MEASUREMENT_SECTIONS.fullFit;

  const updateMeasurement = (key: string, value: any) => {
    const updated = { ...measurements, [key]: value };
    onMeasurementsChange(updated, fitType);
  };

  const handleFitTypeChange = (type: 'quick-fit' | 'full-fit') => {
    setFitType(type);
    // Reset measurements when switching types
    onMeasurementsChange({}, type);
  };

  const renderField = (field: MeasurementField) => {
    const value = (measurements as any)?.[field.key] ?? '';

    return (
      <div key={field.key} className="space-y-2">
        <div className="flex items-center gap-2">
          <Label htmlFor={field.key} className="text-sm font-medium">
            {field.label}
          </Label>
          <Popover>
            <PopoverTrigger asChild>
              <button
                type="button"
                className="text-muted-foreground hover:text-foreground transition-colors"
                aria-label={`Info about ${field.label}`}
              >
                <Info className="h-4 w-4" />
              </button>
            </PopoverTrigger>
            <PopoverContent className="w-80 text-sm" align="start">
              {field.tooltip}
            </PopoverContent>
          </Popover>
        </div>

        {field.type === 'select' && field.options ? (
          <select
            id={field.key}
            value={value}
            onChange={(e) => updateMeasurement(field.key, e.target.value)}
            className="w-full px-3 py-2 border border-border rounded-md bg-background text-foreground"
          >
            <option value="">Select...</option>
            {field.options.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        ) : (
          <input
            id={field.key}
            type="number"
            placeholder={field.placeholder}
            value={value}
            onChange={(e) => updateMeasurement(field.key, e.target.value ? Number(e.target.value) : undefined)}
            className="w-full px-3 py-2 border border-border rounded-md bg-background text-foreground"
          />
        )}
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* Fit Type Tabs */}
      <div className="flex gap-2">
        <Button
          type="button"
          variant={fitType === 'quick-fit' ? 'default' : 'outline'}
          onClick={() => handleFitTypeChange('quick-fit')}
          className="flex-1"
        >
          Quick Fit
        </Button>
        <Button
          type="button"
          variant={fitType === 'full-fit' ? 'default' : 'outline'}
          onClick={() => handleFitTypeChange('full-fit')}
          className="flex-1"
        >
          Full Fit
        </Button>
      </div>

      {/* Unit Selection */}
      <div className="space-y-2">
        <Label htmlFor="unit" className="text-sm font-medium">
          Unit
        </Label>
        <select
          id="unit"
          value={(measurements as any)?.unit || 'cm'}
          onChange={(e) => updateMeasurement('unit', e.target.value as 'cm' | 'in')}
          className="w-full px-3 py-2 border border-border rounded-md bg-background text-foreground"
        >
          <option value="cm">Centimeters (cm)</option>
          <option value="in">Inches (in)</option>
        </select>
      </div>

      {/* Measurement Sections */}
      {sections.map((section) => (
        <div key={section.title} className="space-y-4">
          <h3 className="text-lg font-semibold text-foreground border-b border-border pb-2">
            {section.title}
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {section.fields.map((fieldKey) => {
              const field = currentMeasurements.find((f) => f.key === fieldKey);
              return field ? renderField(field) : null;
            })}
          </div>
        </div>
      ))}

      {/* Custom Notes */}
      <div className="space-y-2">
        <div className="flex items-center gap-2">
          <Label htmlFor="notes" className="text-sm font-medium">
            Custom Preferences / Notes
          </Label>
          <Popover>
            <PopoverTrigger asChild>
              <button
                type="button"
                className="text-muted-foreground hover:text-foreground transition-colors"
                aria-label="Info about custom notes"
              >
                <Info className="h-4 w-4" />
              </button>
            </PopoverTrigger>
            <PopoverContent className="w-80 text-sm" align="start">
              Add any fit preferences, design adjustments, or special tailoring requests.
            </PopoverContent>
          </Popover>
        </div>
        <textarea
          id="notes"
          placeholder="Add any fit preferences, design adjustments, or special tailoring requests..."
          value={(measurements as any)?.notes ?? ''}
          onChange={(e) => updateMeasurement('notes', e.target.value)}
          rows={4}
          className="w-full px-3 py-2 border border-border rounded-md bg-background text-foreground resize-none"
        />
      </div>
    </div>
  );
}
