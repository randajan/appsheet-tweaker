import { validateColumnProps } from "../validations/validateColumnProps.js";
import { validateActionProps } from "../validations/validateActionProps.js";

export const SCHEMA_PROPS = Object.freeze({
    match: {
        type: "matcher",
        required: true,
        nullable: false,
        bind: false
    },
    security: {
        type: "expression",
        nullable: true,
        bind: {
            label: "Are updates allowed?",
            phase: "table"
        }
    },
    columns: {
        type: "schema",
        bind: false,
        validation: validateColumnProps
    },
    actions: {
        type: "schema",
        bind: false,
        validation: validateActionProps
    }
});
