import { getViewBindings } from "../../meta/binding/viewBindings.js";
import { waitAfter } from "../../tools/interact/index.js";
import {
    closeViewEditor,
    openExistingViewEditor
} from "../../tools/interact/views.js";
import { expandFormSection } from "../../tools/interact/forms.js";
import {
    applyBindings,
    hasBindingValues
} from "../../tools/write/bindings.js";
import { renderTemplate } from "../../tools/write/expression.js";

const ACTION = { source: "apply-schema", delayAfter: false };
const PHASES = ["display"];
const PHASE_SECTIONS = Object.freeze({
    display: "Display"
});

async function prepareViewPhase(editor, view, phase, bindings) {
    if (!hasBindingValues(view, bindings)) {
        return false;
    }

    const section = PHASE_SECTIONS[phase];

    if (section) {
        await expandFormSection(editor, section, ACTION);
    }

    return true;
}

async function applyViewPhase(editor, view, tableName, phase) {
    const bindings = getViewBindings(view, phase);

    if (!await prepareViewPhase(editor, view, phase, bindings)) {
        return;
    }

    await applyBindings(
        editor,
        view,
        bindings,
        { tableName, options: ACTION }
    );
}

async function applyView(view, tableName) {
    const editor = await openExistingViewEditor(tableName, view.name, ACTION);

    for (const phase of PHASES) {
        await applyViewPhase(editor, view, tableName, phase);
    }

    await closeViewEditor(editor, ACTION);
}

export async function applyViews(views, tableName, onProgress, options = {}) {
    const resolvedViews = views.map(view => {
        return {
            ...view,
            name: renderTemplate(view.name, tableName)
        };
    });
    const total = resolvedViews.length;
    let done = 0;

    onProgress?.({ done, total });

    if (!total) {
        return;
    }

    await waitAfter(options.delay);

    for (const view of resolvedViews) {
        await applyView(view, tableName);
        done++;
        onProgress?.({ done, total, view: view.name });
        await waitAfter(options.delay);
    }
}
