import { applyActions } from "./actions.js";
import { applyColumns } from "./columns.js";
import { applyViews } from "./views.js";
import {
    doneReport,
    pendingReport,
    phaseReport,
    report,
    runningReport
} from "./progress.js";
import { waitAfter } from "../../tools/interact/index.js";
import { closeOpenActionEditor } from "../../tools/interact/actions.js";
import { closeOpenColumnEditors } from "../../tools/interact/columns.js";
import { closeOpenViewEditor } from "../../tools/interact/views.js";
import {
    openActionsPanel,
    openDataColumnsPanel,
    openViewsPanel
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

async function applySchemaPanel(schema, target, onReport, options) {
    await openDataColumnsPanel(ACTION);
    const entry = readTableEntries().find(item => {
        return item.name === target.name;
    });

    if (!entry) {
        throw new Error(`Schema table ${target.name} was not found.`);
    }

    report(onReport, runningReport(target.name, "select", "Selecting table."));

    await selectTable(entry, ACTION);
    await waitAfter(options.delay);

    const tableName = readCurrentTableName();

    report(onReport, runningReport(tableName, "table", "Applying table settings."));
    await applyTable(schema, tableName);
    await waitAfter(options.delay);

    if (schema.columns.length) {
        await applyColumns(schema.columns, tableName, progress => {
            report(onReport, phaseReport(schema, tableName, "columns", progress));
        }, options);
    }

    return tableName;
}

async function applyActionsPanel(schema, tableName, onReport, options) {
    if (!schema.actions.length) {
        return;
    }

    await openActionsPanel(ACTION);
    report(onReport, phaseReport(schema, tableName, "actions"));
    await applyActions(schema.actions, tableName, progress => {
        report(onReport, phaseReport(schema, tableName, "actions", progress));
    }, options);
}

async function applyViewsPanel(schema, tableName, onReport, options) {
    if (!schema.views.length) {
        return;
    }

    await openViewsPanel(ACTION);
    report(onReport, phaseReport(schema, tableName, "views"));
    await applyViews(schema.views, tableName, progress => {
        report(onReport, phaseReport(schema, tableName, "views", progress));
    }, options);
}

async function applyTarget(schema, target, onReport, options = {}) {
    const tableName = hasTableWork(schema)
        ? await applySchemaPanel(schema, target, onReport, options)
        : target.name;

    await applyActionsPanel(schema, tableName, onReport, options);
    await applyViewsPanel(schema, tableName, onReport, options);

    return report(onReport, doneReport(schema, tableName));
}

async function applyTargetSafely(schema, target, onReport, options = {}) {
    try {
        return await applyTarget(schema, target, onReport, options);
    } catch (error) {
        await closeOpenColumnEditors(ACTION).catch(() => {});
        await closeOpenActionEditor(ACTION).catch(() => {});
        await closeOpenViewEditor(ACTION).catch(() => {});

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
        report(onReport, pendingReport(target.name));
    }

    for (const target of targets) {
        results.push(await applyTargetSafely(schema, target, onReport, options));
    }

    return results;
}
