import { queryElement, queryElements } from "./index.js";
import { SELECTORS } from "./selectors.js";
import { isSystemTableName } from "./systemTables.js";

function cleanName(text) {
    return (text || "")
        .trim()
        .replace(/\s+/g, " ")
        .replace(/\s+\(\d+\)$/, "");
}

function itemContent(item) {
    return item.querySelector(":scope > .MuiTreeItem-content") || item;
}

function itemLabel(item) {
    return cleanName(
        item.getAttribute("aria-label") ||
        item.querySelector(SELECTORS.tableTreeLabel)?.textContent
    );
}

function readActionTableEntry(item) {
    const name = cleanName(item.getAttribute("aria-label"));
    const target = itemContent(item);

    if (!name) {
        return null;
    }

    return {
        name,
        item,
        target,
        expanded: item.getAttribute("aria-expanded") === "true",
        addButton: target.querySelector('button[aria-label="Add Action"]')
    };
}

function readActionEntry(item) {
    const name = itemLabel(item);

    if (!name) {
        return null;
    }

    return {
        name,
        item,
        target: itemContent(item)
    };
}

export function readActionTableEntries(root = document) {
    const entries = queryElements(
        `${SELECTORS.tableTreeItem}[aria-label]`,
        { root }
    )
        .map(readActionTableEntry)
        .filter(entry => {
            return entry && !isSystemTableName(entry.name);
        });

    if (!entries.length) {
        throw new Error("Action table list was not found.");
    }

    return entries;
}

export function findActionTableEntry(name, root = document) {
    return readActionTableEntries(root).find(entry => {
        return entry.name === name;
    });
}

export function readActionEntries(tableEntry) {
    return queryElements(
        ':scope > ul[role="group"] li[role="treeitem"]',
        { root: tableEntry.item }
    )
        .filter(item => !item.getAttribute("aria-label"))
        .map(readActionEntry)
        .filter(Boolean);
}

export function findActionEntry(tableEntry, name) {
    return readActionEntries(tableEntry).find(entry => {
        return entry.name === name;
    });
}

export function findTopAddActionButton(root = document) {
    return queryElements('button[aria-label="Add Action"]', { root }).find(button => {
        return !button.closest(SELECTORS.tableTreeItem);
    });
}

export function findAddActionDialog() {
    return queryElements(SELECTORS.dialog).find(dialog => {
        return dialog.textContent.includes("Add a new action");
    });
}

export function findCreateActionButton(dialog) {
    return queryElements("button", { root: dialog }).find(button => {
        return (
            button.getAttribute("aria-label") === "create new" ||
            button.textContent.trim() === "Create a new action"
        );
    });
}

export function findActionEditor(name) {
    const input = queryElement(SELECTORS.actionName);

    if (!input || (name !== undefined && input.value !== name)) {
        return null;
    }

    return input.closest(".TabPane") || input.closest(".VFESectionWrapper") || document;
}
