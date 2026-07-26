import { SCHEMA_PROPS } from "../schema/schemaProps.js";

export const SCHEMA_BINDINGS = Object.freeze(
    Object.entries(SCHEMA_PROPS).flatMap(([prop, definition]) => {
        if (!definition.bind) {
            return [];
        }

        return [
            Object.freeze({
                path: [prop],
                ...definition.bind,
                writer: definition.type
            })
        ];
    })
);

export function getSchemaBindings(phase = "table") {
    return SCHEMA_BINDINGS.filter(binding => {
        return binding.phase === phase;
    });
}
