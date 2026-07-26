import {
    PROVIDED,
    createError,
    fail,
    isPlainObject,
    mergeValidationResults,
    ok,
    validatePresence,
    validatePrimitive
} from "./results.js";
import { validateSchemaProp } from "./schemaProperty.js";

export {
    isPlainObject,
    mergeValidationResults,
    validateSchemaProp
};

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

    if (typeof values === "string") {
        return ok(value);
    }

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

export function validatePropertyByType(value, definition, options = {}) {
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
