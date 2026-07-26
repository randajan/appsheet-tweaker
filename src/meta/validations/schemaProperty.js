import {
    PROVIDED,
    createError,
    fail,
    getType,
    isPlainObject,
    ok,
    validatePresence
} from "./results.js";

export function validateSchemaProp(value, options = {}) {
    const presence = validatePresence(value, options);

    if (presence !== PROVIDED) {
        return presence;
    }

    const path = options.path || "value";

    if (!isPlainObject(value)) {
        return fail(createError(
            path,
            "invalidType",
            `${path} must be an object schema.`,
            {
                expected: "object schema",
                received: getType(value)
            }
        ));
    }

    const {
        validation,
        validationOptions = {},
        type,
        values,
        nullable,
        required,
        bind,
        ...childOptions
    } = options;

    if (validation === undefined) {
        return ok(value);
    }

    if (typeof validation !== "function") {
        return fail(createError(
            path,
            "invalidSchemaValidation",
            `${path} schema validation must be a function.`
        ));
    }

    const errors = [];

    for (const [key, item] of Object.entries(value)) {
        const itemPath = `${path}.${key}`;
        const result = validation(
            item,
            {
                ...validationOptions,
                ...childOptions,
                key,
                parent: value,
                path: itemPath
            }
        );

        if (!result || !Array.isArray(result.errors)) {
            errors.push(createError(
                itemPath,
                "invalidValidationResult",
                `${itemPath} validation returned an invalid result.`
            ));
            continue;
        }

        errors.push(...result.errors);
    }

    return {
        ok: errors.length === 0,
        skipped: false,
        value,
        errors
    };
}
