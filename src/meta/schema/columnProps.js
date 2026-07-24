import { COLUMN_TYPES } from "../enums/columnTypes.js";

export const COLUMN_PROPS = {
    name: { type: "string", required: true, nullable: false },
    virtual: { type: "boolean", nullable: false },
    type: { type: "enum", values: COLUMN_TYPES, nullable: false },
    key: { type: "boolean", nullable: false },
    label: { type: "boolean", nullable: false },
    appFormula: { type: "expression", nullable: true },
    initialValue: { type: "expression", nullable: true },
    suggestedValues: { type: "expression", nullable: true },
    validIf: { type: "expression", nullable: true },
    invalidValueError: { type: "string", nullable: true },
    show: { type: "booleanExpression", nullable: true },
    editable: { type: "booleanExpression", nullable: true },
    required: { type: "booleanExpression", nullable: true },
    resetOnEdit: { type: "booleanExpression", nullable: true },
    displayName: { type: "expression", nullable: true },
    description: { type: "expression", nullable: true },
    searchable: { type: "boolean", nullable: false },
    scannable: { type: "boolean", nullable: false },
    nfcScannable: { type: "boolean", nullable: false },
    pii: { type: "boolean", nullable: false }
};
