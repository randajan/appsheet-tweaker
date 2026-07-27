const PHASE_ORDER = ["columns", "actions", "views"];
const PHASE_META = Object.freeze({
    columns: {
        item: "column",
        label: "columns",
        applying: "Applying columns.",
        applied: name => `Applied ${name}.`
    },
    actions: {
        item: "action",
        label: "actions",
        applying: "Applying actions.",
        applied: name => `Applied ${name}.`
    },
    views: {
        item: "view",
        label: "views",
        applying: "Applying views.",
        applied: name => `Applied ${name}.`
    }
});

export function report(onReport, item) {
    onReport?.(item);
    return item;
}

function phaseDone(schema, phase, key, progress) {
    if (phase === key) {
        return progress.done || 0;
    }

    return PHASE_ORDER.indexOf(key) < PHASE_ORDER.indexOf(phase)
        ? schema[key].length
        : 0;
}

function countsFor(schema, phase, progress = {}) {
    return {
        doneColumns: phaseDone(schema, phase, "columns", progress),
        totalColumns: schema.columns.length,
        doneActions: phaseDone(schema, phase, "actions", progress),
        totalActions: schema.actions.length,
        doneViews: phaseDone(schema, phase, "views", progress),
        totalViews: schema.views.length
    };
}

export function pendingReport(table) {
    return {
        table,
        status: "pending",
        phase: "queued",
        message: "Waiting."
    };
}

export function runningReport(table, phase, message, counts = {}) {
    return {
        table,
        status: "running",
        phase,
        message,
        ...counts
    };
}

export function phaseReport(schema, table, phase, progress = {}) {
    const meta = PHASE_META[phase];
    const name = progress[meta.item];

    return runningReport(
        table,
        phase,
        name ? meta.applied(name) : meta.applying,
        countsFor(schema, phase, progress)
    );
}

export function doneReport(schema, table) {
    return {
        table,
        status: "ok",
        phase: "done",
        message: "Applied.",
        doneColumns: schema.columns.length,
        totalColumns: schema.columns.length,
        doneActions: schema.actions.length,
        totalActions: schema.actions.length,
        doneViews: schema.views.length,
        totalViews: schema.views.length
    };
}
