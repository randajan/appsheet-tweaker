import { h } from "preact";
import {
    countProcessItems,
    findActiveProcessItem,
    formatProgressItem,
    splitLines
} from "./feedbackData.js";

const OVERLAY = {
    position: "fixed",
    right: "18px",
    bottom: "18px",
    zIndex: 2147483647,
    width: "min(560px, calc(100vw - 36px))",
    maxHeight: "min(660px, calc(100vh - 36px))",
    pointerEvents: "auto"
};

const WINDOW = {
    overflow: "hidden",
    background: "white",
    border: "1px solid #dadce0",
    borderRadius: "8px",
    boxShadow: "0 14px 42px rgba(0,0,0,.26), 0 3px 10px rgba(0,0,0,.18)"
};

const BODY = {
    display: "grid",
    gap: "10px",
    maxHeight: "min(560px, calc(100vh - 116px))",
    overflow: "auto",
    padding: "12px"
};

const GRID = {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(120px, 1fr))",
    gap: "8px"
};

const CARD = {
    padding: "8px",
    border: "1px solid #e8eaed",
    borderRadius: "6px",
    background: "#f8f9fa"
};

const ROW = {
    display: "grid",
    gap: "5px",
    padding: "9px",
    border: "1px solid #e8eaed",
    borderRadius: "6px",
    background: "white"
};
const COLORS = {
    valid: "#137333",
    invalid: "#b3261e",
    running: "#1a73e8",
    done: "#137333",
    error: "#b3261e",
    validating: "#5f6368"
};

function isFilled(value) {
    return value !== undefined && value !== null && value !== "";
}

function statusColor(status) {
    return COLORS[status] || "#5f6368";
}
function Badge({ status }) {
    return h("span", {
        style: {
            padding: "2px 7px",
            borderRadius: "999px",
            background: statusColor(status),
            color: "white",
            fontSize: "10px",
            fontWeight: "700",
            textTransform: "uppercase"
        }
    }, status);
}

function SummaryGrid({ summary }) {
    const items = (summary || []).filter(item => {
        return isFilled(item.value);
    });

    if (!items.length) {
        return null;
    }

    return h("div", { style: GRID }, items.map(item => {
        return h("div", { key: item.label, style: CARD }, [
            h("div", { className: "tm-note" }, item.label),
            h("strong", null, String(item.value))
        ]);
    }));
}
function ProcessSummary({ items }) {
    if (!items.length) {
        return null;
    }

    const counts = countProcessItems(items);
    const active = findActiveProcessItem(items);

    return h("div", { style: CARD }, [
        h(SummaryGrid, {
            summary: [
                { label: "OK", value: counts.ok },
                { label: "Errors", value: counts.error },
                { label: "Running", value: counts.running },
                { label: "Pending", value: counts.pending }
            ]
        }),
        active && h("div", { className: "tm-note", style: { marginTop: "8px" } },
            `${active.table}: ${active.phase} ${formatProgressItem(active)}`)
    ]);
}

function Details({ details }) {
    const lines = splitLines(details);

    if (!lines.length) {
        return null;
    }

    return h("div", { style: CARD }, lines.map(line => {
        return h("div", { key: line, className: "tm-error" }, line);
    }));
}

function ResultRow({ item }) {
    const progress = formatProgressItem(item);

    return h("div", {
        style: {
            ...ROW,
            borderLeft: `4px solid ${statusColor(item.status)}`
        }
    }, [
        h("div", { className: "tm-row" }, [
            h(Badge, { status: item.status }),
            h("strong", null, item.table),
            h("span", { className: "tm-note" }, item.phase)
        ]),
        progress && h("div", { className: "tm-note" }, progress),
        item.message && h("div", {
            className: item.status === "error" ? "tm-error" : "tm-note",
            style: item.status === "error" ? { whiteSpace: "pre-wrap" } : null
        }, item.message)
    ]);
}

function ResultList({ items }) {
    if (!items.length) {
        return null;
    }

    return h("div", { style: { display: "grid", gap: "7px" } }, items.map(item => {
        return h(ResultRow, { key: item.table, item });
    }));
}

export function FeedbackPopup({ feedback, results, onClose }) {
    const state = feedback.value;
    if (!state?.open) {
        return null;
    }

    const items = results?.value || [];

    return h("div", { style: OVERLAY, onClick: event => event.stopPropagation() },
        h("div", { style: WINDOW }, [
            h("div", { className: "tm-modal-header" }, [
                h("div", { className: "tm-modal-title" }, [
                    h("strong", null, state.title || "Feedback"),
                    h("span", { className: "tm-modal-description" },
                        state.message || "")
                ]),
                h(Badge, { status: state.status || "info" }),
                h("button", {
                    type: "button",
                    className: "tm-modal-close",
                    title: "Close",
                    "aria-label": "Close",
                    onClick: onClose
                }, "x")
            ]),
            h("div", { style: BODY }, [
                h(SummaryGrid, { summary: state.summary }),
                h(Details, { details: state.details }),
                h(ProcessSummary, { items }),
                h(ResultList, { items })
            ])
        ]));
}
