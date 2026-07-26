import {
    clickElement,
    clickWhenReady,
    waitFor
} from "./index.js";
import {
    queryElements,
    waitForElement,
    waitForElementFromList
} from "../read/index.js";
import { SELECTORS } from "../read/selectors.js";

async function waitForColumnEditor(existingEditors, name) {
    const pathEnd = name === undefined
        ? "New Virtual Column"
        : `,${name}`;

    return waitForElementFromList(SELECTORS.editor, {
        prefer: [
            editors => editors.find(item => !existingEditors.has(item)),
            editors => editors.find(item => item.dataset.path?.endsWith(pathEnd))
        ]
    });
}

export async function openNewColumnEditor(options = {}) {
    const existingEditors = new Set(queryElements(SELECTORS.editor));

    await clickWhenReady(SELECTORS.addButton, {
        ...options,
        delayAfter: false
    });

    const editor = await waitForColumnEditor(existingEditors);

    await waitForElement(() => {
        const input = editor.querySelector(SELECTORS.name);
        return input && !input.disabled ? input : null;
    }, {
        description: "Column name input was not ready."
    });

    return editor;
}

export async function openExistingColumnEditor(entry, options = {}) {
    const existingEditors = new Set(queryElements(SELECTORS.editor));

    await clickElement(entry.editButton, {
        ...options,
        delayAfter: false
    });

    return waitForColumnEditor(existingEditors, entry.name);
}

export async function closeColumnEditor(editor, options = {}) {
    const done = await waitForElement(SELECTORS.done, { root: editor });

    await clickElement(done, options);
    await waitFor(
        () => !editor.isConnected || !editor.matches(SELECTORS.editor),
        "Column editor did not close.",
        { interval: 50 }
    );
}

export async function closeOpenColumnEditors(options = {}) {
    const buttons = queryElements(`${SELECTORS.editor} ${SELECTORS.done}`);

    for (const button of buttons) {
        await clickElement(button, options);
    }
}
