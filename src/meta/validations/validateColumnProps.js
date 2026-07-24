import { COLUMN_PROPS } from "../schema/columnProps.js";
import { COLUMN_TYPES } from "../enums/columnTypes.js";
import { COLUMN_TYPE_PROPS } from "../schema/columnTypeProps.js";
import {
    isPlainObject,
    mergeValidationResults,
    validateEnumProp,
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

export function validateColumnTypeProps(
    typeProps,
    type,
    options = {}
) {
    const path = options.path || "typeProps";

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

    const typeResult = validateEffectiveType(
        type,
        `${path}.$type`
    );

    if (!typeResult.ok) {
        return typeResult;
    }

    const definitions = COLUMN_TYPE_PROPS[type] || {};
    const allowsNestedTypeProps =
        supportsNestedTypeProps(definitions);

    if (
        !Object.keys(definitions).length &&
        Object.keys(typeProps).length
    ) {
        return createResult([
            createError(
                path,
                "unsupportedTypeProps",
                `${type} does not define typeProps.`,
                { received: type }
            )
        ]);
    }

    const {
        typeProps: nestedTypeProps,
        ...ownTypeProps
    } = typeProps;

    const ownResult = validatePropsObject(
        ownTypeProps,
        definitions,
        options,
        path
    );

    if (nestedTypeProps === undefined) {
        return ownResult;
    }

    if (!allowsNestedTypeProps) {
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

export function validateColumnProps(props, options = {}) {
    const path = options.path || "column";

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

    const effectiveProps =
        options.key !== undefined &&
        props.name === undefined
            ? {
                name: options.key,
                ...props
            }
            : props;

    const keyErrors = [];

    if (
        options.key !== undefined &&
        props.name !== undefined &&
        props.name !== options.key
    ) {
        keyErrors.push(createError(
            `${path}.name`,
            "schemaKeyMismatch",
            `${path}.name must match schema key "${options.key}".`,
            {
                expected: options.key,
                received: props.name
            }
        ));
    }

    const {
        typeProps,
        ...mainProps
    } = effectiveProps;

    const mainResult = validatePropsObject(
        mainProps,
        COLUMN_PROPS,
        options,
        path
    );

    const effectiveType =
        effectiveProps.type === undefined
            ? options.currentType
            : effectiveProps.type;

    const typePropsResult = validateColumnTypeProps(
        typeProps,
        effectiveType,
        {
            ...options,
            path: `${path}.typeProps`
        }
    );

    return createResult([
        ...keyErrors,
        ...mainResult.errors,
        ...typePropsResult.errors
    ]);
}
