export const PROVIDED = Symbol("provided");

export function getType(value) {
    if (value === null) {
        return "null";
    }

    if (Array.isArray(value)) {
        return "array";
    }

    return typeof value;
}

export function createError(path, code, message, extra = {}) {
    return {
        path,
        code,
        message,
        ...extra
    };
}

export function createResult(errors) {
    return {
        ok: errors.length === 0,
        errors
    };
}

export function ok(value, skipped = false) {
    return {
        ok: true,
        skipped,
        value,
        errors: []
    };
}

export function fail(error) {
    return {
        ok: false,
        skipped: false,
        value: undefined,
        errors: [error]
    };
}

export function validatePresence(value, options) {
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

export function validatePrimitive(value, options, expected, accepts) {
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

    return createResult(errors);
}
