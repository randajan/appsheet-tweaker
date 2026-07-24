import { applyColumns, closeOpenEditors } from "./columns.js";
import { waitAfter } from "../../tools/interact.js";
import { isAvailable, readTableName } from "./readDom.js";
import {
    applyTableProps,
    readTableEntries,
    selectTable
} from "./tableDom.js";

export { isAvailable };

function report(onReport, item) {
    onReport?.(item);
    return item;
}

function createCurrentTarget() {
    return {
        name: readTableName(),
        current: true
    };
}

function resolveTargets(schema) {
    if (!schema.matcher) {
        return [createCurrentTarget()];
    }

    const targets = readTableEntries().filter(entry => {
        return schema.matcher.test(entry.name);
    });

    if (!targets.length) {
        throw new Error("No tables match schema.match.");
    }

    return targets;
}

async function applyTarget(schema, target, onReport, options = {}) {
    report(onReport, {
        table: target.name,
        status: "running",
        phase: "select",
        message: "Selecting table."
    });

    if (!target.current) {
        await selectTable(target);
    }
    await waitAfter(options.delay);

    const tableName = readTableName();

    report(onReport, {
        table: tableName,
        status: "running",
        phase: "table",
        message: "Applying table settings."
    });
    await applyTableProps(schema, tableName);
    await waitAfter(options.delay);

    report(onReport, {
        table: tableName,
        status: "running",
        phase: "columns",
        message: "Applying columns.",
        doneColumns: 0,
        totalColumns: schema.columns.length
    });
    await applyColumns(schema.columns, tableName, progress => {
        report(onReport, {
            table: tableName,
            status: "running",
            phase: "columns",
            message: progress.column
                ? `Applied ${progress.column}.`
                : "Applying columns.",
            doneColumns: progress.done,
            totalColumns: progress.total
        });
    }, options);

    return report(onReport, {
        table: tableName,
        status: "ok",
        phase: "done",
        message: "Applied.",
        doneColumns: schema.columns.length,
        totalColumns: schema.columns.length
    });
}

async function applyTargetSafely(schema, target, onReport, options = {}) {
    try {
        return await applyTarget(schema, target, onReport, options);
    } catch (error) {
        await closeOpenEditors().catch(() => {});

        return report(onReport, {
            table: target.name,
            status: "error",
            phase: "error",
            message: error.message
        });
    }
}

export async function applySchemaRecipe(schema, onReport, options = {}) {
    const targets = resolveTargets(schema);
    const results = [];

    for (const target of targets) {
        report(onReport, {
            table: target.name,
            status: "pending",
            phase: "queued",
            message: "Waiting."
        });
    }

    for (const target of targets) {
        results.push(await applyTargetSafely(schema, target, onReport, options));
    }

    return results;
}
