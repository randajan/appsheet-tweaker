import { validateSchemaProps } from "../../meta/validations/validateSchemaProps.js";

const DEFAULT_COLUMNS = {
    ent: {
        virtual: true,
        type: "Ref",
        typeProps: { source: "sysEnts" },
        formula: "\"{{tableName}}\"",
        show: false
    },
    label: {
        virtual: true,
        type: "Name",
        formula: "[name]",
        show: true,
        label: true
    },
    isNew: {
        virtual: true,
        type: "Yes/No",
        formula: "NOT(IN([id], {{tableName}}[id]))",
        show: false
    },
    isEditable: {
        virtual: true,
        type: "Yes/No",
        formula: "[ent].[editLvl] >= [lvl]",
        show: false
    },
    isRemovable: {
        virtual: true,
        type: "Yes/No",
        formula: "[ent].[removeLvl] >= [lvl]",
        show: false
    },
    isClosable: {
        virtual: true,
        type: "Yes/No",
        formula: "[ent].[closeLvl] >= [lvl]",
        show: false
    },
    lvl: {
        virtual: true,
        type: "Yes/No",
        formula: "3",
        show: false
    },
    updatedAt: {
        type: "DateTime",
        typeProps: { ignoreSeconds: true },
        formula: "NOW()",
        initialValue: null,
        displayName: "Upraveno"
    },
    createdAt: {
        type: "DateTime",
        typeProps: { ignoreSeconds: true },
        initialValue: "NOW()",
        displayName: "Vytvo\u0159eno"
    },
    updatedBy: {
        type: "Ref",
        typeProps: { source: "sysUsers" },
        formula: "ANY(me[id])",
        initialValue: null,
        displayName: "Upravil"
    },
    createdBy: {
        type: "Ref",
        typeProps: { source: "sysUsers" },
        initialValue: "ANY(me[id])",
        displayName: "Vytvo\u0159il"
    }
};

export const DEFAULT_TEXT = JSON.stringify({
    columns: DEFAULT_COLUMNS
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

function escapeRegExp(text) {
    return text.replace(/[\\^$.*+?()[\]{}|]/g, "\\$&");
}

function createMatcher(match) {
    if (match === undefined) {
        return null;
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
        ? { ...raw, columns: normalizeColumns(raw.columns) }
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
        columns: Object.values(normalized.columns),
        matcher: createMatcher(normalized.match)
    };
}
