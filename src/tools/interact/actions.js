import {
    clickElement,
    clickWhenReady,
    waitFor
} from "./index.js";
import { waitForElement } from "../read/index.js";
import {
    findActionEditor,
    findActionEntry,
    findActionTableEntry,
    findAddActionDialog,
    findCreateActionButton,
    findTopAddActionButton
} from "../read/actions.js";
import { SELECTORS } from "../read/selectors.js";

async function waitForActionEditor(name) {
    return waitForElement(() => {
        return findActionEditor(name);
    }, {
        description: name
            ? `Action editor ${name} was not found.`
            : "Action editor was not found."
    });
}

export async function expandActionTable(entry, options = {}) {
    if (entry.item.getAttribute("aria-expanded") === "true") {
        return entry;
    }

    await clickElement(entry.target, { ...options, delayAfter: false });
    await waitFor(
        () => entry.item.getAttribute("aria-expanded") === "true",
        `Action table ${entry.name} did not expand.`,
        { interval: 50 }
    );

    return entry;
}

export async function openExistingActionEditor(tableName, actionName, options = {}) {
    const table = findActionTableEntry(tableName);

    if (!table) {
        throw new Error(`Action table ${tableName} was not found.`);
    }

    await expandActionTable(table, options);

    const action = findActionEntry(table, actionName);

    if (!action) {
        throw new Error(`Action ${actionName} was not found in ${tableName}.`);
    }

    await clickElement(action.target, { ...options, delayAfter: false });
    return waitForActionEditor(actionName);
}

export async function openNewActionEditor(options = {}) {
    await clickWhenReady(findTopAddActionButton, {
        ...options,
        delayAfter: false,
        description: "Add Action button was not found."
    });

    const dialog = await waitForElement(findAddActionDialog, {
        description: "Add action dialog was not found."
    });
    const button = await waitForElement(() => {
        return findCreateActionButton(dialog);
    }, {
        description: "Create new action button was not found."
    });

    await clickElement(button, { ...options, delayAfter: false });
    await waitFor(
        () => !dialog.isConnected,
        "Add action dialog did not close.",
        { interval: 50 }
    );

    return waitForActionEditor();
}

export async function closeOpenActionEditor(options = {}) {
    await closeActionEditor(document, options);
}

export async function closeActionEditor(editor, options = {}) {
    const done = editor?.querySelector?.(SELECTORS.done);

    if (done && editor.querySelector(SELECTORS.actionName)) {
        await clickElement(done, options);
    }
}
