import { applyActions } from "./actions.js";
import { applyColumns } from "./columns.js";
import { waitAfter } from "../../tools/interact/index.js";
import { closeOpenActionEditor } from "../../tools/interact/actions.js";
import { closeOpenColumnEditors } from "../../tools/interact/columns.js";
import {
    openActionsPanel,
    openDataColumnsPanel
} from "../../tools/interact/navigation.js";
import { selectTable } from "../../tools/interact/tables.js";
import {
    isSchemaAvailable,
    readCurrentTableName
} from "../../tools/read/schema.js";
import { isMainNavigationAvailable } from "../../tools/read/navigation.js";
import { readTableEntries } from "../../tools/read/tables.js";
import { applyTableBindings } from "../../tools/write/tables.js";

const ACTION = { source: "apply-schema" };

export function isAvailable() {
    return isSchemaAvailable() || isMainNavigationAvailable();
}

function report(onReport, item) {
    onReport?.(item);
    return item;
}

function resolveTargets(schema) {
    if (!schema.matcher) {
        throw new Error("schema.match is required.");
    }

    const targets = readTableEntries().filter(entry => {
        return schema.matcher.test(entry.name);
    });

    if (!targets.length) {
        throw new Error("No tables match schema.match.");
    }

    return targets;
}

async function applyTable(schema, tableName) {
    await applyTableBindings(schema, tableName, ACTION);
}

function hasTableWork(schema) {
    return Object.hasOwn(schema, "security") || schema.columns.length > 0;
}

function reportColumns(onReport, tableName, progress, schema) {
    report(onReport, {
        table: tableName,
        status: "running",
        phase: "columns",
        message: progress.column
            ? `Applied ${progress.column}.`
            : "Applying columns.",
        doneColumns: progress.done,
        totalColumns: progress.total,
        doneActions: 0,
        totalActions: schema.actions.length
    });
}

function reportActions(onReport, tableName, progress, schema) {
    report(onReport, {
        table: tableName,
        status: "running",
        phase: "actions",
        message: progress.action
            ? `Applied ${progress.action}.`
            : "Applying actions.",
        doneColumns: schema.columns.length,
        totalColumns: schema.columns.length,
        doneActions: progress.done,
        totalActions: progress.total
    });
}

async function applySchemaPanel(schema, target, onReport, options) {
    await openDataColumnsPanel(ACTION);
    const entry = readTableEntries().find(item => {
        return item.name === target.name;
    });

    if (!entry) {
        throw new Error(`Schema table ${target.name} was not found.`);
    }

    report(onReport, {
        table: target.name,
        status: "running",
        phase: "select",
        message: "Selecting table."
    });

    await selectTable(entry, ACTION);
    await waitAfter(options.delay);

    const tableName = readCurrentTableName();

    report(onReport, {
        table: tableName,
        status: "running",
        phase: "table",
        message: "Applying table settings."
    });
    await applyTable(schema, tableName);
    await waitAfter(options.delay);

    if (schema.columns.length) {
        await applyColumns(schema.columns, tableName, progress => {
            reportColumns(onReport, tableName, progress, schema);
        }, options);
    }

    return tableName;
}

async function applyActionsPanel(schema, tableName, onReport, options) {
    if (!schema.actions.length) {
        return;
    }

    await openActionsPanel(ACTION);
    reportActions(onReport, tableName, { done: 0, total: schema.actions.length }, schema);
    await applyActions(schema.actions, tableName, progress => {
        reportActions(onReport, tableName, progress, schema);
    }, options);
}

async function applyTarget(schema, target, onReport, options = {}) {
    const tableName = hasTableWork(schema)
        ? await applySchemaPanel(schema, target, onReport, options)
        : target.name;

    await applyActionsPanel(schema, tableName, onReport, options);

    return report(onReport, {
        table: tableName,
        status: "ok",
        phase: "done",
        message: "Applied.",
        doneColumns: schema.columns.length,
        totalColumns: schema.columns.length,
        doneActions: schema.actions.length,
        totalActions: schema.actions.length
    });
}

async function applyTargetSafely(schema, target, onReport, options = {}) {
    try {
        return await applyTarget(schema, target, onReport, options);
    } catch (error) {
        await closeOpenColumnEditors(ACTION).catch(() => {});
        await closeOpenActionEditor(ACTION).catch(() => {});

        return report(onReport, {
            table: target.name,
            status: "error",
            phase: "error",
            message: error.message
        });
    }
}

export async function applySchemaRecipe(schema, onReport, options = {}) {
    await openDataColumnsPanel(ACTION);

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
