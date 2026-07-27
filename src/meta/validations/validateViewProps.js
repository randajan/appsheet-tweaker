import { VIEW_PROPS } from "../schema/viewProps.js";
import {
    createError,
    createResult
} from "./results.js";
import { isPlainObject } from "./propertyTypes.js";
import { validatePropsObject } from "./propsObject.js";

function normalizeProps(props, options) {
    if (options.key !== undefined && props.name === undefined) {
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
            `${path}.name must match view key "${options.key}".`,
            {
                expected: options.key,
                received: props.name
            }
        )
    ];
}

function validateViewShape(props, path) {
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
                received: Array.isArray(props) ? "array" : typeof props
            }
        )
    ]);
}

export function validateViewProps(props, options = {}) {
    const path = options.path || "view";
    const shapeResult = validateViewShape(props, path);

    if (!shapeResult.ok) {
        return shapeResult;
    }

    const effectiveProps = normalizeProps(props, options);
    const keyErrors = validateSchemaKey(props, options, path);
    const result = validatePropsObject(
        effectiveProps,
        VIEW_PROPS,
        options,
        path
    );

    return createResult([
        ...keyErrors,
        ...result.errors
    ]);
}
