import { ACTION_POSITIONS } from "../enums/actionPositions.js";
import { ACTION_TYPES } from "../enums/actionTypes.js";

export const ACTION_PROPS = Object.freeze({
    name: {
        type: "string",
        required: true,
        nullable: false,
        bind: { key: "actionName", label: "Action name", phase: "name" }
    },
    type: {
        type: "enum",
        values: ACTION_TYPES,
        nullable: false,
        bind: { key: "actionType", label: "Do this", phase: "type" }
    },
    position: {
        type: "enum",
        values: ACTION_POSITIONS,
        nullable: false,
        bind: {
            key: "actionPosition",
            label: "Position",
            phase: "display",
            control: "buttons"
        }
    },
    displayName: {
        type: "expression",
        nullable: true,
        bind: {
            label: "Display name",
            phase: "display",
            control: "dynamicExpression"
        }
    },
    icon: {
        type: "string",
        nullable: true,
        bind: {
            key: "actionIcon",
            label: "Action icon",
            phase: "display",
            control: "icon"
        }
    },
    condition: {
        type: "expression",
        nullable: true,
        bind: { label: "Only if this condition is true", phase: "behavior" }
    },
    needsConfirmation: {
        type: "boolean",
        nullable: false,
        bind: {
            key: "actionNeedsConfirmation",
            label: "Needs confirmation?",
            phase: "behavior",
            control: "switch"
        }
    },
    confirmationMessage: {
        type: "expression",
        nullable: true,
        bind: {
            label: "Confirmation Message",
            phase: "behavior",
            control: "dynamicExpression"
        }
    }
});
