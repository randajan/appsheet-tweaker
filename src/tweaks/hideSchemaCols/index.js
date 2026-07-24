import { h, render as renderPreact } from "preact";
import { signal } from "@preact/signals";
import tableCss from "./style.css";

const TABLE_SELECTOR =
    ".SchemaControl .ReactVirtualized__Table[role='grid']";

const TARGET_CLASS = "tm-appsheet-column-filter-target";
const TABLE_DYNAMIC_STYLE_ID =
    "tm-appsheet-column-filter-style";
const TABLE_STATIC_STYLE_ID =
    "tm-appsheet-column-filter-static-style";
const TABLE_WIDTH_VAR =
    "--tm-appsheet-column-filter-width";
const STORAGE_KEY =
    "tm-appsheet-hidden-schema-columns-v1";

const PRESETS = [
    {
        id: "translation",
        label: "Překlad",
        columns: createColumnNameSet([
            "Name",
            "Shown",
            "Show?",
            "Display Name",
            "DisplayName",
            "Description"
        ])
    },
    {
        id: "config",
        label: "Config",
        except: createColumnNameSet([
            "Display Name",
            "DisplayName",
            "Description"
        ])
    },
    {
        id: "basic",
        label: "Basic",
        columns: createColumnNameSet([
            "Name",
            "Type",
            "Formula",
            "Show?",
            "Editable?",
            "Require?",
            "Initial Value",
            "Search",
            "Search?"
        ])
    }
];

function normalizeColumnName(name) {
    return String(name)
        .toLowerCase()
        .replace(/[^a-z0-9]/g, "");
}

function createColumnNameSet(names) {
    return new Set(
        names.map(normalizeColumnName)
    );
}

let targetTable = null;
let columns = [];
let tableSignature = "";
let available = false;

let hiddenColumns = loadHiddenColumns();

const columnsState = signal(columns);
const availableState = signal(available);
const hiddenColumnsVersion = signal(0);

function loadHiddenColumns() {
    try {
        const value = JSON.parse(
            localStorage.getItem(STORAGE_KEY)
        );

        return new Set(
            Array.isArray(value) ? value : []
        );
    } catch {
        return new Set();
    }
}

function saveHiddenColumns() {
    localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify([...hiddenColumns])
    );
}

function setColumns(nextColumns) {
    columns = nextColumns;
    columnsState.value = nextColumns;
}

function setAvailable(value) {
    available = value;
    availableState.value = value;
}

function touchHiddenColumns() {
    hiddenColumnsVersion.value += 1;
}

function getColumnWidth(element) {
    const flex = element.style.flex || "";
    const match = flex.match(/([\d.]+)px/);

    if (match) {
        return Number(match[1]);
    }

    return (
        Math.round(
            element.getBoundingClientRect().width
        ) || 100
    );
}

function readColumns(table) {
    const headerRow = table.querySelector(
        ":scope > .ReactVirtualized__Table__headerRow"
    );

    if (!headerRow) {
        return [];
    }

    return [...headerRow.children]
        .filter(element =>
            element.classList.contains(
                "ReactVirtualized__Table__headerColumn"
            )
        )
        .map((element, index) => {
            const cell =
                element.querySelector('[role="cell"]');

            const name = (
                cell?.textContent ||
                element.textContent ||
                `Column ${index + 1}`
            )
                .trim()
                .replace(/\s+/g, " ");

            return {
                index: index + 1,
                name,
                width: getColumnWidth(element)
            };
        });
}

function normalizeHiddenColumns() {
    if (!columns.length) {
        return;
    }

    const visibleColumns = getVisibleColumns();

    if (!visibleColumns.length) {
        hiddenColumns.delete(columns[0].name);
        saveHiddenColumns();
        touchHiddenColumns();
    }
}

function getVisibleColumns() {
    return columns.filter(
        column => !hiddenColumns.has(column.name)
    );
}

function installStaticTableStyle() {
    if (document.getElementById(TABLE_STATIC_STYLE_ID)) {
        return;
    }

    const style = document.createElement("style");
    style.id = TABLE_STATIC_STYLE_ID;
    style.textContent = tableCss;
    document.head.append(style);
}

function getDynamicTableStyle() {
    installStaticTableStyle();

    let style = document.getElementById(
        TABLE_DYNAMIC_STYLE_ID
    );

    if (!style) {
        style = document.createElement("style");
        style.id = TABLE_DYNAMIC_STYLE_ID;
        document.head.append(style);
    }

    return style;
}

function applyTableStyle() {
    const style = getDynamicTableStyle();

    if (!targetTable || !columns.length) {
        targetTable?.style.removeProperty(TABLE_WIDTH_VAR);
        style.textContent = "";
        return;
    }

    normalizeHiddenColumns();

    const visibleColumns = getVisibleColumns();

    const tableWidth = Math.max(
        100,
        visibleColumns.reduce(
            (sum, column) => sum + column.width,
            0
        )
    );

    const hiddenRules = columns
        .filter(column =>
            hiddenColumns.has(column.name)
        )
        .map(column => `
            .${TARGET_CLASS}
            > .ReactVirtualized__Table__headerRow
            > .ReactVirtualized__Table__headerColumn:nth-child(${column.index}),

            .${TARGET_CLASS}
            [role="gridcell"][aria-colindex="${column.index}"] {
                display: none !important;
            }
        `)
        .join("\n");

    targetTable.style.setProperty(
        TABLE_WIDTH_VAR,
        `${tableWidth}px`
    );

    style.textContent = hiddenRules;
}

