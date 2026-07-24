import { queryElement, queryElements } from "../../tools/read.js";

export const SOURCE = "apply-schema";

function findAddColumnButton() {
    const titled = queryElement('button[title="Add virtual column"]');

    if (titled) {
        return titled;
    }

    return queryElements('[title="actions"] button').find(button => {
        return button.querySelector('svg path[d^="M19 13h-6v6"]');
    });
}

function isColumnTypeSelect(select) {
    const values = [...select.options].map(option => {
        return option.value;
    });

    return ["Ref", "Text", "Yes/No"].every(value => {
        return values.includes(value);
    });
}

function findRefSourceSelect(root = document) {
    const labeled = root.querySelector(
        '[data-label="Source table"] select.dropdownSelect'
    );

    if (labeled) {
        return labeled;
    }

    return queryElements("select.dropdownSelect", { root }).find(select => {
        return !isColumnTypeSelect(select);
    });
}

export const SELECTORS = {
    tableLabel: "p.MuiTypography-root",
    tableTreeItem: 'li[role="treeitem"]',
    tableTreeLabel: ".MuiTreeItem-label",
    tableTreeClick: ".MuiTreeItem-content",
    tableSettings: 'button[title="Table settings"]',
    dialog: '[role="dialog"]',
    schemaTable: ".SchemaControl .ReactVirtualized__Table[role='grid']",
    entityTable: ".EntityTable.ResizingEntityTable",
    addButton: findAddColumnButton,
    editor: ".ColumnControl.Open",
    name: '[data-label="Column name"] .NameColumnControl input',
    type: '[data-label="Type"] select.dropdownSelect',
    formulaInput: '[data-testid="ExpressionInput"] [contenteditable="true"]',
    formulaConfirm: ".SaveExpressionButton",
    show: '[data-label="Show?"] input[type="checkbox"]',
    editable: '[data-label="Editable?"] input[type="checkbox"]',
    label: '[data-label="Label"] input[type="checkbox"]',
    done: ".CancelAction",
    refSource: findRefSourceSelect,
    ignoreSeconds: '[data-label="Ignore seconds"] input[type="checkbox"]'
};
