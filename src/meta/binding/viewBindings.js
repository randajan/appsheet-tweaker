import { VIEW_PROPS } from "../schema/viewProps.js";

function createBinding(path, definition) {
    if (!definition.bind) {
        return [];
    }

    return [
        Object.freeze({
            path,
            ...definition.bind,
            writer: definition.type
        })
    ];
}

function readViewBindings() {
    return Object.entries(VIEW_PROPS).flatMap(([prop, definition]) => {
        return createBinding([prop], definition);
    });
}

export const VIEW_BINDINGS = Object.freeze(readViewBindings());

export function getViewBindings(view, phase) {
    return VIEW_BINDINGS.filter(binding => {
        return binding.phase === phase;
    });
}
