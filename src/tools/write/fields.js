import { queryElement, waitForElement } from "../read/index.js";
import { SELECTORS } from "../read/selectors.js";
import {
    setReactCheckboxValue,
    setReactInputValue
} from "./index.js";
import { setExpression } from "./expression.js";

export { setExpression };

export async function setText(root, key, value, options = {}) {
    if (value === undefined) {
        return;
    }

    const expected = String(value);

    for (let attempt = 0; attempt < 3; attempt++) {
        const input = await waitForElement(SELECTORS[key], { root });

        await setReactInputValue(input, expected, {
            ...options,
            delayAfter: false
        });

        try {
            await waitForElement(() => {
                const current = queryElement(SELECTORS[key], { root });
                return current?.value === expected ? current : null;
            }, {
                description: `${key} was not set to ${expected}.`,
                interval: 50,
                timeout: 2000
            });
            return;
        } catch {
            // Retry after AppSheet rerenders the controlled input.
        }
    }

    throw new Error(`${key} was not set to ${expected}.`);
}

export async function setBoolean(root, key, value, options = {}) {
    if (value === undefined) {
        return;
    }

    const expected = Boolean(value);

    for (let attempt = 0; attempt < 3; attempt++) {
        const input = await waitForElement(SELECTORS[key], { root });

        await setReactCheckboxValue(input, expected, {
            ...options,
            delayAfter: false
        });

        try {
            await waitForElement(() => {
                const current = queryElement(SELECTORS[key], { root });
                return current?.checked === expected ? current : null;
            }, {
                description: `${key} was not set to ${expected}.`,
                interval: 50,
                timeout: 2000
            });
            return;
        } catch {
            // Retry after AppSheet rerenders the controlled input.
        }
    }

    throw new Error(`${key} was not set to ${expected}.`);
}

export async function setBooleanExpression(root, key, label, value, tableName, options = {}) {
    if (value === undefined) {
        return;
    }

    if (typeof value === "boolean") {
        await setBoolean(root, key, value, options);
        return;
    }

    await setExpression(root, label, value, tableName, options);
}
