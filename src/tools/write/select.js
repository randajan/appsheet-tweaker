import {
    actionOptions,
    logAction,
    sleep,
    waitAfter
} from "../interact/index.js";
import { queryElement, waitForElement } from "../read/index.js";
import { SELECTORS } from "../read/selectors.js";

const REACT_PROPS = ["__reactProps$", "__reactEventHandlers$"];
const REACT_FIBER = ["__reactFiber$", "__reactInternalInstance$"];

function findOption(select, expected) {
    return [...select.options].find(option => {
        return option.value === expected || option.textContent.trim() === expected;
    });
}

function selectPrototype(select) {
    return select.ownerDocument.defaultView.HTMLSelectElement.prototype;
}

function hasPrefix(name, prefixes) {
    return typeof name === "string" && prefixes.some(prefix => {
        return name.startsWith(prefix);
    });
}

function readElementKey(element, prefixes) {
    return Reflect.ownKeys(element).find(name => {
        return hasPrefix(name, prefixes);
    });
}

function readReactProps(element) {
    const propsKey = readElementKey(element, REACT_PROPS);
    const fiberKey = readElementKey(element, REACT_FIBER);

    return element[propsKey] || element[fiberKey]?.memoizedProps || null;
}

function createReactEvent(select, type) {
    const nativeEvent = new Event(type, { bubbles: true, cancelable: true });
    let stopped = false;

    return {
        target: select,
        currentTarget: select,
        type,
        nativeEvent,
        preventDefault() { nativeEvent.preventDefault(); },
        stopPropagation() { stopped = true; nativeEvent.stopPropagation(); },
        persist() {},
        isDefaultPrevented() { return nativeEvent.defaultPrevented; },
        isPropagationStopped() { return stopped; }
    };
}

function callReactHandler(select, name, type) {
    const handler = readReactProps(select)?.[name];

    if (typeof handler === "function") {
        handler(createReactEvent(select, type));
    }
}

function dispatchValueEvents(select) {
    select.dispatchEvent(new Event("input", { bubbles: true, cancelable: true }));
    callReactHandler(select, "onInput", "input");
    select.dispatchEvent(new Event("change", { bubbles: true, cancelable: true }));
    callReactHandler(select, "onChange", "change");
}

function writeValue(select, expected) {
    const option = findOption(select, expected);
    const setter = Object.getOwnPropertyDescriptor(selectPrototype(select), "value")?.set;

    if (!option) {
        throw new Error(`${expected} option was not found.`);
    }

    if (!setter) {
        throw new Error("Cannot set select value.");
    }

    select.focus();
    setter.call(select, option.value);
    option.selected = true;
    dispatchValueEvents(select);
    select.blur();
}

function hasValue(select, expected) {
    const option = findOption(select, expected);

    return option && select.value === option.value;
}

async function waitForValue(root, key, expected) {
    await waitForElement(() => {
        const current = queryElement(SELECTORS[key], { root });
        return current && hasValue(current, expected) ? current : null;
    }, {
        description: `${key} was not set to ${expected}.`,
        interval: 50,
        timeout: 2500
    });
}

async function waitForStableValue(root, key, expected) {
    await waitForValue(root, key, expected);

    for (const delay of [120, 280]) {
        await sleep(delay);
        await waitForValue(root, key, expected);
    }
}

export async function setSelect(root, key, value, options = {}) {
    if (value === undefined) {
        return;
    }

    const { delayAfter = false, source } = actionOptions(options);
    const expected = String(value);

    for (let attempt = 0; attempt < 3; attempt++) {
        const select = await waitForElement(SELECTORS[key], { root });

        writeValue(select, expected);

        try {
            await waitForStableValue(root, key, expected);
            logAction(source, `Set ${key} select.`);
            await waitAfter(delayAfter);
            return;
        } catch {
            // Retry after AppSheet rerenders the controlled select.
        }
    }

    throw new Error(`${key} was not set to ${expected}.`);
}
