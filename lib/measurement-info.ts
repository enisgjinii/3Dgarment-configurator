/**
 * Measurement information for custom sizing
 * Contains field definitions and tooltip descriptions for Quick Fit and Full Fit
 */

export interface MeasurementField {
  key: string;
  label: string;
  tooltip: string;
  placeholder?: string;
  type?: 'number' | 'select' | 'text';
  options?: Array<{ value: string; label: string }>;
}

// Quick Fit measurements (basic, simplified)
export const QUICK_FIT_MEASUREMENTS: MeasurementField[] = [
  {
    key: 'height',
    label: 'Height',
    tooltip: 'Full body height from top of head to floor (without heels).',
    placeholder: 'Enter height',
    type: 'number',
  },
  {
    key: 'preferredFit',
    label: 'Preferred Fit (Slim / Regular / Loose)',
    tooltip: 'Choose how you want the dress to fit: body-hugging, standard, or relaxed.',
    type: 'select',
    options: [
      { value: 'slim', label: 'Slim' },
      { value: 'regular', label: 'Regular' },
      { value: 'loose', label: 'Loose' },
    ],
  },
  {
    key: 'bust',
    label: 'Bust',
    tooltip:
      'Circumference around the fullest part of the bust, measured straight across the back.',
    placeholder: 'Enter bust measurement',
    type: 'number',
  },
  {
    key: 'waist',
    label: 'Waist',
    tooltip:
      'Circumference around the narrowest part of your torso, usually above the belly button.',
    placeholder: 'Enter waist measurement',
    type: 'number',
  },
  {
    key: 'hips',
    label: 'Hips',
    tooltip: 'Around the fullest part of your hips and buttocks.',
    placeholder: 'Enter hip measurement',
    type: 'number',
  },
  {
    key: 'sleeveLength',
    label: 'Sleeve Length',
    tooltip: 'From the shoulder tip down to where you want the sleeve to end.',
    placeholder: 'Enter sleeve length',
    type: 'number',
  },
  {
    key: 'dressLength',
    label: 'Dress Length',
    tooltip:
      'From the top of the shoulder (neck point) down to the desired dress end point (knee, ankle, or floor).',
    placeholder: 'Enter dress length',
    type: 'number',
  },
];

