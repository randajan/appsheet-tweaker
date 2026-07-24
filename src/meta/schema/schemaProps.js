import { validateColumnProps } from "../validations/validateColumnProps.js";

export const SCHEMA_PROPS = Object.freeze({
    match: { type: "matcher", nullable: false },
    security: { type: "expression", nullable: true },
    columns: {
        type: "schema",
        required: true,
        validation: validateColumnProps
    }
});
