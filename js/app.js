/* ==========================================================================
   ChordCraft Main Application Controller (js/app.js)
   Entry point: initializes state, binds UI events, coordinates music theory
   generation, structure building, and auto-saving.
   ========================================================================== */

import {
    createNewProjectData,
    getAllProjects,
    getProjectById,
    saveProject,
    deleteProject,
    getCustomPresets,
    saveCustomPreset
} from './storage.js';

import {
    getTemplateSections,
    buildSectionsFromTypes,
    createSingleSection
} from './presets.js';

import {
    generateSectionProgression
} from './theory.js';

import {
    showView,
    renderDashboard,
    populateWorkspaceForm,
    updateScaleIndicator,
    renderTemplateDropdown,
    renderStructureTimeline,
    renderProgressionResults,
    flashSaveStatus,
    openModal,
    closeModal,
    showToast
} from './ui.js';

// Active application state
let currentProject = null;

/**
 * Saves currentProject to storage and refreshes UI indicators.
 */
function persistCurrentProject() {
    if (!currentProject) return;
    currentProject = saveProject(currentProject);
    flashSaveStatus('Saved');
}

/**
 * Opens a project inside the Workspace editor view.
 */
function openWorkspaceWithProject(project) {
    currentProject = project;
    populateWorkspaceForm(currentProject);
    renderTemplateDropdown();
    renderStructureTimeline(currentProject.sections);
    renderProgressionResults(currentProject.sections);
    showView('workspace');
}

/**
 * Reads the current values from the Harmonic Settings form into currentProject.
 */
function syncSettingsFromForm() {
    if (!currentProject) return;

    const keySelect = document.getElementById('key-select');
    const scaleSelect = document.getElementById('scale-select');
    const timeSigSelect = document.getElementById('time-signature-select');
    const genreSelect = document.getElementById('genre-select');
    const moodSelect = document.getElementById('mood-select');
    const instrumentSelect = document.getElementById('instrument-select');
    const complexityChecked = document.querySelector('input[name="complexity"]:checked');

    currentProject.settings = {
        key: keySelect ? keySelect.value : 'C',
        scale: scaleSelect ? scaleSelect.value : 'major',
        timeSignature: timeSigSelect ? timeSigSelect.value : '4/4',
        genre: genreSelect ? genreSelect.value : 'pop',
        mood: moodSelect ? moodSelect.value : 'emotional',
        instrument: instrumentSelect ? instrumentSelect.value : 'piano',
        complexity: complexityChecked ? complexityChecked.value : 'simple'
    };

    updateScaleIndicator(currentProject.settings.key, currentProject.settings.scale);
    persistCurrentProject();
}

/**
 * Generates progressions for all sections in the active project.
 */
function generateAllSections() {
    if (!currentProject) return;
    syncSettingsFromForm();

    if (currentProject.sections.length === 0) {
        showToast('Add at least one song section first!');
        return;
    }

    currentProject.sections = currentProject.sections.map((section) => ({
        ...section,
        chords: generateSectionProgression(
            currentProject.settings,
            section.type,
            section.chords
        )
    }));

    persistCurrentProject();
    renderProgressionResults(currentProject.sections);
    showToast('Generated new chord progressions!');
}

/**
 * Regenerates chords for a single section by section ID.
 */
function regenerateSingleSection(sectionId) {
    if (!currentProject) return;
    syncSettingsFromForm();

    currentProject.sections = currentProject.sections.map((section) => {
        if (section.id !== sectionId) return section;
        return {
            ...section,
            chords: generateSectionProgression(
                currentProject.settings,
                section.type,
                section.chords
            )
        };
    });

    persistCurrentProject();
    renderProgressionResults(currentProject.sections);
    showToast('Section updated');
}

/**
 * Toggles lock state on a specific chord inside a section.
 */
function toggleChordLock(sectionId, chordIndex) {
    if (!currentProject) return;

    currentProject.sections = currentProject.sections.map((section) => {
        if (section.id !== sectionId) return section;
        const updatedChords = section.chords.map((chord, idx) => {
            if (idx !== chordIndex) return chord;
            return { ...chord, locked: !chord.locked };
        });
        return { ...section, chords: updatedChords };
    });

    persistCurrentProject();
    renderProgressionResults(currentProject.sections);
}

