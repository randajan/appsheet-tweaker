import { clickElement, sleep, waitFor } from "../interact/index.js";
import { waitForElement } from "../read/index.js";
import { SELECTORS } from "../read/selectors.js";
import {
    readContentEditableValue,
    setContentEditableValue
} from "./index.js";
import {
    expressionValuesMatch,
    normalizeExpressionValue,
    renderTemplate
} from "./expressionValue.js";

const OPEN_SELECTORS = [
    ".ExpressionControlIcon",
    ".ExpressionControl input[readonly]",
    ".ExpressionControl"
];

export { renderTemplate };

function expressionControl(root, label) {
    const selector = `[data-label="${label}"]`;
    const current = root.querySelector(selector);
    if (current || root === document) {
        return current;
    }
    return document.querySelector(selector);
}

function expressionDisplays(root, label) {
    const selector = `[data-label="${label}"]`;
    const controls = [
        ...root.querySelectorAll(selector),
        ...document.querySelectorAll(selector)
    ];
    const unique = [...new Set(controls)];

    return unique
        .map(control => control.querySelector(".ExpressionControl input[readonly]"))
        .filter(Boolean);
}

function switchButton(control) {
    return control?.querySelector(
        ".ExpressionSwitchControl.Static .SwitchToDynamic button"
    );
}

function openTargets(control) {
    const targets = OPEN_SELECTORS
        .map(selector => control?.querySelector(selector))
        .filter(Boolean);

    return [...new Set(targets)];
}

async function waitForControl(root, label) {
    return waitForElement(() => {
        return expressionControl(root, label);
    }, {
        description: `${label} control was not found.`
    });
}

async function waitForInput(timeout = 700) {
    try {
        return await waitForElement(SELECTORS.formulaInput, {
            interval: 50,
            timeout
        });
    } catch {
        return null;
    }
}

async function ensureDynamic(root, label, options) {
    const control = await waitForControl(root, label);
    const button = switchButton(control);

    if (!button) {
        return control;
    }

    await clickElement(button, { ...options, delayAfter: false });
    await sleep(150);

    return waitForControl(root, label);
}

async function openExpressionPopup(root, label, options) {
    for (let attempt = 0; attempt < 3; attempt++) {
        const control = await ensureDynamic(root, label, options);

        for (const target of openTargets(control)) {
            await clickElement(target, { ...options, delayAfter: false });

            const input = await waitForInput();

            if (input) {
                return input;
            }
        }

        await sleep(150);
    }

    throw new Error(`${label} expression editor did not open.`);
}

async function waitForExpressionValue(root, label, expected) {
    await waitForElement(() => {
        return expressionDisplays(root, label).find(input => {
            return expressionValuesMatch(input.value, expected);
        });
    }, {
        description: `${label} was not set to ${normalizeExpressionValue(expected)}.`,
        interval: 50,
        timeout: 2000
    });
}

async function waitForEditorValue(input, expected) {
    await waitFor(
        () => readContentEditableValue(input) === expected,
        "Expression editor value was not set.",
        { interval: 50, timeout: 2000 }
    );
}

async function writeExpressionPopup(input, expected, options) {
    await setContentEditableValue(input, expected, {
        ...options,
        delayAfter: false
    });
    await waitForEditorValue(input, expected);
    await clickElement(await waitForElement(SELECTORS.formulaConfirm), options);
    await waitFor(
        () => !input.isConnected,
        "Expression dialog did not close.",
        { interval: 50 }
    );
}

export async function setExpression(root, label, value, tableName, options = {}) {
    if (value === undefined) {
        return;
    }

    const expected = renderTemplate(value, tableName);

    for (let attempt = 0; attempt < 3; attempt++) {
        const input = await openExpressionPopup(root, label, options);

        await writeExpressionPopup(input, expected, options);

        try {
            await waitForExpressionValue(root, label, expected);
            return;
        } catch {
            // Retry if AppSheet closed the popup without committing.
        }
    }

    throw new Error(`${label} was not set to ${expected}.`);
}
