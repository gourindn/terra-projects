/* ==========================================================================
   ChordCraft Song Structure Presets (js/presets.js)
   Provides built-in song arrangements and helper utilities to build
   numbered section objects (e.g., Verse 1, Verse 2).
   ========================================================================== */

import { generateId } from './storage.js';

/**
 * Valid section types supported across ChordCraft V1.
 */
export const SECTION_TYPES = [
    'Intro',
    'Verse',
    'Pre-Chorus',
    'Chorus',
    'Bridge',
    'Instrumental',
    'Final Chorus',
    'Outro'
];

/**
 * Built-in song structure templates matching the options in index.html
 * plus genre-ready presets from the V1 specification.
 */
export const BUILTIN_TEMPLATES = {
    'full-song': {
        id: 'full-song',
        name: 'Full Song',
        sections: [
            'Intro',
            'Verse',
            'Pre-Chorus',
            'Chorus',
            'Verse',
            'Chorus',
            'Bridge',
            'Chorus',
            'Outro'
        ]
    },
    'pop-standard': {
        id: 'pop-standard',
        name: 'Pop Standard',
        sections: [
            'Verse',
            'Pre-Chorus',
            'Chorus',
            'Verse',
            'Chorus',
            'Chorus'
        ]
    },
    'lofi-loop': {
        id: 'lofi-loop',
        name: 'Lo-fi Loop (A-B-A-B)',
        sections: [
            'Intro',
            'Verse',
            'Chorus',
            'Verse',
            'Chorus',
            'Outro'
        ]
    },
    'trap-banger': {
        id: 'trap-banger',
        name: 'Trap Arrangement',
        sections: [
            'Intro',
            'Chorus',
            'Verse',
            'Chorus',
            'Verse',
            'Chorus',
            'Outro'
        ]
    },
    'rnb-smooth': {
        id: 'rnb-smooth',
        name: 'R&B Arrangement',
        sections: [
            'Intro',
            'Verse',
            'Pre-Chorus',
            'Chorus',
            'Verse',
            'Bridge',
            'Final Chorus',
            'Outro'
        ]
    }
};

/**
 * Converts an array of section type names (e.g. ['Verse', 'Chorus', 'Verse'])
 * into full section objects with clean numbered labels ('Verse 1', 'Chorus 1', 'Verse 2').
 */
export function buildSectionsFromTypes(sectionTypes = []) {
    const typeCounts = {};

    return sectionTypes.map((type) => {
        const cleanType = SECTION_TYPES.includes(type) ? type : 'Verse';
        typeCounts[cleanType] = (typeCounts[cleanType] || 0) + 1;

        return {
            id: generateId('sec'),
            type: cleanType,
            label: `${cleanType} ${typeCounts[cleanType]}`,
            chords: []
        };
    });
}

/**
 * Looks up a built-in template by key and returns fresh section objects.
 */
export function getTemplateSections(templateKey) {
    const template = BUILTIN_TEMPLATES[templateKey];
    if (!template) return [];
    return buildSectionsFromTypes(template.sections);
}

/**
 * Helper to create a single new section object with smart numbering
 * based on existing sections in the timeline.
 */
export function createSingleSection(type, existingSections = []) {
    const cleanType = SECTION_TYPES.includes(type) ? type : 'Verse';
    const existingCount = existingSections.filter((s) => s.type === cleanType).length;

    return {
        id: generateId('sec'),
        type: cleanType,
        label: `${cleanType} ${existingCount + 1}`,
        chords: []
    };
}