/**
 * Locks or unlocks all generated chords across all sections.
 */
function toggleLockAllChords() {
    if (!currentProject) return;
    const lockAllBtn = document.getElementById('lock-all-btn');

    const anyUnlocked = currentProject.sections.some((sec) =>
        (sec.chords || []).some((ch) => !ch.locked)
    );

    currentProject.sections = currentProject.sections.map((sec) => ({
        ...sec,
        chords: (sec.chords || []).map((ch) => ({ ...ch, locked: anyUnlocked }))
    }));

    if (lockAllBtn) {
        lockAllBtn.textContent = anyUnlocked ? '🔒' : '🔓';
        lockAllBtn.title = anyUnlocked ? 'Unlock All Progressions' : 'Lock All Progressions';
    }

    persistCurrentProject();
    renderProgressionResults(currentProject.sections);
    showToast(anyUnlocked ? 'All chords locked' : 'All chords unlocked');
}

/**
 * Updates online/offline badge in the top bar.
 */
function updateNetworkIndicator() {
    const badge = document.getElementById('offline-indicator');
    if (!badge) return;
    if (navigator.onLine) {
        badge.textContent = 'Ready';
        badge.title = 'Online & Ready';
    } else {
        badge.textContent = 'Offline Ready';
        badge.title = 'Working Offline';
    }
}

/**
 * Binds all user interaction listeners across Dashboard, Workspace, and Modals.
 */
