import {
    setBoolean,
    setBooleanExpression,
    setExpression,
    setText
} from "./fields.js";
import {
    setButtons,
    setDynamicExpression
} from "./controls.js";
import { setIcon } from "./icons.js";
import { renderTemplate } from "./expression.js";
import { setSelect } from "./select.js";

function readPath(source, path) {
    return path.reduce((value, key) => {
        return value?.[key];
    }, source);
}

export function readBindingValue(source, binding) {
    return readPath(source, binding.path || [binding.prop]);
}

export function hasBindingValues(source, bindings) {
    return bindings.some(binding => {
        return readBindingValue(source, binding) !== undefined;
    });
}

function renderString(value, tableName) {
    if (tableName === undefined) {
        return value;
    }

    return renderTemplate(value, tableName);
}

async function writeBinding(root, binding, value, context) {
    const { tableName, options = {} } = context;

    switch (binding.writer) {
        case "string":
            if (binding.control === "icon") {
                const icon = value === null ? null : renderString(value, tableName);

                await setIcon(root, binding.key, icon, options);
                return;
            }

            await setText(root, binding.key, renderString(value, tableName), options);
            return;

        case "enum":
            if (binding.control === "buttons") {
                await setButtons(root, binding.key, binding.label, value, options);
                return;
            }

            await setSelect(root, binding.key, value, options);
            return;

        case "boolean":
            await setBoolean(root, binding.key, value, options);
            return;

        case "expression":
            if (binding.control === "dynamicExpression") {
                await setDynamicExpression(
                    root,
                    binding.label,
                    value,
                    tableName,
                    options
                );
                return;
            }

            await setExpression(root, binding.label, value, tableName, options);
            return;

        case "booleanExpression":
            await setBooleanExpression(
                root,
                binding.key,
                binding.label,
                value,
                tableName,
                options
            );
            return;

        default:
            throw new Error(`Unknown binding writer "${binding.writer}".`);
    }
}

export async function applyBinding(root, source, binding, context = {}) {
    const value = readBindingValue(source, binding);

    if (value === undefined) {
        return false;
    }

    await writeBinding(root, binding, value, context);
    return true;
}

export async function applyBindings(root, source, bindings, context = {}) {
    let applied = 0;

    for (const binding of bindings) {
        if (await applyBinding(root, source, binding, context)) {
            applied++;
        }
    }

    return applied;
}
