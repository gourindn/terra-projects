/* ==========================================================================
   ChordCraft Music Theory & Progression Engine (js/theory.js)
   Pure music theory logic: builds scales, diatonic chords, Roman numerals,
   note spellings, and section/genre/mood-aware chord progressions.
   ========================================================================== */

// 12 Chromatic Pitch Classes
const SHARP_NOTES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const FLAT_NOTES  = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];

// Keys that naturally read cleaner with flats
const FLAT_PREFERRED_KEYS = ['F', 'D#', 'G#', 'A#'];

// Scale definitions: semitone intervals + chord qualities for each degree (1-7)
const SCALES = {
    'major': {
        name: 'Major',
        intervals: [0, 2, 4, 5, 7, 9, 11],
        triads: ['maj', 'min', 'min', 'maj', 'maj', 'min', 'dim'],
        sevenths: ['maj7', 'm7', 'm7', 'maj7', '7', 'm7', 'm7b5'],
        extended: ['maj9', 'm9', 'm7', 'maj9', '9', 'm9', 'm7b5'],
        romans: ['I', 'ii', 'iii', 'IV', 'V', 'vi', 'vii°']
    },
    'natural-minor': {
        name: 'Natural Minor',
        intervals: [0, 2, 3, 5, 7, 8, 10],
        triads: ['min', 'dim', 'maj', 'min', 'min', 'maj', 'maj'],
        sevenths: ['m7', 'm7b5', 'maj7', 'm7', 'm7', 'maj7', '7'],
        extended: ['m9', 'm7b5', 'maj9', 'm9', 'm9', 'maj9', '9'],
        romans: ['i', 'ii°', 'III', 'iv', 'v', 'VI', 'VII']
    },
    'harmonic-minor': {
        name: 'Harmonic Minor',
        intervals: [0, 2, 3, 5, 7, 8, 11],
        triads: ['min', 'dim', 'aug', 'min', 'maj', 'maj', 'dim'],
        sevenths: ['m(maj7)', 'm7b5', 'maj7#5', 'm7', '7', 'maj7', 'dim7'],
        extended: ['m(maj9)', 'm7b5', 'maj7#5', 'm9', '7b9', 'maj9', 'dim7'],
        romans: ['i', 'ii°', 'III+', 'iv', 'V', 'VI', 'vii°']
    },
    'melodic-minor': {
        name: 'Melodic Minor',
        intervals: [0, 2, 3, 5, 7, 9, 11],
        triads: ['min', 'min', 'aug', 'maj', 'maj', 'dim', 'dim'],
        sevenths: ['m(maj7)', 'm7', 'maj7#5', '7', '7', 'm7b5', 'm7b5'],
        extended: ['m(maj9)', 'm9', 'maj7#5', '9', '9', 'm7b5', 'm7b5'],
        romans: ['i', 'ii', 'III+', 'IV', 'V', 'vi°', 'vii°']
    }
};

// Chord formulas in semitones from chord root
const CHORD_INTERVALS = {
    'maj': [0, 4, 7],
    'min': [0, 3, 7],
    'dim': [0, 3, 6],
    'aug': [0, 4, 8],
    'sus2': [0, 2, 7],
    'sus4': [0, 5, 7],
    'maj7': [0, 4, 7, 11],
    'm7': [0, 3, 7, 10],
    '7': [0, 4, 7, 10],
    'm7b5': [0, 3, 6, 10],
    'dim7': [0, 3, 6, 9],
    'm(maj7)': [0, 3, 7, 11],
    'maj7#5': [0, 4, 8, 11],
    'maj9': [0, 4, 7, 11, 14],
    'm9': [0, 3, 7, 10, 14],
    '9': [0, 4, 7, 10, 14],
    '7b9': [0, 4, 7, 10, 13],
    'm(maj9)': [0, 3, 7, 11, 14]
};

