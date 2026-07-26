import { clickElement, waitFor } from "./index.js";
import { queryElements } from "../read/index.js";

function cleanText(text) {
    return (text || "").trim().replace(/\s+/g, " ");
}

function formSectionTitle(section) {
    return cleanText(
        section.querySelector(":scope > .CollapseExpandButton h3")
            ?.textContent
    );
}

function isCollapsed(section) {
    return Boolean(
        section.classList.contains("Collapsed") ||
        section.querySelector(":scope > .CollapseExpandButton .fa-chevron-down")
    );
}

function findFormSection(root, title) {
    return queryElements(".FormSection", { root }).find(section => {
        return formSectionTitle(section) === title;
    });
}

export async function expandFormSection(root, title, options = {}) {
    const section = findFormSection(root, title);

    if (!section) {
        throw new Error(`${title} form section was not found.`);
    }

    if (!isCollapsed(section)) {
        return section;
    }

    const button = section.querySelector(":scope > .CollapseExpandButton");

    await clickElement(button, { ...options, delayAfter: false });
    return waitFor(
        () => {
            const current = findFormSection(root, title);

            return current && !isCollapsed(current) ? current : null;
        },
        `${title} form section did not expand.`,
        { interval: 50 }
    );
}
