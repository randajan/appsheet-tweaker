import { validateSchemaProps } from "../../meta/validations/validateSchemaProps.js";

export const DEFAULT_TEXT = JSON.stringify({
    match: ["sysUsers"],
    security: "ALL_CHANGES",
    columns: {},
    actions: {},
    views: {}
}, null, 4);

function normalizeColumn(key, value) {
    if (!value || typeof value !== "object" || Array.isArray(value)) {
        return [key, value];
    }

    const {
        formula,
        appFormula = formula,
        init,
        initialValue = init,
        ...props
    } = value;

    return [key, { name: value.name ?? key, ...props, appFormula, initialValue }];
}

function normalizeColumns(columns) {
    if (!columns || typeof columns !== "object" || Array.isArray(columns)) {
        return columns;
    }

    return Object.fromEntries(Object.entries(columns).map(([key, value]) => {
        return normalizeColumn(key, value);
    }));
}

function normalizeAction(key, value) {
    if (!value || typeof value !== "object" || Array.isArray(value)) {
        return [key, value];
    }

    return [key, { name: value.name ?? key, ...value }];
}

function normalizeActions(actions) {
    if (!actions || typeof actions !== "object" || Array.isArray(actions)) {
        return actions;
    }

    return Object.fromEntries(Object.entries(actions).map(([key, value]) => {
        return normalizeAction(key, value);
    }));
}

function normalizeView(key, value) {
    if (!value || typeof value !== "object" || Array.isArray(value)) {
        return [key, value];
    }

    return [key, { name: value.name ?? key, ...value }];
}

function normalizeViews(views) {
    if (!views || typeof views !== "object" || Array.isArray(views)) {
        return views;
    }

    return Object.fromEntries(Object.entries(views).map(([key, value]) => {
        return normalizeView(key, value);
    }));
}

function escapeRegExp(text) {
    return text.replace(/[\\^$.*+?()[\]{}|]/g, "\\$&");
}

function createMatcher(match) {
    if (match === undefined) {
        throw new Error("schema.match is required.");
    }

    if (Array.isArray(match)) {
        return new RegExp(`^(?:${match.map(escapeRegExp).join("|")})$`);
    }

    return new RegExp(match);
}

function formatErrors(errors) {
    return errors
        .map(error => `${error.path}: ${error.message}`)
        .join("\n");
}

export function readRecipe(text) {
    if (!text.trim()) {
        throw new Error("JSON schema is empty.");
    }

    const raw = JSON.parse(text);
    const normalized = raw && typeof raw === "object" && !Array.isArray(raw)
        ? {
            ...raw,
            columns: normalizeColumns(raw.columns),
            actions: normalizeActions(raw.actions),
            views: normalizeViews(raw.views)
        }
        : raw;
    const result = validateSchemaProps(normalized, {
        path: "schema",
        requireRequired: true
    });

    if (!result.ok) {
        throw new Error(formatErrors(result.errors));
    }

    return {
        ...normalized,
        columns: Object.values(normalized.columns || {}),
        actions: Object.values(normalized.actions || {}),
        views: Object.values(normalized.views || {}),
        matcher: createMatcher(normalized.match)
    };
}
