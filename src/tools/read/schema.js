import { waitAfter } from "../interact/index.js";
import { queryElement, queryElements } from "./index.js";
import { SELECTORS } from "./selectors.js";

const ALL_ROWS_STYLE = {
    position: "relative",
    transform: "scaleY(0.02)",
    height: "20000px",
    transformOrigin: "top",
    opacity: "0"
};

function requireElement(element, message) {
    if (!element) {
        throw new Error(message);
    }

    return element;
}

function schemaTable() {
    return requireElement(
        queryElement(SELECTORS.schemaTable),
        "Schema table was not found."
    );
}

function entityTable() {
    return requireElement(
        queryElement(SELECTORS.entityTable),
        "Schema entity table was not found."
    );
}

function readColumnName(row) {
    const input = row.querySelector(".NameColumnControl input");
    const wrapper = input?.closest(".NameColumnControl");

    return (input?.value || wrapper?.dataset.value || "").trim();
}

function readColumnEntry(row) {
    const name = readColumnName(row);
    const editButton = row.querySelector('button[title="edit"]');

    if (!name || !editButton) {
        return null;
    }

    return {
        name,
        row,
        editButton,
        isVirtual: Boolean(
            row.querySelector(".VirtualColumnDefinition, .VirtualColumnName")
        )
    };
}

export async function withAllSchemaRows(callback) {
    const table = entityTable();
    const oldStyle = table.getAttribute("style");

    Object.assign(table.style, ALL_ROWS_STYLE);
    await waitAfter(true);

    try {
        return await callback();
    } finally {
        if (oldStyle === null) {
            table.removeAttribute("style");
        } else {
            table.setAttribute("style", oldStyle);
        }
    }
}

export function readCurrentTableName() {
    const label = queryElements(SELECTORS.tableLabel).find(node => {
        return node.textContent.trim().startsWith("Table:");
    });
    const name = label?.textContent.replace(/^Table:\s*/, "").trim();

    if (!name) {
        throw new Error("Current table name was not found.");
    }

    return name;
}

export function readColumnMap() {
    const rows = queryElements(
        ".ReactVirtualized__Table__row[role='row']",
        { root: schemaTable() }
    );
    const entries = rows
        .map(readColumnEntry)
        .filter(Boolean);

    if (!entries.length) {
        throw new Error("Rendered schema rows were not found.");
    }

    return new Map(entries.map(entry => [entry.name, entry]));
}

export function isSchemaAvailable() {
    return Boolean(queryElement(SELECTORS.addButton));
}
