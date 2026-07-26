import { ACTION_PROPS } from "../schema/actionProps.js";
import { ACTION_TYPE_PROPS } from "../schema/actionTypeProps.js";

function createBinding(path, definition, extra = {}) {
    if (!definition.bind) {
        return [];
    }

    return [
        Object.freeze({
            path,
            ...extra,
            ...definition.bind,
            writer: definition.type
        })
    ];
}

function readActionBindings() {
    return Object.entries(ACTION_PROPS).flatMap(([prop, definition]) => {
        return createBinding([prop], definition);
    });
}

function readActionPropBindings() {
    return Object.entries(ACTION_TYPE_PROPS).flatMap(([type, definitions]) => {
        return Object.entries(definitions).flatMap(([prop, definition]) => {
            return createBinding(["actionProps", prop], definition, {
                types: [type]
            });
        });
    });
}

export const ACTION_BINDINGS = Object.freeze([
    ...readActionBindings(),
    ...readActionPropBindings()
]);

function readPath(source, path) {
    return path.reduce((value, key) => {
        return value?.[key];
    }, source);
}

function matchesType(action, binding) {
    if (!binding.types) {
        return true;
    }

    if (action.type !== undefined) {
        return binding.types.includes(action.type);
    }

    return readPath(action, binding.path) !== undefined;
}

export function getActionBindings(action, phase) {
    return ACTION_BINDINGS.filter(binding => {
        return binding.phase === phase && matchesType(action, binding);
    });
}
