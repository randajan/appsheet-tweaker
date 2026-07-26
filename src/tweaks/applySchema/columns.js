import { getColumnBindings } from "../../meta/binding/columnBindings.js";
import { waitAfter } from "../../tools/interact/index.js";
import {
    closeColumnEditor,
    openExistingColumnEditor,
    openNewColumnEditor
} from "../../tools/interact/columns.js";
import {
    readColumnMap,
    withAllSchemaRows
} from "../../tools/read/schema.js";
import { applyBindings } from "../../tools/write/bindings.js";
import { renderTemplate } from "../../tools/write/expression.js";

const ACTION = { source: "apply-schema", delayAfter: false };
const CREATE_PHASES = ["formula", "rest", "name", "type", "typeProps"];
const UPDATE_PHASES = ["formula", "rest", "type", "typeProps"];

async function applyColumnPhase(editor, column, tableName, phase) {
    await applyBindings(
        editor,
        column,
        getColumnBindings(column, phase),
        { tableName, options: ACTION }
    );
}

async function applyColumnPhases(editor, column, tableName, phases) {
    for (const phase of phases) {
        await applyColumnPhase(editor, column, tableName, phase);
    }
}

async function createColumn(column, tableName) {
    const editor = await openNewColumnEditor(ACTION);

    await applyColumnPhases(editor, column, tableName, CREATE_PHASES);
    await closeColumnEditor(editor, ACTION);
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
    const editor = await openExistingColumnEditor(entry, ACTION);

    await applyColumnPhases(editor, column, tableName, UPDATE_PHASES);
    await closeColumnEditor(editor, ACTION);
}

async function applyColumn(column, entry, tableName) {
    if (!entry) {
        await createColumn(column, tableName);
        return;
    }

    await updateColumn(column, entry, tableName);
}

export async function applyColumns(columns, tableName, onProgress, options = {}) {
    if (!columns.length) {
        onProgress?.({ done: 0, total: 0 });
        return;
    }

    await withAllSchemaRows(async () => {
        const resolvedColumns = columns.map(column => {
            return {
                ...column,
                name: renderTemplate(column.name, tableName)
            };
        });
        const entries = readColumnMap();
        const total = resolvedColumns.length;
        let done = 0;

        for (const column of resolvedColumns) {
            assertColumnDecision(column, entries.get(column.name));
        }

        onProgress?.({ done, total });
        await waitAfter(options.delay);

        for (const column of resolvedColumns) {
            await applyColumn(column, entries.get(column.name), tableName);
            done++;
            onProgress?.({ done, total, column: column.name });
            await waitAfter(options.delay);
        }
    });
}
