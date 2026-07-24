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

const BASIC_COLUMNS = new Set([
    "Name",
    "Type",
    "Key?",
    "Label?",
    "Formula",
    "Show?",
    "Editable?",
    "Require?",
    "Initial Value"
]);

let targetTable = null;
let columns = [];
let tableSignature = "";
let available = false;
let renderTarget = null;

let hiddenColumns = loadHiddenColumns();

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
    columns = [];
    tableSignature = "";
    available = false;

    applyTableStyle();
    renderSettings();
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
        columns = [];
        tableSignature = "";
        available = false;
        applyTableStyle();
        renderSettings();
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
        columns = nextColumns;
    }

    available = true;
    applyTableStyle();

    if (changed) {
        renderSettings();
    }
}

function createButton(text, onClick, primary = false) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = primary
        ? "tm-button tm-button-primary"
        : "tm-button";
    button.textContent = text;
    button.addEventListener("click", onClick);

    return button;
}

function renderSettings() {
    if (!renderTarget) {
        return;
    }

    renderTarget.replaceChildren();

    if (!available || !columns.length) {
        const message = document.createElement("div");
        message.className = "tm-note";
        message.textContent =
            "Schema columns are not available in this context.";
        renderTarget.append(message);
        return;
    }

    normalizeHiddenColumns();

    const visibleCount = getVisibleColumns().length;

    const stack = document.createElement("div");
    stack.className = "tm-stack";

    const count = document.createElement("div");
    count.className = "tm-note";
    count.textContent =
        `${visibleCount} of ${columns.length} columns visible`;

    const actions = document.createElement("div");
    actions.className = "tm-actions";

    actions.append(
        createButton("Show all", () => {
            for (const column of columns) {
                hiddenColumns.delete(column.name);
            }

            saveHiddenColumns();
            applyTableStyle();
            renderSettings();
        }),
        createButton("Basic", () => {
            for (const column of columns) {
                if (BASIC_COLUMNS.has(column.name)) {
                    hiddenColumns.delete(column.name);
                } else {
                    hiddenColumns.add(column.name);
                }
            }

            normalizeHiddenColumns();
            saveHiddenColumns();
            applyTableStyle();
            renderSettings();
        })
    );

    const list = document.createElement("div");
    list.className = "tm-column-list";

    for (const column of columns) {
        const label = document.createElement("label");
        label.className = "tm-row tm-column";

        const checkbox = document.createElement("input");
        checkbox.type = "checkbox";
        checkbox.checked = !hiddenColumns.has(column.name);

        const text = document.createElement("span");
        text.textContent = column.name;

        checkbox.addEventListener("change", () => {
            const visibleColumns = getVisibleColumns();

            if (
                !checkbox.checked &&
                visibleColumns.length <= 1
            ) {
                checkbox.checked = true;
                return;
            }

            if (checkbox.checked) {
                hiddenColumns.delete(column.name);
            } else {
                hiddenColumns.add(column.name);
            }

            saveHiddenColumns();
            applyTableStyle();
            renderSettings();
        });

        label.append(checkbox, text);
        list.append(label);
    }

    stack.append(count, actions, list);
    renderTarget.append(stack);
}

function refresh() {
    update();
}

function render(container) {
    renderTarget = container;
    update();
    renderSettings();

    return () => {
        if (renderTarget === container) {
            renderTarget = null;
        }
    };
}

function destroy() {
    renderTarget = null;
    targetTable?.style.removeProperty(TABLE_WIDTH_VAR);
    targetTable?.classList.remove(TARGET_CLASS);
    targetTable = null;
    columns = [];
    tableSignature = "";
    available = false;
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
