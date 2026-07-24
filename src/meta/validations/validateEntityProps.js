import { ENTITY_PROPS } from "../schema/schemaProps.js";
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
        .filter(([name, definition]) =>
            definition.required &&
            !Object.hasOwn(props, name)
        )
        .map(([name, definition]) =>
            validatePropertyByType(
                undefined,
                definition,
                {
                    ...options,
                    path: `${basePath}.${name}`
                }
            )
        );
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

        results.push(validatePropertyByType(
            value,
            definition,
            {
                ...options,
                path
            }
        ));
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

export function validateEntityProps(props, options = {}) {
    const path = options.path || "entity";

    if (!isPlainObject(props)) {
        return createResult([
            createError(
                path,
                "invalidType",
                `${path} must be an object.`,
                {
                    expected: "object",
                    received: Array.isArray(props)
                        ? "array"
                        : typeof props
                }
            )
        ]);
    }

    return validatePropsObject(
        props,
        ENTITY_PROPS,
        options,
        path
    );
}
