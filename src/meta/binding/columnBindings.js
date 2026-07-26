import { COLUMN_TYPE_PROPS } from "../schema/columnTypeProps.js";
import { COLUMN_PROPS } from "../schema/columnProps.js";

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

function readColumnBindings() {
    return Object.entries(COLUMN_PROPS).flatMap(([prop, definition]) => {
        return createBinding([prop], definition);
    });
}

function readTypePropBindings() {
    return Object.entries(COLUMN_TYPE_PROPS).flatMap(([type, definitions]) => {
        return Object.entries(definitions).flatMap(([prop, definition]) => {
            return createBinding(["typeProps", prop], definition, {
                types: [type]
            });
        });
    });
}

export const COLUMN_BINDINGS = Object.freeze([
    ...readColumnBindings(),
    ...readTypePropBindings()
]);

function readPath(source, path) {
    return path.reduce((value, key) => {
        return value?.[key];
    }, source);
}

function matchesType(column, binding) {
    if (!binding.types) {
        return true;
    }

    if (column.type !== undefined) {
        return binding.types.includes(column.type);
    }

    return readPath(column, binding.path) !== undefined;
}

export function getColumnBindings(column, phase) {
    return COLUMN_BINDINGS.filter(binding => {
        return binding.phase === phase && matchesType(column, binding);
    });
}
