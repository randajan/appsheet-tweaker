import { COLUMN_TYPES } from "../enums/columnTypes.js";

export const COLUMN_PROPS = {
    name: {
        type: "string",
        required: true,
        nullable: false,
        bind: { key: "name", phase: "name" }
    },
    virtual: { type: "boolean", nullable: false, bind: false },
    type: {
        type: "enum",
        values: COLUMN_TYPES,
        nullable: false,
        bind: { key: "type", phase: "type" }
    },
    key: { type: "boolean", nullable: false },
    label: {
        type: "boolean",
        nullable: false,
        bind: { key: "label", phase: "rest" }
    },
    appFormula: {
        type: "expression",
        nullable: true,
        bind: { label: "App formula", phase: "formula" }
    },
    initialValue: {
        type: "expression",
        nullable: true,
        bind: { label: "Initial value", phase: "rest" }
    },
    suggestedValues: { type: "expression", nullable: true },
    validIf: { type: "expression", nullable: true },
    invalidValueError: { type: "string", nullable: true },
    show: {
        type: "booleanExpression",
        nullable: true,
        bind: {
            key: "show",
            label: "Show?",
            phase: "rest"
        }
    },
    editable: {
        type: "booleanExpression",
        nullable: true,
        bind: {
            key: "editable",
            label: "Editable?",
            phase: "rest"
        }
    },
    required: { type: "booleanExpression", nullable: true },
    resetOnEdit: { type: "booleanExpression", nullable: true },
    displayName: {
        type: "expression",
        nullable: true,
        bind: { label: "Display name", phase: "rest" }
    },
    description: { type: "expression", nullable: true },
    searchable: { type: "boolean", nullable: false },
    scannable: { type: "boolean", nullable: false },
    nfcScannable: { type: "boolean", nullable: false },
    pii: { type: "boolean", nullable: false }
};
