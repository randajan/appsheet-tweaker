const PROVIDED = Symbol("provided");

function getType(value) {
    if (value === null) {
        return "null";
    }

    if (Array.isArray(value)) {
        return "array";
    }

    return typeof value;
}

function createError(path, code, message, extra = {}) {
    return {
        path,
        code,
        message,
        ...extra
    };
}

function ok(value, skipped = false) {
    return {
        ok: true,
        skipped,
        value,
        errors: []
    };
}

function fail(error) {
    return {
        ok: false,
        skipped: false,
        value: undefined,
        errors: [error]
    };
}

function validatePresence(value, options) {
    const {
        path = "value",
        nullable = false,
        required = false,
        requireRequired = false
    } = options;

    if (value === undefined) {
        if (required && requireRequired) {
            return fail(createError(
                path,
                "required",
                `${path} is required.`
            ));
        }

        return ok(value, true);
    }

    if (value === null) {
        if (nullable) {
            return ok(value);
        }

        return fail(createError(
            path,
            "notNullable",
            `${path} cannot be null.`,
            { received: "null" }
        ));
    }

    return PROVIDED;
}

function validatePrimitive(value, options, expected, accepts) {
    const presence = validatePresence(value, options);

    if (presence !== PROVIDED) {
        return presence;
    }

    if (accepts(value)) {
        return ok(value);
    }

    const path = options.path || "value";

    return fail(createError(
        path,
        "invalidType",
        `${path} must be ${expected}.`,
        {
            expected,
            received: getType(value)
        }
    ));
}

export function isPlainObject(value) {
    return (
        value !== null &&
        typeof value === "object" &&
        !Array.isArray(value)
    );
}

export function mergeValidationResults(results) {
    const errors = results.flatMap(result => result.errors);

    return {
        ok: errors.length === 0,
        errors
    };
}

export function validateStringProp(value, options = {}) {
    return validatePrimitive(
        value,
        options,
        "a string",
        item => typeof item === "string"
    );
}

export function validateBooleanProp(value, options = {}) {
    return validatePrimitive(
        value,
        options,
        "a boolean",
        item => typeof item === "boolean"
    );
}

export function validateNumberProp(value, options = {}) {
    return validatePrimitive(
        value,
        options,
        "a finite number",
        item =>
            typeof item === "number" &&
            Number.isFinite(item)
    );
}

export function validateEnumProp(value, options = {}) {
    const presence = validatePresence(value, options);

    if (presence !== PROVIDED) {
        return presence;
    }

    const values = options.values || [];

    if (values.includes(value)) {
        return ok(value);
    }

    const path = options.path || "value";

    return fail(createError(
        path,
        "invalidEnumValue",
        `${path} must be one of the allowed values.`,
        {
            expected: values,
            received: value
        }
    ));
}

export function validateExpressionProp(value, options = {}) {
    return validatePrimitive(
        value,
        options,
        "an AppSheet expression string",
        item => typeof item === "string"
    );
}

export function validateBooleanExpressionProp(value, options = {}) {
    return validatePrimitive(
        value,
        options,
        "a boolean or AppSheet expression string",
        item =>
            typeof item === "boolean" ||
            typeof item === "string"
    );
}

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

export function validatePropertyByType(
    value,
    definition,
    options = {}
) {
    const config = {
        ...options,
        ...definition,
        path: options.path || definition.path
    };

    switch (definition.type) {
        case "string":
            return validateStringProp(value, config);

        case "boolean":
            return validateBooleanProp(value, config);

        case "number":
            return validateNumberProp(value, config);

        case "enum":
            return validateEnumProp(value, config);

        case "expression":
            return validateExpressionProp(value, config);

        case "booleanExpression":
            return validateBooleanExpressionProp(value, config);

        case "schema":
            return validateSchemaProp(value, config);

        default:
            return fail(createError(
                config.path || "value",
                "unknownPropertyType",
                `Unknown property type "${definition.type}".`,
                { expected: definition.type }
            ));
    }
}
