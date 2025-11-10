// Convert display name to filename format
export function toFilename(displayName: string): string {
    return displayName.toLowerCase().replace(/\s+/g, '');
}

// Convert filename format to display name
export function toDisplayName(filename: string): string {
    // Handle special cases
    const specialCases: Record<string, string> = {
        'offshoulder': 'Off Shoulder',
        'shorterwaterfall': 'Shorter Waterfall',
        'maxifullcircle': 'Maxi Full Circle',
        'midifullcircle': 'Midi Full Circle',
        'minifullcircle': 'Mini Full Circle',
        'fullpleated': 'Full Pleated',
        'highneck': 'Highneck',
        'vneck': 'Vneck',
    };

    if (specialCases[filename]) {
        return specialCases[filename];
    }

    // Capitalize first letter of each word
    return filename
        .split(/(?=[A-Z])/)
        .map(word => word.charAt(0).toUpperCase() + word.slice(1))
        .join(' ');
}