// Full Fit measurements (comprehensive)
export const FULL_FIT_MEASUREMENTS: MeasurementField[] = [
  // Basic Info
  {
    key: 'height',
    label: 'Height',
    tooltip: 'Full body height from top of head to floor (without heels).',
    placeholder: 'Enter height',
    type: 'number',
  },
  {
    key: 'preferredFit',
    label: 'Preferred Fit (Slim / Regular / Loose)',
    tooltip: 'Choose how you want the dress to fit: body-hugging, standard, or relaxed.',
    type: 'select',
    options: [
      { value: 'slim', label: 'Slim' },
      { value: 'regular', label: 'Regular' },
      { value: 'loose', label: 'Loose' },
    ],
  },
  // Upper Body
  {
    key: 'shoulderWidth',
    label: 'Shoulder Width',
    tooltip: 'Distance from the edge of one shoulder bone to the other, straight across the back.',
    placeholder: 'Enter shoulder width',
    type: 'number',
  },
  {
    key: 'shoulderToBustPoint',
    label: 'Shoulder to Bust Point',
    tooltip: 'Vertical length from top of shoulder (base of neck) to the fullest part of the bust.',
    placeholder: 'Enter measurement',
    type: 'number',
  },
  {
    key: 'bustPointToBustPoint',
    label: 'Bust Point to Bust Point (Apex to Apex)',
    tooltip: 'Horizontal distance between the fullest points of the bust.',
    placeholder: 'Enter measurement',
    type: 'number',
  },
  {
    key: 'chest',
    label: 'Chest (Full Bust)',
    tooltip:
      'Circumference around the fullest part of the bust, measured straight across the back.',
    placeholder: 'Enter chest measurement',
    type: 'number',
  },
  {
    key: 'underbust',
    label: 'Underbust',
    tooltip: 'Circumference directly under the bust, snug but not tight.',
    placeholder: 'Enter underbust measurement',
    type: 'number',
  },
  {
    key: 'waist',
    label: 'Waist',
    tooltip:
      'Circumference around the narrowest part of your torso, usually above the belly button.',
    placeholder: 'Enter waist measurement',
    type: 'number',
  },
  {
    key: 'shoulderToWaistFront',
    label: 'Shoulder to Waist (Front)',
    tooltip:
      'Measure from the shoulder (base of neck) down the front of the body to the waistline.',
    placeholder: 'Enter measurement',
    type: 'number',
  },
  {
    key: 'shoulderToWaistBack',
    label: 'Shoulder to Waist (Back)',
    tooltip: 'Measure from the top of shoulder down the back to the waistline.',
    placeholder: 'Enter measurement',
    type: 'number',
  },
  {
    key: 'armhole',
    label: 'Armhole',
    tooltip: 'Measure around the shoulder and underarm where the sleeve seam will sit.',
    placeholder: 'Enter armhole measurement',
    type: 'number',
  },
  {
    key: 'sleeveLength',
    label: 'Sleeve Length',
    tooltip: 'From the shoulder tip down to where you want the sleeve to end.',
    placeholder: 'Enter sleeve length',
    type: 'number',
  },
  {
    key: 'bicepCircumference',
    label: 'Bicep Circumference',
    tooltip: 'Around the widest part of your upper arm.',
    placeholder: 'Enter bicep measurement',
    type: 'number',
  },
  {
    key: 'elbowCircumference',
    label: 'Elbow Circumference',
    tooltip: 'Around the elbow joint while the arm is slightly bent.',
    placeholder: 'Enter elbow measurement',
    type: 'number',
  },
  {
    key: 'wristCircumference',
    label: 'Wrist Circumference',
    tooltip: 'Around the wrist bone, where the sleeve ends.',
    placeholder: 'Enter wrist measurement',
    type: 'number',
  },
  {
    key: 'neckCircumference',
    label: 'Neck Circumference',
    tooltip: 'Around the base of the neck, where a collar would sit.',
    placeholder: 'Enter neck measurement',
    type: 'number',
  },
  // Lower Body
  {
    key: 'waistToHip',
    label: 'Waist to Hip',
    tooltip: 'Vertical distance from the waistline to the fullest part of the hips.',
    placeholder: 'Enter measurement',
    type: 'number',
  },
  {
    key: 'hipCircumference',
    label: 'Hip Circumference',
    tooltip: 'Around the fullest part of your hips and buttocks.',
    placeholder: 'Enter hip measurement',
    type: 'number',
  },
  {
    key: 'thighCircumference',
    label: 'Thigh Circumference',
    tooltip: 'Around the widest part of your upper thigh.',
    placeholder: 'Enter thigh measurement',
    type: 'number',
  },
  {
    key: 'kneeCircumference',
    label: 'Knee Circumference',
    tooltip: 'Around the middle of the knee.',
    placeholder: 'Enter knee measurement',
    type: 'number',
  },
  {
    key: 'calfCircumference',
    label: 'Calf Circumference',
    tooltip: 'Around the widest part of the calf.',
    placeholder: 'Enter calf measurement',
    type: 'number',
  },
  {
    key: 'waistToFloor',
    label: 'Waist to Floor',
    tooltip: 'From the waistline straight down to the floor (barefoot).',
    placeholder: 'Enter measurement',
    type: 'number',
  },
  {
    key: 'dressLength',
    label: 'Dress Length (Shoulder to Hem)',
    tooltip:
      'From the top of the shoulder (neck point) down to the desired dress end point (knee, ankle, or floor).',
    placeholder: 'Enter dress length',
    type: 'number',
  },
];

export const MEASUREMENT_SECTIONS = {
  quickFit: [
    {
      title: 'Basic Info',
      fields: ['height', 'preferredFit'],
    },
    {
      title: 'Body Measurements',
      fields: ['bust', 'waist', 'hips', 'sleeveLength', 'dressLength'],
    },
  ],
  fullFit: [
    {
      title: 'Basic Info',
      fields: ['height', 'preferredFit'],
    },
    {
      title: 'Upper Body Measurements',
      fields: [
        'shoulderWidth',
        'shoulderToBustPoint',
        'bustPointToBustPoint',
        'chest',
        'underbust',
        'waist',
        'shoulderToWaistFront',
        'shoulderToWaistBack',
        'armhole',
        'sleeveLength',
        'bicepCircumference',
        'elbowCircumference',
        'wristCircumference',
        'neckCircumference',
      ],
    },
    {
      title: 'Lower Body Measurements',
      fields: [
        'waistToHip',
        'hipCircumference',
        'thighCircumference',
        'kneeCircumference',
        'calfCircumference',
        'waistToFloor',
        'dressLength',
      ],
    },
  ],
};
