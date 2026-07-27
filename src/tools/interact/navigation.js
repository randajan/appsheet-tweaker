import {
    actionOptions,
    clickElement,
    waitAfter,
    waitFor
} from "./index.js";
import { queryElements } from "../read/index.js";

export const APP_PANELS = Object.freeze({
    dataColumns: "Data,Columns",
    actions: "Behavior,Actions",
    views: "UX,Views"
});

function readNavigationItem(location) {
    return queryElements("[data-navlocation]").find(item => {
        return item.dataset.navlocation === location;
    });
}

function readNavigationButton(location) {
    return readNavigationItem(location)?.querySelector("button");
}

function isSelected(button) {
    return Boolean(
        button?.classList.contains("selected") ||
        button?.closest(".NavItem")?.classList.contains("selected")
    );
}

export function isNavigationPanelOpen(location) {
    return isSelected(readNavigationButton(location));
}

export async function waitForNavigationPanel(location, options = {}) {
    const waitOptions = actionOptions(options);

    return waitFor(
        () => isNavigationPanelOpen(location),
        `Navigation panel ${location} was not selected.`,
        waitOptions
    );
}

export async function openNavigationPanel(location, options = {}) {
    const opts = actionOptions(options);
    const { delayAfter = true, ...waitOptions } = opts;
    const button = await waitFor(
        () => readNavigationButton(location),
        `Navigation button ${location} was not found.`,
        waitOptions
    );

    if (!isSelected(button)) {
        await clickElement(button, { ...opts, delayAfter: false });
    }

    await waitForNavigationPanel(location, { ...waitOptions, interval: 50 });
    await waitAfter(delayAfter);

    return readNavigationItem(location);
}

export async function openDataColumnsPanel(options = {}) {
    return openNavigationPanel(APP_PANELS.dataColumns, options);
}

export async function openActionsPanel(options = {}) {
    return openNavigationPanel(APP_PANELS.actions, options);
}

export async function openViewsPanel(options = {}) {
    return openNavigationPanel(APP_PANELS.views, options);
}