function detachTable() {
    targetTable?.style.removeProperty(TABLE_WIDTH_VAR);
    targetTable?.classList.remove(TARGET_CLASS);

    targetTable = null;
    setColumns([]);
    tableSignature = "";
    setAvailable(false);

    applyTableStyle();
}

function update() {
    const table = document.querySelector(TABLE_SELECTOR);

    if (!table) {
        detachTable();
        return;
    }

    if (targetTable !== table) {
        targetTable?.classList.remove(TARGET_CLASS);

        targetTable = table;
        targetTable.classList.add(TARGET_CLASS);
        tableSignature = "";
    } else if (
        !targetTable.classList.contains(TARGET_CLASS)
    ) {
        targetTable.classList.add(TARGET_CLASS);
    }

    const nextColumns = readColumns(targetTable);

    if (!nextColumns.length) {
        setColumns([]);
        tableSignature = "";
        setAvailable(false);
        applyTableStyle();
        return;
    }

    const nextSignature = nextColumns
        .map(column =>
            `${column.index}:${column.name}:${column.width}`
        )
        .join("|");

    const changed = nextSignature !== tableSignature;

    if (changed) {
        tableSignature = nextSignature;
        setColumns(nextColumns);
    }

    setAvailable(true);
    applyTableStyle();
}

function showAllColumns() {
    for (const column of columns) {
        hiddenColumns.delete(column.name);
    }

    saveHiddenColumns();
    applyTableStyle();
    touchHiddenColumns();
}

function isColumnInPreset(column, preset) {
    const name = normalizeColumnName(column.name);

    if (preset.columns) {
        return preset.columns.has(name);
    }

    if (preset.except) {
        return !preset.except.has(name);
    }

    return true;
}

function applyPreset(preset) {
    for (const column of columns) {
        if (isColumnInPreset(column, preset)) {
            hiddenColumns.delete(column.name);
        } else {
            hiddenColumns.add(column.name);
        }
    }

    normalizeHiddenColumns();
    saveHiddenColumns();
    applyTableStyle();
    touchHiddenColumns();
}

function setColumnVisible(column, visible) {
    const visibleColumns = getVisibleColumns();

    if (!visible && visibleColumns.length <= 1) {
        touchHiddenColumns();
        return;
    }

    if (visible) {
        hiddenColumns.delete(column.name);
    } else {
        hiddenColumns.add(column.name);
    }

    saveHiddenColumns();
    applyTableStyle();
    touchHiddenColumns();
}

function HideSchemaColsSettings() {
    const currentColumns = columnsState.value;
    const isAvailable = availableState.value;

    hiddenColumnsVersion.value;

    if (!isAvailable || !currentColumns.length) {
        return h(
            "div",
            { className: "tm-note" },
            "Schema columns are not available in this context."
        );
    }

    const visibleCount = currentColumns.filter(
        column => !hiddenColumns.has(column.name)
    ).length;

    return h(
        "div",
        { className: "tm-stack" },
        [
            h(
                "div",
                { className: "tm-note" },
                `${visibleCount} of ${currentColumns.length} columns visible`
            ),
            h(
                "div",
                { className: "tm-actions" },
                h(
                    "button",
                    {
                        type: "button",
                        className: "tm-button",
                        onClick: showAllColumns
                    },
                    "Show all"
                )
            ),
            h(
                "div",
                { className: "tm-actions tm-presets" },
                [
                    h(
                        "span",
                        { className: "tm-preset-label" },
                        "Presets"
                    ),
                    ...PRESETS.map(preset =>
                        h(
                            "button",
                            {
                                key: preset.id,
                                type: "button",
                                className: "tm-button",
                                onClick: () => applyPreset(preset)
                            },
                            preset.label
                        )
                    )
                ]
            ),
            h(
                "div",
                { className: "tm-column-list" },
                currentColumns.map(column => {
                    const isVisible =
                        !hiddenColumns.has(column.name);

                    return h(
                        "label",
                        {
                            key: column.name,
                            className: [
                                "tm-row",
                                "tm-column",
                                isVisible
                                    ? "tm-column-visible"
                                    : "tm-column-hidden"
                            ].join(" ")
                        },
                        [
                            h("input", {
                                type: "checkbox",
                                checked: isVisible,
                                onInput: event => {
                                    setColumnVisible(
                                        column,
                                        event.currentTarget.checked
                                    );
                                }
                            }),
                            h(
                                "span",
                                { className: "tm-column-name" },
                                column.name
                            ),
                            h(
                                "span",
                                { className: "tm-column-state" },
                                isVisible ? "on" : "off"
                            )
                        ]
                    );
                })
            )
        ]
    );
}

function refresh() {
    update();
}

function render(container) {
    update();
    renderPreact(
        h(HideSchemaColsSettings),
        container
    );

    return () => {
        renderPreact(null, container);
    };
}

function destroy() {
    targetTable?.style.removeProperty(TABLE_WIDTH_VAR);
    targetTable?.classList.remove(TARGET_CLASS);
    targetTable = null;
    setColumns([]);
    tableSignature = "";
    setAvailable(false);
    applyTableStyle();
}

export default {
    id: "hide-schema-cols",
    title: "Visible schema columns",
    description: "Choose which schema columns stay visible.",
    isAvailable: () => available,
    refresh,
    render,
    destroy
};
