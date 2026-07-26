import { ACTION_TYPES } from "../enums/actionTypes.js";

const appTarget = {
    type: "expression",
    nullable: true,
    bind: { label: "Target", phase: "actionProps" }
};

export const ACTION_TYPE_PROPS = Object.freeze({
    [ACTION_TYPES[0]]: {
        target: appTarget
    },
    [ACTION_TYPES[1]]: {
        target: appTarget,
        external: {
            type: "boolean",
            nullable: false,
            bind: {
                key: "actionExternal",
                label: "Launch External",
                phase: "actionProps",
                control: "switch"
            }
        }
    }
});
