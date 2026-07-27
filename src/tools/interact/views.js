import {
    clickElement,
    waitFor
} from "./index.js";
import { waitForElement } from "../read/index.js";
import {
    findViewEditor,
    findViewEntry,
    findViewTableEntry,
    hasViewEditor
} from "../read/views.js";
import { SELECTORS } from "../read/selectors.js";

async function waitForViewEditor(name) {
    return waitForElement(() => {
        return findViewEditor(name);
    }, {
        description: name
            ? `View editor ${name} was not found.`
            : "View editor was not found."
    });
}

export async function expandViewTable(entry, options = {}) {
    if (entry.item.getAttribute("aria-expanded") === "true") {
        return entry;
    }

    await clickElement(entry.target, { ...options, delayAfter: false });
    await waitFor(
        () => entry.item.getAttribute("aria-expanded") === "true",
        `View table ${entry.name} did not expand.`,
        { interval: 50 }
    );

    return entry;
}

export async function openExistingViewEditor(tableName, viewName, options = {}) {
    const table = findViewTableEntry(tableName);

    if (!table) {
        throw new Error(`View table ${tableName} was not found.`);
    }

    await expandViewTable(table, options);

    const view = findViewEntry(table, viewName);

    if (!view) {
        throw new Error(`View ${viewName} was not found in ${tableName}.`);
    }

    await clickElement(view.target, { ...options, delayAfter: false });
    return waitForViewEditor(viewName);
}

export async function closeOpenViewEditor(options = {}) {
    await closeViewEditor(document, options);
}

export async function closeViewEditor(editor, options = {}) {
    const done = editor?.querySelector?.(SELECTORS.done);

    if (done && hasViewEditor(editor)) {
        await clickElement(done, options);
    }
}
