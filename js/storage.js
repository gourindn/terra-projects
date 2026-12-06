/* ==========================================================================
   ChordCraft Storage & State Manager (js/storage.js)
   Lightweight project and custom preset storage using LocalStorage with
   automatic in-memory fallback (no IndexedDB required).
   ========================================================================== */

const PROJECTS_KEY = 'chordcraft_v1_projects';
const PRESETS_KEY = 'chordcraft_v1_custom_presets';

// In-memory fallback store so the app never crashes even if storage is restricted
let memoryStore = {
    projects: [],
    customPresets: []
};

/**
 * Safely reads and parses JSON from localStorage with memory fallback.
 */
function readStorage(key, fallbackKey) {
    try {
        const raw = window.localStorage.getItem(key);
        if (!raw) return [...memoryStore[fallbackKey]];
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
            memoryStore[fallbackKey] = parsed;
            return parsed;
        }
        return [...memoryStore[fallbackKey]];
    } catch (error) {
        console.warn(`Storage read fallback active for ${key}:`, error);
        return [...memoryStore[fallbackKey]];
    }
}

/**
 * Safely writes JSON to localStorage and updates in-memory mirror.
 */
function writeStorage(key, fallbackKey, data) {
    memoryStore[fallbackKey] = data;
    try {
        window.localStorage.setItem(key, JSON.stringify(data));
        return true;
    } catch (error) {
        console.warn(`Storage write fallback active for ${key}:`, error);
        return false;
    }
}

/**
 * Generates a unique ID with a readable prefix.
 */
export function generateId(prefix = 'id') {
    return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

/**
 * Creates a brand-new project object with default V1 harmonic settings.
 * Structured to support future songwriter chord-structure analysis.
 */
export function createNewProjectData(name = 'Untitled Project') {
    const now = new Date().toISOString();
    return {
        id: generateId('proj'),
        name: name.trim() || 'Untitled Project',
        createdAt: now,
        updatedAt: now,
        settings: {
            key: 'C',
            scale: 'major',
            timeSignature: '4/4',
            genre: 'pop',
            mood: 'emotional',
            instrument: 'piano',
            complexity: 'simple'
        },
        sections: [
            { id: generateId('sec'), type: 'Verse', label: 'Verse 1', chords: [] },
            { id: generateId('sec'), type: 'Chorus', label: 'Chorus 1', chords: [] }
        ]
    };
}

/**
 * Returns all saved projects sorted by most recently updated first.
 */
export function getAllProjects() {
    const projects = readStorage(PROJECTS_KEY, 'projects');
    return projects.sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
}

/**
 * Finds a single project by its ID.
 */
export function getProjectById(projectId) {
    const projects = getAllProjects();
    return projects.find((p) => p.id === projectId) || null;
}

/**
 * Inserts or updates a project in storage.
 */
export function saveProject(project) {
    const projects = getAllProjects();
    const updatedProject = {
        ...project,
        updatedAt: new Date().toISOString()
    };

    const existingIndex = projects.findIndex((p) => p.id === updatedProject.id);
    if (existingIndex >= 0) {
        projects[existingIndex] = updatedProject;
    } else {
        projects.unshift(updatedProject);
    }

    writeStorage(PROJECTS_KEY, 'projects', projects);
    return updatedProject;
}

/**
 * Deletes a project by ID and returns the remaining list.
 */
export function deleteProject(projectId) {
    const projects = getAllProjects().filter((p) => p.id !== projectId);
    writeStorage(PROJECTS_KEY, 'projects', projects);
    return projects;
}

/**
 * Returns all user-saved custom song structure presets.
 */
export function getCustomPresets() {
    return readStorage(PRESETS_KEY, 'customPresets');
}

/**
 * Saves a custom song structure arrangement as a reusable preset.
 */
export function saveCustomPreset(name, sectionTypes) {
    const presets = getCustomPresets();
    const newPreset = {
        id: generateId('preset'),
        name: name.trim() || 'Custom Structure',
        sections: [...sectionTypes]
    };
    presets.push(newPreset);
    writeStorage(PRESETS_KEY, 'customPresets', presets);
    return newPreset;
}
