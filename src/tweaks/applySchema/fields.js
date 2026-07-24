import { waitForElement } from "../../tools/read.js";
import {
    setReactCheckboxValue,
    setReactInputValue
} from "../../tools/write.js";
import { setExpression } from "./expressionField.js";
import { SELECTORS, SOURCE } from "./selectors.js";

export { setExpression };

export async function setText(root, key, value) {
    if (value === undefined) {
        return;
    }

    const expected = String(value);

    for (let attempt = 0; attempt < 3; attempt++) {
        const input = await waitForElement(SELECTORS[key], { root });

        await setReactInputValue(input, expected, {
            source: SOURCE,
            delayAfter: false
        });

        try {
            await waitForElement(() => {
                const current = root.querySelector(SELECTORS[key]);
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

export async function setBoolean(root, key, value) {
    if (value === undefined) {
        return;
    }

    const expected = Boolean(value);

    for (let attempt = 0; attempt < 3; attempt++) {
        const input = await waitForElement(SELECTORS[key], { root });

        await setReactCheckboxValue(input, expected, {
            source: SOURCE,
            delayAfter: false
        });

        try {
            await waitForElement(() => {
                const current = root.querySelector(SELECTORS[key]);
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

export async function setBooleanExpression(root, key, label, value, tableName) {
    if (value === undefined) {
        return;
    }

    if (typeof value === "boolean") {
        await setBoolean(root, key, value);
        return;
    }

    await setExpression(root, label, value, tableName);
}
