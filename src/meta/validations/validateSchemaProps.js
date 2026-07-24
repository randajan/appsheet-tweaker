import { SCHEMA_PROPS } from "../schema/schemaProps.js";
import {
    isPlainObject,
    mergeValidationResults,
    validatePropertyByType
} from "./propertyTypes.js";

function createError(path, code, message, extra = {}) {
    return {
        path,
        code,
        message,
        ...extra
    };
}

function createResult(errors) {
    return {
        ok: errors.length === 0,
        errors
    };
}

function validateMatcherProp(value, options = {}) {
    const path = options.path || "matcher";

    if (value === undefined) {
        return { ok: true, skipped: true, value, errors: [] };
    }

    if (value === null) {
        return createResult([
            createError(path, "notNullable", `${path} cannot be null.`)
        ]);
    }

    if (Array.isArray(value)) {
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

function getMissingRequiredResults(
    props,
    definitions,
    options,
    basePath
) {
    if (!options.requireRequired) {
        return [];
    }

    return Object.entries(definitions)
        .filter(([name, definition]) => {
            return definition.required && !Object.hasOwn(props, name);
        })
        .map(([name, definition]) => {
            return validateProp(undefined, definition, options, `${basePath}.${name}`);
        });
}

function validateProp(value, definition, options, path) {
    if (definition.type === "matcher") {
        return validateMatcherProp(value, { ...options, ...definition, path });
    }

    return validatePropertyByType(value, definition, { ...options, path });
}

function validatePropsObject(
    props,
    definitions,
    options,
    basePath
) {
    const results = [];
    const errors = [];

    for (const [name, value] of Object.entries(props)) {
        const definition = definitions[name];
        const path = `${basePath}.${name}`;

        if (!definition) {
            errors.push(createError(
                path,
                "unknownProperty",
                `${path} is not a known property.`,
                { received: name }
            ));
            continue;
        }

        results.push(validateProp(value, definition, options, path));
    }

    results.push(
        ...getMissingRequiredResults(
            props,
            definitions,
            options,
            basePath
        )
    );

    return createResult([
        ...errors,
        ...mergeValidationResults(results).errors
    ]);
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

    return validatePropsObject(props, SCHEMA_PROPS, options, path);
}
