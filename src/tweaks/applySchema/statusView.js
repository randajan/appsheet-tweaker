import { h } from "preact";

const RESULTS_STYLE = {
    maxHeight: "180px",
    overflow: "auto",
    border: "1px solid #e5e7eb",
    borderRadius: "6px"
};

function countResults(items) {
    const counts = { ok: 0, error: 0, pending: 0 };

    for (const item of items) {
        if (item.status === "ok") {
            counts.ok++;
        } else if (item.status === "error") {
            counts.error++;
        } else {
            counts.pending++;
        }
    }

    return counts;
}

function formatPart(done, total, label) {
    if (total === undefined || total === 0) { return ""; }

    return `${done}/${total} ${label}`;
}

function formatProgress(item) {
    return [
        formatPart(item?.doneColumns, item?.totalColumns, "columns"),
        formatPart(item?.doneActions, item?.totalActions, "actions")
    ].filter(Boolean).join(", ");
}

function findProgress(items) {
    const item = items.find(result => {
        return (
            result.status === "running" &&
            (
                result.totalColumns !== undefined ||
                result.totalActions !== undefined
            )
        );
    });
    const progress = formatProgress(item);

    return progress ? `${item.table} ${progress}` : "";
}

export function formatStatus(status, items) {
    if (!items.length) {
        return status;
    }

    const counts = countResults(items);
    const progress = findProgress(items);

    return [
        status,
        progress,
        `${counts.ok} ok`,
        `${counts.error} errors`,
        `${counts.pending} pending`
    ].filter(Boolean).join(" | ");
}

export function upsertResult(results, next) {
    const index = results.value.findIndex(item => {
        return item.table === next.table;
    });

    if (index === -1) {
        results.value = [...results.value, next];
        return;
    }

    results.value = results.value.map((item, itemIndex) => {
        return itemIndex === index ? next : item;
    });
}

export function ResultList(props) {
    const items = props.results.value;

    if (!items.length) { return null; }

    return h("div", { className: "tm-results", style: RESULTS_STYLE }, items.map(item => {
        const progress = formatProgress(item);
        const detail = progress ? ` (${progress})` : "";

        return h("div", {
            key: item.table,
            className: item.status === "error" ? "tm-error" : "tm-note"
        }, `${item.table}: ${item.status} / ${item.phase}${detail} - ${item.message}`);
    }));
}
