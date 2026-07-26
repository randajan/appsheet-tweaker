import {
    actionOptions,
    logAction,
    waitAfter
} from "../interact/index.js";

export function ensureStyleElement(id, textContent) {
    const style =
        document.getElementById(id) ||
        Object.assign(document.createElement("style"), { id });

    if (!style.isConnected) {
        document.head.append(style);
    }

    if (textContent !== undefined) {
        style.textContent = textContent;
    }

    return style;
}

export async function setReactInputValue(input, value, options) {
    const {
        delayAfter = true,
        source
    } = actionOptions(options);

    const setter = Object.getOwnPropertyDescriptor(
        Object.getPrototypeOf(input),
        "value"
    )?.set;

    if (!setter) {
        throw new Error("Cannot set element value.");
    }

    input.focus();
    setter.call(input, value);
    input.dispatchEvent(
        new InputEvent("input", {
            bubbles: true,
            inputType: "insertText",
            data: value
        })
    );
    input.dispatchEvent(new Event("change", { bubbles: true }));
    input.blur();

    logAction(source, "Set input value.");
    await waitAfter(delayAfter);

    return input;
}

export async function setReactCheckboxValue(input, value, options) {
    const { delayAfter = true, source } = actionOptions(options);

    if (input.checked !== Boolean(value)) {
        input.click();
    }

    logAction(source, "Set checkbox value.");
    await waitAfter(delayAfter);
}

function isCodeMirrorView(value) {
    return (
        value &&
        typeof value.dispatch === "function" &&
        value.state?.doc
    );
}

function findCodeMirrorViewIn(value, depth = 2, seen = new Set()) {
    if (!value || typeof value !== "object" || seen.has(value)) {
        return null;
    }

    if (isCodeMirrorView(value)) {
        return value;
    }

    if (!depth) {
        return null;
    }

    seen.add(value);

    for (const key of ["view", "editorView", "rootView", "cmView"]) {
        const found = findCodeMirrorViewIn(value[key], depth - 1, seen);

        if (found) {
            return found;
        }
    }

    return null;
}

function findCodeMirrorView(element) {
    for (let node = element; node; node = node.parentElement) {
        const found = findCodeMirrorViewIn(node);

        if (found) {
            return found;
        }
    }

    return null;
}

function syncExpressionHidden(element, text) {
    const wrapper = element.closest('[data-testid="ExpressionInput"]');
    const fields = wrapper?.parentElement?.querySelectorAll(
        "textarea.ExpressionInputHidden:not([readonly])"
    ) || [];

    for (const field of fields) {
        field.value = text;
        field.textContent = text;
        field.dispatchEvent(new Event("input", { bubbles: true }));
        field.dispatchEvent(new Event("change", { bubbles: true }));
    }
}

function setCodeMirrorValue(element, text) {
    const view = findCodeMirrorView(element);

    if (!view) {
        return false;
    }

    view.focus?.();
    view.dispatch({
        changes: {
            from: 0,
            to: view.state.doc.length,
            insert: text
        },
        selection: { anchor: text.length }
    });
    syncExpressionHidden(element, text);

    return true;
}

export function readContentEditableValue(element) {
    const view = findCodeMirrorView(element);

    if (view) {
        return view.state.doc.toString();
    }

    return element.textContent.trim();
}

export async function setContentEditableValue(element, value, options) {
    const { delayAfter = true, source } = actionOptions(options);
    const text = String(value);
    const range = document.createRange();
    const selection = window.getSelection();

    if (setCodeMirrorValue(element, text)) {
        logAction(source, "Set editor value.");
        await waitAfter(delayAfter);
        return element;
    }

    element.focus();
    range.selectNodeContents(element);
    selection.removeAllRanges();
    selection.addRange(range);
    document.execCommand("delete", false);

    if (text) {
        document.execCommand("insertText", false, text);
    } else {
        element.textContent = "";
    }

    element.dispatchEvent(new InputEvent("input", {
        bubbles: true,
        data: text,
        inputType: text ? "insertText" : "deleteContent"
    }));
    element.dispatchEvent(new Event("change", { bubbles: true }));

    logAction(source, "Set editable value.");
    await waitAfter(delayAfter);
}
