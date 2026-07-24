import { clickElement, clickWhenReady, waitAfter, waitFor } from "../../tools/interact.js";
import { queryElement, queryElements, waitForElement } from "../../tools/read.js";
import { SELECTORS, SOURCE } from "./selectors.js";
import { setExpression } from "./fields.js";
import { readTableName } from "./readDom.js";

function cleanTableName(text) {
    return (text || "")
        .trim()
        .replace(/\s+/g, " ")
        .replace(/\s+\(\d+\)$/, "");
}

function readTreeName(item) {
    return cleanTableName(
        item.getAttribute("aria-label") ||
        item.querySelector(SELECTORS.tableTreeLabel)?.textContent
    );
}

function readTableEntry(item) {
    const name = readTreeName(item);

    if (!name) {
        return null;
    }

    return {
        name,
        item,
        target: item.querySelector(SELECTORS.tableTreeClick) || item
    };
}

function findTableDialog() {
    return queryElements(SELECTORS.dialog).find(dialog => {
        return dialog.textContent.includes("Table settings");
    });
}

function findDialogButton(dialog, text) {
    return queryElements("button", { root: dialog }).find(button => {
        return button.textContent.trim() === text;
    });
}

function isCurrentTable(name) {
    try {
        return readTableName() === name && queryElement(SELECTORS.addButton);
    } catch {
        return false;
    }
}

async function closeDialog(dialog) {
    const close = dialog?.querySelector('button[aria-label="close"]');

    if (close) {
        await clickElement(close, { source: SOURCE, delayAfter: true });
    }
}

async function waitForCurrentTable(name) {
    await waitFor(
        () => isCurrentTable(name),
        `Table ${name} was not selected.`
    );
}

async function openTableSettings() {
    await clickWhenReady(SELECTORS.tableSettings, SOURCE);

    return waitForElement(findTableDialog, {
        description: "Table settings dialog was not found."
    });
}

export function readTableEntries() {
    const entries = queryElements(SELECTORS.tableTreeItem)
        .map(readTableEntry)
        .filter(Boolean);

    if (!entries.length) {
        throw new Error("Schema table list was not found.");
    }

    return entries;
}

export async function selectTable(entry) {
    if (isCurrentTable(entry.name)) {
        return;
    }

    await clickElement(entry.target, { source: SOURCE, delayAfter: true });
    await waitForCurrentTable(entry.name);
    await waitAfter(true);
}

export async function applyTableProps(schema, tableName) {
    if (schema.security === undefined) {
        return;
    }

    const dialog = await openTableSettings();

    try {
        await setExpression(dialog, "Are updates allowed?", schema.security, tableName);
        await clickElement(await waitForElement(() => {
            return findDialogButton(dialog, "Done");
        }), { source: SOURCE, delayAfter: true });
    } catch (error) {
        await closeDialog(dialog);
        throw error;
    }
}
