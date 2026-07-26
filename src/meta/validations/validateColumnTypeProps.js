import { COLUMN_TYPES } from "../enums/columnTypes.js";
import { COLUMN_TYPE_PROPS } from "../schema/columnTypeProps.js";
import {
    createError,
    createResult
} from "./results.js";
import { isPlainObject, validateEnumProp } from "./propertyTypes.js";
import { validatePropsObject } from "./propsObject.js";

function validateEffectiveType(type, path) {
    if (type === undefined) {
        return createResult([]);
    }

    return validateEnumProp(
        type,
        {
            path,
            values: COLUMN_TYPES,
            nullable: false
        }
    );
}

function isKnownColumnType(type) {
    return COLUMN_TYPES.includes(type);
}

function supportsNestedTypeProps(definitions) {
    return Boolean(definitions.baseType);
}

function validateTypePropsShape(typeProps, type, path) {
    if (typeProps === undefined) {
        return createResult([]);
    }

    if (!isPlainObject(typeProps)) {
        return createResult([
            createError(
                path,
                "invalidType",
                `${path} must be an object.`,
                {
                    expected: "object",
                    received: Array.isArray(typeProps)
                        ? "array"
                        : typeof typeProps
                }
            )
        ]);
    }

    if (type === undefined) {
        return createResult([
            createError(
                path,
                "missingColumnType",
                `${path} requires props.type or options.currentType.`
            )
        ]);
    }

    return createResult([]);
}

function validateNestedTypeProps(
    nestedTypeProps,
    ownTypeProps,
    ownResult,
    definitions,
    options,
    path
) {
    if (nestedTypeProps === undefined) {
        return ownResult;
    }

    if (!supportsNestedTypeProps(definitions)) {
        return createResult([
            ...ownResult.errors,
            createError(
                `${path}.typeProps`,
                "unknownProperty",
                `${path}.typeProps is not a known property.`,
                { received: "typeProps" }
            )
        ]);
    }

    const baseType =
        ownTypeProps.baseType === undefined
            ? options.currentBaseType
            : ownTypeProps.baseType;

    if (baseType === undefined) {
        return createResult([
            ...ownResult.errors,
            createError(
                `${path}.typeProps`,
                "missingBaseType",
                `${path}.typeProps requires baseType or options.currentBaseType.`
            )
        ]);
    }

    if (!isKnownColumnType(baseType)) {
        return ownResult;
    }

    const nestedResult = validateColumnTypeProps(
        nestedTypeProps,
        baseType,
        {
            ...options,
            path: `${path}.typeProps`,
            currentBaseType: undefined
        }
    );

    return createResult([
        ...ownResult.errors,
        ...nestedResult.errors
    ]);
}

export function validateColumnTypeProps(typeProps, type, options = {}) {
    const path = options.path || "typeProps";
    const shapeResult = validateTypePropsShape(typeProps, type, path);

    if (!shapeResult.ok || typeProps === undefined) {
        return shapeResult;
    }

    const typeResult = validateEffectiveType(type, `${path}.$type`);

    if (!typeResult.ok) {
        return typeResult;
    }

    const definitions = COLUMN_TYPE_PROPS[type] || {};

    if (!Object.keys(definitions).length && Object.keys(typeProps).length) {
        return createResult([
            createError(
                path,
                "unsupportedTypeProps",
                `${type} does not define typeProps.`,
                { received: type }
            )
        ]);
    }

    const { typeProps: nestedTypeProps, ...ownTypeProps } = typeProps;
    const ownResult = validatePropsObject(ownTypeProps, definitions, options, path);

    return validateNestedTypeProps(
        nestedTypeProps,
        ownTypeProps,
        ownResult,
        definitions,
        options,
        path
    );
}