// Musical progression patterns (0-indexed scale degrees: 0 = I/i, 3 = IV/iv, 4 = V/v, 5 = vi/VI)
const PROGRESSION_PATTERNS = {
    major: {
        default: [
            [0, 4, 5, 3], // I - V - vi - IV (Classic Pop)
            [0, 5, 3, 4], // I - vi - IV - V (50s / Doo-wop / Ballad)
            [5, 3, 0, 4], // vi - IV - I - V (Emotional Anthem)
            [3, 4, 2, 5], // IV - V - iii - vi (J-Pop / Anime / Uplifting)
            [1, 4, 0, 5]  // ii - V - I - vi (Jazz / R&B / Lo-fi)
        ],
        chorus: [
            [0, 4, 5, 3], // I - V - vi - IV
            [3, 0, 4, 5], // IV - I - V - vi
            [0, 3, 5, 4]  // I - IV - vi - V
        ],
        preChorus: [
            [1, 3, 4, 4], // ii - IV - V - V (Builds strong tension into Chorus)
            [5, 3, 1, 4], // vi - IV - ii - V
            [3, 4, 5, 4]  // IV - V - vi - V
        ],
        bridge: [
            [5, 3, 0, 4], // vi - IV - I - V
            [3, 1, 5, 4], // IV - ii - vi - V
            [2, 5, 3, 4]  // iii - vi - IV - V
        ],
        sadOrEmotional: [
            [5, 3, 0, 4], // vi - IV - I - V
            [5, 2, 3, 0], // vi - iii - IV - I
            [1, 5, 3, 4]  // ii - vi - IV - V
        ],
        lofiOrRnb: [
            [1, 4, 0, 5], // ii - V - I - vi
            [3, 2, 1, 0], // IV - iii - ii - I
            [0, 2, 1, 4]  // I - iii - ii - V
        ]
    },
    minor: {
        default: [
            [0, 5, 2, 6], // i - VI - III - VII (Modern Pop/EDM/Anthem)
            [0, 3, 5, 4], // i - iv - VI - V (Classic Dramatic Minor)
            [0, 6, 5, 6], // i - VII - VI - VII (Andalusian / Rock / Cinematic)
            [0, 5, 3, 4], // i - VI - iv - V (Trap / Dark Melodic)
            [1, 4, 0, 5]  // ii° - V - i - VI (Soul / R&B Minor)
        ],
        chorus: [
            [0, 5, 2, 6], // i - VI - III - VII
            [5, 6, 0, 2], // VI - VII - i - III
            [0, 3, 6, 2]  // i - iv - VII - III
        ],
        preChorus: [
            [3, 5, 1, 4], // iv - VI - ii° - V
            [5, 3, 4, 4], // VI - iv - V - V
            [1, 3, 6, 4]  // ii° - iv - VII - V
        ],
        bridge: [
            [3, 0, 5, 4], // iv - i - VI - V
            [5, 2, 3, 4], // VI - III - iv - V
            [2, 6, 3, 4]  // III - VII - iv - V
        ],
        sadOrEmotional: [
            [0, 5, 3, 4], // i - VI - iv - V
            [0, 3, 6, 2], // i - iv - VII - III
            [5, 3, 0, 4]  // VI - iv - i - V
        ],
        lofiOrRnb: [
            [1, 4, 0, 3], // ii° - V - i - iv
            [0, 2, 3, 4], // i - III - iv - V
            [3, 2, 1, 0]  // iv - III - ii° - i
        ]
    }
};

/**
 * Normalizes a root key name to pitch index (0-11) and chooses sharp/flat spelling.
 */
function getNotePalette(rootKey) {
    const cleanRoot = rootKey.trim();
    let index = SHARP_NOTES.indexOf(cleanRoot);
    if (index === -1) {
        index = FLAT_NOTES.indexOf(cleanRoot);
    }
    if (index === -1) index = 0; // Fallback to C

    const useFlats = FLAT_PREFERRED_KEYS.includes(cleanRoot);
    return {
        rootIndex: index,
        notesArray: useFlats ? FLAT_NOTES : SHARP_NOTES
    };
}

/**
 * Formats a chord symbol nicely (e.g., C + maj -> C, A + min -> Am, G + m7 -> Gm7).
 */
function formatChordSymbol(rootNote, quality) {
    if (quality === 'maj') return rootNote;
    if (quality === 'min') return `${rootNote}m`;
    return `${rootNote}${quality}`;
}

