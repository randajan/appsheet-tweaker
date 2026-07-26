import {
    createError,
    createResult,
    mergeValidationResults
} from "./results.js";
import { validatePropertyByType } from "./propertyTypes.js";

function getMissingRequiredResults(props, definitions, options, basePath, validateProp) {
    if (!options.requireRequired) {
        return [];
    }

    return Object.entries(definitions)
        .filter(([name, definition]) => {
            return definition.required && !Object.hasOwn(props, name);
        })
        .map(([name, definition]) => {
            return validateProp(undefined, definition, options, `${basePath}.${name}`);
        });
}

function validateBinding(definition, options, path) {
    if (options.requireBinding === false || definition.bind !== undefined) {
        return [];
    }

    return [
        createError(
            path,
            "missingBinding",
            `${path} cannot be applied because schema binding is missing.`
        )
    ];
}

export function validatePropsObject(props, definitions, options, basePath, validateProp) {
    const propValidator = validateProp || function defaultPropValidator(
        value,
        definition,
        propOptions,
        path
    ) {
        return validatePropertyByType(value, definition, { ...propOptions, path });
    };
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

        errors.push(...validateBinding(definition, options, path));
        results.push(propValidator(value, definition, options, path));
    }

    results.push(
        ...getMissingRequiredResults(
            props,
            definitions,
            options,
            basePath,
            propValidator
        )
    );

    return createResult([
        ...errors,
        ...mergeValidationResults(results).errors
    ]);
}
