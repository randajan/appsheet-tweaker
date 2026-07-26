import { SCHEMA_PROPS } from "../schema/schemaProps.js";
import {
    PROVIDED,
    createError,
    createResult,
    validatePresence
} from "./results.js";
import { isPlainObject, validatePropertyByType } from "./propertyTypes.js";
import { validatePropsObject } from "./propsObject.js";

function validateMatcherProp(value, options = {}) {
    const path = options.path || "matcher";
    const presence = validatePresence(value, options);

    if (presence !== PROVIDED) {
        return presence;
    }

    if (Array.isArray(value)) {
        if (!value.length) {
            return createResult([
                createError(
                    path,
                    "emptyMatcher",
                    `${path} must contain at least one table name.`
                )
            ]);
        }

        return createResult(value.flatMap((item, index) => {
            if (typeof item === "string" && item.trim()) {
                return [];
            }

            return [
                createError(
                    `${path}.${index}`,
                    "invalidType",
                    `${path}.${index} must be a non-empty string.`
                )
            ];
        }));
    }

    if (typeof value !== "string" || !value.trim()) {
        return createResult([
            createError(
                path,
                "invalidType",
                `${path} must be a regex string or string array.`
            )
        ]);
    }

    try {
        new RegExp(value);
        return createResult([]);
    } catch (error) {
        return createResult([
            createError(path, "invalidMatcher", error.message)
        ]);
    }
}

function validateProp(value, definition, options, path) {
    if (definition.type === "matcher") {
        return validateMatcherProp(value, { ...options, ...definition, path });
    }

    return validatePropertyByType(value, definition, { ...options, path });
}

export function validateSchemaProps(props, options = {}) {
    const path = options.path || "schema";

    if (!isPlainObject(props)) {
        return createResult([
            createError(
                path,
                "invalidType",
                `${path} must be an object.`,
                { expected: "object" }
            )
        ]);
    }

    return validatePropsObject(
        props,
        SCHEMA_PROPS,
        options,
        path,
        validateProp
    );
}