/**
 * Formats a Roman numeral with chord quality suffix (e.g., vi + m7 -> vi7).
 */
function formatRomanNumeral(baseRoman, quality) {
    if (quality === 'maj' || quality === 'min' || quality === 'dim' || quality === 'aug') {
        return baseRoman;
    }
    if (quality === 'm7') return `${baseRoman}7`;
    if (quality === 'm9') return `${baseRoman}9`;
    return `${baseRoman}${quality.replace(/^m/, '')}`;
}

/**
 * Builds the 7 diatonic chord objects for a given Key, Scale, and Complexity.
 */
export function buildScaleChords(key = 'C', scaleKey = 'major', complexity = 'simple') {
    const scale = SCALES[scaleKey] || SCALES['major'];
    const { rootIndex, notesArray } = getNotePalette(key);

    let qualityPool = scale.triads;
    if (complexity === 'intermediate') qualityPool = scale.sevenths;
    if (complexity === 'advanced') qualityPool = scale.extended;

    return scale.intervals.map((semitoneOffset, degreeIndex) => {
        const chordRootIndex = (rootIndex + semitoneOffset) % 12;
        const chordRootName = notesArray[chordRootIndex];
        let quality = qualityPool[degreeIndex];

        // Add occasional sus2/sus4 color in intermediate mode on I, IV, or V chords
        if (complexity === 'intermediate' && (degreeIndex === 0 || degreeIndex === 3) && Math.random() < 0.25) {
            quality = Math.random() < 0.5 ? 'sus2' : 'sus4';
        }

        const intervals = CHORD_INTERVALS[quality] || CHORD_INTERVALS['maj'];
        const notes = intervals.map((step) => notesArray[(chordRootIndex + step) % 12]);

        return {
            degree: degreeIndex + 1,
            root: chordRootName,
            quality,
            symbol: formatChordSymbol(chordRootName, quality),
            roman: formatRomanNumeral(scale.romans[degreeIndex], quality),
            notes,
            locked: false
        };
    });
}

/**
 * Returns a human-readable scale label (e.g., "C Major" or "A Natural Minor").
 */
export function getReadableScaleName(key = 'C', scaleKey = 'major') {
    const scale = SCALES[scaleKey] || SCALES['major'];
    const { rootIndex, notesArray } = getNotePalette(key);
    return `${notesArray[rootIndex]} ${scale.name}`;
}

/**
 * Picks the most musically fitting progression pattern list for the current context.
 */
function selectPatternPool(scaleKey, genre, mood, sectionType) {
    const isMinor = scaleKey !== 'major';
    const bank = isMinor ? PROGRESSION_PATTERNS.minor : PROGRESSION_PATTERNS.major;

    const lowerSection = (sectionType || '').toLowerCase();
    if (lowerSection.includes('pre-chorus')) return bank.preChorus;
    if (lowerSection.includes('chorus')) return bank.chorus;
    if (lowerSection.includes('bridge')) return bank.bridge;

    if (genre === 'lofi' || genre === 'rnb') return bank.lofiOrRnb;
    if (mood === 'sad' || mood === 'emotional' || mood === 'dark') return bank.sadOrEmotional;

    return bank.default;
}

/**
 * Generates a 4-chord progression for a specific song section,
 * preserving any chords the user has locked.
 */
export function generateSectionProgression(settings, sectionType = 'Verse', existingChords = []) {
    const { key, scale, genre, mood, complexity } = settings;
    const diatonicChords = buildScaleChords(key, scale, complexity);
    const pool = selectPatternPool(scale, genre, mood, sectionType);

    // Pick a random pattern from the matching musical pool
    const chosenPattern = pool[Math.floor(Math.random() * pool.length)];

    return chosenPattern.map((degreeIndex, barIndex) => {
        const previousChord = existingChords[barIndex];
        if (previousChord && previousChord.locked) {
            return { ...previousChord };
        }

        const freshChord = diatonicChords[degreeIndex] || diatonicChords[0];
        return {
            ...freshChord,
            locked: false
        };
    });
}
