import { clickElement, clickWhenReady, waitAfter, waitFor } from "../../tools/interact.js";
import {
    queryElements,
    waitForElement,
    waitForElementFromList
} from "../../tools/read.js";
import { SELECTORS, SOURCE } from "./selectors.js";
import {
    setBoolean,
    setBooleanExpression,
    setExpression,
    setText
} from "./fields.js";
import { setSelect } from "./selectField.js";
import {
    readColumnMap,
    withAllSchemaRows
} from "./readDom.js";

async function waitForEditor(existingEditors, name) {
    const pathEnd = name === undefined
        ? "New Virtual Column"
        : `,${name}`;

    return waitForElementFromList(SELECTORS.editor, {
        prefer: [
            editors => editors.find(item => !existingEditors.has(item)),
            editors => editors.find(item => item.dataset.path?.endsWith(pathEnd))
        ]
    });
}

async function openNewColumnEditor() {
    const existingEditors = new Set(queryElements(SELECTORS.editor));

    await clickWhenReady(SELECTORS.addButton, {
        source: SOURCE,
        delayAfter: false
    });

    const editor = await waitForEditor(existingEditors);

    await waitForElement(() => {
        const input = editor.querySelector(SELECTORS.name);
        return input && !input.disabled ? input : null;
    }, {
        description: "Column name input was not ready."
    });

    return editor;
}

async function openExistingColumnEditor(entry) {
    const existingEditors = new Set(queryElements(SELECTORS.editor));

    await clickElement(entry.editButton, {
        source: SOURCE,
        delayAfter: false
    });

    return waitForEditor(existingEditors, entry.name);
}

async function closeEditor(editor) {
    await clickElement(await waitForElement(SELECTORS.done, { root: editor }), SOURCE);
    await waitFor(
        () => !editor.isConnected || !editor.matches(SELECTORS.editor),
        "Column editor did not close.",
        { interval: 50 }
    );
}

async function setTypeProps(editor, column) {
    const typeProps = column.typeProps || {};

    await setSelect(editor, "refSource", typeProps.source);
    await setBoolean(editor, "ignoreSeconds", typeProps.ignoreSeconds);
}

async function waitForTypeProps(editor, column) {
    if (column.type === "Ref" || column.typeProps?.source !== undefined) {
        await waitForElement(SELECTORS.refSource, {
            root: editor,
            description: "Ref source table select was not ready."
        });
    }
}

async function setTypeFields(editor, column) {
    if (column.type !== undefined) {
        await setSelect(editor, "type", column.type);
    }

    await waitForTypeProps(editor, column);
    await setTypeProps(editor, column);
}

async function setColumnFields(editor, column, tableName, options = {}) {
    if (!options.skipFormula) {
        await setExpression(editor, "App formula", column.appFormula, tableName);
    }

    await setExpression(editor, "Initial value", column.initialValue, tableName);
    await setExpression(editor, "Display name", column.displayName, tableName);
    await setBooleanExpression(editor, "show", "Show?", column.show, tableName);
    await setBooleanExpression(
        editor,
        "editable",
        "Editable?",
        column.editable,
        tableName
    );
    await setBoolean(editor, "label", column.label);

    if (!options.skipType) {
        await setTypeFields(editor, column);
    }
}

async function createColumn(column, tableName) {
    const editor = await openNewColumnEditor();

    await setExpression(editor, "App formula", column.appFormula, tableName);
    await setColumnFields(editor, column, tableName, {
        skipFormula: true,
        skipType: true
    });
    await setText(editor, "name", column.name);
    await setTypeFields(editor, column);
    await closeEditor(editor);
}

function assertColumnDecision(column, entry) {
    const wantsVirtual = column.virtual === true;

    if (!entry && !wantsVirtual) {
        throw new Error(`Schema column ${column.name} does not exist.`);
    }

    if (!entry) {
        return;
    }

    if (entry.isVirtual !== wantsVirtual) {
        const current = entry.isVirtual ? "virtual" : "regular";
        const wanted = wantsVirtual ? "virtual" : "regular";
        throw new Error(`${column.name} is ${current}, recipe wants ${wanted}.`);
    }
}

async function updateColumn(column, entry, tableName) {
    const editor = await openExistingColumnEditor(entry);

    await setColumnFields(editor, column, tableName);
    await closeEditor(editor);
}

async function applyColumn(column, tableName) {
    const entry = readColumnMap().get(column.name);

    if (!entry) {
        await createColumn(column, tableName);
        return;
    }

    await updateColumn(column, entry, tableName);
}

export async function applyColumns(columns, tableName, onProgress, options = {}) {
    await withAllSchemaRows(async () => {
        const entries = readColumnMap();
        const total = columns.length;
        let done = 0;

        for (const column of columns) {
            assertColumnDecision(column, entries.get(column.name));
        }

        onProgress?.({ done, total });
        await waitAfter(options.delay);

        for (const column of columns) {
            await applyColumn(column, tableName);
            done++;
            onProgress?.({ done, total, column: column.name });
            await waitAfter(options.delay);
        }
    });
}

export async function closeOpenEditors() {
    const buttons = queryElements(`${SELECTORS.editor} ${SELECTORS.done}`);

    for (const button of buttons) {
        await clickElement(button, SOURCE);
    }
}
