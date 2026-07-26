import { ACTION_TYPES } from "../enums/actionTypes.js";
import { ACTION_TYPE_PROPS } from "../schema/actionTypeProps.js";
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
            values: ACTION_TYPES,
            nullable: false
        }
    );
}

function validateActionPropsShape(actionProps, type, path) {
    if (actionProps === undefined) {
        return createResult([]);
    }

    if (!isPlainObject(actionProps)) {
        return createResult([
            createError(
                path,
                "invalidType",
                `${path} must be an object.`
            )
        ]);
    }

    if (type === undefined) {
        return createResult([
            createError(
                path,
                "missingActionType",
                `${path} requires props.type or options.currentType.`
            )
        ]);
    }

    return createResult([]);
}

export function validateActionTypeProps(actionProps, type, options = {}) {
    const path = options.path || "actionProps";
    const shapeResult = validateActionPropsShape(actionProps, type, path);

    if (!shapeResult.ok || actionProps === undefined) {
        return shapeResult;
    }

    const typeResult = validateEffectiveType(type, `${path}.$type`);

    if (!typeResult.ok) {
        return typeResult;
    }

    const definitions = ACTION_TYPE_PROPS[type] || {};

    if (!Object.keys(definitions).length && Object.keys(actionProps).length) {
        return createResult([
            createError(
                path,
                "unsupportedActionProps",
                `${type} does not define actionProps.`,
                { received: type }
            )
        ]);
    }

    return validatePropsObject(actionProps, definitions, options, path);
}
