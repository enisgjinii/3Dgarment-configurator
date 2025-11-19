'use client';

import { useState } from 'react';
import { Info, ChevronRight, ChevronLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import type { QuickFitMeasurements, FullFitMeasurements } from '@/lib/types/garment';
import toast from 'react-hot-toast';
import {
  QUICK_FIT_MEASUREMENTS,
  FULL_FIT_MEASUREMENTS,
  MEASUREMENT_SECTIONS,
  type MeasurementField,
} from '@/lib/measurement-info';

interface CustomSizingProps {
  measurements?: QuickFitMeasurements | FullFitMeasurements;
  customSizingType?: 'quick-fit' | 'full-fit';
  onMeasurementsChange: (
    measurements: QuickFitMeasurements | FullFitMeasurements,
    type: 'quick-fit' | 'full-fit',
  ) => void;
}

export function CustomSizing({
  measurements = {},
  customSizingType = 'quick-fit',
  onMeasurementsChange,
}: CustomSizingProps) {
  const [fitType, setFitType] = useState<'quick-fit' | 'full-fit'>(customSizingType);
  const [currentSectionIndex, setCurrentSectionIndex] = useState(0);

  const currentMeasurements =
    fitType === 'quick-fit' ? QUICK_FIT_MEASUREMENTS : FULL_FIT_MEASUREMENTS;
  const sections =
    fitType === 'quick-fit' ? MEASUREMENT_SECTIONS.quickFit : MEASUREMENT_SECTIONS.fullFit;

  const updateMeasurement = (key: string, value: any) => {
    const updated = { ...measurements, [key]: value };
    onMeasurementsChange(updated, fitType);
  };

  const handleFitTypeChange = (type: 'quick-fit' | 'full-fit') => {
    setFitType(type);
    setCurrentSectionIndex(0); // Reset to first section
    // Reset measurements when switching types
    onMeasurementsChange({}, type);
  };

  const handleNext = () => {
    // Validate required fields in current section
    const fields = currentSection.fields;
    const missing = fields.filter((key) => {
      const value = (measurements as any)?.[key];
      return value === undefined || value === '' || value === null;
    });

    if (missing.length > 0) {
      // manual error handling - show inline Alert
      toast.error('Please complete all required fields in this section before continuing.');
      return;
    }

    if (currentSectionIndex < sections.length - 1) {
      setCurrentSectionIndex(currentSectionIndex + 1);
    }
  };

  const handleBack = () => {
    if (currentSectionIndex > 0) {
      setCurrentSectionIndex(currentSectionIndex - 1);
    }
  };

  const isFirstSection = currentSectionIndex === 0;
  const isLastSection = currentSectionIndex === sections.length - 1;
  const currentSection = sections[currentSectionIndex];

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
            onChange={(e) =>
              updateMeasurement(field.key, e.target.value ? Number(e.target.value) : undefined)
            }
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

      {/* Progress Indicator */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-sm">
          <span className="font-medium text-foreground">
            Step {currentSectionIndex + 1} of {sections.length}
          </span>
          <span className="text-muted-foreground">{currentSection.title}</span>
        </div>
        <div className="w-full bg-muted rounded-full h-2">
          <div
            className="bg-primary h-2 rounded-full transition-all duration-300"
            style={{ width: `${((currentSectionIndex + 1) / sections.length) * 100}%` }}
          />
        </div>
      </div>

      {/* Section Navigation Pills */}
      <div className="flex gap-2 flex-wrap">
        {sections.map((section, index) => (
          <button
            key={section.title}
            type="button"
            onClick={() => setCurrentSectionIndex(index)}
            className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${
              index === currentSectionIndex
                ? 'bg-primary text-primary-foreground'
                : index < currentSectionIndex
                  ? 'bg-primary/20 text-primary hover:bg-primary/30'
                  : 'bg-muted text-muted-foreground hover:bg-muted/80'
            }`}
          >
            {section.title}
          </button>
        ))}
      </div>

      {/* Current Section Content */}
      <div className="space-y-4 min-h-[300px]">
        <div className="border-b border-border pb-3">
          <h3 className="text-lg font-semibold text-foreground">{currentSection.title}</h3>
          <p className="text-sm text-muted-foreground mt-1">
            {currentSection.title === 'Basic Info' &&
              "Let's start with your essential measurements and fit preference"}
            {currentSection.title === 'Body Measurements' &&
              'Now provide your body measurements for a perfect fit'}
            {currentSection.title === 'Upper Body Measurements' &&
              'Detailed measurements for the upper portion of your garment'}
            {currentSection.title === 'Lower Body Measurements' &&
              'Complete with lower body measurements for the perfect fit'}
          </p>
        </div>

        {/* Unit Selection - Show only on first section */}
        {isFirstSection && (
          <div className="space-y-2 bg-muted/50 p-4 rounded-lg border border-border">
            <Label htmlFor="unit" className="text-sm font-medium">
              Measurement Unit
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
            <p className="text-xs text-muted-foreground">All measurements will be in this unit</p>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {currentSection.fields.map((fieldKey) => {
            const field = currentMeasurements.find((f) => f.key === fieldKey);
            return field ? renderField(field) : null;
          })}
        </div>

        {/* Notes field - Show only on last section */}
        {isLastSection && (
          <div className="space-y-2 mt-4">
            <div className="flex items-center gap-2">
              <Label htmlFor="notes" className="text-sm font-medium">
                Additional Notes or Preferences (Optional)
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
                  Add any fit preferences, design adjustments, or special tailoring requests (e.g.,
                  "I prefer a slightly loose fit around the waist", "Please add extra room in the
                  shoulders").
                </PopoverContent>
              </Popover>
            </div>
            <textarea
              id="notes"
              placeholder="E.g., 'I prefer slightly loose fit around waist' or 'Extra room needed in shoulders'..."
              value={(measurements as any)?.notes ?? ''}
              onChange={(e) => updateMeasurement('notes', e.target.value)}
              rows={3}
              className="w-full px-3 py-2 border border-border rounded-md bg-background text-foreground resize-none focus:outline-none focus:ring-2 focus:ring-primary"
            />
          </div>
        )}
      </div>

      {/* Navigation Buttons */}
      <div className="flex gap-3 pt-4 border-t border-border">
        {!isFirstSection && (
          <Button
            type="button"
            variant="outline"
            onClick={handleBack}
            className="flex-1 border-slate-700 text-slate-300 hover:bg-slate-800 hover:text-white transition-colors"
          >
            <ChevronLeft className="h-4 w-4 mr-2" />
            Previous
          </Button>
        )}

        {!isLastSection ? (
          <Button
            type="button"
            onClick={handleNext}
            className={
              isFirstSection
                ? 'w-full bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white'
                : 'flex-1 bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white'
            }
          >
            Continue
            <ChevronRight className="h-4 w-4 ml-2" />
          </Button>
        ) : (
          <Button
            type="button"
            variant="default"
            onClick={() => {
              // Optionally scroll to top or show completion message
            }}
            className={isFirstSection ? 'w-full' : 'flex-1'}
          >
            Done - Review & Complete
          </Button>
        )}
      </div>

      {/* Summary when on last step */}
      {isLastSection && (
        <div className="mt-4 p-4 bg-primary/10 border border-primary/20 rounded-lg">
          <h4 className="text-sm font-semibold mb-2 text-primary">✓ All Sections Complete</h4>
          <p className="text-xs text-muted-foreground">
            Review your measurements using the section pills above. When ready, click the main
            "Complete" button below to finish your custom order.
          </p>
        </div>
      )}
    </div>
  );
}
