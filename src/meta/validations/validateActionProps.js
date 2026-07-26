import { ACTION_PROPS } from "../schema/actionProps.js";
import {
    createError,
    createResult
} from "./results.js";
import { isPlainObject } from "./propertyTypes.js";
import { validateActionTypeProps } from "./validateActionTypeProps.js";
import { validatePropsObject } from "./propsObject.js";

export { validateActionTypeProps };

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
            `${path}.name must match action key "${options.key}".`,
            {
                expected: options.key,
                received: props.name
            }
        )
    ];
}

function validateActionShape(props, path) {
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

export function validateActionProps(props, options = {}) {
    const path = options.path || "action";
    const shapeResult = validateActionShape(props, path);

    if (!shapeResult.ok) {
        return shapeResult;
    }

    const effectiveProps = normalizeProps(props, options);
    const keyErrors = validateSchemaKey(props, options, path);
    const { actionProps, ...mainProps } = effectiveProps;
    const mainResult = validatePropsObject(
        mainProps,
        ACTION_PROPS,
        options,
        path
    );

    const effectiveType =
        effectiveProps.type === undefined
            ? options.currentType
            : effectiveProps.type;

    const actionPropsResult = validateActionTypeProps(
        actionProps,
        effectiveType,
        {
            ...options,
            path: `${path}.actionProps`
        }
    );

    return createResult([
        ...keyErrors,
        ...mainResult.errors,
        ...actionPropsResult.errors
    ]);
}
