import {
    clickElement,
    clickWhenReady,
    waitAfter,
    waitFor
} from "./index.js";
import { waitForElement } from "../read/index.js";
import {
    findDialogButton,
    findTableSettingsDialog,
    isCurrentTable
} from "../read/tables.js";
import { SELECTORS } from "../read/selectors.js";

export async function waitForCurrentTable(name) {
    await waitFor(
        () => isCurrentTable(name),
        `Table ${name} was not selected.`
    );
}

export async function selectTable(entry, options = {}) {
    if (isCurrentTable(entry.name)) {
        return;
    }

    await clickElement(entry.target, {
        ...options,
        delayAfter: true
    });
    await waitForCurrentTable(entry.name);
    await waitAfter(true);
}

export async function openTableSettingsDialog(options = {}) {
    await clickWhenReady(SELECTORS.tableSettings, options);

    return waitForElement(findTableSettingsDialog, {
        description: "Table settings dialog was not found."
    });
}

export async function closeDialog(dialog, options = {}) {
    const close = dialog?.querySelector('button[aria-label="close"]');

    if (close) {
        await clickElement(close, { ...options, delayAfter: true });
    }
}

export async function clickDialogButton(dialog, text, options = {}) {
    const button = await waitForElement(() => {
        return findDialogButton(dialog, text);
    });

    await clickElement(button, { ...options, delayAfter: true });
}

export async function withTableSettingsDialog(callback, options = {}) {
    const dialog = await openTableSettingsDialog(options);

    try {
        const result = await callback(dialog);

        await clickDialogButton(dialog, "Done", options);
        return result;
    } catch (error) {
        await closeDialog(dialog, options).catch(() => {});
        throw error;
    }
}
