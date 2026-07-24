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

function formatColumnProgress(item) {
    if (item?.totalColumns === undefined) { return ""; }

    return `${item.doneColumns}/${item.totalColumns} columns`;
}

function findColumnProgress(items) {
    const item = items.find(result => {
        return result.status === "running" && result.totalColumns !== undefined;
    });
    const progress = formatColumnProgress(item);

    return progress ? `${item.table} ${progress}` : "";
}

export function formatStatus(status, items) {
    if (!items.length) {
        return status;
    }

    const counts = countResults(items);
    const progress = findColumnProgress(items);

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
        const progress = formatColumnProgress(item);
        const detail = progress ? ` (${progress})` : "";

        return h("div", {
            key: item.table,
            className: item.status === "error" ? "tm-error" : "tm-note"
        }, `${item.table}: ${item.status} / ${item.phase}${detail} - ${item.message}`);
    }));
}
