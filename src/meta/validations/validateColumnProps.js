import { COLUMN_PROPS } from "../schema/columnProps.js";
import {
    createError,
    createResult
} from "./results.js";
import { isPlainObject } from "./propertyTypes.js";
import { validateColumnTypeProps } from "./validateColumnTypeProps.js";
import { validatePropsObject } from "./propsObject.js";

export { validateColumnTypeProps };

function normalizeProps(props, options) {
    if (
        options.key !== undefined &&
        props.name === undefined
    ) {
        return {
            name: options.key,
            ...props
        };
    }

    return props;
}

function validateSchemaKey(props, options, path) {
    if (
        options.key === undefined ||
        props.name === undefined ||
        props.name === options.key
    ) {
        return [];
    }

    return [
        createError(
            `${path}.name`,
            "schemaKeyMismatch",
            `${path}.name must match schema key "${options.key}".`,
            {
                expected: options.key,
                received: props.name
            }
        )
    ];
}

function validateColumnShape(props, path) {
    if (isPlainObject(props)) {
        return createResult([]);
    }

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

export function validateColumnProps(props, options = {}) {
    const path = options.path || "column";
    const shapeResult = validateColumnShape(props, path);

    if (!shapeResult.ok) {
        return shapeResult;
    }

    const effectiveProps = normalizeProps(props, options);
    const keyErrors = validateSchemaKey(props, options, path);
    const { typeProps, ...mainProps } = effectiveProps;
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
