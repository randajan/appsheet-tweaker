export function countProcessItems(items = []) {
    const counts = { ok: 0, error: 0, running: 0, pending: 0 };

    for (const item of items) {
        if (item.status === "ok") {
            counts.ok++;
        } else if (item.status === "error") {
            counts.error++;
        } else if (item.status === "running") {
            counts.running++;
        } else {
            counts.pending++;
        }
    }

    return counts;
}

function formatPart(done, total, label) {
    if (total === undefined || total === 0) {
        return "";
    }

    return `${done || 0}/${total} ${label}`;
}

export function formatProgressItem(item) {
    return [
        formatPart(item?.doneColumns, item?.totalColumns, "columns"),
        formatPart(item?.doneActions, item?.totalActions, "actions"),
        formatPart(item?.doneViews, item?.totalViews, "views")
    ].filter(Boolean).join(", ");
}

export function findActiveProcessItem(items = []) {
    return items.find(item => {
        return item.status === "running";
    });
}

export function splitLines(text) {
    return String(text || "")
        .split(/\r?\n/)
        .map(line => line.trim())
        .filter(Boolean);
}
