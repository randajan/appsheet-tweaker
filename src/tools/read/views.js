import { queryElements } from "./index.js";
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

function readViewTableEntry(item) {
    const name = cleanName(item.getAttribute("aria-label"));

    if (!name) {
        return null;
    }

    return {
        name,
        item,
        target: itemContent(item),
        expanded: item.getAttribute("aria-expanded") === "true"
    };
}

function readViewEntry(item) {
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

export function readViewTableEntries(root = document) {
    const entries = queryElements(
        `${SELECTORS.tableTreeItem}[aria-label]`,
        { root }
    )
        .map(readViewTableEntry)
        .filter(entry => {
            return entry && !isSystemTableName(entry.name);
        });

    if (!entries.length) {
        throw new Error("View table list was not found.");
    }

    return entries;
}

export function findViewTableEntry(name, root = document) {
    return readViewTableEntries(root).find(entry => {
        return entry.name === name;
    });
}

export function readViewEntries(tableEntry) {
    return queryElements(
        ':scope > ul[role="group"] li[role="treeitem"]',
        { root: tableEntry.item }
    )
        .filter(item => !item.getAttribute("aria-label"))
        .map(readViewEntry)
        .filter(Boolean);
}

export function findViewEntry(tableEntry, name) {
    return readViewEntries(tableEntry).find(entry => {
        return entry.name === name;
    });
}

function isViewPath(path, name) {
    const parts = (path || "").split(",");

    return (
        parts[0] === "UX" &&
        parts[1] === "Views" &&
        (name === undefined || parts[2] === name)
    );
}

export function findViewEditor(name) {
    const marker = queryElements("[data-path]").find(element => {
        return isViewPath(element.dataset.path, name);
    });

    return marker?.closest(".TabPane") || marker?.closest(".VFESectionWrapper") || null;
}

export function hasViewEditor(root = document) {
    return queryElements("[data-path]", { root }).some(element => {
        return isViewPath(element.dataset.path);
    });
}