function bindEvents() {
    // 1. Dashboard: Create New Project
    const newProjectBtn = document.getElementById('new-project-btn');
    if (newProjectBtn) {
        newProjectBtn.addEventListener('click', () => {
            const count = getAllProjects().length + 1;
            const freshProject = saveProject(createNewProjectData(`Song Idea #${count}`));
            openWorkspaceWithProject(freshProject);
            showToast('New project created');
        });
    }

    // 2. Dashboard: Open or Delete existing project cards (Event Delegation)
    const projectList = document.getElementById('project-list');
    if (projectList) {
        projectList.addEventListener('click', (event) => {
            const openBtn = event.target.closest('.open-project-btn');
            if (openBtn) {
                const project = getProjectById(openBtn.dataset.projectId);
                if (project) openWorkspaceWithProject(project);
                return;
            }

            const deleteBtn = event.target.closest('.delete-card-project-btn');
            if (deleteBtn) {
                const id = deleteBtn.dataset.projectId;
                const remaining = deleteProject(id);
                renderDashboard(remaining);
                showToast('Project deleted');
            }
        });
    }

    // 3. Workspace Navigation & Title Editing
    const backBtn = document.getElementById('back-to-dashboard-btn');
    if (backBtn) {
        backBtn.addEventListener('click', () => {
            persistCurrentProject();
            currentProject = null;
            renderDashboard(getAllProjects());
            showView('dashboard');
        });
    }

    const titleInput = document.getElementById('project-name-input');
    if (titleInput) {
        titleInput.addEventListener('input', () => {
            if (!currentProject) return;
            flashSaveStatus('Saving...');
            currentProject.name = titleInput.value.trim() || 'Untitled Project';
            persistCurrentProject();
        });
    }

    const deleteWorkspaceProjectBtn = document.getElementById('delete-project-btn');
    if (deleteWorkspaceProjectBtn) {
        deleteWorkspaceProjectBtn.addEventListener('click', () => {
            if (!currentProject) return;
            const remaining = deleteProject(currentProject.id);
            currentProject = null;
            renderDashboard(remaining);
            showView('dashboard');
            showToast('Project deleted');
        });
    }

    // 4. Harmonic Settings Form Changes & Submit
    const generatorForm = document.getElementById('generator-form');
    if (generatorForm) {
        generatorForm.addEventListener('change', () => {
            syncSettingsFromForm();
        });

        generatorForm.addEventListener('submit', (event) => {
            event.preventDefault();
            generateAllSections();
        });
    }

    // 5. Song Structure Template Loader
    const templateSelect = document.getElementById('load-template-select');
    if (templateSelect) {
        templateSelect.addEventListener('change', () => {
            if (!currentProject) return;
            const value = templateSelect.value;

            if (value.startsWith('custom:')) {
                const presetId = value.replace('custom:', '');
                const customPreset = getCustomPresets().find((p) => p.id === presetId);
                if (customPreset) {
                    currentProject.sections = buildSectionsFromTypes(customPreset.sections);
                }
            } else {
                currentProject.sections = getTemplateSections(value);
            }

            persistCurrentProject();
            renderStructureTimeline(currentProject.sections);
            renderProgressionResults(currentProject.sections);
            templateSelect.value = '';
            showToast('Song structure loaded');
        });
    }

    // 6. Add Section Dropdown Menu
    const addSectionToggleBtn = document.getElementById('add-section-toggle-btn');
    const sectionTypeMenu = document.getElementById('section-type-menu');

    if (addSectionToggleBtn && sectionTypeMenu) {
        addSectionToggleBtn.addEventListener('click', (event) => {
            event.stopPropagation();
            const isHidden = sectionTypeMenu.classList.toggle('hidden');
            addSectionToggleBtn.setAttribute('aria-expanded', String(!isHidden));
        });

        sectionTypeMenu.addEventListener('click', (event) => {
            const typeBtn = event.target.closest('.add-type-btn');
            if (!typeBtn || !currentProject) return;

            const newSection = createSingleSection(typeBtn.dataset.type, currentProject.sections);
            currentProject.sections.push(newSection);
            persistCurrentProject();
            renderStructureTimeline(currentProject.sections);
            renderProgressionResults(currentProject.sections);

            sectionTypeMenu.classList.add('hidden');
            addSectionToggleBtn.setAttribute('aria-expanded', 'false');
            showToast(`Added ${newSection.label}`);
        });

        // Close dropdown when tapping anywhere outside
        document.addEventListener('click', () => {
            if (!sectionTypeMenu.classList.contains('hidden')) {
                sectionTypeMenu.classList.add('hidden');
                addSectionToggleBtn.setAttribute('aria-expanded', 'false');
            }
        });
    }

    // 7. Save Custom Structure Preset Modal
    const savePresetBtn = document.getElementById('save-preset-btn');
    if (savePresetBtn) {
        savePresetBtn.addEventListener('click', () => {
            if (!currentProject || currentProject.sections.length === 0) {
                showToast('Add sections before saving a preset');
                return;
            }

            openModal({
                title: 'Save Structure as Preset',
                bodyHtml: `
                    <div class="form-control">
                        <label for="preset-name-input">Preset Name</label>
                        <input type="text" id="preset-name-input" placeholder="e.g. My Afrobeat Layout" required>
                        <span class="field-hint">Saves your ${currentProject.sections.length}-section arrangement for future songs.</span>
                    </div>
                `,
                footerHtml: `
                    <button type="button" class="btn secondary-btn" id="cancel-preset-modal-btn">Cancel</button>
                    <button type="button" class="btn primary-btn" id="confirm-save-preset-btn">Save Preset</button>
                `
            });

            const cancelBtn = document.getElementById('cancel-preset-modal-btn');
            const confirmBtn = document.getElementById('confirm-save-preset-btn');
            const input = document.getElementById('preset-name-input');

            if (cancelBtn) cancelBtn.addEventListener('click', closeModal);
            if (confirmBtn) {
                confirmBtn.addEventListener('click', () => {
                    const name = input ? input.value.trim() : '';
                    if (!name) {
                        showToast('Please enter a preset name');
                        return;
                    }
                    const sectionTypes = currentProject.sections.map((s) => s.type);
                    saveCustomPreset(name, sectionTypes);
                    renderTemplateDropdown();
                    closeModal();
                    showToast(`Saved preset "${name}"`);
                });
            }
        });
    }

    // 8. Structure Timeline Actions (Rename, Move Up/Down, Regenerate, Remove)
    const timeline = document.getElementById('structure-timeline');
    if (timeline) {
        timeline.addEventListener('input', (event) => {
            const labelInput = event.target.closest('.section-label-input');
            if (!labelInput || !currentProject) return;

            const sectionId = labelInput.dataset.sectionId;
            currentProject.sections = currentProject.sections.map((sec) =>
                sec.id === sectionId ? { ...sec, label: labelInput.value } : sec
            );
            persistCurrentProject();
            renderProgressionResults(currentProject.sections);
        });

        timeline.addEventListener('click', (event) => {
            if (!currentProject) return;

            const upBtn = event.target.closest('.move-section-up-btn');
            if (upBtn) {
                const idx = Number(upBtn.dataset.index);
                if (idx > 0) {
                    const list = [...currentProject.sections];
                    [list[idx - 1], list[idx]] = [list[idx], list[idx - 1]];
                    currentProject.sections = list;
                    persistCurrentProject();
                    renderStructureTimeline(currentProject.sections);
                    renderProgressionResults(currentProject.sections);
                }
                return;
            }

            const downBtn = event.target.closest('.move-section-down-btn');
            if (downBtn) {
                const idx = Number(downBtn.dataset.index);
                if (idx < currentProject.sections.length - 1) {
                    const list = [...currentProject.sections];
                    [list[idx], list[idx + 1]] = [list[idx + 1], list[idx]];
                    currentProject.sections = list;
                    persistCurrentProject();
                    renderStructureTimeline(currentProject.sections);
                    renderProgressionResults(currentProject.sections);
                }
                return;
            }

            const regenBtn = event.target.closest('.regenerate-section-btn');
            if (regenBtn) {
                regenerateSingleSection(regenBtn.dataset.sectionId);
                return;
            }

            const removeBtn = event.target.closest('.remove-section-btn');
            if (removeBtn) {
                const sectionId = removeBtn.dataset.sectionId;
                currentProject.sections = currentProject.sections.filter((s) => s.id !== sectionId);
                persistCurrentProject();
                renderStructureTimeline(currentProject.sections);
                renderProgressionResults(currentProject.sections);
                showToast('Section removed');
            }
        });
    }

    // 9. Generated Results Actions (Lock Chord, Regenerate Section, Regen All, Lock All)
    const resultsContainer = document.getElementById('progression-results');
    if (resultsContainer) {
        resultsContainer.addEventListener('click', (event) => {
            const lockBtn = event.target.closest('.lock-chord-btn');
            if (lockBtn) {
                toggleChordLock(lockBtn.dataset.sectionId, Number(lockBtn.dataset.chordIndex));
                return;
            }

            const regenBtn = event.target.closest('.regenerate-section-btn');
            if (regenBtn) {
                regenerateSingleSection(regenBtn.dataset.sectionId);
            }
        });
    }

    const regenAllBtn = document.getElementById('regen-all-btn');
    if (regenAllBtn) {
        regenAllBtn.addEventListener('click', generateAllSections);
    }

    const lockAllBtn = document.getElementById('lock-all-btn');
    if (lockAllBtn) {
        lockAllBtn.addEventListener('click', toggleLockAllChords);
    }

    // 10. Modal Close & Footer Shortcuts Info
    const closeModalBtn = document.getElementById('close-modal-btn');
    const modalOverlay = document.getElementById('modal-overlay');
    if (closeModalBtn) closeModalBtn.addEventListener('click', closeModal);
    if (modalOverlay) {
        modalOverlay.addEventListener('click', (event) => {
            if (event.target === modalOverlay) closeModal();
        });
    }

    const shortcutsBtn = document.getElementById('view-keyboard-shortcuts-btn');
    if (shortcutsBtn) {
        shortcutsBtn.addEventListener('click', () => {
            openModal({
                title: 'Quick Tips & Shortcuts',
                bodyHtml: `
                    <ul style="padding-left: 18px; display: flex; flex-direction: column; gap: 8px; color: var(--text-secondary);">
                        <li><strong>Lock Chords (🔓):</strong> Tap the lock icon on any chord you love so it stays put when you regenerate.</li>
                        <li><strong>Section-Aware Theory:</strong> Pre-Chorus builds tension, while Chorus resolves strongly.</li>
                        <li><strong>Custom Structures:</strong> Arrange any sections and tap <em>Save Structure as Preset</em> to reuse them anytime.</li>
                    </ul>
                `
            });
        });
    }

    window.addEventListener('online', updateNetworkIndicator);
    window.addEventListener('offline', updateNetworkIndicator);
}

/**
 * Boots ChordCraft V1 on page load.
 */
function init() {
    updateNetworkIndicator();
    renderDashboard(getAllProjects());
    showView('dashboard');
    bindEvents();
}

document.addEventListener('DOMContentLoaded', init);
