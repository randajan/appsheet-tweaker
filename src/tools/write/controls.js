import { clickElement, waitFor } from "../interact/index.js";
import { queryElement, queryElements, waitForElement } from "../read/index.js";
import { SELECTORS } from "../read/selectors.js";
import { setReactInputValue } from "./index.js";
import { renderTemplate } from "./expression.js";

const SWITCH_OPTIONS = '.SwitchButton [role="radio"], .SwitchButton .EnumOption';

function text(element) {
    return element.textContent.trim().replace(/\s+/g, " ");
}

function findLabeledControl(root, label) {
    return queryElements("[data-label]", { root }).find(element => {
        return element.dataset.label === label;
    });
}

function findBoundControl(root, key, label) {
    return (
        label && findLabeledControl(root, label) ||
        key && queryElement(SELECTORS[key], { root }) ||
        null
    );
}

function findButton(control, expected) {
    return queryElements('[role="radio"], .EnumOption', { root: control })
        .find(button => {
            return button.dataset.value === expected || text(button) === expected;
        });
}

function isSelected(button) {
    return (
        button.getAttribute("aria-checked") === "true" ||
        button.classList.contains("Selected")
    );
}

async function waitForButton(root, key, label, expected) {
    return waitForElement(() => {
        const control = findBoundControl(root, key, label);

        return control && findButton(control, expected);
    }, {
        description: `${label || key} button ${expected} was not found.`
    });
}

async function waitForSelectedButton(root, key, label, expected) {
    return waitForElement(() => {
        const control = findBoundControl(root, key, label);
        const button = control && findButton(control, expected);

        return button && isSelected(button) ? button : null;
    }, {
        description: `${label || key} was not set to ${expected}.`,
        interval: 50,
        timeout: 2000
    });
}

export async function setButtons(root, key, label, value, options = {}) {
    if (value === undefined) {
        return;
    }

    const expected = String(value);

    for (let attempt = 0; attempt < 3; attempt++) {
        const button = await waitForButton(root, key, label, expected);

        await clickElement(button, { ...options, delayAfter: false });

        try {
            await waitForSelectedButton(root, key, label, expected);
            return;
        } catch {
            // Retry after AppSheet rerenders the controlled button group.
        }
    }

    throw new Error(`${label || key} was not set to ${expected}.`);
}

function modeButton(root, label, mode) {
    const control = findLabeledControl(root, label);

    if (!control) {
        return null;
    }

    return queryElements(SWITCH_OPTIONS, { root: control }).find(button => {
        return button.dataset.value === mode;
    });
}

async function selectDynamicMode(root, label, mode, options) {
    const button = await waitForElement(() => {
        return modeButton(root, label, mode);
    }, {
        description: `${label} ${mode} mode button was not found.`
    });

    if (!isSelected(button)) {
        await clickElement(button, { ...options, delayAfter: false });
    }

    await waitFor(
        () => {
            const current = modeButton(root, label, mode);

            return current && isSelected(current);
        },
        `${label} did not switch to ${mode} mode.`,
        { interval: 50 }
    );
}

function dynamicTextInput(root, label) {
    return findLabeledControl(root, label)
        ?.querySelector(".DynamicExpressionControl input:not([readonly])");
}

async function waitForDynamicValue(root, label, expected) {
    await waitForElement(() => {
        const input = dynamicTextInput(root, label);

        return input?.value === expected ? input : null;
    }, {
        description: `${label} text value was not set.`,
        interval: 50,
        timeout: 2000
    });
}

export async function setDynamicExpression(
    root,
    label,
    value,
    tableName,
    options = {}
) {
    if (value === undefined) {
        return;
    }

    const expected = renderTemplate(value, tableName);

    await selectDynamicMode(root, label, "normal", options);

    const input = await waitForElement(() => {
        return dynamicTextInput(root, label);
    }, {
        description: `${label} text input was not found.`
    });

    await setReactInputValue(input, expected, { ...options, delayAfter: false });
    await waitForDynamicValue(root, label, expected);
    await selectDynamicMode(root, label, "expression", options);
}
