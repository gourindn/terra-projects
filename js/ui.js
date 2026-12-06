/* ==========================================================================
   ChordCraft UI Renderer (js/ui.js)
   Handles all DOM rendering, view switching, modals, and toast notifications.
   Matches every ID and class in index.html.
   ========================================================================== */

import { getReadableScaleName } from './theory.js';
import { getCustomPresets } from './storage.js';

/**
 * Escapes user-typed strings before inserting into HTML to prevent broken markup.
 */
function escapeHtml(str = '') {
    return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

/**
 * Switches between 'dashboard' and 'workspace' views.
 */
export function showView(viewName) {
    const dashboardView = document.getElementById('dashboard-view');
    const workspaceView = document.getElementById('workspace-view');

    if (viewName === 'workspace') {
        dashboardView.classList.add('hidden');
        workspaceView.classList.remove('hidden');
    } else {
        workspaceView.classList.add('hidden');
        dashboardView.classList.remove('hidden');
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

/**
 * Renders the Dashboard project list and total count.
 */
export function renderDashboard(projects = []) {
    const projectList = document.getElementById('project-list');
    const projectCount = document.getElementById('project-count');

    if (projectCount) {
        projectCount.textContent = String(projects.length);
    }

    if (!projectList) return;

    if (projects.length === 0) {
        projectList.innerHTML = `
            <div class="empty-state">
                <p>No projects yet. Click '+ New Project' to start composing.</p>
            </div>
        `;
        return;
    }

    projectList.innerHTML = projects.map((project) => {
        const scaleLabel = getReadableScaleName(project.settings.key, project.settings.scale);
        const updatedDate = new Date(project.updatedAt).toLocaleDateString(undefined, {
            month: 'short',
            day: 'numeric',
            year: 'numeric'
        });

        return `
            <article class="project-card" data-project-id="${escapeHtml(project.id)}">
                <div>
                    <h3>${escapeHtml(project.name)}</h3>
                    <div class="project-card-meta">
                        <span>${escapeHtml(scaleLabel)}</span>
                        <span>•</span>
                        <span>${escapeHtml(project.settings.genre.toUpperCase())}</span>
                        <span>•</span>
                        <span>${project.sections.length} Sections</span>
                    </div>
                    <p class="field-hint" style="margin-top: 8px;">Updated ${escapeHtml(updatedDate)}</p>
                </div>
                <div class="project-card-actions">
                    <button type="button" class="btn primary-btn btn-sm open-project-btn" data-project-id="${escapeHtml(project.id)}">Open Project</button>
                    <button type="button" class="btn danger-btn btn-sm delete-card-project-btn" data-project-id="${escapeHtml(project.id)}">Delete</button>
                </div>
            </article>
        `;
    }).join('');
}

/**
 * Populates the Workspace form controls with the active project's settings.
 */
export function populateWorkspaceForm(project) {
    if (!project) return;

    const titleInput = document.getElementById('project-name-input');
    if (titleInput) titleInput.value = project.name;

    const { settings } = project;
    const keySelect = document.getElementById('key-select');
    const scaleSelect = document.getElementById('scale-select');
    const timeSigSelect = document.getElementById('time-signature-select');
    const genreSelect = document.getElementById('genre-select');
    const moodSelect = document.getElementById('mood-select');
    const instrumentSelect = document.getElementById('instrument-select');

    if (keySelect) keySelect.value = settings.key || 'C';
    if (scaleSelect) scaleSelect.value = settings.scale || 'major';
    if (timeSigSelect) timeSigSelect.value = settings.timeSignature || '4/4';
    if (genreSelect) genreSelect.value = settings.genre || 'pop';
    if (moodSelect) moodSelect.value = settings.mood || 'emotional';
    if (instrumentSelect) instrumentSelect.value = settings.instrument || 'piano';

    const complexityRadio = document.querySelector(
        `input[name="complexity"][value="${settings.complexity || 'simple'}"]`
    );
    if (complexityRadio) complexityRadio.checked = true;

    updateScaleIndicator(settings.key, settings.scale);
}

/**
 * Updates the active scale badge above the generated results.
 */
export function updateScaleIndicator(key, scale) {
    const display = document.getElementById('active-scale-display');
    if (display) {
        display.textContent = getReadableScaleName(key, scale);
    }
}

/**
 * Rebuilds the template dropdown to include both built-in presets and user custom presets.
 */
export function renderTemplateDropdown() {
    const select = document.getElementById('load-template-select');
    if (!select) return;

    const customPresets = getCustomPresets();
    let customOptgroup = '';

    if (customPresets.length > 0) {
        const optionsHtml = customPresets
            .map((preset) => `<option value="custom:${escapeHtml(preset.id)}">${escapeHtml(preset.name)} (${preset.sections.length} sections)</option>`)
            .join('');
        customOptgroup = `<optgroup label="My Saved Presets">${optionsHtml}</optgroup>`;
    }

    select.innerHTML = `
        <option value="" disabled selected>Load Structure Template...</option>
        <optgroup label="Built-in Presets">
            <option value="full-song">Full Song (9 Sections)</option>
            <option value="pop-standard">Pop Standard (6 Sections)</option>
            <option value="lofi-loop">Lo-fi Loop (A-B-A-B)</option>
            <option value="trap-banger">Trap Arrangement</option>
            <option value="rnb-smooth">R&B Arrangement</option>
        </optgroup>
        ${customOptgroup}
    `;
}

/**
 * Renders the Song Structure timeline rows with touch-friendly reorder and edit controls.
 */
export function renderStructureTimeline(sections = []) {
    const timeline = document.getElementById('structure-timeline');
    if (!timeline) return;

    if (sections.length === 0) {
        timeline.innerHTML = `
            <div class="empty-state">
                <p>No sections yet. Tap '+ Add Section' or load a template above.</p>
            </div>
        `;
        return;
    }

    timeline.innerHTML = sections.map((sec, index) => `
        <article class="section-card" data-section-id="${escapeHtml(sec.id)}" role="listitem">
            <div class="section-info">
                <span class="section-badge">${escapeHtml(sec.type)}</span>
                <input
                    type="text"
                    class="section-label-input"
                    data-section-id="${escapeHtml(sec.id)}"
                    value="${escapeHtml(sec.label)}"
                    aria-label="Section name"
                >
            </div>
            <div class="section-actions">
                <button type="button" class="btn icon-btn btn-sm move-section-up-btn" data-index="${index}" title="Move Up" ${index === 0 ? 'disabled' : ''}>↑</button>
                <button type="button" class="btn icon-btn btn-sm move-section-down-btn" data-index="${index}" title="Move Down" ${index === sections.length - 1 ? 'disabled' : ''}>↓</button>
                <button type="button" class="btn icon-btn btn-sm regenerate-section-btn" data-section-id="${escapeHtml(sec.id)}" title="Regenerate Section">🔄</button>
                <button type="button" class="btn icon-btn btn-sm remove-section-btn" data-section-id="${escapeHtml(sec.id)}" title="Remove Section">✕</button>
            </div>
        </article>
    `).join('');
}

/**
 * Renders the generated chord progression cards grouped by song section.
 */
export function renderProgressionResults(sections = []) {
    const container = document.getElementById('progression-results');
    if (!container) return;

    const hasAnyChords = sections.some((sec) => Array.isArray(sec.chords) && sec.chords.length > 0);

    if (!hasAnyChords) {
        container.innerHTML = `
            <div class="empty-state-large">
                <div class="illustration-placeholder">🎵</div>
                <h3>Ready to Compose</h3>
                <p>Configure your harmonic settings, arrange your song structure, and tap 'Generate Progressions' to begin mapping out your music.</p>
            </div>
        `;
        return;
    }

    container.innerHTML = sections.map((sec) => {
        const chordsHtml = (sec.chords || []).map((chord, chordIndex) => `
            <div class="chord-card ${chord.locked ? 'locked' : ''}">
                <div class="chord-symbol">${escapeHtml(chord.symbol)}</div>
                <div class="roman-numeral">${escapeHtml(chord.roman)}</div>
                <div class="chord-notes">${escapeHtml((chord.notes || []).join(' - '))}</div>
                <button
                    type="button"
                    class="btn icon-btn lock-chord-btn"
                    data-section-id="${escapeHtml(sec.id)}"
                    data-chord-index="${chordIndex}"
                    title="${chord.locked ? 'Unlock Chord' : 'Lock Chord'}"
                >${chord.locked ? '🔒' : '🔓'}</button>
            </div>
        `).join('');

        return `
            <div class="result-section-card" id="result_${escapeHtml(sec.id)}">
                <div class="result-header">
                    <h3>${escapeHtml(sec.label)} <span class="section-badge">${escapeHtml(sec.type)}</span></h3>
                    <div class="chord-count-badge">${(sec.chords || []).length} Chords</div>
                </div>
                <div class="chords-display-row">
                    ${chordsHtml || '<p class="field-hint">Tap Regenerate below to generate chords for this section.</p>'}
                </div>
                <div class="footer-toolbar">
                    <button type="button" class="btn text-btn regenerate-section-btn" data-section-id="${escapeHtml(sec.id)}">New Variation ↻</button>
                </div>
            </div>
        `;
    }).join('');
}

/**
 * Briefly flashes the autosave status text in the workspace header.
 */
export function flashSaveStatus(text = 'Saved') {
    const indicator = document.getElementById('autosave-indicator');
    if (!indicator) return;
    indicator.textContent = text;
}

/**
 * Opens the reusable modal dialog with custom title, body HTML, and footer HTML.
 */
export function openModal({ title = '', bodyHtml = '', footerHtml = '' }) {
    const overlay = document.getElementById('modal-overlay');
    const modalTitle = document.getElementById('modal-title');
    const modalBody = document.getElementById('modal-body');
    const modalFooter = document.getElementById('modal-footer');

    if (!overlay || !modalTitle || !modalBody || !modalFooter) return;

    modalTitle.textContent = title;
    modalBody.innerHTML = bodyHtml;

    if (footerHtml) {
        modalFooter.innerHTML = footerHtml;
        modalFooter.classList.remove('hidden');
    } else {
        modalFooter.innerHTML = '';
        modalFooter.classList.add('hidden');
    }

    overlay.classList.remove('hidden');
    overlay.setAttribute('aria-hidden', 'false');
}

/**
 * Closes the modal dialog.
 */
export function closeModal() {
    const overlay = document.getElementById('modal-overlay');
    if (!overlay) return;
    overlay.classList.add('hidden');
    overlay.setAttribute('aria-hidden', 'true');
}

/**
 * Shows a temporary notification toast at the bottom of the screen.
 */
export function showToast(message) {
    const container = document.getElementById('toast-container');
    if (!container) return;

    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.textContent = message;
    container.appendChild(toast);

    setTimeout(() => {
        toast.remove();
    }, 2800);
}
