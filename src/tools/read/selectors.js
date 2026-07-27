import { queryElement, queryElements } from "./index.js";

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
    navDataColumns: '[data-navlocation="Data,Columns"] button',
    navActions: '[data-navlocation="Behavior,Actions"] button',
    navViews: '[data-navlocation="UX,Views"] button',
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
    ignoreSeconds: '[data-label="Ignore seconds"] input[type="checkbox"]',
    actionName: '[data-label="Action name"] input',
    actionTable: '[data-label="For a record of this table"] select.dropdownSelect',
    actionType: '[data-label="Do this"] select.dropdownSelect',
    actionPosition: '[data-label="Position"]',
    actionIcon: '[data-label="Action icon"] .IconListControl',
    actionNeedsConfirmation:
        '[data-label="Needs confirmation?"] input[type="checkbox"]',
    actionExternal: '[data-label="Launch External"] input[type="checkbox"]'
};
