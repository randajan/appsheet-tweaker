import { clickElement, sleep } from "../interact/index.js";
import { queryElement, queryElements, waitForElement } from "../read/index.js";
import { SELECTORS } from "../read/selectors.js";

const ALL_ICONS_STYLE = {
    height: "25000px",
    transform: "scale(0.01)",
    transformOrigin: "top"
};

const ICON_STYLE_TABS = Object.freeze([
    { prefix: "fas", label: "Solid" },
    { prefix: "far", label: "Regular" },
    { prefix: "fal", label: "Light" }
]);

function findIconOption(control, expected) {
    return queryElements(".IconListOption", { root: control }).find(option => {
        return option.dataset.value === expected;
    });
}

function findFirstIconOption(control) {
    return queryElements(".IconListOption", { root: control }).find(option => {
        return option.dataset.value;
    });
}

function findStyleTab(control, label) {
    return queryElements(".IconStyleTabItem", { root: control }).find(tab => {
        return tab.textContent.trim() === label;
    });
}

function isIconSelected(root, key, expected) {
    const control = queryElement(SELECTORS[key], { root });

    return control?.dataset.value === expected ? control : null;
}

function isIconCleared(root, key) {
    const control = queryElement(SELECTORS[key], { root });

    return control && !control.dataset.value ? control : null;
}

async function waitForIconOption(control, expected) {
    return waitForElement(() => {
        return findIconOption(control, expected);
    }, {
        description: `${expected} icon option was not found.`,
        interval: 50
    });
}

async function waitForFirstIconOption(control) {
    return waitForElement(() => {
        return findFirstIconOption(control);
    }, {
        description: "First icon option was not found.",
        interval: 50
    });
}

async function waitForIconValue(root, key, expected) {
    return waitForElement(() => {
        return isIconSelected(root, key, expected);
    }, {
        description: `${key} was not set to ${expected}.`,
        interval: 50,
        timeout: 2500
    });
}

async function waitForIconClear(root, key) {
    return waitForElement(() => {
        return isIconCleared(root, key);
    }, {
        description: `${key} was not cleared.`,
        interval: 50,
        timeout: 2500
    });
}

function iconTabLabel(value) {
    return ICON_STYLE_TABS.find(item => {
        return value.startsWith(item.prefix);
    })?.label || "All";
}

async function clickStyleTab(control, label, options) {
    const tab = await waitForElement(() => {
        return findStyleTab(control, label);
    }, {
        description: `${label} icon tab was not found.`,
        interval: 50
    });

    await clickElement(tab, { ...options, delayAfter: false });
}

async function withAllIcons(control, value, options, callback) {
    const list = await waitForElement(".IconListOptions", {
        root: control,
        description: "Icon list was not found."
    });
    const oldStyle = list.getAttribute("style");

    Object.assign(list.style, ALL_ICONS_STYLE);
    await clickStyleTab(control, iconTabLabel(value), options);

    try {
        return await callback();
    } finally {
        if (oldStyle === null) {
            list.removeAttribute("style");
        } else {
            list.setAttribute("style", oldStyle);
        }
    }
}

async function clearIcon(root, key, options) {
    const control = await waitForElement(SELECTORS[key], { root });

    await clickStyleTab(control, "All", options);
    const option = await waitForFirstIconOption(control);

    await clickElement(option, { ...options, delayAfter: false });
    await sleep(120);
    await clickElement(
        option,
        { ...options, delayAfter: false }
    );
    await waitForIconClear(root, key);
}

export async function setIcon(root, key, value, options = {}) {
    if (value === undefined) {
        return;
    }

    if (value === null) {
        await clearIcon(root, key, options);
        return;
    }

    const expected = String(value).trim();

    if (!expected) {
        return;
    }

    for (let attempt = 0; attempt < 3; attempt++) {
        const control = await waitForElement(SELECTORS[key], { root });

        if (control.dataset.value === expected) {
            return;
        }

        await withAllIcons(control, expected, options, async () => {
            await clickElement(
                await waitForIconOption(control, expected),
                { ...options, delayAfter: false }
            );
        });

        try {
            await waitForIconValue(root, key, expected);
            return;
        } catch {
            // Retry after AppSheet rerenders the icon list.
        }
    }

    throw new Error(`${key} was not set to ${expected}.`);
}
