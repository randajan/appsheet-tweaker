import { queryElement, queryElements } from "./index.js";
import { readCurrentTableName } from "./schema.js";
import { SELECTORS } from "./selectors.js";
import { isSystemTableName } from "./systemTables.js";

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

export function findTableSettingsDialog() {
    return queryElements(SELECTORS.dialog).find(dialog => {
        return dialog.textContent.includes("Table settings");
    });
}

export function findDialogButton(dialog, text) {
    return queryElements("button", { root: dialog }).find(button => {
        return button.textContent.trim() === text;
    });
}

export function isCurrentTable(name) {
    try {
        return readCurrentTableName() === name && queryElement(SELECTORS.addButton);
    } catch {
        return false;
    }
}

export function readTableEntries() {
    const entries = queryElements(SELECTORS.tableTreeItem)
        .map(readTableEntry)
        .filter(entry => {
            return entry && !isSystemTableName(entry.name);
        });

    if (!entries.length) {
        throw new Error("Schema table list was not found.");
    }

    return entries;
}
