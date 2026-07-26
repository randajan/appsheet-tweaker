import {
    describeTarget,
    resolveTarget,
    waitFor
} from "../interact/index.js";

const readText = (element, fallback = "") =>
    (element?.textContent || fallback).trim().replace(/\s+/g, " ");

function readWidth(element, fallback = 100) {
    const px = element.style.flex.match(/([\d.]+)px/)?.[1];

    return px
        ? Number(px)
        : Math.round(element.getBoundingClientRect().width) || fallback;
}

export const queryElement = (target, { root = document } = {}) =>
    resolveTarget(target, root)();

export const queryElements = (selector, { root = document } = {}) =>
    [...root.querySelectorAll(selector)];

export function waitForElement(target, options = {}) {
    const {
        description = `${describeTarget(target)} was not found.`,
        root = document,
        ...waitOptions
    } = options;

    return waitFor(resolveTarget(target, root), description, waitOptions);
}

export function waitForElementFromList(selector, options = {}) {
    const {
        root = document,
        prefer = [],
        fallback = elements => elements.at(-1),
        description = `${selector} was not found.`,
        ...waitOptions
    } = options;

    return waitForElement(() => {
        const elements = queryElements(selector, { root });

        return (
            prefer
                .map(picker => picker(elements))
                .find(Boolean) ||
            fallback?.(elements)
        );
    }, { description, ...waitOptions });
}

export function readVirtualizedTableColumns(table) {
    const headerRow = table.querySelector(
        ":scope > .ReactVirtualized__Table__headerRow"
    );

    if (!headerRow) {
        return [];
    }

    return [...headerRow.children]
        .filter(element =>
            element.classList.contains(
                "ReactVirtualized__Table__headerColumn"
            )
        )
        .map((element, index) => ({
            index: index + 1,
            name: readText(
                element.querySelector('[role="cell"]') || element,
                `Column ${index + 1}`
            ),
            width: readWidth(element)
        }));
}
