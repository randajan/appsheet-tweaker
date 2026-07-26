import { getActionBindings } from "../../meta/binding/actionBindings.js";
import { waitAfter } from "../../tools/interact/index.js";
import {
    closeActionEditor,
    expandActionTable,
    openExistingActionEditor,
    openNewActionEditor
} from "../../tools/interact/actions.js";
import {
    findActionEntry,
    findActionTableEntry
} from "../../tools/read/actions.js";
import { applyBindings } from "../../tools/write/bindings.js";
import { setSelect } from "../../tools/write/select.js";

const ACTION = { source: "apply-schema", delayAfter: false };
const CREATE_PHASES = ["type", "actionProps", "display", "behavior", "name"];
const UPDATE_PHASES = ["type", "actionProps", "display", "behavior"];

async function applyActionPhase(editor, action, tableName, phase) {
    await applyBindings(
        editor,
        action,
        getActionBindings(action, phase),
        { tableName, options: ACTION }
    );
}

async function applyActionPhases(editor, action, tableName, phases) {
    for (const phase of phases) {
        await applyActionPhase(editor, action, tableName, phase);
    }
}

async function readActionEntry(tableName, actionName) {
    const table = findActionTableEntry(tableName);

    if (!table) {
        throw new Error(`Action table ${tableName} was not found.`);
    }

    await expandActionTable(table, ACTION);
    return findActionEntry(table, actionName);
}

async function createAction(action, tableName) {
    const editor = await openNewActionEditor(ACTION);

    await setSelect(editor, "actionTable", tableName, ACTION);
    await applyActionPhases(editor, action, tableName, CREATE_PHASES);
    await closeActionEditor(editor, ACTION);
}

async function updateAction(action, tableName) {
    const editor = await openExistingActionEditor(tableName, action.name, ACTION);

    await applyActionPhases(editor, action, tableName, UPDATE_PHASES);
    await closeActionEditor(editor, ACTION);
}

async function applyAction(action, tableName) {
    const entry = await readActionEntry(tableName, action.name);

    if (entry) {
        await updateAction(action, tableName);
        return;
    }

    await createAction(action, tableName);
}

export async function applyActions(actions, tableName, onProgress, options = {}) {
    const total = actions.length;
    let done = 0;

    onProgress?.({ done, total });

    if (!total) {
        return;
    }

    await waitAfter(options.delay);

    for (const action of actions) {
        await applyAction(action, tableName);
        done++;
        onProgress?.({ done, total, action: action.name });
        await waitAfter(options.delay);
    }
}
